/**
 * MCP TOOL CALLING - SINGLE TOOL (OPENAI-COMPATIBLE API)
 *
 * Same tutorial as 1-native-tool-calling/1.1-single-tool-call/openai.ts,
 * but tools come from an MCP server instead of being defined inline.
 *
 * What's different from native?
 *   - We connect to an MCP server (3 lines with the SDK)
 *   - We discover tools dynamically via mcp.listTools()
 *   - When the LLM wants a tool, we call it via mcp.callTool()
 *   - Everything else (LLM API calls) is exactly the same
 */

import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { log } from "../../../shared/log.ts";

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

// ── Helpers ──────────────────────────────────────────────────────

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
  log.header("MCP TOOL CALLING TUTORIAL (OpenAI-compatible)");

  // Step 1 — Connect to MCP server
  const serverPath = join(import.meta.dir, "../../../shared/mcp/single-server.ts");
  const transport = new StdioClientTransport({ command: "bun", args: [serverPath] });
  const mcp = new Client({ name: "tutorial-client", version: "1.0.0" });
  await mcp.connect(transport);

  try {
    // Step 2 — Discover tools from MCP server
    const { tools: mcpTools } = await mcp.listTools();

    // Convert MCP tool format → OpenAI tool format
    const tools = mcpTools.map((t) => ({
      type: "function" as const,
      function: { name: t.name, description: t.description ?? "", parameters: t.inputSchema },
    }));

    // Step 3 — Send user message + tools to LLM
    const messages: Message[] = [{ role: "user", content: "What is the weather in Mumbai?" }];

    const response1 = await callLLM({
      model: MODEL,
      messages,
      tools,
      tool_choice: "auto",
      stream: false,
      max_tokens: 512,
    });

    const assistantMsg = response1.choices[0]!.message;
    log.openai.apiTurn(1, {
      messageCount: messages.length,
      toolCount: tools.length,
      message: assistantMsg,
    });

    if (!assistantMsg.tool_calls?.length) {
      log.answer(assistantMsg.content ?? "(No content)");
      return;
    }

    // Step 4 — Call the tool via MCP
    messages.push(assistantMsg);

    const toolCall = assistantMsg.tool_calls![0]!;
    const toolArgs = JSON.parse(toolCall.function.arguments) as Record<string, unknown>;

    log.toolCall(toolCall.function.name, toolArgs, toolCall.id);

    const toolResult = await mcp.callTool({ name: toolCall.function.name, arguments: toolArgs });
    const resultText = extractToolResultText(toolResult.content);

    log.toolResult(toolCall.function.name, toolArgs, resultText);

    // Step 5 — Send result back to LLM for final answer
    messages.push({ role: "tool", tool_call_id: toolCall.id, content: resultText });

    const response2 = await callLLM({
      model: MODEL,
      messages,
      stream: false,
      max_tokens: 256,
    });
    log.openai.apiTurn(2, {
      messageCount: messages.length,
      toolCount: 0,
      message: response2.choices[0]!.message,
    });

    log.answer(response2.choices[0]!.message.content ?? "");
  } finally {
    await mcp.close();
  }
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure OPENAI_API_KEY is set in your .env file.");
});
