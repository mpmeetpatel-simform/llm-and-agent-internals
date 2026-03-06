/**
 * LLM TOOL CALLING - SINGLE TOOL (GEMINI API)
 *
 * Demonstrates the full tool-calling flow with Gemini:
 *   1. Send user message + tool definitions
 *   2. Gemini returns a functionCall part
 *   3. Execute the tool locally
 *   4. Send functionResponse back so Gemini composes a final answer
 */

import { getWeatherForCity } from "../../shared/public-weather-api.ts";
import { log } from "../../shared/log.ts";

const API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent";
const API_KEY = Bun.env.GEMINI_API_KEY;

// ── Types ────────────────────────────────────────────────────────

interface FunctionCallPart {
  functionCall: { name: string; args: Record<string, unknown> };
}

interface FunctionResponsePart {
  functionResponse: { name: string; response: { result: string } };
}

interface TextPart {
  text: string;
}

type Part = TextPart | FunctionCallPart | FunctionResponsePart;

interface GeminiMessage {
  role: "user" | "model";
  parts: Part[];
}

interface GeminiResponse {
  candidates: {
    content: { parts: Part[] };
    finishReason: string;
  }[];
}

interface GeminiToolDecl {
  functionDeclarations: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  }[];
}

async function callLLM(payload: Record<string, unknown>): Promise<GeminiResponse> {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "x-goog-api-key": API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`API Error: ${res.status} - ${error}`);
  }
  return (await res.json()) as GeminiResponse;
}

// ── Tool ─────────────────────────────────────────────────────────

async function getWeather({ city }: { city: string }): Promise<string> {
  const result = await getWeatherForCity(city);
  log.toolResult("getWeather", { city }, result);
  return result;
}

const TOOLS: GeminiToolDecl[] = [
  {
    functionDeclarations: [
      {
        name: "getWeather",
        description: "Get current weather for a city",
        parameters: {
          type: "object",
          properties: { city: { type: "string", description: "City name" } },
          required: ["city"],
        },
      },
    ],
  },
];

// ── Main ─────────────────────────────────────────────────────────

async function run(): Promise<void> {
  log.header("GEMINI TOOL CALLING TUTORIAL");

  // Step 1 — User message
  const messages: GeminiMessage[] = [
    { role: "user", parts: [{ text: "What is the weather in Mumbai?" }] },
  ];
  log.gemini.messages("Messages - Initial", messages);

  // Step 2 — First API call (with tools)
  const response1 = await callLLM({ contents: messages, tools: TOOLS });
  const assistantContent = response1.candidates[0]!.content;

  log.gemini.apiTurn(1, {
    messageCount: messages.length,
    toolCount: TOOLS.length,
    candidate: response1.candidates[0]!,
  });

  const functionCallPart = assistantContent.parts.find(
    (p): p is FunctionCallPart => "functionCall" in p,
  );

  if (!functionCallPart) {
    const textPart = assistantContent.parts.find((p): p is TextPart => "text" in p);
    log.answer(textPart?.text ?? "(No content)");
    return;
  }

  // Step 3 — Store assistant response
  messages.push({ role: "model", parts: assistantContent.parts });
  log.gemini.messages("Messages - After assistant tool request", messages);

  // Step 4 — Parse and execute tool
  const { name, args } = functionCallPart.functionCall;
  log.toolCall(name, args);

  const toolResult = await getWeather(args as { city: string });

  // Step 5 — Feed tool result back
  messages.push({
    role: "user",
    parts: [{ functionResponse: { name, response: { result: toolResult } } }],
  });
  log.gemini.messages("Messages - After tool result", messages);

  // Step 6 — Second API call (final answer)
  const response2 = await callLLM({ contents: messages });
  const finalContent = response2.candidates[0]!.content;

  log.gemini.apiTurn(2, {
    messageCount: messages.length,
    toolCount: 0,
    candidate: response2.candidates[0]!,
  });

  const finalText = finalContent.parts.find((p): p is TextPart => "text" in p);
  log.answer(finalText?.text ?? "");
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure GEMINI_API_KEY is set in your .env file.");
});
