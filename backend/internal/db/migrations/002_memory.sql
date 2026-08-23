-- Phase 2: memory + attachments

CREATE TABLE IF NOT EXISTS core_memory (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    category TEXT NOT NULL DEFAULT 'fact',
    content TEXT NOT NULL,
    confidence REAL NOT NULL DEFAULT 1.0,
    source_session_id TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS memory_chunks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    session_id TEXT,
    content TEXT NOT NULL,
    embedding TEXT NOT NULL DEFAULT '[]',
    chunk_type TEXT NOT NULL DEFAULT 'conversation',
    metadata TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS session_summaries (
    session_id TEXT PRIMARY KEY REFERENCES sessions(id),
    summary TEXT NOT NULL,
    covered_until INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    path TEXT NOT NULL,
    mime TEXT NOT NULL,
    size INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_core_memory_user ON core_memory(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_memory_chunks_user ON memory_chunks(user_id, created_at DESC);
