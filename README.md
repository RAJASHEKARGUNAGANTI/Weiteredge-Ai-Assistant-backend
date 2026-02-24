# Backend — AI-Powered Support Assistant

Node.js/Express backend with SQLite storage and Groq LLM integration.

## Setup

```bash
npm install
cp .env.example .env
# Add your GROQ_API_KEY to .env
npm start
```

Server runs on `http://localhost:3000` by default.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GROQ_API_KEY` | Yes | API key from [console.groq.com](https://console.groq.com) |
| `PORT` | No | Server port (default: 3000) |

## API Endpoints

### POST /api/chat

Send a user message and receive an AI response.

**Request:**
```json
{
  "sessionId": "uuid-string",
  "message": "How do I reset my password?"
}
```

**Response (200):**
```json
{
  "reply": "Users can reset their password by navigating to Settings > Security > Reset Password...",
  "tokensUsed": 142
}
```

**Errors:**
| Status | Body | Cause |
|--------|------|-------|
| 400 | `{"error": "sessionId and message are required"}` | Missing or empty fields |
| 429 | `{"error": "Too many requests. Please wait a moment before trying again."}` | Rate limit exceeded (10 req/min/IP) |
| 502 | `{"error": "Failed to generate a response. Please try again."}` | LLM API failure |
| 500 | `{"error": "Internal server error"}` | Database or unexpected error |

### GET /api/conversations/:sessionId

Returns all messages for a session in chronological order.

**Response (200):**
```json
{
  "sessionId": "uuid-string",
  "messages": [
    { "id": 1, "role": "user", "content": "Hello", "created_at": "2026-02-24T10:00:00.000Z" },
    { "id": 2, "role": "assistant", "content": "Hi! How can I help?", "created_at": "2026-02-24T10:00:01.000Z" }
  ]
}
```

### GET /api/sessions

Returns all sessions sorted by most recently updated.

**Response (200):**
```json
{
  "sessions": [
    { "id": "uuid-string", "created_at": "2026-02-24T10:00:00.000Z", "updated_at": "2026-02-24T10:05:00.000Z" }
  ]
}
```

## Database Schema

SQLite database is auto-created at `database/support.db` on first run.

```sql
CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES sessions(id)
);
```

## Project Structure

```
backend/
├── server.js              # Express app entry point
├── config/
│   └── db.js              # SQLite connection + schema init
├── controllers/
│   └── chatController.js  # Request handlers for all endpoints
├── services/
│   ├── llmService.js      # Groq API integration (Llama 3.3 70B)
│   ├── docsService.js     # Loads and formats docs.json
│   └── promptService.js   # System prompt + conversation history builder
├── middleware/
│   ├── rateLimiter.js     # IP-based rate limiting (10 req/min)
│   └── errorHandler.js    # Global error handler
├── routes/
│   └── chatRoutes.js      # Route definitions
└── database/
    └── support.db         # SQLite file (auto-created)
```

## How It Works

1. User sends a message via `POST /api/chat`
2. Message is validated, session is created/updated in SQLite
3. User message is saved to the `messages` table
4. Last 5 message pairs are fetched from SQLite for context
5. System prompt is built with full product docs from `docs.json`
6. Prompt + history + current question are sent to Groq (Llama 3.3)
7. AI response is saved to SQLite and returned to the client

The AI is instructed to answer **only** from the product documentation. If a question is outside the docs, it responds with "Sorry, I don't have information about that."
