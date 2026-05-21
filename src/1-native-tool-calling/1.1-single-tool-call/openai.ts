/**
 * LLM TOOL CALLING - SINGLE TOOL (OPENAI-COMPATIBLE API)
 *
 * Demonstrates the full tool-calling flow:
 *   1. Send user message + tool definitions
 *   2. LLM returns a tool_call request
 *   3. Execute the tool locally
 *   4. Send the result back so the LLM can compose a final answer
 */

import { getWeatherForCity } from "../../shared/public-weather-api.ts";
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

// ── Tool ─────────────────────────────────────────────────────────

async function getWeather({ city }: { city: string }): Promise<string> {
  const result = await getWeatherForCity(city);
  log.toolResult("getWeather", { city }, result);
  return result;
}

const TOOLS: ToolDef[] = [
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
  log.header("LLM TOOL CALLING TUTORIAL (OpenAI-compatible)");

  // Step 1 — User message
  const messages: Message[] = [{ role: "user", content: "What is the weather in Mumbai?" }];
  log.openai.messages("Messages - Initial", messages);

  // Step 2 — First API call (with tools)
  const response1 = await callLLM({
    model: MODEL,
    messages,
    tools: TOOLS,
    tool_choice: "auto",
    stream: false,
    max_tokens: 512,
  });

  const assistantMsg = response1.choices[0]!.message;
  log.openai.apiTurn(1, {
    messageCount: messages.length,
    toolCount: TOOLS.length,
    message: assistantMsg,
  });

  if (!assistantMsg.tool_calls?.length) {
    log.answer(assistantMsg.content ?? "(No content)");
    return;
  }

  // Step 3 — Store assistant response
  messages.push(assistantMsg);
  log.openai.messages("Messages - After assistant tool request", messages);

  // Step 4 — Parse and execute tool
  const toolCall = assistantMsg.tool_calls![0]!;
  const toolArgs = JSON.parse(toolCall.function.arguments) as { city: string };
  log.toolCall(toolCall.function.name, toolArgs, toolCall.id);

  const toolResult = await getWeather(toolArgs);

  // Step 5 — Feed tool result back
  messages.push({
    role: "tool",
    tool_call_id: toolCall.id,
    content: toolResult,
  });
  log.openai.messages("Messages - After tool result", messages);

  // Step 6 — Second API call (final answer)
  const response2 = await callLLM({
    model: MODEL,
    messages,
    stream: false,
    max_tokens: 256,
  });

  const finalMsg = response2.choices[0]!.message;
  log.openai.apiTurn(2, {
    messageCount: messages.length,
    toolCount: 0,
    message: finalMsg,
  });

  log.answer(finalMsg.content ?? "");
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure OPENAI_API_KEY is set in your .env file.");
});
