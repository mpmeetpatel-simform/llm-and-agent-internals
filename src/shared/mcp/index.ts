import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getLocationFromIp, getWeatherForCity } from "../public-weather-api.ts";

export async function runGetWeather(city: string): Promise<string> {
  return getWeatherForCity(city);
}

export async function runGetLocation(): Promise<string> {
  return getLocationFromIp();
}

export function createSingleToolWeatherServer(): McpServer {
  const server = new McpServer({ name: "weather-server", version: "1.0.0" });
  server.registerTool(
    "getWeather",
    {
      description: "Get current weather for a city",
      inputSchema: { city: z.string().describe("City name") },
    },
    async ({ city }) => ({ content: [{ type: "text", text: await runGetWeather(city) }] }),
  );
  return server;
}

export function createMultiToolWeatherServer(): McpServer {
  const server = new McpServer({ name: "weather-location-server", version: "1.0.0" });
  server.registerTool(
    "getLocation",
    { description: "Get the user's current location" },
    async () => ({ content: [{ type: "text", text: await runGetLocation() }] }),
  );
  server.registerTool(
    "getWeather",
    {
      description: "Get current weather for a city",
      inputSchema: { city: z.string().describe("City name") },
    },
    async ({ city }) => ({ content: [{ type: "text", text: await runGetWeather(city) }] }),
  );
  return server;
}

export async function startMcpStdioServer(server: McpServer): Promise<void> {
  await server.connect(new StdioServerTransport());
}
