import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import readlineSync from "readline-sync";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    timeout: 60000,
    retryOptions: { attempts: 1 },
  },
});

// Summary memory
let summary = "";

const MAX_HISTORY = 20;
const KEEP_RECENT = 10;

// Generate / update summary
async function generateSummary(oldMessages) {
  const oldConversation = oldMessages
    .map((msg) => {
      const text = msg.parts.map((p) => p.text || "").join("\n");
      const role = msg.role === "user" ? "User" : "Gemini";
      return `${role}: ${text}`;
    })
    .join("\n");

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `
Update the conversation summary using the existing summary
and the new conversation messages.

EXISTING SUMMARY:
${summary || "No existing summary"}

NEW CONVERSATION:
${oldConversation}

Rules:
- Preserve important information, preferences, facts and goals.
- Preserve important technical details.
- Remove irrelevant and repetitive information.
- Do not invent information.
- Keep the summary concise.

Return only the updated summary.
`,
          },
        ],
      },
    ],
  });

  return response.text.trim();
}

// Compress history and update summary
async function compressHistory(history) {
  if (history.length <= MAX_HISTORY) {
    return history;
  }

  console.log("\nSummarizing older conversation...");

  const oldMessages = history.slice(0, -KEEP_RECENT);
  const recentMessages = history.slice(-KEEP_RECENT);

  // Update summary with older messages
  summary = await generateSummary(oldMessages);

  console.log("Summary updated!", summary);

  // Keep only recent messages
  return recentMessages;
}

async function main() {
  const history = [];

  while (true) {
    const question = readlineSync.question("You: ").trim();

    if (!question) continue;

    if (question.toLowerCase() === "exit") {
      console.log("Gemini: Goodbye!");
      break;
    }

    try {
      console.time("API response");

      console.log("Sending request...");

      // Only send the last 10 messages to Gemini
      const recentHistory = history.slice(-10);

      // Include summary in system instruction
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",

        config: {
          systemInstruction: `
You are a helpful AI assistant.

Previous conversation summary:
${summary || "No previous summary available."}

Use this summary to understand older conversation context.
If information is not available, do not invent it.
`,
        },

        contents: [
          ...recentHistory,
          {
            role: "user",
            parts: [{ text: question }],
          },
        ],
      });

      const answer = response.text;

      console.log("Assistant:", answer);

      // Store current conversation
      history.push(
        {
          role: "user",
          parts: [{ text: question }],
        },
        {
          role: "model",
          parts: [{ text: answer }],
        }
      );

      // Compress history when it exceeds 20 messages
      if (history.length > MAX_HISTORY) {
        const updatedHistory = await compressHistory(history);

        // Replace old history with compressed history
        history.splice(0, history.length, ...updatedHistory);
      }

    } catch (error) {
      console.error("Error:", error.message);
      console.error("Status:", error.status ?? "Unknown");
    } finally {
      console.timeEnd("API response");
    }
  }
}

main();