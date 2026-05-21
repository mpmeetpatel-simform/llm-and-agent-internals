/**
 * AI SDK MCP - MULTIPLE TOOLS (OpenAI-compatible via NVIDIA endpoint)
 *
 * Same tutorial as 2-tool-calling-standard/mcp/2.2-multiple-tool-calls/openai.ts,
 * but AI SDK handles MCP client + multi-turn loop for you.
 *
 * SCENARIO: User asks "What is the current weather?" without specifying a city.
 * The model must first call getLocation() via MCP, then getWeather(city) via MCP.
 *
 * What's different from native MCP tutorials?
 *   - createMCPClient() replaces manual Client + StdioClientTransport
 *   - mcpClient.tools() auto-wraps MCP schemas into AI SDK tool adapters
 *   - generateText() handles the full loop: model → MCP tool → model → MCP tool → model
 *   - You don't write any of the while-loop or message management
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
  log.header("AI SDK MCP MULTI-TOOL TUTORIAL (OpenAI-compatible)");

  // Step 1 — Connect to MCP server
  const serverPath = join(import.meta.dir, "../../../shared/mcp/multiple-server.ts");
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
      prompt: "What is the current weather?",
      tools,
      stopWhen: stepCountIs(6),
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
