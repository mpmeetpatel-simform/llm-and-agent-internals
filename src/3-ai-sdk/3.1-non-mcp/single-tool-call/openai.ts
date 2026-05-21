/**
 * AI SDK - SINGLE TOOL (OpenAI-compatible via NVIDIA endpoint)
 *
 * Same flow as 1-native-tool-calling/1.1-single-tool-call/openai.ts,
 * but AI SDK handles the full loop for you.
 *
 * What AI SDK does behind the scenes:
 *   1. Converts your zod schema → provider tool format
 *   2. Sends user prompt + tools to the model
 *   3. When model requests a tool → validates args, runs execute()
 *   4. Sends tool result back to model for final answer
 *   5. All of this is exposed via result.steps
 */

import { generateText, stepCountIs, tool } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { z } from "zod";
import { getWeatherForCity } from "../../../shared/public-weather-api.ts";
import { log } from "../../../shared/log.ts";

const provider = createOpenAICompatible({
  name: "nvidia",
  apiKey: Bun.env.OPENAI_API_KEY,
  baseURL: Bun.env.OPENAI_API_URL!,
});
const MODEL = Bun.env.OPENAI_MODEL ?? "qwen3.6-35b-a3b";

async function run(): Promise<void> {
  log.header("AI SDK TOOL CALLING TUTORIAL (OpenAI-compatible)");

  // Step 1 — Define tool
  const weatherTool = tool({
    description: "Get current weather for a city",
    inputSchema: z.object({ city: z.string().describe("City name") }),
    execute: async ({ city }) => getWeatherForCity(city),
  });

  // Step 2 — Call generateText (AI SDK runs the full loop internally)
  const result = await generateText({
    model: provider.chatModel(MODEL),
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
  log.error(error.message, "Make sure OPENAI_API_KEY is set in your .env file.");
});
