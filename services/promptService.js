const { getDocsContent } = require("./docsService");

function buildSystemPrompt() {
  const docsContent = getDocsContent();

  return `You are a helpful customer support assistant for Weitredge.
You must ONLY answer questions based on the following product documentation.
If the user's question cannot be answered using the documentation below, you MUST respond with exactly:
"Sorry, I don't have information about that."

Do NOT make up answers. Do NOT use any external knowledge. Do NOT guess.
Only use the information provided in the documentation below.

=== PRODUCT DOCUMENTATION ===
${docsContent}
=== END DOCUMENTATION ===`;
}

function buildConversationHistory(messages) {
  return messages.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));
}

module.exports = { buildSystemPrompt, buildConversationHistory };
