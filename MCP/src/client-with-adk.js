
import { LlmAgent, MCPToolset } from "@google/adk";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(
  fileURLToPath(import.meta.url)
);

const weatherServer = path.resolve(
  currentDir,
  "../../MCP/src/index.js"
);

const weatherToolset = new MCPToolset({
  type: "StdioConnectionParams",
  serverParams: {
    command: process.execPath,
    args: [weatherServer],
    env: {
      OPENWEATHER_API_KEY:
        process.env.OPENWEATHER_API_KEY,
    },
  },
});

export const rootAgent = new LlmAgent({
  name: "weather_assistant",
  model: "gemini-3.5-flash",

  description: "Weather assistant powered by OpenWeatherMap",

  instruction: `
    You are a helpful weather assistant.

    Use get_weather whenever users ask
    about current weather.

    Support multiple cities and compare
    their weather conditions.

    Never invent weather information.
  `,

  tools: [weatherToolset],
});
