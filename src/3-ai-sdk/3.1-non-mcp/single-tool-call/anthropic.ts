/**
 * AI SDK - SINGLE TOOL (Anthropic)
 *
 * Same flow as 1-native-tool-calling/1.1-single-tool-call/anthropic.ts,
 * but AI SDK handles the full loop for you.
 *
 * What AI SDK does behind the scenes:
 *   1. Converts your zod schema → Anthropic's tool_use format
 *   2. Sends user prompt + tools to Claude
 *   3. When Claude requests a tool → validates args, runs execute()
 *   4. Sends tool_result back so Claude composes a final answer
 *   5. All of this is exposed via result.steps
 */

import { anthropic } from "@ai-sdk/anthropic";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";
import { getWeatherForCity } from "../../../shared/public-weather-api.ts";
import { log } from "../../../shared/log.ts";

async function run(): Promise<void> {
  log.header("AI SDK TOOL CALLING TUTORIAL (Anthropic)");

  // Step 1 — Define tool
  const weatherTool = tool({
    description: "Get current weather for a city",
    inputSchema: z.object({ city: z.string().describe("City name") }),
    execute: async ({ city }) => getWeatherForCity(city),
  });

  // Step 2 — Call generateText (AI SDK runs the full loop internally)
  const result = await generateText({
    model: anthropic("claude-sonnet-4-20250514"),
    prompt: "What is the weather in Mumbai?",
    tools: { getWeather: weatherTool },
    stopWhen: stepCountIs(5),
  });

  // Step 3 — Results
  log.aiSdkSteps(result.steps);
  log.answer(result.text);

  const totalToolCalls = result.steps.reduce((acc, s) => acc + s.toolCalls.length, 0);
  log.summary([
    ["Total internal API calls", result.steps.length],
    ["Total tool calls", totalToolCalls],
  ]);
}

run().catch((error: Error) => {
  log.error(error.message, "Make sure ANTHROPIC_API_KEY is set in your .env file.");
});
