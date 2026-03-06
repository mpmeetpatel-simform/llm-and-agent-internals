/**
 * AI SDK - MULTIPLE TOOLS (Gemini)
 *
 * Same flow as 1-native-tool-calling/1.2-multiple-tool-calls/gemini.ts,
 * but AI SDK handles the full loop for you.
 *
 * SCENARIO: User asks "What is the current weather?" without specifying a city.
 * Gemini must first call getLocation(), then getWeather(city).
 *
 * What AI SDK does behind the scenes:
 *   1. Sends prompt + both functionDeclarations to Gemini
 *   2. Gemini returns functionCall → SDK validates, runs execute(), sends functionResponse
 *   3. Gemini returns another functionCall → SDK validates, runs execute(), sends functionResponse
 *   4. Gemini produces final text answer
 *   5. All round-trips exposed via result.steps
 */

import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";
import { getLocationFromIp, getWeatherForCity } from "../../../shared/public-weather-api.ts";
import { log } from "../../../shared/log.ts";

const google = createGoogleGenerativeAI({
  apiKey: Bun.env.GEMINI_API_KEY ?? Bun.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

async function run(): Promise<void> {
  log.header("AI SDK MULTI-TOOL TUTORIAL (Gemini)");

  // Step 1 — Call generateText with multiple tools
  const result = await generateText({
    model: google("gemini-2.5-flash"),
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
  log.error(
    error.message,
    "Make sure GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY) is set in your .env file.",
  );
});
