/**
 * LLM TOOL CALLING - SINGLE TOOL (ANTHROPIC API)
 *
 * Demonstrates the full tool-calling flow with Claude:
 *   1. Send user message + tool definitions
 *   2. Claude returns a tool_use content block
 *   3. Execute the tool locally
 *   4. Send tool_result back so Claude composes a final answer
 */

import { getWeatherForCity } from "../../shared/public-weather-api.ts";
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

// ── Tool ─────────────────────────────────────────────────────────

async function getWeather({ city }: { city: string }): Promise<string> {
  const result = await getWeatherForCity(city);
  log.toolResult("getWeather", { city }, result);
  return result;
}

const TOOLS: ToolDef[] = [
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
  log.header("ANTHROPIC TOOL CALLING TUTORIAL");

  // Step 1 — User message
  const messages: Message[] = [{ role: "user", content: "What is the weather in Mumbai?" }];
  log.anthropic.messages("Messages - Initial", messages);

  // Step 2 — First API call (with tools)
  const payload1 = {
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages,
    tools: TOOLS,
  };

  const response1 = await callLLM(payload1);
  log.anthropic.apiTurn(1, { payload: payload1, response: response1 });

  const toolUseBlock = response1.content.find(
    (block): block is ToolUseBlock => block.type === "tool_use",
  );

  if (!toolUseBlock) {
    const textBlock = response1.content.find((block): block is TextBlock => block.type === "text");
    log.answer(textBlock?.text ?? "(No content)");
    return;
  }

  // Step 3 — Store assistant response
  messages.push({ role: "assistant", content: response1.content });
  log.anthropic.messages("Messages - After assistant tool request", messages);

  // Step 4 — Parse and execute tool
  log.toolCall(toolUseBlock.name, toolUseBlock.input, { id: toolUseBlock.id, inputKey: "input" });

  const toolResult = await getWeather(toolUseBlock.input as { city: string });

  // Step 5 — Feed tool result back
  messages.push({
    role: "user",
    content: [{ type: "tool_result", tool_use_id: toolUseBlock.id, content: toolResult }],
  });
  log.anthropic.messages("Messages - After tool result", messages);

  // Step 6 — Second API call (final answer)
  const payload2 = {
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages,
  };

  const response2 = await callLLM(payload2);
  log.anthropic.apiTurn(2, { payload: payload2, response: response2 });

  const finalText = response2.content.find((block): block is TextBlock => block.type === "text");
  log.answer(finalText?.text ?? "");
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure ANTHROPIC_API_KEY is set in your .env file.");
});
