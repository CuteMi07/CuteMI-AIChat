package handler

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/chat"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/middleware"
)

type ChatHandler struct {
	svc *chat.Service
}

func NewChat(svc *chat.Service) *ChatHandler {
	return &ChatHandler{svc: svc}
}

type chatRequest struct {
	SessionID   string   `json:"session_id"`
	Message     string   `json:"message"`
	Attachments []string `json:"attachments"`
	Options     *struct {
		WebSearch bool `json:"web_search"`
	} `json:"options"`
}

type sseWriter struct {
	w       http.ResponseWriter
	flusher http.Flusher
}

func newSSE(w http.ResponseWriter) (*sseWriter, error) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		return nil, fmt.Errorf("streaming unsupported")
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	return &sseWriter{w: w, flusher: flusher}, nil
}

func (s *sseWriter) send(event string, payload interface{}) error {
	raw, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	if _, err := fmt.Fprintf(s.w, "event: %s\n", event); err != nil {
		return err
	}
	if _, err := fmt.Fprintf(s.w, "data: %s\n\n", raw); err != nil {
		return err
	}
	s.flusher.Flush()
	return nil
}

func (h *ChatHandler) Completions(w http.ResponseWriter, r *http.Request) {
	deviceID := middleware.GetDeviceID(r.Context())

	var req chatRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid json")
		return
	}
	text := strings.TrimSpace(req.Message)
	if text == "" {
		writeError(w, http.StatusBadRequest, "message required")
		return
	}

	webSearch := false
	if req.Options != nil {
		webSearch = req.Options.WebSearch
	}

	sse, err := newSSE(w)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}

	_, err = h.svc.Run(r.Context(), chat.Request{
		UserID:      deviceID,
		SessionID:   strings.TrimSpace(req.SessionID),
		Message:     text,
		Attachments: req.Attachments,
		WebSearch:   webSearch,
	}, sse.send)
	if err != nil {
		_ = sse.send("error", map[string]string{"error": err.Error()})
	}
}

func (h *ChatHandler) Health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, map[string]string{"status": "ok"})
}
