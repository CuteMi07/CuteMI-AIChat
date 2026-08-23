package main

import (
	"fmt"
	"log"
	"net/http"
	"os"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/chat"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/config"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/db"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/handler"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/llm"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/middleware"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/search"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/store"
	"github.com/go-chi/chi/v5"
	chimw "github.com/go-chi/chi/v5/middleware"
)

func main() {
	cfg := config.Load()

	if err := os.MkdirAll(cfg.UploadDir, 0o755); err != nil {
		log.Fatal(err)
	}

	conn, err := db.Open(cfg.DatabasePath)
	if err != nil {
		log.Fatal(err)
	}
	defer conn.Close()

	st := store.New(conn)
	llmClient := llm.New(cfg.LLMBaseURL, cfg.LLMAPIKey, cfg.LLMModel, cfg.EmbeddingModel)
	searchClient := search.New(cfg.TavilyAPIKey)
	chatSvc := chat.New(st, llmClient, searchClient, cfg)

	meH := handler.NewMe(st, cfg)
	sessionH := handler.NewSession(st)
	chatH := handler.NewChat(chatSvc)
	uploadH := handler.NewUpload(st, cfg)
	memoryH := handler.NewMemory(st)

	r := chi.NewRouter()
	r.Use(chimw.Logger)
	r.Use(chimw.Recoverer)
	r.Use(middleware.CORS)
	r.Use(middleware.JSON)

	r.Get("/health", chatH.Health)

	r.Route("/api/v1", func(r chi.Router) {
		r.Use(middleware.DeviceID)
		r.Get("/me", meH.Get)
		r.Get("/sessions", sessionH.List)
		r.Post("/sessions", sessionH.Create)
		r.Get("/sessions/{id}", sessionH.Get)
		r.Delete("/sessions/{id}", sessionH.Delete)
		r.Post("/chat/completions", chatH.Completions)
		r.Post("/uploads", uploadH.Post)
		r.Get("/uploads/{id}", uploadH.Get)
		r.Get("/memory/core", memoryH.ListCore)
		r.Delete("/memory/core/{id}", memoryH.DeleteCore)
	})

	addr := fmt.Sprintf(":%d", cfg.Port)
	log.Printf("CuteMI backend on %s (llm=%v search=%v)", addr, llmClient.Enabled(), searchClient.Enabled())
	if err := http.ListenAndServe(addr, r); err != nil {
		log.Fatal(err)
	}
}
