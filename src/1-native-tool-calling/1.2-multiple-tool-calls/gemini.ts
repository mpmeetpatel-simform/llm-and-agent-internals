/**
 * LLM MULTI-TOOL CALLING (GEMINI API)
 *
 * Demonstrates compositional / sequential tool calling with Gemini:
 *   The user asks "What is the current weather?" without specifying a city.
 *   Gemini must first call getLocation(), then getWeather(city).
 *   A while-loop keeps calling Gemini until it stops requesting tools.
 */

import { getLocationFromIp, getWeatherForCity } from "../../shared/public-weather-api.ts";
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

const TOOLS: GeminiToolDecl[] = [
  {
    functionDeclarations: [
      {
        name: "getLocation",
        description: "Get the user's current location",
        parameters: { type: "object", properties: {}, required: [] },
      },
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
  log.header("MULTI-TOOL CALLING TUTORIAL (Gemini)");

  const messages: GeminiMessage[] = [
    { role: "user", parts: [{ text: "What is the current weather?" }] },
  ];
  log.gemini.messages("Messages - Initial", messages);

  let callCount = 0;
  let lastContent: Part[] | undefined;

  while (true) {
    callCount++;

    const response = await callLLM({ contents: messages, tools: TOOLS });
    const candidate = response.candidates[0]!;
    lastContent = candidate.content.parts;
    log.gemini.apiTurn(callCount, {
      messageCount: messages.length,
      toolCount: TOOLS.length,
      candidate,
    });

    const functionCallParts = lastContent.filter((p): p is FunctionCallPart => "functionCall" in p);

    messages.push({ role: "model", parts: lastContent });

    if (functionCallParts.length === 0) break;

    const functionResponses: FunctionResponsePart[] = [];

    for (const functionCallPart of functionCallParts) {
      const { name, args } = functionCallPart.functionCall;
      log.toolCall(name, args);

      const handler = TOOL_MAP[name];
      if (!handler) throw new Error(`Unknown tool: ${name}`);

      const toolResult = await handler(args);
      functionResponses.push({ functionResponse: { name, response: { result: toolResult } } });
    }

    messages.push({ role: "user", parts: functionResponses });

    log.gemini.messages(`Messages - After Turn ${callCount}`, messages);
  }

  const finalText = lastContent?.find((p): p is TextPart => "text" in p);
  log.answer(finalText?.text ?? "");
  log.summary([["Total API calls", callCount]]);
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure GEMINI_API_KEY is set in your .env file.");
});
