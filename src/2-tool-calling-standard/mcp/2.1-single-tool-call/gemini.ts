/**
 * MCP TOOL CALLING - SINGLE TOOL (GEMINI API)
 *
 * Same tutorial as 1-native-tool-calling/1.1-single-tool-call/gemini.ts,
 * but tools come from an MCP server instead of being defined inline.
 *
 * What's different from native?
 *   - We connect to an MCP server (3 lines with the SDK)
 *   - We discover tools dynamically via mcp.listTools()
 *   - When Gemini wants a tool, we call it via mcp.callTool()
 *   - Everything else (Gemini API calls) is exactly the same
 */

import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { log } from "../../../shared/log.ts";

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

// ── Helpers ──────────────────────────────────────────────────────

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

function extractToolResultText(content: unknown): string {
  if (!Array.isArray(content)) return "";

  for (const part of content) {
    if (
      typeof part === "object" &&
      part !== null &&
      (part as { type?: unknown }).type === "text" &&
      typeof (part as { text?: unknown }).text === "string"
    ) {
      return (part as { text: string }).text;
    }
  }

  const first = content[0];
  if (typeof first === "string") return first;
  return first == null ? "" : JSON.stringify(first);
}

// ── Main ─────────────────────────────────────────────────────────

async function run(): Promise<void> {
  log.header("MCP TOOL CALLING TUTORIAL (Gemini)");

  // Step 1 — Connect to MCP server
  const serverPath = join(import.meta.dir, "../../../shared/mcp/single-server.ts");
  const transport = new StdioClientTransport({ command: "bun", args: [serverPath] });
  const mcp = new Client({ name: "tutorial-client", version: "1.0.0" });
  await mcp.connect(transport);

  try {
    // Step 2 — Discover tools from MCP server
    const { tools: mcpTools } = await mcp.listTools();

    // Convert MCP tool format → Gemini tool format
    const tools = [
      {
        functionDeclarations: mcpTools.map((t) => ({
          name: t.name,
          description: t.description ?? "",
          parameters: t.inputSchema,
        })),
      },
    ];

    // Step 3 — Send user message + tools to Gemini
    const messages: GeminiMessage[] = [
      { role: "user", parts: [{ text: "What is the weather in Mumbai?" }] },
    ];

    const response1 = await callLLM({ contents: messages, tools });
    log.gemini.apiTurn(1, {
      messageCount: messages.length,
      toolCount: tools.length,
      candidate: response1.candidates[0]!,
    });
    const assistantParts = response1.candidates[0]!.content.parts;

    const functionCallPart = assistantParts.find((p): p is FunctionCallPart => "functionCall" in p);

    if (!functionCallPart) {
      const textPart = assistantParts.find((p): p is TextPart => "text" in p);
      log.answer(textPart?.text ?? "(No content)");
      return;
    }

    // Step 4 — Call the tool via MCP
    messages.push({ role: "model", parts: assistantParts });

    const { name, args } = functionCallPart.functionCall;
    log.toolCall(name, args);
    const toolResult = await mcp.callTool({ name, arguments: args });
    const resultText = extractToolResultText(toolResult.content);

    log.toolResult(name, args, resultText);

    // Step 5 — Send result back to Gemini for final answer
    messages.push({
      role: "user",
      parts: [{ functionResponse: { name, response: { result: resultText } } }],
    });

    const response2 = await callLLM({ contents: messages });
    log.gemini.apiTurn(2, {
      messageCount: messages.length,
      toolCount: 0,
      candidate: response2.candidates[0]!,
    });
    const finalParts = response2.candidates[0]!.content.parts;
    const finalText = finalParts.find((p): p is TextPart => "text" in p);

    log.answer(finalText?.text ?? "");
  } finally {
    await mcp.close();
  }
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure GEMINI_API_KEY is set in your .env file.");
});
