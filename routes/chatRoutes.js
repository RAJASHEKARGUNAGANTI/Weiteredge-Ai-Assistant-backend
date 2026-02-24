const express = require("express");
const router = express.Router();
const { chat, getConversation, getSessions, deleteSession } = require("../controllers/chatController");
const { chatLimiter } = require("../middleware/rateLimiter");

router.post("/chat", chatLimiter, chat);
router.get("/conversations/:sessionId", getConversation);
router.get("/sessions", getSessions);
router.delete("/sessions/:sessionId", deleteSession);

module.exports = router;
