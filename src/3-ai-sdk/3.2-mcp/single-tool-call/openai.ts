/**
 * AI SDK MCP - SINGLE TOOL (OpenAI-compatible via NVIDIA endpoint)
 *
 * Same tutorial as 2-tool-calling-standard/mcp/2.1-single-tool-call/openai.ts,
 * but AI SDK handles MCP client + tool loop for you.
 *
 * What's different from native MCP tutorials?
 *   - createMCPClient() replaces manual Client + StdioClientTransport
 *   - mcpClient.tools() auto-wraps MCP schemas into AI SDK tool adapters
 *   - generateText() handles tool request → MCP callTool → send result back
 *   - You don't write any of the loop or message management
 */

import { join } from "node:path";
import { generateText, stepCountIs } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createMCPClient } from "@ai-sdk/mcp";
import { Experimental_StdioMCPTransport } from "@ai-sdk/mcp/mcp-stdio";
import { log } from "../../../shared/log.ts";

const provider = createOpenAICompatible({
  name: "nvidia",
  apiKey: Bun.env.OPENAI_API_KEY,
  baseURL: Bun.env.OPENAI_API_URL!,
});
const MODEL = Bun.env.OPENAI_MODEL ?? "qwen3.6-35b-a3b";

async function run(): Promise<void> {
  log.header("AI SDK MCP TOOL CALLING TUTORIAL (OpenAI-compatible)");

  // Step 1 — Connect to MCP server
  const serverPath = join(import.meta.dir, "../../../shared/mcp/single-server.ts");
  const mcpClient = await createMCPClient({
    transport: new Experimental_StdioMCPTransport({
      command: "bun",
      args: [serverPath],
    }),
  });

  try {
    // Step 2 — Discover tools and call generateText
    const tools = await mcpClient.tools();

    const result = await generateText({
      model: provider.chatModel(MODEL),
      prompt: "What is the weather in Mumbai?",
      tools,
      stopWhen: stepCountIs(5),
    });

    // Step 3 — Results
    log.aiSdkSteps(result.steps);
    log.answer(result.text);

    const totalToolCalls = result.steps.reduce((acc, s) => acc + s.toolCalls.length, 0);
    log.summary([
      ["Total internal API calls", result.steps.length],
      ["Total MCP tool calls", totalToolCalls],
    ]);
  } finally {
    await mcpClient.close();
  }
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure OPENAI_API_KEY is set in your .env file.");
});
