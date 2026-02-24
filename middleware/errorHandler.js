function errorHandler(err, req, res, next) {
  console.error("Error:", err.message);
  console.error(err.stack);

  // LLM API errors (Groq rate limits, auth failures, network issues)
  if (
    err.status === 429 ||
    err.status === 401 ||
    err.status === 403 ||
    err.message?.includes("Groq") ||
    err.message?.includes("ECONNREFUSED") ||
    err.message?.includes("timeout")
  ) {
    return res.status(502).json({ error: "Failed to generate a response. Please try again." });
  }

  // SQLite errors
  if (err.code === "SQLITE_ERROR" || err.code === "SQLITE_CONSTRAINT") {
    return res.status(500).json({ error: "Internal server error" });
  }

  res.status(500).json({ error: "Internal server error" });
}

module.exports = { errorHandler };
