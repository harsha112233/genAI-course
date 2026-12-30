
import "dotenv/config";

import { GoogleGenAI } from "@google/genai";

import { Client } from "@modelcontextprotocol/client";

import { StdioClientTransport } from
  "@modelcontextprotocol/client/stdio";

import readline from "node:readline/promises";

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Initialize MCP client
const mcpClient = new Client({
  name: "weather-ai-client",
  version: "1.0.0",
});

// Connect to Weather MCP server
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["src/index.js"],
});

await mcpClient.connect(transport);

console.log("Connected to Weather MCP Server!");

// Discover MCP tools
const { tools } = await mcpClient.listTools();

console.log(
  "Available MCP tools:",
  tools.map((tool) => tool.name)
);

// Convert MCP tools into Gemini function declarations
const functionDeclarations = tools.map((tool) => ({
  name: tool.name,
  description: tool.description || "",
  parametersJsonSchema: tool.inputSchema,
}));

// CLI interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Keep conversation history
const contents = [];

async function chat(userMessage) {
  contents.push({
    role: "user",
    parts: [{ text: userMessage }],
  });

  while (true) {
    // Ask Gemini to process the conversation
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",

      contents,

      config: {
        tools: [
          {
            functionDeclarations,
          },
        ],
      },
    });

    const functionCalls = response.functionCalls || [];

    // No tool call: display final AI response
    if (functionCalls.length === 0) {
      const answer = response.text || "No response from Gemini.";

      contents.push({
        role: "model",
        parts: [{ text: answer }],
      });

      return answer;
    }

    // Preserve Gemini's tool-call message in history
    contents.push(response.candidates[0].content);

    // Execute requested MCP tools
    const functionResponses = [];

    for (const call of functionCalls) {
      console.log(`\nCalling MCP tool: ${call.name}`);

      const result = await mcpClient.callTool({
        name: call.name,
        arguments: call.args || {},
      });

      const toolOutput = result.content
        .filter((item) => item.type === "text")
        .map((item) => item.text)
        .join("\n");

      console.log("MCP tool executed successfully.");

      functionResponses.push({
        functionResponse: {
          name: call.name,
          response: {
            result: toolOutput,
            isError: Boolean(result.isError),
          },
        },
      });
    }

    // Send MCP results back to Gemini
    contents.push({
      role: "user",
      parts: functionResponses,
    });

    // Loop again so Gemini can formulate its final answer
  }
}

// Start chatbot
try {
  console.log("\n🌤️ Weather AI Assistant");
  console.log("Type 'exit' to quit.\n");

  while (true) {
    const message = await rl.question("You: ");

    if (message.trim().toLowerCase() === "exit") {
      break;
    }

    if (!message.trim()) continue;

    const answer = await chat(message);

    console.log("\nGemini:", answer);
    console.log("\n-------------------------\n");
  }
} finally {
  rl.close();
  await mcpClient.close();
  console.log("MCP connection closed.");
}
