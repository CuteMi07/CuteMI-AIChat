package chat

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/config"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/intent"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/llm"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/model"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/search"
	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/store"
)

type SSESender func(event string, payload interface{}) error

type Service struct {
	store   *store.Store
	llm     *llm.Client
	search  *search.Client
	cfg     config.Config
	baseURL string
}

func New(st *store.Store, llm *llm.Client, search *search.Client, cfg config.Config) *Service {
	return &Service{store: st, llm: llm, search: search, cfg: cfg, baseURL: strings.TrimRight(cfg.PublicBaseURL, "/")}
}

type Request struct {
	UserID      string
	SessionID   string
	Message     string
	Attachments []string
	WebSearch   bool
}

type Result struct {
	SessionID   string
	UserMsgID   string
	AssistantID string
	Sources     []model.SearchSource
}

func (s *Service) Run(ctx context.Context, req Request, send SSESender) (*Result, error) {
	text := strings.TrimSpace(req.Message)
	if _, err := s.store.EnsureUser(req.UserID); err != nil {
		return nil, err
	}
	sessionID := req.SessionID

	if sessionID == "" {
		sess, err := s.store.CreateSession(req.UserID, store.TitleFromMessage(text), s.cfg.LLMModel)
		if err != nil {
			return nil, err
		}
		sessionID = sess.ID
	} else if _, err := s.store.GetSession(req.UserID, sessionID); err != nil {
		return nil, err
	}

	attJSON, imageURLs, err := s.resolveAttachments(req.UserID, req.Attachments)
	if err != nil {
		return nil, err
	}

	intentRes := intent.Route(text, len(imageURLs) > 0, req.WebSearch)

	userMsg, err := s.store.InsertMessageFull(sessionID, "user", text, "text", attJSON, "{}")
	if err != nil {
		return nil, err
	}

	count, _ := s.store.CountMessages(sessionID)
	if count == 1 {
		_ = s.store.UpdateSessionTitle(sessionID, store.TitleFromMessage(text))
	}

	if err := send("meta", map[string]string{
		"session_id":      sessionID,
		"user_message_id": userMsg.ID,
		"session_title":   s.sessionTitle(req.UserID, sessionID),
	}); err != nil {
		return nil, err
	}

	if intentRes.Kind == intent.Remember {
		_, _ = s.store.InsertCoreMemory(req.UserID, "fact", text, sessionID, 1.0)
	}

	// session summarize if needed
	if err := s.maybeSummarize(ctx, sessionID); err != nil {
		return nil, err
	}

	if err := send("status", map[string]string{"phase": "thinking"}); err != nil {
		return nil, err
	}

	var sources []model.SearchSource
	var searchContext string
	if intentRes.WebSearch {
		if err := send("status", map[string]string{"phase": "searching"}); err != nil {
			return nil, err
		}
		sources, searchContext, err = s.search.Search(ctx, text)
		if err != nil {
			searchContext = ""
		}
		if len(sources) > 0 {
			_ = send("sources", map[string]interface{}{"sources": sources})
		}
	}

	recalled, _ := s.recallMemory(ctx, req.UserID, text, intentRes.ForceRecall)
	core, _ := s.store.ListCoreMemory(req.UserID, s.cfg.MaxCoreItems)

	system := buildSystemPrompt(core, recalled, searchContext)
	recent, err := s.buildRecentContext(sessionID)
	if err != nil {
		return nil, err
	}

	llmMsgs := []llm.Message{llm.TextMessage("system", system)}
	llmMsgs = append(llmMsgs, recent...)

	// replace last user message with vision if images
	if len(imageURLs) > 0 {
		llmMsgs[len(llmMsgs)-1] = llm.VisionMessage("user", text, imageURLs)
	}

	if err := send("status", map[string]string{"phase": "generating"}); err != nil {
		return nil, err
	}

	full, err := s.llm.StreamChat(ctx, llmMsgs, func(delta string) error {
		return send("delta", map[string]string{"content": delta})
	})
	if err != nil {
		return nil, err
	}

	meta := map[string]interface{}{}
	if len(sources) > 0 {
		meta["sources"] = sources
	}
	metaJSON, _ := json.Marshal(meta)

	assistant, err := s.store.InsertMessageFull(sessionID, "assistant", full, "markdown", "[]", string(metaJSON))
	if err != nil {
		return nil, err
	}
	_ = s.store.TouchSession(sessionID)

	go s.indexTurn(req.UserID, sessionID, text, full)
	go s.extractCoreMemory(context.Background(), req.UserID, sessionID, text, full)

	_ = send("done", map[string]interface{}{
		"message_id": assistant.ID,
		"session_id": sessionID,
		"sources":    sources,
	})

	return &Result{
		SessionID:   sessionID,
		UserMsgID:   userMsg.ID,
		AssistantID: assistant.ID,
		Sources:     sources,
	}, nil
}

func (s *Service) sessionTitle(userID, sessionID string) string {
	sess, err := s.store.GetSession(userID, sessionID)
	if err != nil || sess == nil {
		return "New chat"
	}
	return sess.Title
}

func (s *Service) resolveAttachments(userID string, ids []string) (string, []string, error) {
	if len(ids) == 0 {
		return "[]", nil, nil
	}
	type attRef struct {
		ID  string `json:"id"`
		URL string `json:"url"`
		Mime string `json:"mime"`
	}
	var refs []attRef
	var urls []string
	for _, id := range ids {
		a, err := s.store.GetAttachment(userID, id)
		if err != nil {
			continue
		}
		url := fmt.Sprintf("%s/api/v1/uploads/%s", s.baseURL, a.ID)
		refs = append(refs, attRef{ID: a.ID, URL: url, Mime: a.Mime})
		urls = append(urls, url)
	}
	raw, _ := json.Marshal(refs)
	return string(raw), urls, nil
}

func buildSystemPrompt(core []model.CoreMemory, recalled []string, searchCtx string) string {
	var b strings.Builder
	b.WriteString("You are CuteMI, a friendly bilingual AI assistant. Reply in the user's language. ")
	b.WriteString("Use Markdown (headings, lists, bold, quotes, code). Be concise and well-formatted.\n")

	if len(core) > 0 {
		b.WriteString("\n[Core memory — user profile]\n")
		for _, m := range core {
			b.WriteString("- ")
			b.WriteString(m.Content)
			b.WriteString("\n")
		}
	}
	if len(recalled) > 0 {
		b.WriteString("\n[Relevant memories]\n")
		for _, r := range recalled {
			b.WriteString("- ")
			b.WriteString(r)
			b.WriteString("\n")
		}
	}
	if searchCtx != "" {
		b.WriteString("\n")
		b.WriteString(searchCtx)
		b.WriteString("\nCite sources when using search results.\n")
	}
	return b.String()
}

func (s *Service) recallMemory(ctx context.Context, userID, query string, force bool) ([]string, error) {
	vecs, err := s.llm.Embed(ctx, []string{query})
	if err != nil || len(vecs) == 0 {
		return nil, err
	}
	chunks, err := s.store.SearchMemoryChunks(userID, vecs[0], s.cfg.VectorTopK, s.cfg.VectorMinScore)
	if err != nil {
		return nil, err
	}
	if !force && len(chunks) == 0 {
		return nil, nil
	}
	out := make([]string, 0, len(chunks))
	for _, c := range chunks {
		out = append(out, c.Content)
	}
	return out, nil
}

func (s *Service) buildRecentContext(sessionID string) ([]llm.Message, error) {
	summary, covered, hasSummary, err := s.store.GetSessionSummary(sessionID)
	if err != nil {
		return nil, err
	}
	if !hasSummary {
		summary = ""
		covered = 0
	}

	var msgs []model.Message
	if covered > 0 {
		recent, err := s.store.RecentMessagesAfter(sessionID, covered, s.cfg.MaxTurns*2)
		if err != nil {
			return nil, err
		}
		msgs = recent
	} else {
		recent, err := s.store.RecentMessages(sessionID, s.cfg.MaxTurns)
		if err != nil {
			return nil, err
		}
		msgs = recent
	}

	out := []llm.Message{}
	if summary != "" {
		out = append(out, llm.TextMessage("system", "[Earlier in this conversation]\n"+summary))
	}
	for _, m := range msgs {
		role := m.Role
		if role == "assistant" {
			role = "assistant"
		}
		out = append(out, llm.TextMessage(role, m.Content))
	}
	return out, nil
}

func (s *Service) maybeSummarize(ctx context.Context, sessionID string) error {
	count, err := s.store.CountMessages(sessionID)
	if err != nil {
		return err
	}
	if count < s.cfg.SummarizeThreshold {
		return nil
	}

	all, err := s.store.ListMessages(sessionID, 500)
	if err != nil {
		return err
	}
	if len(all) <= s.cfg.MaxTurns*2 {
		return nil
	}

	toSummarize := all[:len(all)-s.cfg.MaxTurns*2]
	coveredUntil := toSummarize[len(toSummarize)-1].CreatedAt
	text := store.FormatMessagesForSummary(toSummarize)

	summary, err := s.llm.Complete(ctx, []llm.Message{
		llm.TextMessage("system", "Summarize the conversation in 3-5 bullet points. Same language as input."),
		llm.TextMessage("user", text),
	})
	if err != nil {
		return err
	}
	return s.store.UpsertSessionSummary(sessionID, summary, coveredUntil)
}

func (s *Service) indexTurn(userID, sessionID, userText, assistantText string) {
	chunk := fmt.Sprintf("User: %s\nAssistant: %s", userText, assistantText)
	ctx := context.Background()
	vecs, err := s.llm.Embed(ctx, []string{chunk})
	if err != nil || len(vecs) == 0 {
		return
	}
	raw, _ := json.Marshal(vecs[0])
	_ = s.store.InsertMemoryChunk(userID, sessionID, chunk, "conversation", string(raw), "{}")
}

func (s *Service) extractCoreMemory(ctx context.Context, userID, sessionID, userText, assistantText string) {
	if !strings.Contains(strings.ToLower(userText), "我叫") &&
		!strings.Contains(strings.ToLower(userText), "我是") &&
		!strings.Contains(strings.ToLower(userText), "my name") &&
		!strings.Contains(strings.ToLower(userText), "i am") &&
		!strings.Contains(userText, "记住") {
		return
	}
	n, _ := s.store.CountCoreMemory(userID)
	if n >= s.cfg.MaxCoreItems {
		return
	}
	extracted, err := s.llm.Complete(ctx, []llm.Message{
		llm.TextMessage("system", "Extract one short user fact from the message as a single line. If none, reply NONE."),
		llm.TextMessage("user", userText),
	})
	if err != nil || strings.TrimSpace(extracted) == "" || strings.Contains(strings.ToUpper(extracted), "NONE") {
		return
	}
	_, _ = s.store.InsertCoreMemory(userID, "identity", strings.TrimSpace(extracted), sessionID, 0.9)
}
