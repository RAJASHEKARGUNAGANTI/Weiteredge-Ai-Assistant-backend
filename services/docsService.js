const fs = require("fs");
const path = require("path");

let docs = null;

function loadDocs() {
  if (!docs) {
    const filePath = path.join(__dirname, "..", "..", "docs.json");
    const raw = fs.readFileSync(filePath, "utf-8");
    docs = JSON.parse(raw);
  }
  return docs;
}

function getDocsContent() {
  const entries = loadDocs();
  return entries
    .map((doc) => `Q: ${doc.title}\nA: ${doc.content}`)
    .join("\n\n");
}

module.exports = { loadDocs, getDocsContent };
