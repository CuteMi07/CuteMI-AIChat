package store

import (
	"database/sql"
	"fmt"
	"strings"
	"time"

	"github.com/CuteMi07/CuteMI-AIChat/backend/internal/model"
	"github.com/google/uuid"
)

type Store struct {
	db *sql.DB
}

func New(db *sql.DB) *Store {
	return &Store{db: db}
}

func now() int64 {
	return time.Now().UnixMilli()
}

func (s *Store) EnsureUser(id string) (*model.User, error) {
	row := s.db.QueryRow(`SELECT id, display_name, lang, created_at, updated_at FROM users WHERE id = ?`, id)
	var u model.User
	var display sql.NullString
	err := row.Scan(&u.ID, &display, &u.Lang, &u.CreatedAt, &u.UpdatedAt)
	if err == sql.ErrNoRows {
		ts := now()
		_, err = s.db.Exec(
			`INSERT INTO users (id, display_name, lang, created_at, updated_at) VALUES (?, NULL, 'zh', ?, ?)`,
			id, ts, ts,
		)
		if err != nil {
			return nil, err
		}
		u = model.User{ID: id, Lang: "zh", CreatedAt: ts, UpdatedAt: ts}
		return &u, nil
	}
	if err != nil {
		return nil, err
	}
	if display.Valid {
		u.DisplayName = display.String
	}
	return &u, nil
}

func (s *Store) CreateSession(userID, title, modelName string) (*model.Session, error) {
	id := uuid.NewString()
	ts := now()
	if title == "" {
		title = "New chat"
	}
	_, err := s.db.Exec(
		`INSERT INTO sessions (id, user_id, title, model, created_at, updated_at, archived) VALUES (?, ?, ?, ?, ?, ?, 0)`,
		id, userID, title, modelName, ts, ts,
	)
	if err != nil {
		return nil, err
	}
	return &model.Session{ID: id, UserID: userID, Title: title, Model: modelName, CreatedAt: ts, UpdatedAt: ts}, nil
}

func (s *Store) ListSessions(userID string, limit int) ([]model.Session, error) {
	if limit <= 0 {
		limit = 50
	}
	rows, err := s.db.Query(
		`SELECT s.id, s.user_id, s.title, s.model, s.created_at, s.updated_at,
		        COALESCE((SELECT m.content FROM messages m WHERE m.session_id = s.id ORDER BY m.created_at DESC LIMIT 1), '')
		 FROM sessions s
		 WHERE s.user_id = ? AND s.archived = 0
		 ORDER BY s.updated_at DESC
		 LIMIT ?`,
		userID, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []model.Session
	for rows.Next() {
		var sess model.Session
		var preview string
		if err := rows.Scan(&sess.ID, &sess.UserID, &sess.Title, &sess.Model, &sess.CreatedAt, &sess.UpdatedAt, &preview); err != nil {
			return nil, err
		}
		sess.Preview = truncate(preview, 80)
		out = append(out, sess)
	}
	return out, rows.Err()
}

func (s *Store) GetSession(userID, sessionID string) (*model.Session, error) {
	row := s.db.QueryRow(
		`SELECT id, user_id, title, model, created_at, updated_at FROM sessions WHERE id = ? AND user_id = ? AND archived = 0`,
		sessionID, userID,
	)
	var sess model.Session
	err := row.Scan(&sess.ID, &sess.UserID, &sess.Title, &sess.Model, &sess.CreatedAt, &sess.UpdatedAt)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("session not found")
	}
	if err != nil {
		return nil, err
	}
	return &sess, nil
}

func (s *Store) DeleteSession(userID, sessionID string) error {
	res, err := s.db.Exec(`UPDATE sessions SET archived = 1, updated_at = ? WHERE id = ? AND user_id = ?`, now(), sessionID, userID)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return fmt.Errorf("session not found")
	}
	return nil
}

func (s *Store) TouchSession(sessionID string) error {
	_, err := s.db.Exec(`UPDATE sessions SET updated_at = ? WHERE id = ?`, now(), sessionID)
	return err
}

func (s *Store) UpdateSessionTitle(sessionID, title string) error {
	_, err := s.db.Exec(`UPDATE sessions SET title = ?, updated_at = ? WHERE id = ?`, title, now(), sessionID)
	return err
}

func (s *Store) ListMessages(sessionID string, limit int) ([]model.Message, error) {
	if limit <= 0 {
		limit = 200
	}
	rows, err := s.db.Query(
		`SELECT id, session_id, role, content, content_type, attachments, metadata, created_at
		 FROM messages WHERE session_id = ?
		 ORDER BY created_at ASC
		 LIMIT ?`,
		sessionID, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []model.Message
	for rows.Next() {
		var m model.Message
		if err := rows.Scan(&m.ID, &m.SessionID, &m.Role, &m.Content, &m.ContentType, &m.Attachments, &m.Metadata, &m.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	return out, rows.Err()
}

func (s *Store) RecentMessages(sessionID string, maxTurns int) ([]model.Message, error) {
	if maxTurns <= 0 {
		maxTurns = 12
	}
	limit := maxTurns * 2
	rows, err := s.db.Query(
		`SELECT id, session_id, role, content, content_type, attachments, metadata, created_at
		 FROM messages WHERE session_id = ?
		 ORDER BY created_at DESC
		 LIMIT ?`,
		sessionID, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var rev []model.Message
	for rows.Next() {
		var m model.Message
		if err := rows.Scan(&m.ID, &m.SessionID, &m.Role, &m.Content, &m.ContentType, &m.Attachments, &m.Metadata, &m.CreatedAt); err != nil {
			return nil, err
		}
		rev = append(rev, m)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	// reverse to chronological
	out := make([]model.Message, len(rev))
	for i, m := range rev {
		out[len(rev)-1-i] = m
	}
	return out, nil
}

func (s *Store) InsertMessage(sessionID, role, content, contentType string) (*model.Message, error) {
	id := uuid.NewString()
	ts := now()
	_, err := s.db.Exec(
		`INSERT INTO messages (id, session_id, role, content, content_type, attachments, metadata, created_at)
		 VALUES (?, ?, ?, ?, ?, '[]', '{}', ?)`,
		id, sessionID, role, content, contentType, ts,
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
		Attachments: "[]",
		Metadata:    "{}",
		CreatedAt:   ts,
	}, nil
}

func truncate(s string, n int) string {
	s = strings.TrimSpace(s)
	if len(s) <= n {
		return s
	}
	return s[:n] + "…"
}

func TitleFromMessage(text string) string {
	text = strings.TrimSpace(strings.ReplaceAll(text, "\n", " "))
	if text == "" {
		return "New chat"
	}
	return truncate(text, 40)
}
