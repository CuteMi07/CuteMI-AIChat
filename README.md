# CuteMI AI Chat

A pastel AI chat app for iPhone (and web): home, conversation, and sidebar. **Phase 1** connects a Go backend with SQLite, SSE streaming, session history, and Markdown replies.

粉紫渐变 AI 对话 App：首页、对话、侧栏。Phase 1 已接入 Go 后端 + SQLite，支持流式 Markdown 回复与真实会话历史。

![Expo](https://img.shields.io/badge/Expo-SDK%2057-000)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![React Native](https://img.shields.io/badge/React%20Native-0.86-61DAFB)
![Go](https://img.shields.io/badge/Go-1.22-00ADD8)

## Features

- Home: glass menu, robot hero, bilingual headline, nested composer
- Chat: SSE stream → Markdown bubbles (headings, lists, quotes, code)
- Sessions persist in SQLite; sidebar shows real history + search
- Device ID header (`X-Device-ID`) — no login in Phase 1
- Mock LLM on server when `LLM_API_KEY` is unset (still streams Markdown)
- Optional bundled cat images when keywords match (demo polish)

## Stack

| Layer | Choice |
| --- | --- |
| App | Expo SDK 57, TypeScript, Expo Router |
| Style | NativeWind 4 + Tailwind CSS 3 |
| Motion | GSAP |
| API client | Axios + fetch SSE |
| Backend | Go, chi, SQLite (`modernc.org/sqlite`) |
| LLM | OpenAI-compatible streaming API |

## Requirements

- Node.js 20+
- Go 1.22+ (for backend)
- npm
- Xcode + Simulator for native iOS (`npm run ios`)

## Quick start

### 1. Backend

```bash
cd backend
cp .env.example .env   # optional: LLM_API_KEY=sk-...
go run ./cmd/server
```

Listens on **http://localhost:8003** by default.

### 2. Frontend

```bash
cp .env.example .env
npm install
npx expo start
```

Press `w` for web. For **iOS with HTTP backend** (not HTTPS), do **not** use Expo Go — build a dev client:

```bash
npm run ios:run
```

Expo Go ignores your app's ATS (HTTP) settings. `expo run:ios` installs a native build with `NSAllowsArbitraryLoads`.

Set backend URL in **Settings → 后端地址**, or via `.env`:

```bash
EXPO_PUBLIC_API_URL=http://47.103.79.144:8003
```

## API (Phase 1)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `GET` | `/api/v1/me` | User info (`X-Device-ID` required) |
| `GET` | `/api/v1/sessions` | List sessions |
| `POST` | `/api/v1/sessions` | Create session |
| `GET` | `/api/v1/sessions/:id` | Session + messages |
| `DELETE` | `/api/v1/sessions/:id` | Archive session |
| `POST` | `/api/v1/chat/completions` | Chat (SSE) |

## Project layout

```
backend/           # Go API server
src/app/           # Expo Router screens
src/components/    # UI + MarkdownStream
src/lib/           # api, sse, device, config
docs/prd.md        # PRD + roadmap
```

## Security

- **Never** put LLM API keys in the Expo app
- Keys live in `backend/.env` (gitignored)
- Client only stores backend base URL locally

## Deploy backend (Docker)

```bash
cp .env.example .env
# edit PUBLIC_BASE_URL=http://YOUR_HOST:8003 and API keys
docker compose up -d --build
```

Health: `curl http://YOUR_HOST:8003/health`

## License

Demo code for the CuteMI project. Expo starter files remain under [MIT](./LICENSE).
