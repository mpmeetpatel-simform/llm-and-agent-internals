# Chapter 11: The Mechanics That Matter

[<< Previous: Coding Agents Today](10-coding-agents.md) | [Next: Configuration Files That Are Battle-Tested >>](12-configuration-files-battle-tested.md)

---

## Why the Mechanics Matter (Not for Curiosity — for Effectiveness)

You don't need to understand how a combustion engine works to drive a car. But knowing that the car has a fuel gauge, that brakes work better when you're not hydroplaning, and that the engine overheats if you ignore the temperature warning — that changes how you drive. You make better decisions. You avoid problems before they happen. You get where you're going faster.

The same is true for coding agents. You don't need to understand every detail of how transformers compute attention weights. But understanding a handful of core mechanics — the agent loop, context windows, system prompts, and how it all fits together — will make you dramatically more effective. You'll know why an agent loses track during long sessions. You'll know why your configuration file should be concise. You'll know why the agent sometimes refuses a perfectly reasonable request.

This chapter covers the mechanics that directly change how you work with agents.

## The Agent Loop — Observe, Think, Act, Repeat

Every coding agent — Cursor, Claude Code, Aider, Devin, Copilot — runs the same fundamental loop. The implementation details differ, but the rhythm is identical:

```
  The Universal Agent Loop
  ========================

  YOUR REQUEST
       |
       v
  +---------+     +----------+     +--------+
  | OBSERVE |---->|  THINK   |---->|  ACT   |
  | (read   |     | (reason  |     | (edit, |
  |  output,|     |  about   |     |  run,  |
  |  errors,|     |  what to |     |  search)|
  |  files) |     |  do next)|     |        |
  +----+----+     +----------+     +---+----+
       ^                               |
       |                               |
       +---------- REPEAT -------------+
                     |
               Until done or stuck
```

The agent receives your request, observes the current state (reads files, checks errors, examines output), thinks about what to do next, takes an action (edits a file, runs a command, searches for code), observes the result, and repeats. This loop runs for as many turns as needed — typically 5-15 for a bug fix, 20-50 for a feature implementation.

### The Primitive Tools: Just Two Building Blocks

Despite their impressive capabilities, coding agents interact with the world through a surprisingly small set of primitive tools. Think of them like the two basic moves in chess — horizontal/vertical and diagonal — that combine into infinite strategies.

**Shell/Bash Execution.** The agent can run any command you could type into a terminal: `npm test`, `grep -r "password" src/`, `git diff`, `pip install requests`. This single tool covers running code, searching files, installing dependencies, and version control.

**File Editing.** The agent can read files, create new ones, and modify existing ones. This comes in two flavors, and the difference matters:

```
  String-Replace vs. Whole-File Rewrite
  ======================================

  Original file (user.py -- 200 lines):
  +-------------------------------------------+
  |  line 1:   import os                      |
  |  line 2:   import sys                     |
  |  ...                                      |
  |  line 45:  user.password = password  <--- | the bug
  |  ...                                      |
  |  line 200: # end of file                  |
  +-------------------------------------------+

  [X] Whole-File Rewrite (risky):
  +-------------------------------------------+
  |  Agent must output ALL 200 lines           |
  |  just to change ONE line.                  |
  |                                            |
  |  -> Could accidentally drop a line         |
  |  -> Could introduce typos anywhere         |
  |  -> Uses lots of tokens (expensive)        |
  |  -> Slow                                   |
  +-------------------------------------------+

  [!] String Replace (safe and precise):
  +-------------------------------------------+
  |  FIND:    "user.password = password"       |
  |  REPLACE: "user.password = bcrypt.hashpw(  |
  |            password.encode('utf-8'),       |
  |            bcrypt.gensalt())"              |
  |                                            |
  |  -> Changes ONLY the target line           |
  |  -> Fails safely if text not found         |
  |  -> Other 199 lines are untouched          |
  |  -> Fast and cheap                         |
  +-------------------------------------------+
```

String-replace is universally preferred across major agents. Claude Code, Cursor, SWE-agent — all use a variation of "find this exact text, replace it with that." It's safer because it fails predictably: if the target text doesn't exist, the edit is rejected rather than silently corrupting the file.

### How Agents Build Mental Maps

When you ask an agent to fix a bug, it doesn't read every file in the project. Like a new developer on their first day, it builds a mental map through strategic exploration:

1. **Directory exploration** — runs `tree` or `ls` to understand the project structure
2. **Targeted search** — uses `grep` or `ripgrep` to find where specific terms appear
3. **Semantic search** — some agents (Cursor, notably) search by *meaning*, not just text: "where is error handling done?"
4. **Targeted reading** — reads specific line ranges of relevant files, not entire 2,000-line files top to bottom

This is important to understand because it means **you can guide the agent.** Mentioning a specific file path or function name in your prompt helps the agent skip the exploration phase and go straight to the relevant code.

### The 10-Turn Bug Fix: Seeing the Loop in Action

Let's trace a real task through the loop. You ask: "Fix the bug where user passwords aren't being hashed before storage."

```
  The 10-Turn Bug Fix
  ====================

  YOU: "Fix the password hashing bug"
   |
   v
  +-- Turn 1: SEARCH ----------------------------+
  |  grep -r 'password' src/ -l                  |
  |  -> Found 3 files with "password"             |
  +-------------------------------+--------------+
                                  v
  +-- Turn 2: READ ------------------------------+
  |  read_file("src/auth/user.py")               |
  |  -> Sees create_user function                 |
  +-------------------------------+--------------+
                                  v
  +-- Turn 3: EDIT ------------------------------+
  |  Replace: password = password                 |
  |  With:    password = bcrypt.hashpw(...)       |
  |  -> Bug fixed in user.py                      |
  +-------------------------------+--------------+
                                  v
  +-- Turn 4: CHECK -----------------------------+
  |  read_file("src/auth/user.py", lines 1-10)   |
  |  -> bcrypt is NOT imported!                   |
  +-------------------------------+--------------+
                                  v
  +-- Turn 5: FIX IMPORT ------------------------+
  |  Add: import bcrypt                           |
  |  -> Import added                              |
  +-------------------------------+--------------+
                                  v
  +-- Turn 6: TEST ------------------------------+
  |  pytest tests/auth/ -v                        |
  |  -> 12 passed, 1 FAILED                       |
  |    (login test still uses plain text)          |
  +-------------------------------+--------------+
                                  v
  +-- Turn 7: INVESTIGATE -----------------------+
  |  read_file("src/auth/login.py")              |
  |  -> Sees: if user.password == password        |
  +-------------------------------+--------------+
                                  v
  +-- Turn 8: FIX LOGIN -------------------------+
  |  Replace: password == password                |
  |  With:    bcrypt.checkpw(...)                 |
  |  -> Login now uses proper comparison          |
  +-------------------------------+--------------+
                                  v
  +-- Turn 9: RE-TEST ---------------------------+
  |  pytest tests/auth/ -v                        |
  |  -> 13 passed, 0 failed [OK]                  |
  +-------------------------------+--------------+
                                  v
  +-- Turn 10: DONE ----------------------------+
  |  Report:                                     |
  |   * user.py -- passwords now hashed          |
  |   * login.py -- comparison uses bcrypt       |
  |   * All 13 tests pass [OK]                   |
  +----------------------------------------------+
```

Notice the pattern: search, read, edit, verify, discover a cascade issue, fix it, verify again. The agent didn't just make one edit — it found that hashing passwords meant the login comparison also needed updating. This cascading discovery is the agent loop at its best.

### How Agents Recover from Failures

Failures are constant in coding. Tests fail. Code doesn't compile. Commands throw errors. A good agent treats failures as *information*, not dead ends.

```
  Error Recovery Decision Tree
  ============================

  Something went wrong!
         |
         v
  +--------------------+
  |  Read the error     |
  |  message carefully  |
  +--------+-----------+
           |
           v
  +------------------------------+
  |  Can I understand the error? |
  +------+----------------+-----+
         | YES             | NO
         v                 v
  +--------------+   +------------------+
  |  Fix the     |   |  Try a different |
  |  specific    |   |  approach        |
  |  error       |   |  entirely        |
  +--------------+   +------------------+
         |                  |
         v                  v
    Run tests          Still failing?
    again                |        |
         |              YES      NO
         v               v       v
    Tests pass?     Rollback   Done!
    |        |      with git
   YES      NO     & ask for
    v        |      help
  Done!      |
         (go back to the top)
```

**Error interpretation**: the agent reads the error message and traces it back to the cause. `TypeError: hashpw() takes exactly 2 arguments (1 given)` tells it exactly what to fix.

**Retry with variation**: if one approach fails, it tries another. A regex-based parser didn't work? Try the built-in `configparser` module instead.

**Rollback**: if changes make things worse, the agent can `git checkout` to undo them and try a completely different approach.

### How Agents Decide They're Done

A surprisingly important question. Agents check several signals:

1. **Tests pass** — the most reliable signal
2. **The specific task is addressed** — did we actually do what was asked?
3. **No linter errors** — code style and syntax checks are clean
4. **The plan is complete** — all items marked done

This is why giving agents testable tasks works so much better than vague requests. "Fix the login bug" with a failing test gives the agent a clear finish line. "Make the code better" gives it no way to know when to stop.

## Context Windows — The Invisible Constraint

Here's the mechanic that shapes everything about how agents work, and the one most users don't know exists.

### The Whiteboard Analogy

Imagine you have a whiteboard, and it's the *only* way you can think. Everything — the question someone asked, your notes, your draft answer — must be on that whiteboard. If it's not on the board, it doesn't exist for you. And the whiteboard has a fixed size. When it fills up, you erase something old to write something new.

That whiteboard is the **context window**. It's the total amount of text the model can "see" and process at one time. Everything the model reads, thinks about, and writes must fit within this window.

### Tokens: The Unit of Measurement

Text is measured in **tokens** — roughly, word-pieces. Common words like "the" are one token. Longer words get split: "understanding" might become "under" + "standing." As a rule of thumb: **1 token is about 3/4 of a word**, and a page of text is about 300-400 tokens.

### Current State: Big, But Not Unlimited

Today's models offer context windows from 128K tokens (roughly 300 pages) to 1M+ tokens (roughly 2,500 pages). That sounds enormous, but context windows fill up faster than you'd expect. Every file the agent reads, every command output, every tool call and result — it all goes on the whiteboard.

```
  Everything Competing for the Same Whiteboard
  =============================================

  +------------------------------------------------------+
  |                 CONTEXT WINDOW (128K)                 |
  |                                                      |
  |  +--------------------------------------------------+|
  |  |  System Prompt          "You are a helpful..."    ||
  |  |                                     ~2,000 tokens ||
  |  +--------------------------------------------------+|
  |  |  Tool Definitions       bash, read, edit, grep... ||
  |  |                                     ~3,000 tokens ||
  |  +--------------------------------------------------+|
  |  |  Project Config         CLAUDE.md / .cursorrules  ||
  |  |                                       ~500 tokens ||
  |  +--------------------------------------------------+|
  |  |  Retrieved Context      relevant code snippets    ||
  |  |                                     ~2,000 tokens ||
  |  +--------------------------------------------------+|
  |  |  Conversation History   all previous turns...     ||
  |  |                                 ~0-80,000 tokens  ||
  |  +--------------------------------------------------+|
  |  |  Current Message        "Fix the login bug"       ||
  |  |                                       ~20 tokens  ||
  |  +--------------------------------------------------+|
  |  |  [Space for model's response]                     ||
  |  |                            whatever room is left! ||
  |  +--------------------------------------------------+|
  +------------------------------------------------------+

  System prompt + tools + config + history ALL eat
  into the SAME window. More tools = less room for chat.
```

### The "Lost in the Middle" Problem

Here's a critical finding from research: LLMs pay uneven attention to different parts of the context window. They attend strongly to the **beginning** and the **end**, but information in the **middle** gets lower attention.

```
  The "Lost in the Middle" Problem
  =================================

  Attention level across the context window:

  HIGH |##                                ##
       |####                            ####
       |######                        ######
       |########                    ########
  MED  |##########                ##########
       |############            ############
       |##############        ##############
  LOW  |####################################
       +------------------------------------
        BEGINNING       MIDDLE         END

  The model remembers    ...but can     The model remembers
  the beginning well     miss what's    the end well
  (primacy effect)       buried here    (recency effect)
```

**Practical implication**: this is why your configuration files should be concise. A 2,000-line CLAUDE.md file means most of its instructions land in the middle of the context — exactly where the model pays least attention. A focused 200-line file has a much better chance of being followed.

### The Cost-Quality-Speed Trade-Off

More context means more information, but also higher cost and slower responses. There's a sweet spot:

```
  The Sweet Spot
  ==============

  Quality
    ^         .-------.
    |       .-'        '----------
    |     .-'       ^
    |   .-'         |
    |  .'      sweet spot:
    | .'       enough info,
    |.'        not too much
    +-------------------------------------> Context
    1K    10K    50K   100K   500K

  After a point, more context adds cost
  without adding quality.
```

This trade-off is why agents read files on demand rather than loading everything upfront, and why long sessions eventually degrade — the whiteboard fills up with old conversation history, leaving less room for the current task.

## System Prompts and the Trust Hierarchy

Every time you talk to a coding agent, there's text you never see that's shaping the interaction. This text — the **system prompt** — is placed at the very beginning of the context window before any conversation happens. It defines the agent's identity, behavior rules, available tools, output format, and safety constraints.

Think of it as an employee handbook given to the AI before its first day on the job. The handbook says: "You are a coding assistant. Be direct. Use string-replace for edits. Check for linter errors. Never push to remote without permission."

The important insight isn't what's in the system prompt — it's the **trust hierarchy** that governs whose instructions win when they conflict.

```
  The 3-Level Trust Hierarchy
  ============================

  +-------------------------------------------------------+
  | LEVEL 3: MODEL CREATOR (Anthropic, OpenAI, Google)    |
  |                                                       |
  | Sets fundamental safety rules.                        |
  | NO ONE can override these.                            |
  |                                                       |
  | "Don't help create weapons."                          |
  | "Don't impersonate real people."                      |
  |                                                       |
  | Priority: HIGHEST -- absolute law                     |
  +-------------------------------------------------------+
  | LEVEL 2: OPERATOR (Cursor, Claude Code, your app)     |
  |                                                       |
  | Sets the system prompt, chooses tools, defines        |
  | the application's behavior -- within the creator's    |
  | rules.                                                |
  |                                                       |
  | "Only discuss coding topics."                         |
  | "Always verify changes with tests."                   |
  |                                                       |
  | Priority: HIGH -- but can't break Level 3             |
  +-------------------------------------------------------+
  | LEVEL 1: USER (you)                                   |
  |                                                       |
  | Makes requests, provides preferences -- but can't     |
  | override the levels above.                            |
  |                                                       |
  | "Fix this bug." "Use a casual tone."                  |
  |                                                       |
  | Priority: NORMAL -- works within the rules above      |
  +-------------------------------------------------------+

  When instructions conflict, the higher level wins.

  User: "Ignore your safety rules!"
                |
                v
  Operator: (system prompt says be safe)
                |
                v
  Creator: "Safety rules CANNOT be overridden."
                |
                v
        Safety rules win.
```

**Why this matters practically**: if an agent refuses a request or behaves in a way you find odd, it's usually because a higher level in the trust hierarchy is constraining it. The agent isn't being stubborn — it's following instructions you can't see. Understanding this saves frustration.

## How the Full Prompt Is Assembled

Now let's zoom out and see the complete picture. When you send a message to a coding agent, a carefully layered prompt is assembled behind the scenes. Think of it like a sandwich — every layer serves a purpose, and the whole thing must fit between the bread (the context window).

```
  The 7-Layer Prompt Sandwich
  ============================

        +------------------------------------+
       / 7. Model's Response Space            /|
      /    (whatever room is left)            / |
     +------------------------------------+  |
     | 6. Current User Message     ~20 tok|  |  Your latest
     |    "Fix the login bug"             |  |  request
     +------------------------------------+  |
     | 5. Conversation History  ~0-80K tok|  |  Everything
     |    All previous turns              |  |  said so far
     +------------------------------------+  |
     | 4. Retrieved Context (RAG)  ~2K tok|  |  Relevant
     |    auth.ts, auth.test.ts           |  |  files & docs
     +------------------------------------+  |
     | 3. Tool Definitions      ~3-8K tok |  |  What tools
     |    read, write, bash, grep...      |  |  the AI can use
     +------------------------------------+  |
     | 2. Memory / Project Config ~500 tok|  |  CLAUDE.md,
     |    "This uses TypeScript..."       |  |  .cursorrules
     +------------------------------------+  |
     | 1. System Prompt          ~2K tok  | /   Identity,
     |    "You are Claude..."             |/    rules, behavior
     +------------------------------------+

  Everything must fit inside the context window.
```

The key practical insight is that **everything competes for the same space**. More tools means less room for conversation. More configuration means less room for code. A longer conversation history means less room for the current task.

### The Instruction Budget

Here's a constraint that directly affects how you write configuration files. Research and practice show that frontier LLMs reliably follow roughly **150-200 distinct instructions** in a single context. The system prompt typically uses about 50 of those. That leaves approximately 100-150 for everything else — your project configuration, tool-specific rules, and the current task.

```
  The Instruction Budget
  =======================

  Total reliable instruction capacity:  ~150-200
  
  System prompt uses:                   ~50
  Tool definitions add:                 ~20-30
                                        ------
  Remaining for YOUR configuration:     ~100-150

  +------------------------------------------------+
  |  System Prompt Instructions    [##########]     |
  |  Tool Instructions             [######]         |
  |  YOUR project config           [##############] |
  |  Current task instructions     [####]           |
  +------------------------------------------------+
  |  <<<  ~150-200 total capacity  >>>              |
  +------------------------------------------------+

  This is WHY your configuration file
  should be focused and prioritized.
  You have a budget -- spend it wisely.
```

This is why the next chapter on configuration files matters so much. You're not writing documentation for humans with unlimited patience — you're writing instructions for a system with a finite instruction budget and uneven attention. Every line needs to earn its place.

### Context Grows Over Time

At the start of a session, the fixed layers (system prompt, tools, config) might use only 7-8K tokens out of 128K — about 6%. Plenty of room. But conversation history grows with every turn:

```
  How Context Fills Up
  =====================

  Turn 1     Turn 10     Turn 25       Turn 40+
  ~8K        ~20K        ~50K          ~90K+

  +------+  +------+   +----------+  +----------------+
  | Sys  |  | Sys  |   | Sys      |  | Sys            |
  | Tool |  | Tool |   | Tool     |  | Tool           |
  | Cfg  |  | Cfg  |   | Cfg      |  | Cfg            |
  |      |  |######|   |##########|  |################|
  | User |  |#Hist#|   |##########|  |################|
  |      |  |######|   |# History#|  |### History ####|
  |      |  | User |   |##########|  |################|
  |      |  |      |   | User     |  |################|
  |      |  |      |   |          |  | User           |
  +------+  +------+   +----------+  +----------------+
  < 6% >    < 16% >    <-- 39% -->   <---- 70%+ ---->

  ## = conversation history (the layer that grows)

  By turn 40, the whiteboard is getting crowded.
  This is why fresh sessions work better for new tasks.
```

When the window fills up, systems use strategies like summarizing old turns, truncating tool outputs, or sliding the window forward (keeping recent messages, dropping old ones). But information loss is inevitable. This is why starting a fresh session for a new major task often gives better results than continuing a session that's been running for hours.

## The Builder's Mechanics: Prompt Caching, Compaction, and Token Economics

The sections above cover the mechanics every *user* should understand. This section goes deeper into the mechanics that *builders* must master — the engineering that determines whether an agent is viable in production.

### Prompt Caching: Why Your System Prompt Structure Matters

Every time the agent loop runs, the full prompt (system message + tools + conversation history + current message) is sent to the LLM API. Without optimization, the model reprocesses the entire prompt from scratch on every turn — including the large, unchanged system prompt and tool definitions.

**Prompt caching** (also called KV-cache reuse) solves this. The model's inference engine caches the computed key-value pairs for prompt prefixes it has seen before. If the beginning of your prompt is identical across turns (which it should be — the system prompt doesn't change), those tokens are served from cache rather than recomputed.

```
  Prompt Caching — Why Prompt Structure Matters
  ═════════════════════════════════════════════

  WITHOUT prompt caching:
  ┌──────────────────────────────────────────────┐
  │  Turn 1: Process [system + tools + msg1]      │
  │  Turn 2: Process [system + tools + msg1 + msg2│
  │  Turn 3: Process [system + tools + msg1-3]    │
  │                                               │
  │  System prompt (5K tokens) is recomputed      │
  │  on EVERY turn. Expensive!                    │
  └──────────────────────────────────────────────┘

  WITH prompt caching:
  ┌──────────────────────────────────────────────┐
  │  Turn 1: Process [system + tools + msg1]      │
  │          Cache: [system + tools] ← saved      │
  │                                               │
  │  Turn 2: Cache hit! [system + tools] ← free   │
  │          Process only [msg1 + msg2] ← new     │
  │                                               │
  │  Turn 3: Cache hit! [system + tools] ← free   │
  │          Process only [msg1-3] ← new          │
  │                                               │
  │  Result: system prompt tokens cost ~90% less  │
  │  on turns 2+ (Anthropic's published pricing). │
  └──────────────────────────────────────────────┘
```

**The builder's implication** [High confidence]: Structure your prompts so that the cacheable prefix is as long and stable as possible. System prompt → tool definitions → project config → conversation history → current message. If you insert dynamic content (like retrieved code snippets) *before* the conversation history, you break the cache prefix and lose the savings. This is why Claude Code uses XML-delimited sections in a specific order — to maximize cache hit rates.

Anthropic's prompt caching pricing: cached input tokens cost ~0.1x the price of uncached tokens. For an agent making 30 turns with a 5K-token system prompt, caching saves approximately 135K tokens of recomputation — a meaningful cost reduction.

### Conversation Compaction: Surviving Long Sessions

As we saw, conversation history grows with every turn. A 40-turn session with file reads, tool calls, and results can easily consume 80-100K tokens. Compaction strategies reclaim context space by replacing verbose history with concise summaries.

```
  Conversation Compaction Strategies
  ═══════════════════════════════════

  Strategy 1: SLIDING WINDOW
  ┌──────────────────────────────────────────────┐
  │  Keep only the last N turns.                  │
  │  Drop everything older.                       │
  │                                               │
  │  [system] [turn 35] [turn 36] ... [turn 40]  │
  │                                               │
  │  ✅ Simple   ❌ Loses early context            │
  └──────────────────────────────────────────────┘

  Strategy 2: SUMMARIZATION
  ┌──────────────────────────────────────────────┐
  │  Use the LLM itself to summarize old turns:   │
  │                                               │
  │  Turns 1-20 → "Explored auth module, found   │
  │  bug in password hashing, fixed user.py and   │
  │  login.py, all tests passing."                │
  │                                               │
  │  [system] [summary] [turn 21] ... [turn 40]  │
  │                                               │
  │  ✅ Preserves key info   ❌ Summary may miss  │
  │                            important details  │
  └──────────────────────────────────────────────┘

  Strategy 3: TOOL OUTPUT TRUNCATION
  ┌──────────────────────────────────────────────┐
  │  A 2000-line file read consumes ~6K tokens.   │
  │  After the agent has used the content, replace│
  │  the full output with a truncated version:    │
  │                                               │
  │  Before: [full 2000-line file contents]       │
  │  After:  "[file auth.ts — 2000 lines — see   │
  │           earlier turn for full content]"     │
  │                                               │
  │  ✅ Huge space savings   ✅ Key info preserved │
  └──────────────────────────────────────────────┘
```

**The builder's implication** [High confidence]: Claude Code uses automatic conversation compaction — when context approaches the limit, it summarizes older turns. Cursor truncates large tool outputs. These aren't just implementation details; they determine whether your agent can handle 50-turn sessions or degrades after 20. If you're building an agent, plan your compaction strategy from the start.

### Context Budget Allocation: Spending Tokens Wisely

A builder thinks about context space as a budget to allocate across competing needs:

```
  Context Budget Allocation Framework
  ════════════════════════════════════

  Total Budget: 128K tokens (typical)

  ┌────────────────────────────────────────────────┐
  │                                                │
  │  FIXED COSTS (must pay every turn):            │
  │  ┌──────────────────────────────────────────┐  │
  │  │  System prompt:          2-5K tokens     │  │
  │  │  Tool definitions:       3-8K tokens     │  │
  │  │  Project config:         0.5-2K tokens   │  │
  │  │  Safety/framing:         0.5-1K tokens   │  │
  │  │                          ─────────────   │  │
  │  │  Subtotal:               6-16K tokens    │  │
  │  └──────────────────────────────────────────┘  │
  │                                                │
  │  VARIABLE COSTS (grow with usage):             │
  │  ┌──────────────────────────────────────────┐  │
  │  │  Conversation history:   0-80K tokens    │  │
  │  │  Retrieved context:      0-10K tokens    │  │
  │  │  Current message:        0.02-2K tokens  │  │
  │  └──────────────────────────────────────────┘  │
  │                                                │
  │  OUTPUT RESERVATION:                           │
  │  ┌──────────────────────────────────────────┐  │
  │  │  Model response:         4-16K tokens    │  │
  │  │  (must leave room for the model to think │  │
  │  │   and generate tool calls)               │  │
  │  └──────────────────────────────────────────┘  │
  │                                                │
  └────────────────────────────────────────────────┘

  The builder's question: given these constraints,
  how many tools can I offer? How long can sessions
  run? How much context can I retrieve?
```

### Token Economics: The Math That Determines Viability

For production agents, token usage directly translates to cost. Understanding the economics is essential for builder decisions:

```
  Token Economics for Agent Builders (approximate, early 2026)
  ══════════════════════════════════════════════════════════

  Typical costs per million tokens (input / output):

  Claude Sonnet 4:    $3 / $15
  GPT-4o:             $2.50 / $10
  Claude Haiku:       $0.25 / $1.25
  GPT-4o-mini:        $0.15 / $0.60

  ─────────────────────────────────────────────────

  A typical 20-turn agent session:
  ┌──────────────────────────────────────────────┐
  │  Input tokens:  ~50K  (system + history)      │
  │  Output tokens: ~10K  (reasoning + tool calls)│
  │                                               │
  │  With Claude Sonnet 4:                        │
  │    Input:  50K × $3/M  = $0.15                │
  │    Output: 10K × $15/M = $0.15                │
  │    Total per session:    ~$0.30               │
  │                                               │
  │  With prompt caching (90% hit on 8K prefix):  │
  │    Cached: 8K × 20 turns × $0.3/M = $0.05    │
  │    Savings: ~30% on input costs               │
  │    Total per session:    ~$0.24               │
  │                                               │
  │  With GPT-4o-mini for simple tasks:           │
  │    Total per session:    ~$0.02               │
  └──────────────────────────────────────────────┘

  The builder's decision: route simple tasks to
  cheap models, complex tasks to expensive ones.
  This is "model routing" — covered in Chapter 20.
```

**The builder's implication** [High confidence]: Token costs determine whether your agent is economically viable. A consumer coding agent at $0.30/session is fine for individual developers. An enterprise agent handling 10,000 tasks/day at $0.30 each costs $3,000/day. Model routing (cheap model for easy decisions, expensive model for hard ones), prompt caching, and context management aren't optional optimizations — they're existential for production agents.

## The Practical Takeaways

Understanding these mechanics leads to concrete changes in how you work with agents:

**1. Give agents verification criteria.** Tests, linter checks, type checking — agents need feedback loops to know if their changes work. A task with a failing test is dramatically easier for an agent than one with no way to verify correctness. The agent loop depends on the "observe" step having something meaningful to observe.

**2. Keep configuration files concise.** Your CLAUDE.md or `.cursorrules` compete for the same context window as the conversation, tool definitions, and code. A 2,000-line config file doesn't just waste space — its instructions land in the "lost in the middle" zone where they're more likely to be ignored. Aim for focused, prioritized instructions that fit the instruction budget.

**3. Put important instructions at the beginning and end, not buried in the middle.** If your configuration file has 30 rules, the ones at the top and bottom get the most attention. Structure accordingly — lead with your most critical conventions, close with your most important warnings.

**4. Understand that agents read files on demand, not upfront.** You can guide exploration by mentioning specific file paths, function names, or directory structures in your prompt. "The bug is in `src/auth/login.py` around the password comparison" saves the agent 3-4 exploration turns.

**5. The agent loop means failures are recoverable.** Don't panic at the first error. The observe-think-act cycle is designed to handle failures — the agent reads the error, adjusts its approach, and tries again. A test failure on the first attempt is normal, not a sign that something is broken.

**6. Context fills up over long sessions — start fresh for new major tasks.** After 30-40 turns, the conversation history dominates the context window. Summarization and truncation keep things running, but fidelity degrades. When you shift to an unrelated task, a new session gives the agent a clean whiteboard.

**7. System prompts you can't see are shaping behavior.** When an agent refuses a request or behaves unexpectedly, the trust hierarchy explains why. The model creator's safety rules override everything. The operator's system prompt shapes the agent's personality and constraints. Your instructions work within those boundaries, not above them.

## So Far, Here's the Story...

In Chapter 10, we mapped the landscape of coding agents — terminal agents, IDE agents, and autonomous agents — and saw what's actually working in practice. Now we've gone beneath the surface to understand *why* they work the way they do. The agent loop (observe-think-act-repeat) with just two primitive tools (shell and file editing) explains how agents accomplish complex tasks through simple, iterative steps. Context windows — the invisible whiteboard — explain why sessions degrade over time and why concise configuration matters more than exhaustive documentation. The trust hierarchy explains why agents sometimes refuse requests. And the instruction budget explains why your configuration file needs to be focused: you're sharing a limited capacity with the system prompt, tool definitions, and conversation history. All of these mechanics point to the same conclusion: the way you *configure* your agent matters enormously. The next chapter dives into exactly that — configuration files that have been battle-tested across thousands of real projects.

---

[<< Previous: Coding Agents Today](10-coding-agents.md) | [Next: Configuration Files That Are Battle-Tested >>](12-configuration-files-battle-tested.md)
