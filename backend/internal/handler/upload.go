package handler

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/config"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/middleware"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/store"
	"github.com/go-chi/chi/v5"
)

type UploadHandler struct {
	store *store.Store
	cfg   config.Config
}

func NewUpload(st *store.Store, cfg config.Config) *UploadHandler {
	return &UploadHandler{store: st, cfg: cfg}
}

var allowedMime = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

func (h *UploadHandler) Post(w http.ResponseWriter, r *http.Request) {
	deviceID := middleware.GetDeviceID(r.Context())
	_, err := h.store.EnsureUser(deviceID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, int64(h.cfg.MaxUploadMB)*1024*1024)
	if err := r.ParseMultipartForm(int64(h.cfg.MaxUploadMB) * 1024 * 1024); err != nil {
		writeError(w, http.StatusBadRequest, "file too large")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		writeError(w, http.StatusBadRequest, "file required")
		return
	}
	defer file.Close()

	mime := header.Header.Get("Content-Type")
	if mime == "" {
		mime = "image/jpeg"
	}
	ext, ok := allowedMime[mime]
	if !ok {
		writeError(w, http.StatusBadRequest, "unsupported image type")
		return
	}

	att, err := h.store.InsertAttachment(deviceID, "", mime, header.Size)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	path := filepath.Join(h.cfg.UploadDir, att.ID+ext)
	out, err := os.Create(path)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	_, err = io.Copy(out, file)
	out.Close()
	if err != nil {
		os.Remove(path)
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	if err := h.store.UpdateAttachmentPath(att.ID, path); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	publicURL := fmt.Sprintf("%s/api/v1/uploads/%s", strings.TrimRight(h.cfg.PublicBaseURL, "/"), att.ID)
	writeJSON(w, map[string]interface{}{
		"id":   att.ID,
		"url":  publicURL,
		"mime": mime,
	})
}

func (h *UploadHandler) Get(w http.ResponseWriter, r *http.Request) {
	deviceID := middleware.GetDeviceID(r.Context())
	id := chi.URLParam(r, "id")

	att, err := h.store.GetAttachment(deviceID, id)
	if err != nil {
		writeError(w, http.StatusNotFound, "not found")
		return
	}

	path := att.Path
	if path == "" {
		for mime, ext := range allowedMime {
			candidate := filepath.Join(h.cfg.UploadDir, id+ext)
			if _, err := os.Stat(candidate); err == nil {
				path = candidate
				_ = mime
				break
			}
		}
	}
	if path == "" {
		writeError(w, http.StatusNotFound, "file missing")
		return
	}

	w.Header().Set("Content-Type", att.Mime)
	http.ServeFile(w, r, path)
}
