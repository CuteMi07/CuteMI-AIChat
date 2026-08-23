# CuteMI AI Chat — PRD + status

## Phase 1 ✅
SQLite, SSE chat, sessions, Markdown UI, sidebar history.

## Phase 2 ✅
- **Core memory** — user profile facts (`core_memory`), view/delete in Settings
- **Short-term** — sliding window + LLM session summary (`session_summaries`)
- **Long-term** — conversation chunks + embedding search (`memory_chunks`)
- Context assembly: core + recalled memories + summary + recent turns

## Phase 3 ✅
- **Intent router** — chat / recall / search / vision / remember
- **Web search** — Tavily API (mock when no key)
- **Image upload** — `POST /api/v1/uploads`, vision via multimodal LLM
- **Composer** — camera picker, web search toggle, source links in bubbles

## Phase 4 (planned)
Docker deploy, iOS polish, production hardening.

## Env (server)

```bash
LLM_API_KEY=
TAVILY_API_KEY=
PUBLIC_BASE_URL=http://localhost:8003
EMBEDDING_MODEL=text-embedding-3-small
```
