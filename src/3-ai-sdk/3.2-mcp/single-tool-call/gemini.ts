/**
 * AI SDK MCP - SINGLE TOOL (Gemini)
 *
 * Same tutorial as 2-tool-calling-standard/mcp/2.1-single-tool-call/gemini.ts,
 * but AI SDK handles MCP client + tool loop for you.
 *
 * What's different from native MCP tutorials?
 *   - createMCPClient() replaces manual Client + StdioClientTransport
 *   - mcpClient.tools() auto-wraps MCP schemas into AI SDK tool adapters
 *   - generateText() handles functionCall → MCP callTool → functionResponse
 *   - You don't write any of the loop or message management
 */

import { join } from "node:path";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, stepCountIs } from "ai";
import { createMCPClient } from "@ai-sdk/mcp";
import { Experimental_StdioMCPTransport } from "@ai-sdk/mcp/mcp-stdio";
import { log } from "../../../shared/log.ts";

const google = createGoogleGenerativeAI({
  apiKey: Bun.env.GEMINI_API_KEY ?? Bun.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

async function run(): Promise<void> {
  log.header("AI SDK MCP TOOL CALLING TUTORIAL (Gemini)");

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
      model: google("gemini-2.5-flash"),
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
  log.error(
    error.message,
    "Make sure GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY) is set in your .env file.",
  );
});
