package config

import (
	"os"
	"strconv"
)

type Config struct {
	Port              int
	DatabasePath      string
	UploadDir         string
	PublicBaseURL     string
	LLMBaseURL        string
	LLMAPIKey         string
	LLMModel          string
	EmbeddingModel    string
	TavilyAPIKey      string
	MaxTurns          int
	MaxSessionTokens  int
	SummarizeThreshold int
	MaxCoreItems      int
	VectorTopK        int
	VectorMinScore    float64
	MaxUploadMB       int
}

func Load() Config {
	port, _ := strconv.Atoi(env("PORT", "8003"))
	maxTurns, _ := strconv.Atoi(env("MAX_SESSION_TURNS", "12"))
	maxTokens, _ := strconv.Atoi(env("MAX_SESSION_TOKENS", "2000"))
	summarize, _ := strconv.Atoi(env("SUMMARIZE_THRESHOLD", "16"))
	maxCore, _ := strconv.Atoi(env("MAX_CORE_ITEMS", "50"))
	topK, _ := strconv.Atoi(env("VECTOR_TOP_K", "5"))
	minScore, _ := strconv.ParseFloat(env("VECTOR_MIN_SCORE", "0.72"), 64)
	maxUpload, _ := strconv.Atoi(env("MAX_UPLOAD_MB", "10"))

	return Config{
		Port:               port,
		DatabasePath:       env("DATABASE_PATH", "./data/cutemi.db"),
		UploadDir:          env("UPLOAD_DIR", "./uploads"),
		PublicBaseURL:      env("PUBLIC_BASE_URL", "http://localhost:8003"),
		LLMBaseURL:         env("LLM_BASE_URL", "https://api.openai.com/v1"),
		LLMAPIKey:          os.Getenv("LLM_API_KEY"),
		LLMModel:           env("LLM_MODEL", "gpt-4o-mini"),
		EmbeddingModel:     env("EMBEDDING_MODEL", "text-embedding-3-small"),
		TavilyAPIKey:       os.Getenv("TAVILY_API_KEY"),
		MaxTurns:           maxTurns,
		MaxSessionTokens:   maxTokens,
		SummarizeThreshold: summarize,
		MaxCoreItems:       maxCore,
		VectorTopK:         topK,
		VectorMinScore:     minScore,
		MaxUploadMB:        maxUpload,
	}
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
