# Chapter 17: Building Your First Agent from Scratch

[<< Previous: The Complete Toolkit](16-the-complete-toolkit.md) | [Next: System Prompt Engineering >>](18-system-prompt-engineering.md)

---

## From Consumer to Builder

Everything in Chapters 1-16 taught you to *use* coding agents. This chapter crosses the threshold: you will *build* one. Not with a framework, not with an abstraction library — from a blank file, using only an LLM API and standard library functions.

The code lives in `src/4-mini-coding-agent/index.ts`. It's roughly 250 lines of TypeScript. By the end of this chapter, you'll understand every line — and more importantly, every *decision* behind every line.

```
  What You'll Build
  ═════════════════

  ┌──────────────────────────────────────────────────┐
  │  A coding agent that:                             │
  │                                                   │
  │  • Takes a task from the user                     │
  │  • Explores a project's file structure            │
  │  • Reads source files to understand the code      │
  │  • Edits files to fix bugs or add features        │
  │  • Loops autonomously until the task is done      │
  │  • Shows a diff of all changes                    │
  │                                                   │
  │  Tools: listFiles, readFile, editFile             │
  │  Architecture: while loop + message accumulation  │
  │  Lines of code: ~250                              │
  │  Dependencies: AI SDK, Zod (schema validation)    │
  └──────────────────────────────────────────────────┘
```

## The Architecture: It's Just a While Loop

Strip away every framework, every abstraction, every marketing buzzword, and an agent is this:

```typescript
const messages = [{ role: "user", content: task }];

while (turn < MAX_TURNS) {
  const response = await llm.generate({ system: PROMPT, messages, tools });

  messages.push(...response.messages);

  if (response.toolCalls.length > 0) continue;  // loop: model used a tool
  
  return response.text;  // done: model gave a final answer
}
```

That's the entire intellectual content of an agent loop. The model either calls a tool (and we loop) or produces text (and we're done). Everything else is engineering around this core.

Let's walk through our implementation's actual code, decision by decision.

## Decision 1: The System Prompt

```
  SYSTEM_PROMPT = `You are a coding agent. You can explore files,
  read source code, and edit files.

  Workflow:
  1. List files to see the project structure.
  2. Read relevant source files to understand the code.
  3. Perform the user's requested task using the available tools.
  4. When done, reply with a short summary of what you did.

  Rules:
  - editFile needs the EXACT text from the file. Copy it precisely.
  - Make one edit per editFile call.
  - Always read a file before editing it.
  - When done, respond with text only (no tool call).`
```

This is 10 lines. Production agents like Claude Code use system prompts of 5,000+ tokens. Why is ours so short?

**Design decision**: For a learning agent, brevity forces you to understand what's essential. The four workflow steps encode the agent loop pattern: explore → understand → act → report. The rules encode the three most common failure modes: inexact string matching (the #1 bug in string-replace agents), multi-edit confusion, and the exit condition.

**The exit condition** deserves special attention. The rule "When done, respond with text only (no tool call)" is how the agent knows to stop. Without this, agents often make unnecessary tool calls after completing the task — reading files they already read, or making edits that aren't needed. The explicit instruction to produce text-only output when finished is one of the highest-leverage lines in any agent system prompt.

**Builder takeaway**: Your system prompt is the most important code you write. Every instruction competes for the model's attention budget (~150-200 reliable instructions, as discussed in Chapter 11). Spend them on failure-mode prevention, not on personality.

## Decision 2: Tool Definitions

Our agent has three tools. Let's examine why these three, and why they're designed the way they are.

### listFiles — Discovery

```typescript
listFiles: tool({
  description: "List all files in a directory",
  inputSchema: z.object({
    dirPath: z.string().describe("Absolute path to the directory"),
  }),
  execute: async ({ dirPath }) => {
    // ... validation ...
    return readdirSync(safeDirPath)
      .sort()
      .map((n) => {
        const isDir = statSync(...).isDirectory();
        return `${isDir ? "[dir]" : "[file]"} ${n}`;
      })
      .join("\n");
  },
})
```

**Design decisions**:
- **Output format**: `[dir] node_modules` and `[file] index.ts` — the `[dir]`/`[file]` prefix is not decoration. It tells the model which entries it can list further (directories) versus read (files). Without this, models frequently try to `readFile` on directories.
- **Sorted output**: Alphabetical sorting makes the output deterministic. The model sees the same structure every time, which improves consistency.
- **Absolute paths**: We require absolute paths because relative paths are ambiguous — relative to what? The current working directory? The project root? Absolute paths eliminate this class of errors.

### readFile — Understanding

```typescript
readFile: tool({
  description: "Read a file's contents",
  inputSchema: z.object({
    filePath: z.string().describe("Absolute path to the file"),
  }),
  execute: async ({ filePath }) => {
    // ... validation ...
    return await Bun.file(safeFilePath).text();
  },
})
```

**Design decisions**:
- **Returns full file content**: For our small test project, this is fine. Production agents like SWE-agent return *windowed* views (e.g., lines 45-95 of a 500-line file) because dumping large files wastes context tokens. This is the first thing you'd change for a production agent.
- **No line numbers**: Our output doesn't include line numbers. SWE-agent and Claude Code add line numbers, which helps the model reference specific locations. Another production improvement.

### editFile — Action (String-Replace)

```typescript
editFile: tool({
  description: "Replace exact text in a file",
  inputSchema: z.object({
    filePath: z.string().describe("Absolute path to the file"),
    oldText: z.string().describe("Exact text to find"),
    newText: z.string().describe("Replacement text"),
  }),
  execute: async ({ filePath, oldText, newText }) => {
    // ... validation ...
    const content = await Bun.file(safeFilePath).text();
    if (!content.includes(oldText))
      return `Error: text not found in ${relative(PROJECT_DIR, safeFilePath)}`;
    await Bun.write(safeFilePath, content.replace(oldText, newText));
    return "File edited successfully.";
  },
})
```

**This is the most important tool.** The string-replace pattern is used by Claude Code, Cursor, SWE-agent, and Aider. Here's why:

```
  Why String-Replace Beats Whole-File Rewrite
  ════════════════════════════════════════════

  Whole-file rewrite (bad):
  • Model must regenerate ALL lines, even unchanged ones
  • Any typo or dropped line corrupts the entire file
  • Uses tokens proportional to FILE SIZE
  • Cost: O(file_size) tokens per edit

  String-replace (good):
  • Model only specifies the CHANGED portion
  • Unchanged lines are never touched
  • Uses tokens proportional to EDIT SIZE
  • Cost: O(edit_size) tokens per edit
  • FAILS SAFELY: if oldText not found, nothing happens

  For a 500-line file with a 3-line fix:
    Whole-file: ~1,500 tokens (all 500 lines)
    String-replace: ~20 tokens (just the 3 lines)
    Savings: 98.7%
```

**The error message design** is critical: `Error: text not found in auth.ts`. This tells the model *what went wrong* (text not found) and *where* (which file). The model can then re-read the file to get the exact text. A generic "Error" or a stack trace would give the model nothing to work with. Good error messages are the most underrated feature of agent tools.

## Decision 3: Sandboxing

```typescript
function resolveAllowedPath(inputPath: string): string | null {
  if (!isAbsolute(inputPath)) return null;
  const normalizedPath = resolve(inputPath);
  if (!isInsideProject(normalizedPath)) return null;
  // Follow symlinks to prevent escape
  if (existsSync(normalizedPath)) {
    const realPath = realpathSync(normalizedPath);
    return isInsideProject(realPath) ? normalizedPath : null;
  }
  return normalizedPath;
}
```

Every tool call passes through `resolveAllowedPath`. If the path is outside the project directory, the tool returns `Error: access denied`. This is a minimal sandbox — it prevents the agent from reading `/etc/passwd` or editing system files.

**Design decisions**:
- **Symlink resolution**: `realpathSync` follows symbolic links. Without this, an attacker could create a symlink inside the project that points to `/etc/shadow`, and the agent would happily read it.
- **Non-existent path handling**: For paths that don't exist yet (new files), we check that the *parent directory* resolves inside the project.
- **Fail-closed**: If anything is ambiguous, return `null` (denied). Security defaults should always be restrictive.

**Production upgrade**: Real agents use OS-level sandboxing — Docker containers, gVisor, Firecracker microVMs. File-path validation is a good start but doesn't prevent shell injection if you add a bash tool. Chapter 20 covers production sandboxing.

## Decision 4: The Agent Loop

```typescript
const messages: ModelMessage[] = [
  {
    role: "user",
    content: `Project at: ${PROJECT_DIR}\n\n${userTask}\n\nStart by listing files in: ${PROJECT_DIR}`,
  },
];

let turn = 0;
while (turn < MAX_TURNS) {
  turn++;

  const result = await generateText({
    model: provider.chatModel(MODEL),
    system: SYSTEM_PROMPT,
    messages,
    tools,
    stopWhen: stepCountIs(1),
  });

  messages.push(...result.response.messages);

  if (result.toolCalls.length > 0) continue;

  finalText = result.text;
  break;
}
```

**Design decisions**:

**Message accumulation**: `messages.push(...result.response.messages)` is the critical line. After every API call, the model's response (including any tool calls and their results) is appended to the message array. On the next iteration, the model sees the *entire conversation history* — its own previous reasoning, tool calls, and tool results. This is how the agent "remembers" what it has done.

**The bootstrap message**: `Start by listing files in: ${PROJECT_DIR}` — this nudge is important. Without it, the model sometimes starts reasoning about the task abstractly instead of using tools. Giving it a concrete first action (list files) kicks off the tool-calling loop reliably.

**`stopWhen: stepCountIs(1)`**: This tells the AI SDK to yield after each tool-call step, giving our loop control. Without it, the SDK would run the full agent loop internally, and we'd lose visibility and control.

**MAX_TURNS = 100**: A safety valve. Without a turn limit, a confused agent loops forever, burning tokens. 100 turns is generous — most tasks complete in 5-15 turns. Production agents typically use 25-50 as the default.

## Decision 5: Knowing When You're Done

The loop exit condition is simple: if the model produces text without any tool calls, we're done.

```typescript
if (result.toolCalls.length > 0) continue;  // tool call → loop
finalText = result.text;
break;                                        // text only → done
```

This works because of the system prompt instruction: "When done, respond with text only (no tool call)." The model learns to produce a text summary as its final act.

**The exit condition problem**: This is one of the hardest parts of agent design. Agents fail to exit for several reasons:
- Making "just one more" unnecessary tool call
- Reading files they already read
- Editing code that was already correct
- Infinite loops of read → edit → read → edit

**Solutions used in production**:
1. Explicit "done" instructions in the system prompt (what we do)
2. Turn limits (what we do — MAX_TURNS)
3. Repetition detection (if the agent calls the same tool with the same args 3x, force-stop)
4. Cost limits (stop after $X spent)

## How to Add a New Tool

The full lifecycle of adding a tool to this agent:

```
  Adding a "runTests" Tool — The Full Lifecycle
  ═══════════════════════════════════════════════

  1. DEFINE THE SCHEMA
     What does the tool do? What inputs does it need?

     runTests: tool({
       description: "Run the project's test suite",
       inputSchema: z.object({
         testPath: z.string()
           .describe("Optional: specific test file to run")
           .optional(),
       }),
       execute: async ({ testPath }) => { ... }
     })

  2. IMPLEMENT THE EXECUTION
     What actually happens when the tool is called?

     execute: async ({ testPath }) => {
       const cmd = testPath
         ? `npm test -- ${testPath}`
         : "npm test";
       const proc = Bun.spawn(cmd.split(" "), {
         cwd: PROJECT_DIR,
         stdout: "pipe", stderr: "pipe",
       });
       const output = await new Response(proc.stdout).text();
       const exitCode = await proc.exited;
       return exitCode === 0
         ? `Tests passed:\n${output}`
         : `Tests FAILED (exit ${exitCode}):\n${output}`;
     }

  3. UPDATE THE SYSTEM PROMPT
     Tell the agent when and how to use the new tool.

     Add to workflow:
     "4. Run tests to verify your changes work."

     Add to rules:
     "- Always run tests after making edits."

  4. TEST THE INTEGRATION
     Run the agent with a task that should trigger
     the new tool. Verify the model calls it correctly
     with valid arguments.
```

**Builder takeaway**: The tool description is more important than the tool implementation. A well-described tool with a simple implementation outperforms a sophisticated implementation with a vague description. The model reads the description to decide when and how to call the tool — it never sees the implementation.

## What This Agent Can't Do (And What to Build Next)

This mini agent is deliberately simple. Here's what production agents add:

| Limitation | Production Solution | Chapter |
|---|---|---|
| No shell execution | Add a bash/shell tool with sandboxing | Ch. 20 |
| No search | Add grep/ripgrep for pattern search | Ch. 17 exercise |
| Full file reads waste tokens | Windowed reads with line numbers | Ch. 20 |
| No context management | Conversation compaction (Ch. 11) | Ch. 20 |
| No error recovery strategy | Reflexion-style self-critique | Ch. 21 |
| No tests/verification | Eval harness for measuring quality | Ch. 19 |
| No cost tracking | Token counting per turn | Ch. 20 |
| Path-level sandbox only | Docker/gVisor for real isolation | Ch. 20 |

Each of these gaps is a project you can build. The `src/` directory contains progressively more sophisticated agents that address these limitations.

## The Lessons That Generalize

Building this agent teaches principles that apply to *every* agent system:

1. **The loop is trivial; the tools are everything.** The while loop is 10 lines. Getting tool descriptions, error messages, and sandboxing right is 90% of the work.

2. **String-replace is the universal edit primitive.** Every major coding agent converged on it independently. Whole-file rewrites are a trap.

3. **Message accumulation IS memory.** The growing message array is the agent's working memory. Managing its size and quality is the core engineering challenge.

4. **Exit conditions must be explicit.** Without clear "you're done" signals, agents don't stop. Build exit conditions into your system prompt, your tools, and your loop logic.

5. **Sandbox from day one.** The first tool call an agent makes could read any file on your system. Path validation isn't paranoia — it's minimum viable security.

6. **Error messages are a tool interface.** The strings your tools return on failure are instructions to the model. Make them actionable: "Error: text not found in auth.ts" beats "Error" or a stack trace.

---

[<< Previous: The Complete Toolkit](16-the-complete-toolkit.md) | [Next: System Prompt Engineering >>](18-system-prompt-engineering.md)
