/**
 * LLM MULTI-TOOL CALLING (OPENAI-COMPATIBLE API)
 *
 * Demonstrates compositional / sequential tool calling:
 *   The user asks "What is the current weather?" without specifying a city.
 *   The LLM must first call getLocation(), then getWeather(city).
 *   A while-loop keeps calling the LLM until it stops requesting tools.
 */

import { getLocationFromIp, getWeatherForCity } from "../../shared/public-weather-api.ts";
import { log } from "../../shared/log.ts";

const API_URL = Bun.env.OPENAI_API_URL
const API_KEY = Bun.env.OPENAI_API_KEY;
const MODEL = Bun.env.OPENAI_MODEL ?? "qwen3.6-35b-a3b";

// ── Types ────────────────────────────────────────────────────────

interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

interface ChatResponse {
  choices: { message: Message }[];
}

interface ToolDef {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

async function callLLM(payload: Record<string, unknown>): Promise<ChatResponse> {
  const res = await fetch(API_URL!, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(`API Error: ${res.status}`);
  return (await res.json()) as ChatResponse;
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

const TOOL_MAP: Record<string, (args: Record<string, unknown>) => Promise<string>> = {
  getLocation: async () => getLocation(),
  getWeather: async (args) => getWeather(args as unknown as { city: string }),
};

const TOOLS: ToolDef[] = [
  {
    type: "function",
    function: {
      name: "getLocation",
      description: "Get the user's current location",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
  {
    type: "function",
    function: {
      name: "getWeather",
      description: "Get current weather for a city",
      parameters: {
        type: "object",
        properties: { city: { type: "string", description: "City name" } },
        required: ["city"],
      },
    },
  },
];

// ── Main ─────────────────────────────────────────────────────────

async function run(): Promise<void> {
  log.header("MULTI-TOOL CALLING TUTORIAL (OpenAI-compatible)");

  const messages: Message[] = [{ role: "user", content: "What is the current weather?" }];
  log.openai.messages("Messages - Initial", messages);

  let callCount = 0;
  let assistantMsg: Message | undefined;

  while (true) {
    callCount++;

    const response = await callLLM({
      model: MODEL,
      messages,
      tools: TOOLS,
      tool_choice: "auto",
      stream: false,
      max_tokens: 512,
    });

    assistantMsg = response.choices[0]!.message;
    log.openai.apiTurn(callCount, {
      messageCount: messages.length,
      toolCount: TOOLS.length,
      message: assistantMsg,
    });

    messages.push(assistantMsg);

    const toolCalls = assistantMsg.tool_calls ?? [];
    if (toolCalls.length === 0) break;

    for (const toolCall of toolCalls) {
      const toolArgs = JSON.parse(toolCall.function.arguments) as Record<string, unknown>;
      const handler = TOOL_MAP[toolCall.function.name];

      if (!handler) throw new Error(`Unknown tool: ${toolCall.function.name}`);

      const toolResult = await handler(toolArgs);

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: toolResult,
      });
    }

    log.openai.messages(`Messages - After Turn ${callCount}`, messages);
  }

  log.answer(assistantMsg?.content ?? "");
  log.summary([["Total API calls", callCount]]);
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure OPENAI_API_KEY is set in your .env file.");
});
