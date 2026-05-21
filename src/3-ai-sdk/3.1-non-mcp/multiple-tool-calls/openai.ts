/**
 * AI SDK - MULTIPLE TOOLS (OpenAI-compatible via NVIDIA endpoint)
 *
 * Same flow as 1-native-tool-calling/1.2-multiple-tool-calls/openai.ts,
 * but AI SDK handles the full loop for you.
 *
 * SCENARIO: User asks "What is the current weather?" without specifying a city.
 * The model must first call getLocation(), then getWeather(city).
 *
 * What AI SDK does behind the scenes:
 *   1. Sends prompt + both tool schemas to the model
 *   2. Model requests getLocation → SDK validates, runs execute(), sends result back
 *   3. Model requests getWeather → SDK validates, runs execute(), sends result back
 *   4. Model produces final answer
 *   5. All round-trips exposed via result.steps
 */

import { generateText, stepCountIs, tool } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { z } from "zod";
import { getLocationFromIp, getWeatherForCity } from "../../../shared/public-weather-api.ts";
import { log } from "../../../shared/log.ts";

const provider = createOpenAICompatible({
  name: "nvidia",
  apiKey: Bun.env.OPENAI_API_KEY,
  baseURL: Bun.env.OPENAI_API_URL!,
});
const MODEL = Bun.env.OPENAI_MODEL ?? "qwen3.6-35b-a3b";

async function run(): Promise<void> {
  log.header("AI SDK MULTI-TOOL TUTORIAL (OpenAI-compatible)");

  // Step 1 — Call generateText with multiple tools
  const result = await generateText({
    model: provider.chatModel(MODEL),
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
  log.error(error.message, "Make sure OPENAI_API_KEY is set in your .env file.");
});
