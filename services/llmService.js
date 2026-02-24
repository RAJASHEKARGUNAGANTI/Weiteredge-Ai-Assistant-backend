const Groq = require("groq-sdk");
const { buildSystemPrompt, buildConversationHistory } = require("./promptService");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function generateReply(recentMessages, userMessage) {
  const systemPrompt = buildSystemPrompt();
  const history = buildConversationHistory(recentMessages);

  const messages = [
    { role: "system", content: systemPrompt },
    ...history,
    { role: "user", content: userMessage },
  ];

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages,
    temperature: 0.3,
    max_tokens: 1024,
  });

  const reply = completion.choices[0]?.message?.content || "Sorry, I couldn't generate a response.";
  const tokensUsed = completion.usage?.total_tokens || 0;

  return { reply, tokensUsed };
}

module.exports = { generateReply };
