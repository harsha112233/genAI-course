
import "dotenv/config";

import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

// 1. Create MCP server
const server = new McpServer({
  name: "weather-mcp-server",
  version: "1.0.0",
});

// 2. Register weather tool
server.registerTool(
  "get_weather",
  {
    description:
      "Get current weather information for a city using OpenWeatherMap API",

    // 3. Define input schema
    inputSchema: z.object({
      city: z.string().min(1).describe("City name, e.g. Mumbai"),
    }),
  },

  // 4. Execute tool when AI calls it
  async ({ city }) => {
    try {
      const apiKey = process.env.OPENWEATHER_API_KEY;

      if (!apiKey) {
        throw new Error("OpenWeatherMap API key is missing");
      }

      // 5. Prepare API URL
      const url = new URL(
        "https://api.openweathermap.org/data/2.5/weather"
      );

      url.searchParams.set("q", `${city},IN`);
      url.searchParams.set("appid", apiKey);
      url.searchParams.set("units", "metric");

      // 6. Call external weather API
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `Weather API error: ${response.status} ${response.statusText}`
        );
      }

      const data = await response.json();

      // 7. Extract required information
      const weather = {
        city: data.name,
        country: data.sys.country,
        temperature: data.main.temp,
        feelsLike: data.main.feels_like,
        humidity: data.main.humidity,
        description: data.weather[0].description,
        windSpeed: data.wind.speed,
      };

      // 8. Return result to MCP client
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(weather, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: error.message,
          },
        ],
        isError: true,
      };
    }
  }
);

// 9. Start MCP server using STDIO
await serveStdio(() => server);

console.error("Weather MCP server running");
