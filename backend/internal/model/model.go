package model

type User struct {
	ID          string
	DisplayName string
	Lang        string
	CreatedAt   int64
	UpdatedAt   int64
}

type Session struct {
	ID        string
	UserID    string
	Title     string
	Model     string
	CreatedAt int64
	UpdatedAt int64
	Preview   string
}

type Message struct {
	ID          string
	SessionID   string
	Role        string
	Content     string
	ContentType string
	Attachments string
	Metadata    string
	CreatedAt   int64
}

type CoreMemory struct {
	ID              string
	UserID          string
	Category        string
	Content         string
	Confidence      float64
	SourceSessionID string
	CreatedAt       int64
	UpdatedAt       int64
}

type MemoryChunk struct {
	ID        string
	UserID    string
	SessionID string
	Content   string
	Embedding string
	ChunkType string
	Metadata  string
	CreatedAt int64
}

type Attachment struct {
	ID        string
	UserID    string
	Path      string
	Mime      string
	Size      int64
	CreatedAt int64
}

type SearchSource struct {
	Title   string `json:"title"`
	URL     string `json:"url"`
	Snippet string `json:"snippet,omitempty"`
}
