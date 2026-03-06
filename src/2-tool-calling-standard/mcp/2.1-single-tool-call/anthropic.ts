/**
 * MCP TOOL CALLING - SINGLE TOOL (ANTHROPIC API)
 *
 * Same tutorial as 1-native-tool-calling/1.1-single-tool-call/anthropic.ts,
 * but tools come from an MCP server instead of being defined inline.
 *
 * What's different from native?
 *   - We connect to an MCP server (3 lines with the SDK)
 *   - We discover tools dynamically via mcp.listTools()
 *   - When Claude wants a tool, we call it via mcp.callTool()
 *   - Everything else (Claude API calls) is exactly the same
 */

import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { log } from "../../../shared/log.ts";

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

// ── Helpers ──────────────────────────────────────────────────────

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
  log.header("MCP TOOL CALLING TUTORIAL (Anthropic)");

  // Step 1 — Connect to MCP server
  const serverPath = join(import.meta.dir, "../../../shared/mcp/single-server.ts");
  const transport = new StdioClientTransport({ command: "bun", args: [serverPath] });
  const mcp = new Client({ name: "tutorial-client", version: "1.0.0" });
  await mcp.connect(transport);

  try {
    // Step 2 — Discover tools from MCP server
    const { tools: mcpTools } = await mcp.listTools();

    // Convert MCP tool format → Anthropic tool format
    const tools = mcpTools.map((t) => ({
      name: t.name,
      description: t.description ?? "",
      input_schema: t.inputSchema,
    }));

    // Step 3 — Send user message + tools to Claude
    const messages: Message[] = [{ role: "user", content: "What is the weather in Mumbai?" }];

    const payload1 = {
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages,
      tools,
    };
    const response1 = await callLLM(payload1);
    log.anthropic.apiTurn(1, {
      payload: payload1,
      response: response1,
    });

    const toolUseBlock = response1.content.find(
      (block): block is ToolUseBlock => block.type === "tool_use",
    );

    if (!toolUseBlock) {
      const textBlock = response1.content.find((b): b is TextBlock => b.type === "text");
      log.answer(textBlock?.text ?? "(No content)");
      return;
    }

    // Step 4 — Call the tool via MCP
    messages.push({ role: "assistant", content: response1.content });

    log.toolCall(toolUseBlock.name, toolUseBlock.input, {
      id: toolUseBlock.id,
      inputKey: "input",
    });

    const toolResult = await mcp.callTool({
      name: toolUseBlock.name,
      arguments: toolUseBlock.input,
    });
    const resultText = extractToolResultText(toolResult.content);

    log.toolResult(toolUseBlock.name, toolUseBlock.input, resultText);

    // Step 5 — Send result back to Claude for final answer
    messages.push({
      role: "user",
      content: [{ type: "tool_result", tool_use_id: toolUseBlock.id, content: resultText }],
    });

    const payload2 = {
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages,
    };
    const response2 = await callLLM(payload2);
    log.anthropic.apiTurn(2, {
      payload: payload2,
      response: response2,
    });

    const finalText = response2.content.find((b): b is TextBlock => b.type === "text");
    log.answer(finalText?.text ?? "");
  } finally {
    await mcp.close();
  }
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure ANTHROPIC_API_KEY is set in your .env file.");
});
