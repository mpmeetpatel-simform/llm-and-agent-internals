/**
 * LLM MULTI-TOOL CALLING (ANTHROPIC API)
 *
 * Demonstrates compositional / sequential tool calling with Claude:
 *   The user asks "What is the current weather?" without specifying a city.
 *   Claude must first call getLocation(), then getWeather(city).
 *   A while-loop keeps calling Claude until it stops requesting tools.
 */

import { getLocationFromIp, getWeatherForCity } from "../../shared/public-weather-api.ts";
import { log } from "../../shared/log.ts";

const API_URL = "https://api.anthropic.com/v1/messages";
const API_KEY = Bun.env.ANTHROPIC_API_KEY;

// ── Types ────────────────────────────────────────────────────────

interface TextBlock {
  type: "text";
  text: string;
}

interface ToolUseBlock {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
}

interface ToolResultBlock {
  type: "tool_result";
  tool_use_id: string;
  content: string;
}

type ContentBlock = TextBlock | ToolUseBlock | ToolResultBlock;

interface Message {
  role: "user" | "assistant";
  content: string | ContentBlock[];
}

interface AnthropicResponse {
  role: string;
  content: ContentBlock[];
  stop_reason: string;
}

interface ToolDef {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

async function callLLM(payload: Record<string, unknown>): Promise<AnthropicResponse> {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "x-api-key": API_KEY!,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`API Error: ${res.status} - ${error}`);
  }
  return (await res.json()) as AnthropicResponse;
}

// ── Tools ────────────────────────────────────────────────────────

async function getLocation(): Promise<string> {
  const result = await getLocationFromIp();
  log.toolResult("getLocation", {}, result);
  return result;
}

async function getWeather({ city }: { city: string }): Promise<string> {
  const result = await getWeatherForCity(city);
  log.toolResult("getWeather", { city }, result);
  return result;
}

const TOOL_MAP: Record<string, (input: Record<string, unknown>) => Promise<string>> = {
  getLocation: async () => getLocation(),
  getWeather: async (input) => getWeather(input as unknown as { city: string }),
};

const TOOLS: ToolDef[] = [
  {
    name: "getLocation",
    description: "Get the user's current location",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "getWeather",
    description: "Get current weather for a city",
    input_schema: {
      type: "object",
      properties: { city: { type: "string", description: "City name" } },
      required: ["city"],
    },
  },
];

// ── Main ─────────────────────────────────────────────────────────

async function run(): Promise<void> {
  log.header("MULTI-TOOL CALLING TUTORIAL (Anthropic)");

  const messages: Message[] = [{ role: "user", content: "What is the current weather?" }];
  log.anthropic.messages("Messages - Initial", messages);

  let callCount = 0;
  let lastResponse: AnthropicResponse | undefined;

  while (true) {
    callCount++;

    const payload = {
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages,
      tools: TOOLS,
    };

    lastResponse = await callLLM(payload);
    log.anthropic.apiTurn(callCount, {
      payload,
      response: lastResponse,
    });

    const toolUseBlocks = lastResponse.content.filter(
      (block): block is ToolUseBlock => block.type === "tool_use",
    );

    messages.push({ role: "assistant", content: lastResponse.content });

    if (toolUseBlocks.length === 0) break;

    const toolResults: ToolResultBlock[] = [];

    for (const toolUseBlock of toolUseBlocks) {
      log.toolCall(toolUseBlock.name, toolUseBlock.input, {
        id: toolUseBlock.id,
        inputKey: "input",
      });

      const handler = TOOL_MAP[toolUseBlock.name];
      if (!handler) throw new Error(`Unknown tool: ${toolUseBlock.name}`);

      const toolResult = await handler(toolUseBlock.input);
      toolResults.push({
        type: "tool_result",
        tool_use_id: toolUseBlock.id,
        content: toolResult,
      });
    }

    messages.push({ role: "user", content: toolResults });

    log.anthropic.messages(`Messages - After Turn ${callCount}`, messages);
  }

  const finalText = lastResponse?.content.find(
    (block): block is TextBlock => block.type === "text",
  );
  log.answer(finalText?.text ?? "");
  log.summary([["Total API calls", callCount]]);
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure ANTHROPIC_API_KEY is set in your .env file.");
});
