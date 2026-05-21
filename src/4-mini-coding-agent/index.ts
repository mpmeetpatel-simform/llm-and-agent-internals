/**
 * MINI CODING AGENT — Interactive coding agent tutorial
 *
 * A small JS project (coding-test-folder/) has 4 bugs.
 * You type a task, the agent uses tools to work on it autonomously.
 *
 *   bun src/4-mini-coding-agent/index.ts     Run the agent
 *   bun src/4-mini-coding-agent/reset.ts     Reset to buggy state
 */

import { generateText, stepCountIs, tool, type ModelMessage } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { existsSync, mkdirSync, readdirSync, realpathSync, statSync, unlinkSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { z } from "zod";
import { log } from "../shared/log.ts";
import { PROJECT_DIR, PROJECT_FILES } from "./reset.ts";

const provider = createOpenAICompatible({
  name: "nvidia",
  apiKey: Bun.env.OPENAI_API_KEY,
  baseURL: Bun.env.OPENAI_API_URL!,
});

// ── Config ──────────────────────────────────────────────────────

const MODEL = Bun.env.OPENAI_MODEL ?? "qwen3.6-35b-a3b";
const MAX_CONTEXT = 131_072; // 128k tokens
const MAX_TURNS = 100;

const SYSTEM_PROMPT = `You are a coding agent. You can explore files, read source code, and edit files.

Workflow:
1. List files to see the project structure.
2. Read relevant source files to understand the code.
3. Perform the user's requested task using the available tools.
4. When done, reply with a short summary of what you did.

Rules:
- editFile needs the EXACT text from the file. Copy it precisely.
- Make one edit per editFile call.
- Always read a file before editing it.
- When done, respond with text only (no tool call).`;

// ── Helpers ──────────────────────────────────────────────────────

function clip(s: string, max = 80): string {
  const c = s.replace(/\s+/g, " ").trim();
  return c.length <= max ? c : c.slice(0, max) + "...";
}

/** Convert AI SDK ModelMessage[] to OpenAI-style messages for display logging. */
function toDisplayMessages(msgs: ModelMessage[]): {
  role: string;
  content: string | null;
  tool_calls?: { id: string; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
}[] {
  return msgs.map((msg) => {
    if (typeof msg.content === "string") {
      return { role: msg.role, content: clip(msg.content, 120) };
    }
    if (!Array.isArray(msg.content)) {
      return { role: msg.role, content: null };
    }
    const parts = msg.content as Record<string, unknown>[];
    if (msg.role === "assistant") {
      const text = parts
        .filter((p) => p.type === "text")
        .map((p) => String(p.text ?? ""))
        .join(" ");
      const calls = parts
        .filter((p) => p.type === "tool-call")
        .map((p) => ({
          id: String(p.toolCallId ?? ""),
          function: { name: String(p.toolName ?? ""), arguments: JSON.stringify(p.args ?? {}) },
        }));
      return {
        role: "assistant",
        content: text || null,
        ...(calls.length > 0 ? { tool_calls: calls } : {}),
      };
    }
    if (msg.role === "tool") {
      const first = parts[0];
      const result =
        first?.result != null
          ? clip(
              typeof first.result === "string" ? first.result : JSON.stringify(first.result),
              120,
            )
          : "";
      return { role: "tool", content: result, tool_call_id: String(first?.toolCallId ?? "") };
    }
    const text = parts.map((p) => String(p.text ?? `[${p.type}]`)).join(" ");
    return { role: msg.role, content: clip(text, 120) };
  });
}

/** Create project files if they don't exist yet. */
async function ensureProject(): Promise<boolean> {
  const requiredFiles = Object.keys(PROJECT_FILES).map((name) => join(PROJECT_DIR, name));
  if (requiredFiles.every((filePath) => existsSync(filePath))) return false;

  if (!existsSync(PROJECT_DIR)) mkdirSync(PROJECT_DIR, { recursive: true });

  for (const [name, content] of Object.entries(PROJECT_FILES)) {
    const filePath = join(PROJECT_DIR, name);
    if (!existsSync(filePath)) await Bun.write(filePath, content);
  }

  return true;
}

/** Ask the user for a task using Bun's built-in prompt (TTY-safe). */
function askTask(promptText: string): string {
  while (true) {
    const answer = prompt(promptText);
    if (answer == null) return ""; // cancelled / EOF
    const task = answer.trim();
    if (task) return task;
    log.hint("Task cannot be empty. Type your request and press Enter.");
  }
}

/** Show colored unified diff for one file. Returns true if changed. */
async function showDiff(name: string, original: string): Promise<boolean> {
  const filePath = join(PROJECT_DIR, name);
  if (!existsSync(filePath)) return false;
  if (original === (await Bun.file(filePath).text())) return false;

  const tmp = join(PROJECT_DIR, `.${name}.orig`);
  await Bun.write(tmp, original);
  try {
    const proc = Bun.spawn(["diff", "-u", "-L", `a/${name}`, "-L", `b/${name}`, tmp, filePath], {
      stdout: "pipe",
      stderr: "pipe",
    });
    const out = await new Response(proc.stdout).text();
    await proc.exited;
    for (const line of out.split("\n")) {
      log.diffLine(line);
    }
    return true;
  } catch {
    return true;
  } finally {
    try {
      unlinkSync(tmp);
    } catch {
      /* temp cleanup */
    }
  }
}

// ── Tools ────────────────────────────────────────────────────────
//
// Real filesystem tools, sandboxed to PROJECT_DIR.
// execute() is silent — the main loop handles all display.

function isInsideProject(candidatePath: string): boolean {
  const rel = relative(PROJECT_DIR, candidatePath);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function resolveAllowedPath(inputPath: string): string | null {
  if (!isAbsolute(inputPath)) return null;

  const normalizedPath = resolve(inputPath);
  if (!isInsideProject(normalizedPath)) return null;

  // Existing paths must still resolve inside the project after following symlinks.
  if (existsSync(normalizedPath)) {
    const realPath = realpathSync(normalizedPath);
    return isInsideProject(realPath) ? normalizedPath : null;
  }

  // For paths that don't exist yet, ensure their nearest existing parent is in-project.
  const parentPath = resolve(normalizedPath, "..");
  if (!existsSync(parentPath)) return null;

  const parentRealPath = realpathSync(parentPath);
  return isInsideProject(parentRealPath) ? normalizedPath : null;
}

const tools = {
  listFiles: tool({
    description: "List all files in a directory",
    inputSchema: z.object({
      dirPath: z.string().describe("Absolute path to the directory"),
    }),
    execute: async ({ dirPath }) => {
      const safeDirPath = resolveAllowedPath(dirPath);
      if (!safeDirPath) return `Error: access denied (use ${PROJECT_DIR})`;
      if (!existsSync(safeDirPath) || !statSync(safeDirPath).isDirectory()) {
        return "Error: not a directory";
      }

      return readdirSync(safeDirPath)
        .sort()
        .map((n) => {
          const safeEntryPath = resolveAllowedPath(join(safeDirPath, n));
          let isDir = false;
          if (safeEntryPath) {
            try {
              isDir = statSync(safeEntryPath).isDirectory();
            } catch {
              isDir = false;
            }
          }
          return `${isDir ? "[dir]" : "[file]"} ${n}`;
        })
        .join("\n");
    },
  }),

  readFile: tool({
    description: "Read a file's contents",
    inputSchema: z.object({
      filePath: z.string().describe("Absolute path to the file"),
    }),
    execute: async ({ filePath }) => {
      const safeFilePath = resolveAllowedPath(filePath);
      if (!safeFilePath) return `Error: access denied (use ${PROJECT_DIR})`;
      if (!existsSync(safeFilePath)) return "Error: file not found";
      return await Bun.file(safeFilePath).text();
    },
  }),

  editFile: tool({
    description: "Replace exact text in a file",
    inputSchema: z.object({
      filePath: z.string().describe("Absolute path to the file"),
      oldText: z.string().describe("Exact text to find"),
      newText: z.string().describe("Replacement text"),
    }),
    execute: async ({ filePath, oldText, newText }) => {
      const safeFilePath = resolveAllowedPath(filePath);
      if (!safeFilePath) return `Error: access denied (use ${PROJECT_DIR})`;
      if (!existsSync(safeFilePath)) return "Error: file not found";

      const content = await Bun.file(safeFilePath).text();
      if (!content.includes(oldText))
        return `Error: text not found in ${relative(PROJECT_DIR, safeFilePath)}`;

      await Bun.write(safeFilePath, content.replace(oldText, newText));
      return "File edited successfully.";
    },
  }),
};

// ── Main ─────────────────────────────────────────────────────────

async function run(): Promise<void> {
  log.header("MINI CODING AGENT (OpenAI-compatible)");

  // Step 1 — Ensure project exists
  await ensureProject();

  // Step 2 — Get user's task
  const userTask = askTask(`  ${log.prompt("Your task ▸ ")} `);
  if (!userTask) {
    log.error("No task provided. Run the script again.");
    return;
  }

  const messages: ModelMessage[] = [
    {
      role: "user",
      content: `Project at: ${PROJECT_DIR}\n\n${userTask}\n\nStart by listing files in: ${PROJECT_DIR}`,
    },
  ];

  // Step 3 — Agent loop
  let turn = 0;
  let finalText = "";
  let totalIn = 0;
  let totalOut = 0;
  const toolCount = Object.keys(tools).length;

  while (turn < MAX_TURNS) {
    turn++;

    // Show messages array state before API call
    log.openai.messages(`Messages - Turn ${turn}`, toDisplayMessages(messages));

    const result = await generateText({
      model: provider.chatModel(MODEL),
      system: SYSTEM_PROMPT,
      messages,
      tools,
      stopWhen: stepCountIs(1),
    });

    const inTok = result.usage?.inputTokens ?? 0;
    const outTok = result.usage?.outputTokens ?? 0;
    totalIn += inTok;
    totalOut += outTok;

    // Show API request/response (same format as Section 1/2 tutorials)
    const step = result.steps[0];
    const stepToolCalls = step?.toolCalls ?? [];

    log.openai.apiTurn(turn, {
      messageCount: messages.length,
      toolCount,
      message: {
        role: "assistant",
        content: result.text || null,
        ...(stepToolCalls.length > 0
          ? {
              tool_calls: stepToolCalls.map((tc, i) => ({
                id: `call_${turn}_${i}`,
                function: { name: tc.toolName, arguments: JSON.stringify(tc.input) },
              })),
            }
          : {}),
      },
    });

    // Show tool execution results
    if (step) {
      for (const tr of step.toolResults) {
        const out = typeof tr.output === "string" ? tr.output : JSON.stringify(tr.output);
        log.toolResult(tr.toolName, tr.input, clip(out, 120));
      }
    }

    messages.push(...result.response.messages);

    if (result.toolCalls.length > 0) continue;

    finalText = result.text;
    break;
  }

  if (turn >= MAX_TURNS && !finalText) {
    finalText = "(Hit turn limit without a final response.)";
  }

  // Step 4 — Show what changed (git-style diff)
  let changed = 0;
  for (const [name, orig] of Object.entries(PROJECT_FILES)) {
    if (await showDiff(name, orig)) changed++;
  }

  // Step 5 — Summary
  log.answer(finalText);

  const total = totalIn + totalOut;
  log.summary([
    ["Task", `"${clip(userTask, 50)}"`],
    ["Turns", turn],
    ["Files changed", changed],
    [
      "Tokens",
      total > 0
        ? `${total.toLocaleString()} (${((total / MAX_CONTEXT) * 100).toFixed(1)}% of context)`
        : "N/A",
    ],
  ]);
}

run().catch((e: Error) => log.error(e.message, "Is OPENAI_API_KEY set?"));
