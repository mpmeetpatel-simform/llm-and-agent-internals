/**
 * AI SDK - MULTIPLE TOOLS (Anthropic)
 *
 * Same flow as 1-native-tool-calling/1.2-multiple-tool-calls/anthropic.ts,
 * but AI SDK handles the full loop for you.
 *
 * SCENARIO: User asks "What is the current weather?" without specifying a city.
 * Claude must first call getLocation(), then getWeather(city).
 *
 * What AI SDK does behind the scenes:
 *   1. Sends prompt + both tool schemas to Claude
 *   2. Claude returns tool_use block → SDK validates, runs execute(), sends tool_result
 *   3. Claude returns another tool_use → SDK validates, runs execute(), sends tool_result
 *   4. Claude produces final text answer
 *   5. All round-trips exposed via result.steps
 */

import { anthropic } from "@ai-sdk/anthropic";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";
import { getLocationFromIp, getWeatherForCity } from "../../../shared/public-weather-api.ts";
import { log } from "../../../shared/log.ts";

async function run(): Promise<void> {
  log.header("AI SDK MULTI-TOOL TUTORIAL (Anthropic)");

  // Step 1 — Call generateText with multiple tools
  const result = await generateText({
    model: anthropic("claude-sonnet-4-20250514"),
    prompt: "What is the current weather?",
    tools: {
      getLocation: tool({
        description: "Get the user's current location",
        inputSchema: z.object({}),
        execute: async () => getLocationFromIp(),
      }),
      getWeather: tool({
        description: "Get current weather for a city",
        inputSchema: z.object({ city: z.string().describe("City name") }),
        execute: async ({ city }) => getWeatherForCity(city),
      }),
    },
    stopWhen: stepCountIs(6),
  });

  // Step 2 — Results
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
