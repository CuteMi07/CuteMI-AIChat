package store

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"math"
	"sort"
	"strings"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/model"
	"github.com/google/uuid"
)

func (s *Store) InsertMessageFull(sessionID, role, content, contentType, attachments, metadata string) (*model.Message, error) {
	id := uuid.NewString()
	ts := now()
	if attachments == "" {
		attachments = "[]"
	}
	if metadata == "" {
		metadata = "{}"
	}
	_, err := s.db.Exec(
		`INSERT INTO messages (id, session_id, role, content, content_type, attachments, metadata, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		id, sessionID, role, content, contentType, attachments, metadata, ts,
	)
	if err != nil {
		return nil, err
	}
	return &model.Message{
		ID:          id,
		SessionID:   sessionID,
		Role:        role,
		Content:     content,
		ContentType: contentType,
		Attachments: attachments,
		Metadata:    metadata,
		CreatedAt:   ts,
	}, nil
}

func (s *Store) CountMessages(sessionID string) (int, error) {
	var n int
	err := s.db.QueryRow(`SELECT COUNT(*) FROM messages WHERE session_id = ?`, sessionID).Scan(&n)
	return n, err
}

func (s *Store) GetSessionSummary(sessionID string) (summary string, covered int64, ok bool, err error) {
	err = s.db.QueryRow(
		`SELECT summary, covered_until FROM session_summaries WHERE session_id = ?`,
		sessionID,
	).Scan(&summary, &covered)
	if err != nil {
		if err == sql.ErrNoRows {
			return "", 0, false, nil
		}
		return "", 0, false, err
	}
	return summary, covered, true, nil
}

func (s *Store) UpsertSessionSummary(sessionID, summary string, coveredUntil int64) error {
	ts := now()
	_, err := s.db.Exec(
		`INSERT INTO session_summaries (session_id, summary, covered_until, updated_at)
		 VALUES (?, ?, ?, ?)
		 ON CONFLICT(session_id) DO UPDATE SET summary=excluded.summary, covered_until=excluded.covered_until, updated_at=excluded.updated_at`,
		sessionID, summary, coveredUntil, ts,
	)
	return err
}

func (s *Store) MessagesBefore(sessionID string, beforeTs int64, limit int) ([]model.Message, error) {
	rows, err := s.db.Query(
		`SELECT id, session_id, role, content, content_type, attachments, metadata, created_at
		 FROM messages WHERE session_id = ? AND created_at < ?
		 ORDER BY created_at ASC LIMIT ?`,
		sessionID, beforeTs, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanMessages(rows)
}

func (s *Store) RecentMessagesAfter(sessionID string, afterTs int64, limit int) ([]model.Message, error) {
	rows, err := s.db.Query(
		`SELECT id, session_id, role, content, content_type, attachments, metadata, created_at
		 FROM messages WHERE session_id = ? AND created_at >= ?
		 ORDER BY created_at ASC LIMIT ?`,
		sessionID, afterTs, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanMessages(rows)
}

func scanMessages(rows interface{ Next() bool; Scan(...interface{}) error }) ([]model.Message, error) {
	var out []model.Message
	for rows.Next() {
		var m model.Message
		if err := rows.Scan(&m.ID, &m.SessionID, &m.Role, &m.Content, &m.ContentType, &m.Attachments, &m.Metadata, &m.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	return out, nil
}

func (s *Store) ListCoreMemory(userID string, limit int) ([]model.CoreMemory, error) {
	if limit <= 0 {
		limit = 50
	}
	rows, err := s.db.Query(
		`SELECT id, user_id, category, content, confidence, source_session_id, created_at, updated_at
		 FROM core_memory WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?`,
		userID, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.CoreMemory
	for rows.Next() {
		var m model.CoreMemory
		var src sql.NullString
		if err := rows.Scan(&m.ID, &m.UserID, &m.Category, &m.Content, &m.Confidence, &src, &m.CreatedAt, &m.UpdatedAt); err != nil {
			return nil, err
		}
		if src.Valid {
			m.SourceSessionID = src.String
		}
		out = append(out, m)
	}
	return out, rows.Err()
}

func (s *Store) InsertCoreMemory(userID, category, content, sourceSession string, confidence float64) (*model.CoreMemory, error) {
	id := uuid.NewString()
	ts := now()
	_, err := s.db.Exec(
		`INSERT INTO core_memory (id, user_id, category, content, confidence, source_session_id, created_at, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		id, userID, category, content, confidence, sourceSession, ts, ts,
	)
	if err != nil {
		return nil, err
	}
	return &model.CoreMemory{
		ID:              id,
		UserID:          userID,
		Category:        category,
		Content:         content,
		Confidence:      confidence,
		SourceSessionID: sourceSession,
		CreatedAt:       ts,
		UpdatedAt:       ts,
	}, nil
}

func (s *Store) DeleteCoreMemory(userID, id string) error {
	res, err := s.db.Exec(`DELETE FROM core_memory WHERE id = ? AND user_id = ?`, id, userID)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return fmt.Errorf("not found")
	}
	return nil
}

func (s *Store) CountCoreMemory(userID string) (int, error) {
	var n int
	err := s.db.QueryRow(`SELECT COUNT(*) FROM core_memory WHERE user_id = ?`, userID).Scan(&n)
	return n, err
}

func (s *Store) InsertMemoryChunk(userID, sessionID, content, chunkType, embeddingJSON, metadata string) error {
	id := uuid.NewString()
	ts := now()
	_, err := s.db.Exec(
		`INSERT INTO memory_chunks (id, user_id, session_id, content, embedding, chunk_type, metadata, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		id, userID, sessionID, content, embeddingJSON, chunkType, metadata, ts,
	)
	return err
}

type ScoredChunk struct {
	Content string
	Score   float64
}

func (s *Store) SearchMemoryChunks(userID string, queryVec []float64, topK int, minScore float64) ([]ScoredChunk, error) {
	rows, err := s.db.Query(
		`SELECT content, embedding FROM memory_chunks WHERE user_id = ? ORDER BY created_at DESC LIMIT 500`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var scored []ScoredChunk
	for rows.Next() {
		var content, embJSON string
		if err := rows.Scan(&content, &embJSON); err != nil {
			return nil, err
		}
		vec, err := parseEmbedding(embJSON)
		if err != nil || len(vec) == 0 {
			continue
		}
		score := cosineSimilarity(queryVec, vec)
		if score >= minScore {
			scored = append(scored, ScoredChunk{Content: content, Score: score})
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	sort.Slice(scored, func(i, j int) bool { return scored[i].Score > scored[j].Score })
	if len(scored) > topK {
		scored = scored[:topK]
	}
	return scored, nil
}

func parseEmbedding(raw string) ([]float64, error) {
	var vec []float64
	if err := json.Unmarshal([]byte(raw), &vec); err != nil {
		return nil, err
	}
	return vec, nil
}

func cosineSimilarity(a, b []float64) float64 {
	if len(a) == 0 || len(b) == 0 || len(a) != len(b) {
		return 0
	}
	var dot, na, nb float64
	for i := range a {
		dot += a[i] * b[i]
		na += a[i] * a[i]
		nb += b[i] * b[i]
	}
	if na == 0 || nb == 0 {
		return 0
	}
	return dot / (math.Sqrt(na) * math.Sqrt(nb))
}

func (s *Store) InsertAttachment(userID, path, mime string, size int64) (*model.Attachment, error) {
	id := uuid.NewString()
	ts := now()
	_, err := s.db.Exec(
		`INSERT INTO attachments (id, user_id, path, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
		id, userID, path, mime, size, ts,
	)
	if err != nil {
		return nil, err
	}
	return &model.Attachment{ID: id, UserID: userID, Path: path, Mime: mime, Size: size, CreatedAt: ts}, nil
}

func (s *Store) GetAttachment(userID, id string) (*model.Attachment, error) {
	row := s.db.QueryRow(
		`SELECT id, user_id, path, mime, size, created_at FROM attachments WHERE id = ? AND user_id = ?`,
		id, userID,
	)
	var a model.Attachment
	err := row.Scan(&a.ID, &a.UserID, &a.Path, &a.Mime, &a.Size, &a.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("attachment not found")
	}
	return &a, nil
}

func (s *Store) UpdateAttachmentPath(id, path string) error {
	_, err := s.db.Exec(`UPDATE attachments SET path = ? WHERE id = ?`, path, id)
	return err
}

func FormatMessagesForSummary(messages []model.Message) string {
	var parts []string
	for _, m := range messages {
		role := m.Role
		if role == "assistant" {
			role = "Agent"
		}
		parts = append(parts, fmt.Sprintf("%s: %s", role, truncate(m.Content, 300)))
	}
	return strings.Join(parts, "\n")
}
