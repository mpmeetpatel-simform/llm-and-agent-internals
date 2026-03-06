# Chapter 18: System Prompt Engineering — The Dark Art

[<< Previous: Building Your First Agent](17-building-your-first-agent.md) | [Next: Evaluation >>](19-evaluation.md)

---

## The Most Important Code You'll Never See

When you use Claude Code, Cursor, or any coding agent, there's a document you never see that shapes every interaction: the **system prompt**. It's injected at the very beginning of the context window before any conversation happens. It defines the agent's identity, capabilities, behavioral rules, tool descriptions, and constraints.

System prompts for production coding agents run 3,000-8,000 tokens — the size of a short essay. Every token is deliberate. Every instruction competes for the model's limited attention budget. Writing a great system prompt is simultaneously an engineering task, a UX task, and a psychology task.

This chapter teaches you how to write system prompts that work — drawing on publicly documented patterns from Claude Code, Aider, SWE-agent, and other open-source agents.

## The Anatomy of a Production System Prompt

Every effective agent system prompt has the same structural layers, regardless of the specific agent:

```
  The 6 Layers of a System Prompt
  ════════════════════════════════

  ┌──────────────────────────────────────────────────┐
  │  LAYER 1: IDENTITY                                │
  │  Who you are, what you can do                     │
  │  "You are Claude, an AI coding assistant..."      │
  ├──────────────────────────────────────────────────┤
  │  LAYER 2: BEHAVIORAL RULES                        │
  │  How to act, what to prioritize                   │
  │  "Be direct. Avoid unnecessary apologies..."      │
  ├──────────────────────────────────────────────────┤
  │  LAYER 3: TOOL DESCRIPTIONS                       │
  │  What tools exist, when/how to use each           │
  │  "Use StrReplace for edits. Use Grep for search." │
  ├──────────────────────────────────────────────────┤
  │  LAYER 4: WORKFLOW PATTERNS                       │
  │  Standard operating procedures                    │
  │  "Read before editing. Test after changing."      │
  ├──────────────────────────────────────────────────┤
  │  LAYER 5: OUTPUT FORMAT                           │
  │  How to structure responses                       │
  │  "Use markdown. Use code blocks with language."   │
  ├──────────────────────────────────────────────────┤
  │  LAYER 6: CONSTRAINTS AND SAFETY                  │
  │  What NOT to do                                   │
  │  "Never push to remote without permission."       │
  └──────────────────────────────────────────────────┘

  Order matters! The model attends most strongly to
  the beginning and end of the prompt (the primacy
  and recency effects from Chapter 11).
```

## Layer 1: Identity — Setting the Frame

The identity section establishes context for everything that follows. It's deceptively simple but has outsized impact.

**Weak identity**:
> "You are a helpful assistant."

**Strong identity**:
> "You are an AI coding assistant operating inside the user's IDE. You have direct access to the filesystem, terminal, and browser. You modify code, run commands, and verify changes — acting as a capable pair programmer."

The difference: a "helpful assistant" hedges, explains, and asks permission. A "coding assistant operating inside the IDE with direct filesystem access" takes action, makes edits, and verifies results. Identity framing changes the model's default behavior profile.

**Builder takeaway**: State capabilities as facts, not possibilities. "You have access to" beats "You may be able to." "You modify code" beats "You can help with code modifications."

## Layer 2: Behavioral Rules — The Highest-Leverage Instructions

This layer controls how the agent behaves across all interactions. The best rules target specific, observable failure modes.

```
  High-Value vs. Low-Value Behavioral Rules
  ═══════════════════════════════════════════

  HIGH VALUE (targets specific failure modes):
  ┌──────────────────────────────────────────────────┐
  │  "Read a file before editing it."                 │
  │  → Prevents: edits based on stale/wrong content  │
  │                                                   │
  │  "Run tests after making changes."                │
  │  → Prevents: broken code shipped without check   │
  │                                                   │
  │  "Use StrReplace, never rewrite entire files."    │
  │  → Prevents: accidental deletions, wasted tokens │
  │                                                   │
  │  "When done, respond with text — no tool calls."  │
  │  → Prevents: infinite loop at task completion    │
  └──────────────────────────────────────────────────┘

  LOW VALUE (vague, non-actionable):
  ┌──────────────────────────────────────────────────┐
  │  "Be thorough."                                   │
  │  → What does "thorough" mean concretely?         │
  │                                                   │
  │  "Write clean code."                              │
  │  → Subjective, not enforceable                   │
  │                                                   │
  │  "Think carefully before acting."                 │
  │  → Models already do this; restating wastes tokens│
  └──────────────────────────────────────────────────┘
```

**The rule of observability**: A good behavioral rule describes something you could *observe* the agent doing or not doing. "Read before editing" is observable. "Be careful" is not.

## Layer 3: Tool Descriptions — The Code That Matters Most

This is the single most impactful part of your system prompt. The quality of tool descriptions determines whether the model calls the right tool, with the right arguments, at the right time.

### The Anatomy of a Great Tool Description

```
  Tool Description Quality Spectrum
  ══════════════════════════════════

  BAD (model guesses):
  ┌──────────────────────────────────────────────────┐
  │  name: "edit"                                     │
  │  description: "Edit a file"                       │
  │                                                   │
  │  Model thinks: Edit how? Replace? Append? Insert? │
  │  What format? What if the file doesn't exist?     │
  └──────────────────────────────────────────────────┘

  GOOD (model knows exactly what to do):
  ┌──────────────────────────────────────────────────┐
  │  name: "str_replace"                              │
  │  description: "Replace exact text in a file.      │
  │  Finds the first occurrence of old_string and     │
  │  replaces it with new_string. Fails if old_string │
  │  is not found (no partial matches). The old_string│
  │  must be unique in the file — include surrounding │
  │  context lines if needed to ensure uniqueness."   │
  │                                                   │
  │  parameters:                                      │
  │    path: "Absolute path to the file to modify"    │
  │    old_string: "Exact text to find (must match    │
  │      file content exactly, including whitespace)" │
  │    new_string: "Text to replace old_string with"  │
  └──────────────────────────────────────────────────┘

  The good description tells the model:
  • WHAT the tool does (exact replacement)
  • HOW it works (first occurrence, exact match)
  • FAILURE MODES (not found = error)
  • USAGE TIPS (include context for uniqueness)
```

### The Tool Description Checklist

For every tool, answer these questions in the description:

1. **What does it do?** (one sentence, concrete)
2. **When should the model use it?** (vs. other tools)
3. **What do the parameters mean?** (with format hints)
4. **What happens on success?** (what does the response look like)
5. **What happens on failure?** (what errors are possible)
6. **What are common mistakes?** (and how to avoid them)

## Layer 4: Workflow Patterns — Standard Operating Procedures

This layer encodes the agent's default behavior patterns. The best workflow instructions follow the observe-think-act loop structure:

```
  Workflow Encoding
  ═════════════════

  EXPLICIT WORKFLOW (production agents use this):
  ┌──────────────────────────────────────────────────┐
  │  Workflow for code changes:                       │
  │  1. Search for relevant files using Grep/Glob     │
  │  2. Read the files to understand current state    │
  │  3. Plan your changes before editing              │
  │  4. Make edits using StrReplace                   │
  │  5. Verify changes by reading the edited file     │
  │  6. Run tests/linter to check for errors          │
  │  7. If errors, fix them. If clean, summarize.     │
  │                                                   │
  │  Each step maps to a tool or reasoning step.      │
  │  The agent follows this sequence reliably.        │
  └──────────────────────────────────────────────────┘
```

## The XML Convention: Structured Delimiters

Production agent prompts use XML-style tags to delimit sections. This isn't arbitrary — it has measurable impact on how models parse and follow instructions.

```
  Why XML Tags Work Better Than Markdown Headers
  ═══════════════════════════════════════════════

  MARKDOWN (less reliable):
  ┌──────────────────────────────────────────────────┐
  │  ## Tools                                         │
  │  You have access to these tools:                  │
  │  - read_file: reads a file                        │
  │  - edit_file: edits a file                        │
  │                                                   │
  │  ## Rules                                         │
  │  Follow these rules:                              │
  │  - Always read before editing                     │
  └──────────────────────────────────────────────────┘

  XML TAGS (more reliable):
  ┌──────────────────────────────────────────────────┐
  │  <tools>                                          │
  │  You have access to these tools:                  │
  │  - read_file: reads a file                        │
  │  - edit_file: edits a file                        │
  │  </tools>                                         │
  │                                                   │
  │  <rules>                                          │
  │  Follow these rules:                              │
  │  - Always read before editing                     │
  │  </rules>                                         │
  └──────────────────────────────────────────────────┘

  Why XML is better:
  1. Unambiguous boundaries (closing tags)
  2. Models trained on XML in tool-call data
  3. Better for prompt caching (stable prefixes)
  4. Can be nested for hierarchical structure
```

[High confidence] Claude's documentation explicitly recommends XML tags for structured prompts. Anthropic's system prompts use XML extensively. The pattern is well-established in practice.

## Prompt Caching: Structure for Performance

As covered in Chapter 11, prompt caching saves cost by reusing computed representations of unchanged prompt prefixes. But caching only works if the prefix is *actually unchanged* between turns.

```
  Cache-Friendly vs. Cache-Breaking Prompt Structure
  ══════════════════════════════════════════════════

  CACHE-FRIENDLY (stable prefix):
  ┌──────────────────────────────────────────────────┐
  │  [system prompt]        ← same every turn (cached)│
  │  [tool definitions]     ← same every turn (cached)│
  │  [project config]       ← same every turn (cached)│
  │  ─── cache boundary ───                           │
  │  [conversation history] ← changes every turn      │
  │  [current message]      ← changes every turn      │
  └──────────────────────────────────────────────────┘

  CACHE-BREAKING (dynamic content in prefix):
  ┌──────────────────────────────────────────────────┐
  │  [system prompt]        ← same                    │
  │  [retrieved code]       ← DIFFERENT every turn!   │
  │  [tool definitions]     ← same                    │
  │  ─── cache can't help ───                         │
  │  [conversation history]                           │
  │  [current message]                                │
  └──────────────────────────────────────────────────┘

  Moving retrieved code BELOW the stable sections
  preserves the cache prefix. Order matters!
```

**Builder takeaway**: Put all static content (system prompt, tools, config) before all dynamic content (retrieved context, conversation, current message). This maximizes your cache hit rate and minimizes cost.

## Progressive Tool Disclosure

Production agents often have 10-30 tools. Showing all tools to the model on every turn wastes context and confuses the model about which tool to pick. **Progressive tool disclosure** shows only relevant tools based on the current context.

```
  Progressive Tool Disclosure
  ════════════════════════════

  NAIVE (all tools, all the time):
  ┌──────────────────────────────────────────────────┐
  │  Available tools: read, write, edit, grep, glob,  │
  │  bash, browser, git_status, git_commit, git_push, │
  │  create_pr, run_tests, lint, format, deploy,      │
  │  create_file, delete_file, move_file, ...         │
  │                                                   │
  │  30 tools × ~200 tokens each = 6,000 tokens      │
  │  Model confusion: "which of these 30 do I use?"  │
  └──────────────────────────────────────────────────┘

  PROGRESSIVE (relevant tools per phase):
  ┌──────────────────────────────────────────────────┐
  │  Exploration phase:                               │
  │    Tools: read, grep, glob, list_files            │
  │    (4 tools, ~800 tokens)                         │
  │                                                   │
  │  Editing phase:                                   │
  │    Tools: read, edit, write, create_file          │
  │    (4 tools, ~800 tokens)                         │
  │                                                   │
  │  Verification phase:                              │
  │    Tools: run_tests, lint, bash                   │
  │    (3 tools, ~600 tokens)                         │
  │                                                   │
  │  Less confusion, less cost, better tool selection.│
  └──────────────────────────────────────────────────┘
```

This pattern is used in some multi-phase agent architectures but not yet universally adopted. It's a significant optimization opportunity for builders.

## Real-World Prompt Patterns from Open-Source Agents

### Aider's Approach: Edit Format Instructions

Aider (open-source, fully inspectable) devotes a large portion of its system prompt to explaining the *exact format* the model should use for edits. It supports multiple edit formats (diff, whole-file, architect) and includes detailed examples of each in the prompt.

**The lesson**: When your tool requires a specific format, include examples in the system prompt. Don't assume the model knows the format — show it.

### SWE-agent's Approach: Custom Interface Description

SWE-agent replaces standard shell commands with a custom interface and includes the full interface documentation in the system prompt. The model learns commands like `open`, `edit`, `find_file`, and `search_dir` — not from its training data, but from the prompt itself.

**The lesson**: You can teach the model entirely new tool interfaces through system prompt documentation. The model doesn't need to have seen your tools during training — it needs to understand them from description and examples.

## The Token-Efficient Prompt Design Checklist

1. **Lead with identity and critical rules** (primacy effect)
2. **Use XML tags for section boundaries** (reliable parsing)
3. **Put static content before dynamic content** (cache-friendly)
4. **Include examples for complex tool formats** (reduces errors)
5. **End with the most important constraints** (recency effect)
6. **Test every instruction's impact** (remove it, measure the diff)
7. **Count your instructions** (stay under ~150-200 total)
8. **Make every rule observable** (if you can't see the agent following it, remove it)

## Exercises

1. **Audit your prompt**: Take the mini coding agent's system prompt from Chapter 17. Count the distinct instructions. Are any redundant? Are any missing?

2. **Add a tool**: Write a tool description for a `runShellCommand` tool. Include: what it does, when to use it, safety constraints, and what the output looks like.

3. **Cache optimization**: Given a system prompt with retrieved code snippets embedded in the middle, restructure it for maximum cache hit rate.

---

[<< Previous: Building Your First Agent](17-building-your-first-agent.md) | [Next: Evaluation >>](19-evaluation.md)
