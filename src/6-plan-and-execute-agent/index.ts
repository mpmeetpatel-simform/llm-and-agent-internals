/**
 * PLAN-AND-EXECUTE AGENT — Separate thinking from doing
 *
 * Implements the Plan-and-Execute architecture where:
 *   1. A PLANNER creates a high-level plan (no tools, just reasoning)
 *   2. An EXECUTOR carries out each step (with tools)
 *   3. On failure, control returns to the PLANNER for revision
 *
 * Architecture:
 *   Planner (no tools) → plan with numbered steps
 *   Executor (with tools) → executes step by step
 *   Planner (revision) → adjusts plan on failure
 *
 * Reference: Wang et al., "Plan-and-Solve Prompting" (ACL 2023)
 *
 * Usage:
 *   bun src/6-plan-and-execute-agent/index.ts
 *
 * Concepts demonstrated:
 *   - Plan-and-Execute architecture (Chapter 7, 21)
 *   - Separation of planning and execution
 *   - Dynamic plan revision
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

const PLANNER_PROMPT = `You are a planning agent. Given a coding task, create a numbered step-by-step plan.

Rules:
- Each step should be a single, concrete action
- Steps should be ordered by dependency
- Include verification steps (run tests, check output)
- Output ONLY the numbered plan, nothing else

Example:
1. Read src/auth.ts to understand current authentication logic
2. Add bcrypt import at the top of the file
3. Replace plain password storage with bcrypt.hash()
4. Update the login comparison to use bcrypt.compare()
5. Run tests to verify changes`;

const EXECUTOR_PROMPT = `You are an execution agent. You receive a plan and execute one step at a time.

Current step to execute: {step}

Use the available tools to complete this step. When done, respond with what you accomplished.`;

// See Chapter 21 for the full implementation pattern.
// The core loop:
//   1. Call planner with task → get plan
//   2. For each step in plan:
//      a. Call executor with step → get result
//      b. If failed → call planner with failure context → get revised plan
//   3. Report final result

console.log("Plan-and-Execute Agent - see Chapter 21 for implementation details.");
console.log("This skeleton demonstrates the architecture pattern.");
console.log("Key implementation steps:");
console.log("  1. Planner LLM call (no tools) → produces numbered plan");
console.log("  2. Executor loop (with tools) → executes each step");
console.log("  3. Replanning on failure → planner revises remaining steps");
