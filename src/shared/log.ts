/**
 * TUTORIAL LOGGING
 *
 * Single import for all tutorial logging needs:
 *
 *   import { log } from "../../shared/log.ts";
 *
 * Quick reference:
 *
 *   log.header("Title")                    → Big title box
 *   log.answer("text")                     → Final answer box
 *   log.summary([["k", "v"]])              → Stats table
 *   log.error("msg", "hint")              → Error with optional env hint
 *
 *   log.toolCall("fn", args, id?)          → Show tool request from the model
 *   log.toolResult("fn", args, result)     → Show tool execution result
 *
 *   log.openai.messages(title, msgs)       → Show OpenAI message array
 *   log.openai.apiTurn(1, { ... })         → Show OpenAI API call details
 *   log.anthropic.messages(title, msgs)    → Show Anthropic messages
 *   log.anthropic.apiTurn(1, { ... })      → Show Anthropic API call details
 *   log.gemini.messages(title, msgs)       → Show Gemini messages
 *   log.gemini.apiTurn(1, { ... })         → Show Gemini API call details
 *   log.aiSdkSteps(steps)                  → Show AI SDK internal steps
 */

import * as printer from "./log-printer.ts";

export const log = {
  // ── Structure ─────────────────────────────────────────────────
  header: (title: string) => printer.header(title),

  // ── Feedback ──────────────────────────────────────────────────
  success: (text: string) => printer.success(text),
  bullet: (text: string) => printer.bullet(text),
  hint: (text: string) => printer.hint(text),
  error: (msg: string, envHint?: string) => printer.error(msg, envHint),

  // ── Data Display ──────────────────────────────────────────────
  divider: () => printer.divider(),
  diffLine: (line: string) => printer.diffLine(line),

  // ── Prompt (returns styled string, does not print) ────────────
  prompt: (text: string): string => printer.prompt(text),

  // ── Tools ─────────────────────────────────────────────────────
  toolCall: (name: string, args: unknown, idOrOpts?: string | { id?: string; inputKey?: string }) =>
    printer.toolCall(name, args, idOrOpts),

  toolResult: (name: string, args: unknown, result: string) =>
    printer.toolResult(name, args, result),

  // ── Completion ────────────────────────────────────────────────
  answer: (text: string) => printer.answer(text),
  summary: (stats: [string, string | number][]) => printer.summary(stats),

  // ── AI SDK ────────────────────────────────────────────────────
  aiSdkSteps: (steps: printer.AiSdkStep[], opts?: { hintText?: string }) =>
    printer.aiSdkSteps(steps, opts),

  // ── Provider-Specific (OpenAI / Anthropic / Gemini) ───────────
  openai: {
    messages: (title: string, msgs: printer.OpenAIMessage[]) => printer.openaiMessages(title, msgs),
    apiTurn: (n: number, opts: printer.OpenAIApiTurnOpts) => printer.openaiApiTurn(n, opts),
  },

  anthropic: {
    messages: (title: string, msgs: printer.AnthropicMessage[]) =>
      printer.anthropicMessages(title, msgs),
    apiTurn: (n: number, opts: printer.AnthropicApiTurnOpts) => printer.anthropicApiTurn(n, opts),
  },

  gemini: {
    messages: (title: string, msgs: printer.GeminiMessage[]) => printer.geminiMessages(title, msgs),
    apiTurn: (n: number, opts: printer.GeminiApiTurnOpts) => printer.geminiApiTurn(n, opts),
  },
};
