const db = require("../config/db");
const { generateReply } = require("../services/llmService");

// POST /api/chat
async function chat(req, res, next) {
  try {
    const { sessionId, message } = req.body;

    if (!sessionId || !message || !message.trim()) {
      return res.status(400).json({ error: "sessionId and message are required" });
    }

    // Upsert session
    db.prepare(`
      INSERT INTO sessions (id) VALUES (?)
      ON CONFLICT(id) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
    `).run(sessionId);

    // Save user message
    db.prepare(`
      INSERT INTO messages (session_id, role, content) VALUES (?, 'user', ?)
    `).run(sessionId, message.trim());

    // Fetch last 5 message pairs (10 messages) for context
    const recentMessages = db.prepare(`
      SELECT role, content FROM messages
      WHERE session_id = ?
      ORDER BY created_at DESC
      LIMIT 10
    `).all(sessionId).reverse();

    // Remove the current user message from history (it will be sent as the current turn)
    const historyMessages = recentMessages.slice(0, -1);

    // Generate LLM reply
    const { reply, tokensUsed } = await generateReply(historyMessages, message.trim());

    // Save assistant reply
    db.prepare(`
      INSERT INTO messages (session_id, role, content) VALUES (?, 'assistant', ?)
    `).run(sessionId, reply);

    // Update session timestamp
    db.prepare(`UPDATE sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(sessionId);

    res.json({ reply, tokensUsed });
  } catch (err) {
    next(err);
  }
}

// GET /api/conversations/:sessionId
function getConversation(req, res, next) {
  try {
    const { sessionId } = req.params;

    const messages = db.prepare(`
      SELECT id, role, content, created_at FROM messages
      WHERE session_id = ?
      ORDER BY created_at ASC
    `).all(sessionId);

    res.json({ sessionId, messages });
  } catch (err) {
    next(err);
  }
}

// GET /api/sessions
function getSessions(req, res, next) {
  try {
    const sessions = db.prepare(`
      SELECT
        s.id,
        s.created_at,
        s.updated_at,
        (
          SELECT m.content FROM messages m
          WHERE m.session_id = s.id AND m.role = 'user'
          ORDER BY m.created_at ASC
          LIMIT 1
        ) as title
      FROM sessions s
      ORDER BY s.updated_at DESC
    `).all();

    res.json({ sessions });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/sessions/:sessionId
function deleteSession(req, res, next) {
  try {
    const { sessionId } = req.params;

    // Delete messages first, then session
    db.prepare(`DELETE FROM messages WHERE session_id = ?`).run(sessionId);
    const result = db.prepare(`DELETE FROM sessions WHERE id = ?`).run(sessionId);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { chat, getConversation, getSessions, deleteSession };
