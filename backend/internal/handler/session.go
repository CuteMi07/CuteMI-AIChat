package handler

import (
	"encoding/json"
	"net/http"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/middleware"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/model"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/store"
	"github.com/go-chi/chi/v5"
)

type SessionHandler struct {
	store *store.Store
}

func NewSession(store *store.Store) *SessionHandler {
	return &SessionHandler{store: store}
}

type sessionJSON struct {
	ID        string `json:"id"`
	Title     string `json:"title"`
	Model     string `json:"model"`
	UpdatedAt int64  `json:"updatedAt"`
	Preview   string `json:"preview,omitempty"`
}

type messageJSON struct {
	ID          string          `json:"id"`
	Role        string          `json:"role"`
	Content     string          `json:"content"`
	ContentType string          `json:"contentType"`
	CreatedAt   int64           `json:"createdAt"`
	Metadata    json.RawMessage `json:"metadata,omitempty"`
}

func toSessionJSON(s model.Session) sessionJSON {
	return sessionJSON{
		ID:        s.ID,
		Title:     s.Title,
		Model:     s.Model,
		UpdatedAt: s.UpdatedAt,
		Preview:   s.Preview,
	}
}

func toMessageJSON(m model.Message) messageJSON {
	role := m.Role
	if role == "assistant" {
		role = "agent"
	}
	return messageJSON{
		ID:          m.ID,
		Role:        role,
		Content:     m.Content,
		ContentType: m.ContentType,
		CreatedAt:   m.CreatedAt,
		Metadata:    json.RawMessage(m.Metadata),
	}
}

func (h *SessionHandler) List(w http.ResponseWriter, r *http.Request) {
	deviceID := middleware.GetDeviceID(r.Context())
	_, err := h.store.EnsureUser(deviceID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	list, err := h.store.ListSessions(deviceID, 50)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	out := make([]sessionJSON, 0, len(list))
	for _, s := range list {
		out = append(out, toSessionJSON(s))
	}
	writeJSON(w, out)
}

func (h *SessionHandler) Create(w http.ResponseWriter, r *http.Request) {
	deviceID := middleware.GetDeviceID(r.Context())
	_, err := h.store.EnsureUser(deviceID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	var body struct {
		Title string `json:"title"`
	}
	if r.Body != nil {
		_ = json.NewDecoder(r.Body).Decode(&body)
	}
	sess, err := h.store.CreateSession(deviceID, body.Title, "default")
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, toSessionJSON(*sess))
}

func (h *SessionHandler) Get(w http.ResponseWriter, r *http.Request) {
	deviceID := middleware.GetDeviceID(r.Context())
	id := chi.URLParam(r, "id")
	sess, err := h.store.GetSession(deviceID, id)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	messages, err := h.store.ListMessages(id, 200)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	msgOut := make([]messageJSON, 0, len(messages))
	for _, m := range messages {
		msgOut = append(msgOut, toMessageJSON(m))
	}
	writeJSON(w, map[string]interface{}{
		"session":  toSessionJSON(*sess),
		"messages": msgOut,
	})
}

func (h *SessionHandler) Delete(w http.ResponseWriter, r *http.Request) {
	deviceID := middleware.GetDeviceID(r.Context())
	id := chi.URLParam(r, "id")
	if err := h.store.DeleteSession(deviceID, id); err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeJSON(w, map[string]bool{"ok": true})
}
