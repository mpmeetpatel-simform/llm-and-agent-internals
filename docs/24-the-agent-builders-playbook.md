# Chapter 24: The Agent Builder's Playbook — Patterns and Anti-Patterns

[<< Previous: Computer Use and Browser Agents](23-computer-use-and-browser-agents.md)

---

## The Patterns That Survive Production

After 24 chapters — from the dream of talking machines to building, evaluating, and deploying agents — this final chapter distills the hard-won lessons into a playbook. These patterns aren't theoretical; they're what production agent teams converge on after shipping, debugging, and iterating.

## The 10 Patterns That Work

### Pattern 1: The Verification Loop

**The single highest-leverage pattern in agent engineering.**

```
  The Verification Loop
  ═════════════════════

  Change something → Verify it worked → If not, fix it

  ┌──────────────────────────────────────────────────┐
  │  Agent edits code                                 │
  │       │                                           │
  │       ▼                                           │
  │  Agent runs tests / linter / type check           │
  │       │                                           │
  │  ┌────┴────┐                                      │
  │  │ Pass?   │                                      │
  │  └──┬───┬──┘                                      │
  │    YES  NO                                        │
  │     │    │                                        │
  │     ▼    ▼                                        │
  │   Done  Read error → Fix → Verify again           │
  └──────────────────────────────────────────────────┘

  Without verification: agent HOPES code is correct.
  With verification: agent KNOWS code is correct.

  This one pattern accounts for most of the quality
  difference between demo agents and production agents.
```

### Pattern 2: Read Before Write

Always read the current state of a file before editing it. Sounds obvious, but agents frequently try to edit based on assumptions or stale context.

### Pattern 3: Narrow Tools Over Broad Tools

```
  Tool Design: Narrow vs. Broad
  ═════════════════════════════

  BROAD (tempting but unreliable):
  ┌──────────────────────────────────────────────────┐
  │  modify_code(file, instruction)                   │
  │  "Make the file do what the instruction says"     │
  │                                                   │
  │  Problem: unbounded, hard to verify, unpredictable│
  └──────────────────────────────────────────────────┘

  NARROW (boring but reliable):
  ┌──────────────────────────────────────────────────┐
  │  str_replace(file, old_text, new_text)            │
  │  "Replace exactly this text with that text"       │
  │                                                   │
  │  Benefit: deterministic, verifiable, reversible   │
  └──────────────────────────────────────────────────┘

  Principle: tools should do ONE thing precisely.
  Let the LLM compose simple tools into complex behavior.
```

### Pattern 4: Idempotent Tools

A tool is **idempotent** if calling it twice with the same arguments produces the same result. This is critical because agents retry and sometimes duplicate tool calls.

```
  Idempotent: str_replace("file.ts", "old", "new")
    First call: replaces "old" with "new" ✅
    Second call: "old" not found → error (safe) ✅

  NON-Idempotent: append("file.ts", "new line")
    First call: adds one line ✅
    Second call: adds ANOTHER line ❌ (duplication!)
```

### Pattern 5: Bounded Output

Never let a tool return unbounded output. A file read that returns 10,000 lines consumes the entire context window. Truncate, paginate, or summarize.

### Pattern 6: Actionable Error Messages

```
  Error Message Quality
  ═════════════════════

  BAD:  "Error"
  BAD:  "Operation failed"
  BAD:  [10-line stack trace]

  GOOD: "Error: text not found in src/auth.ts.
         The file has 200 lines. Did you copy
         the text exactly, including whitespace?"

  GOOD: "Error: file not found at /project/src/auth.ts.
         Available files: auth.tsx, auth.test.ts, index.ts"

  Actionable errors tell the model:
  1. WHAT went wrong
  2. WHERE (which file, which line)
  3. HOW to fix it (or what to try next)
```

### Pattern 7: The Specification Pattern

Before writing code, write what the agent should do. This is the agent-builder equivalent of test-driven development.

```
  Agent Specification
  ═══════════════════

  BEFORE coding the agent:

  "This agent should:
   1. Take a GitHub issue URL as input
   2. Read the issue description
   3. Clone the repo and set up the environment
   4. Locate relevant files using grep/semantic search
   5. Implement a fix
   6. Run the existing test suite
   7. If tests pass, create a PR with the fix
   8. If tests fail, retry up to 3 times
   9. Report success/failure with a summary

   It should NOT:
   - Modify test files
   - Push to main/master
   - Make changes outside the relevant module
   - Spend more than $2 per task"

  This specification becomes:
  - The system prompt (behavior rules)
  - The eval suite (test cases)
  - The monitoring criteria (what to track)
```

### Pattern 8: Progressive Autonomy

Start with maximum human oversight, gradually reduce it as the agent proves reliable.

### Pattern 9: The 80/20 Rule for Agents

Handle the 80% common cases perfectly. For the 20% edge cases, escalate to a human or a more capable model. Don't try to handle everything — focus on reliability for the common path.

### Pattern 10: Cost-Aware Architecture

```
  Cost-Aware Design Decisions
  ═══════════════════════════

  ┌──────────────────────────────────────────────────┐
  │  DECISION              COST IMPACT               │
  │                                                   │
  │  Model routing         -50 to -70% cost           │
  │  Prompt caching        -20 to -30% on input       │
  │  Output truncation     -30 to -50% on context     │
  │  Early exit detection  -10 to -30% on turns       │
  │  Windowed file reads   -40 to -60% on file reads  │
  │                                                   │
  │  Combined effect: 3-5x cost reduction             │
  │  without quality loss.                            │
  └──────────────────────────────────────────────────┘
```

## The Compound Reliability Problem

This is the most important math in agent engineering:

```
  Compound Reliability
  ════════════════════

  If each step succeeds with probability p,
  and the task requires n steps:

  P(success) = p^n

  ┌────────────────────────────────────────────────┐
  │  Steps    95% per step    90% per step          │
  │  ─────    ────────────    ────────────          │
  │  1        95.0%           90.0%                 │
  │  5        77.4%           59.0%                 │
  │  10       59.9%           34.9%                 │
  │  20       35.8%           12.2%                 │
  │  50       7.7%            0.5%                  │
  └────────────────────────────────────────────────┘

  AT 10 STEPS:
  • 95% per step → 60% overall (barely usable)
  • 90% per step → 35% overall (unreliable)
  • 99% per step → 90% overall (production-viable)

  THE IMPLICATION:
  Going from 95% to 99% per-step accuracy
  is the difference between a toy and a product.
```

**How to fight compound unreliability**:
1. **Reduce steps** — simpler architectures, more capable tools
2. **Increase per-step accuracy** — better prompts, better tools, better models
3. **Add verification** — catch and fix errors before they compound
4. **Add rollback** — git-based undo for when things go wrong

## Debugging Agent Failures: The Trace Analysis Method

```
  Systematic Agent Debugging
  ══════════════════════════

  When an agent fails, examine the trace:

  1. FIND THE FIRST WRONG STEP
     Read the trace turn by turn. Which was the
     first turn where the agent did something wrong?

  2. CLASSIFY THE FAILURE
     ┌──────────────────────────────────────────────┐
     │  Wrong tool chosen    → improve descriptions │
     │  Wrong arguments      → add examples/format  │
     │  Ignored tool result  → prompt emphasis       │
     │  Hallucinated info    → add verification step │
     │  Infinite loop        → add exit conditions   │
     │  Context overflow     → add compaction        │
     │  Model refusal        → adjust prompt framing │
     └──────────────────────────────────────────────┘

  3. FIX THE ROOT CAUSE
     Don't patch symptoms. If the agent chose the
     wrong tool, the fix is in the tool description,
     not in adding a retry.

  4. ADD AN EVAL CASE
     Every bug you fix becomes a test case.
     Your eval suite grows from real failures.
```

## The Anti-Patterns

### Anti-Pattern 1: The Swiss Army Prompt

Cramming every possible instruction into the system prompt. Result: the model follows none of them well because it's overloaded.

**Fix**: Prioritize ruthlessly. Keep the system prompt under 150 distinct instructions.

### Anti-Pattern 2: Whole-File Rewrites

Having the agent rewrite entire files when a surgical edit would do. Result: accidental deletions, wasted tokens, introduced bugs.

**Fix**: Always use string-replace style editing.

### Anti-Pattern 3: No Verification

Agent makes changes and reports success without checking. Result: broken code that *looks* right.

**Fix**: Always run tests, linter, or type-checker after edits.

### Anti-Pattern 4: Unlimited Autonomy

Giving the agent full system access with no boundaries. Result: deleted files, leaked credentials, unexpected network requests.

**Fix**: Sandbox from day one. Principle of least privilege.

### Anti-Pattern 5: Evaluating with Vibes

"The agent seems to work better now" instead of running an eval suite. Result: regressions ship undetected.

**Fix**: Build an eval suite (Chapter 19). Measure every change.

## The Agent Builder's Security Model

```
  Security Principles for Autonomous Agents
  ═══════════════════════════════════════════

  1. PRINCIPLE OF LEAST PRIVILEGE
     Give the agent the minimum access it needs.
     File access? Only the project directory.
     Network? Only the APIs it requires.
     Shell? Only specific allowed commands.

  2. DEFENSE IN DEPTH
     Don't rely on one layer:
     Path validation + Docker + network rules

  3. ASSUME THE MODEL WILL TRY UNEXPECTED THINGS
     Not maliciously — but models explore broadly.
     A model asked to "clean up the project" might
     try to delete node_modules, .git, or .env.

  4. LOG EVERYTHING
     Every tool call, every file access, every
     command execution. If something goes wrong,
     the logs tell you exactly what happened.

  5. REVERSIBLE BY DEFAULT
     Use git for all file changes. Every edit is
     undoable. Never make irreversible changes
     without explicit human approval.
```

## The Cost-Quality-Speed Triangle

```
  The Triangle That Governs Every Decision
  ═════════════════════════════════════════

           QUALITY
            /\
           /  \
          /    \
         / pick \
        /  two   \
       /          \
      /────────────\
    COST          SPEED

  HIGH QUALITY + FAST = EXPENSIVE
    (Use the best model, no caching, full context)

  HIGH QUALITY + CHEAP = SLOW
    (Use reasoning models, retry on failure, verify)

  FAST + CHEAP = LOWER QUALITY
    (Use small models, skip verification, accept errors)

  Every architecture decision is a point in this
  triangle. Know which corner you're optimizing for.
```

## The Road Ahead

You've now traveled from the dream of talking machines (Chapter 1) through the engineering of production-grade agents (Chapter 24). Here's what you can build:

```
  What You Can Build Now
  ═══════════════════════

  With Chapters 1-16:
  ├── Use any coding agent effectively
  ├── Write configuration files that work
  ├── Prompt agents for reliable results
  └── Understand why agents behave the way they do

  With Chapters 17-24:
  ├── Build a coding agent from scratch
  ├── Write production-quality system prompts
  ├── Evaluate agents rigorously
  ├── Deploy agents with proper observability
  ├── Choose the right architecture for each task
  ├── Fine-tune models for custom agent behavior
  ├── Build browser automation agents
  └── Debug and optimize agent systems systematically
```

The field is moving fast. Models get better every quarter. New architectures emerge monthly. But the fundamentals in this guide — the agent loop, tool design, verification, context management, evaluation — are stable. They've held true from the earliest ReAct experiments through today's production systems, and they'll continue to hold as the technology evolves.

Build something. Evaluate it. Ship it. Iterate.

---

[<< Previous: Computer Use and Browser Agents](23-computer-use-and-browser-agents.md)
