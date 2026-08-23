package handler

import (
	"net/http"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/middleware"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/store"
	"github.com/go-chi/chi/v5"
)

type MemoryHandler struct {
	store *store.Store
}

func NewMemory(st *store.Store) *MemoryHandler {
	return &MemoryHandler{store: st}
}

func (h *MemoryHandler) ListCore(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetDeviceID(r.Context())
	list, err := h.store.ListCoreMemory(userID, 50)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for _, m := range list {
		out = append(out, map[string]interface{}{
			"id":        m.ID,
			"category":  m.Category,
			"content":   m.Content,
			"confidence": m.Confidence,
			"updatedAt": m.UpdatedAt,
		})
	}
	writeJSON(w, out)
}

func (h *MemoryHandler) DeleteCore(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetDeviceID(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.store.DeleteCoreMemory(userID, id); err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeJSON(w, map[string]bool{"ok": true})
}
