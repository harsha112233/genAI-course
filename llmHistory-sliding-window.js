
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

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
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

    } catch (error) {
      console.error("Error:", error.message);
      console.error("Status:", error.status ?? "Unknown");
    } finally {
      console.timeEnd("API response");
    }
  }
}

main();
