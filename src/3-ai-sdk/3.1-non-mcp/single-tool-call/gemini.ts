/**
 * AI SDK - SINGLE TOOL (Gemini)
 *
 * Same flow as 1-native-tool-calling/1.1-single-tool-call/gemini.ts,
 * but AI SDK handles the full loop for you.
 *
 * What AI SDK does behind the scenes:
 *   1. Converts your zod schema → Gemini's functionDeclarations format
 *   2. Sends user prompt + tools to Gemini
 *   3. When Gemini requests a tool → validates args, runs execute()
 *   4. Sends functionResponse back so Gemini composes a final answer
 *   5. All of this is exposed via result.steps
 */

import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";
import { getWeatherForCity } from "../../../shared/public-weather-api.ts";
import { log } from "../../../shared/log.ts";

const google = createGoogleGenerativeAI({
  apiKey: Bun.env.GEMINI_API_KEY ?? Bun.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

async function run(): Promise<void> {
  log.header("AI SDK TOOL CALLING TUTORIAL (Gemini)");

  // Step 1 — Define tool
  const weatherTool = tool({
    description: "Get current weather for a city",
    inputSchema: z.object({ city: z.string().describe("City name") }),
    execute: async ({ city }) => getWeatherForCity(city),
  });

  // Step 2 — Call generateText (AI SDK runs the full loop internally)
  const result = await generateText({
    model: google("gemini-2.5-flash"),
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
  log.error(
    error.message,
    "Make sure GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY) is set in your .env file.",
  );
});
