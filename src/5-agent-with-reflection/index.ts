/**
 * AGENT WITH REFLECTION — Self-critique and retry
 *
 * Extends the mini coding agent (src/4) with a Reflexion-style
 * self-critique step. When the agent fails (tests fail, edit errors),
 * it writes a verbal reflection on what went wrong, stores it in
 * memory, and retries with that reflection as context.
 *
 * Architecture:
 *   Attempt 1: act normally (same as mini agent)
 *   On failure: self-reflect ("what went wrong and why?")
 *   Attempt 2: act with reflection in context
 *   Repeat up to MAX_RETRIES
 *
 * Reference: Shinn et al., "Reflexion" (NeurIPS 2023)
 *
 * Usage:
 *   bun src/5-agent-with-reflection/index.ts
 *
 * Concepts demonstrated:
 *   - Reflexion architecture (Chapter 7, 21)
 *   - Self-critique prompting
 *   - Memory across attempts
 */

import { generateText, tool, type ModelMessage } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { z } from "zod";

const provider = createOpenAICompatible({
  name: "provider",
  apiKey: Bun.env.OPENAI_API_KEY,
  baseURL: Bun.env.OPENAI_API_URL!,
});

const MODEL = Bun.env.OPENAI_MODEL ?? "qwen3.6-35b-a3b";
const MAX_TURNS = 50;
const MAX_RETRIES = 3;

const SYSTEM_PROMPT = `You are a coding agent with self-reflection capability.

Workflow:
1. List files to understand the project.
2. Read relevant files.
3. Make changes using editFile.
4. Verify changes by reading the file again.
5. When done, reply with a summary (no tool calls).

Rules:
- editFile needs EXACT text from the file.
- Always read a file before editing it.
- If you have reflections from previous attempts, read them carefully before acting.`;

const REFLECTION_PROMPT = `You just attempted a coding task and encountered issues.

Review what happened:
- What did you try?
- What went wrong?
- What should you do differently next time?

Write a concise reflection (2-3 sentences) that your future self can use to avoid the same mistake.`;

// Tools would be identical to src/4-mini-coding-agent but with
// an added "runTests" tool for verification.
// See Chapter 21 for the full implementation pattern.

console.log("Agent with Reflection - see Chapter 21 for implementation details.");
console.log("This skeleton demonstrates the architecture pattern.");
console.log("Extend src/4-mini-coding-agent/index.ts with:");
console.log("  1. A reflection step after failures");
console.log("  2. Reflection memory that persists across retries");
console.log("  3. A retry loop wrapping the agent loop");
