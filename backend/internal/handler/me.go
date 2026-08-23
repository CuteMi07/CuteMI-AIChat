package handler

import (
	"encoding/json"
	"net/http"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/config"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/middleware"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/store"
)

type MeHandler struct {
	store *store.Store
	cfg   config.Config
}

func NewMe(store *store.Store, cfg config.Config) *MeHandler {
	return &MeHandler{store: store, cfg: cfg}
}

func (h *MeHandler) Get(w http.ResponseWriter, r *http.Request) {
	deviceID := middleware.GetDeviceID(r.Context())
	user, err := h.store.EnsureUser(deviceID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, map[string]interface{}{
		"promptsLeft": 56,
		"model":       h.cfg.LLMModel,
		"lang":        user.Lang,
		"llmEnabled":  h.cfg.LLMAPIKey != "",
	})
}

func writeJSON(w http.ResponseWriter, v interface{}) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, code int, msg string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(map[string]string{"error": msg})
}
