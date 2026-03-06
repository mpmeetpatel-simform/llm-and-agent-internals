# Chapter 13: Sub-Agents, Background Agents, and Skills — The Multi-Agent Revolution

[<< Previous: Configuration Files That Are Battle-Tested](12-configuration-files-battle-tested.md) | [Next: Prompting Agents — What Genuinely Works >>](14-prompting-agents.md)

---

## Beyond Single Agents — Why Multiple Minds Work Better

Every coding agent we've discussed so far has been a single mind working alone. One LLM, one context window, one conversation. That's like having one developer handle your entire project: frontend, backend, database migrations, security audit, and deployment. Eventually they hit a wall.

The wall is **context pollution**. As a single agent works through a complex task, its context window fills up with the debris of every step. By turn 40, the "whiteboard" (Chapter 12) is cluttered with stale file contents, abandoned approaches, and error logs from three strategies ago. Performance degrades. The agent forgets the original plan. It starts repeating itself.

```
  The Context Pollution Problem
  ════════════════════════════════════════════════════════

  Turn 1-10: Agent is sharp, focused
  ┌──────────────────────────────────────────────────┐
  │  [system prompt] [task] [file A] [test output]   │
  │                                                  │
  │  Plenty of room. Clear thinking.                 │
  └──────────────────────────────────────────────────┘

  Turn 20-30: Getting crowded
  ┌──────────────────────────────────────────────────┐
  │  [system][task][fileA][tests][fileB][error1]      │
  │  [fileC][fix attempt 1][fileD][error2][grep       │
  │  results][fileE][fix attempt 2][more tests]       │
  │  ... getting noisy in here ...                    │
  └──────────────────────────────────────────────────┘

  Turn 40+: Context is polluted
  ┌──────────────────────────────────────────────────┐
  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
  │▓ stale code ▓ old errors ▓ abandoned plans ▓▓▓▓▓│
  │▓▓▓▓▓ where was I? what was the task? ▓▓▓▓▓▓▓▓▓▓│
  │▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
  └──────────────────────────────────────────────────┘

  The fix: don't cram everything into ONE window.
  Give separate tasks to separate agents,
  each with a FRESH context window.
```

The solution is the same one humans discovered millennia ago: divide the work. Instead of one agent juggling everything, a lead agent coordinates a team of specialists, each working with a clean context focused on a single problem.

## The Orchestrator-Worker Pattern

This is the architecture that actually works. A lead agent — the orchestrator — breaks down a complex task into pieces. It delegates each piece to a **sub-agent** (also called a worker). Each sub-agent gets its own fresh context window, does its job, and reports back. The orchestrator synthesizes the results.

Think of it like a senior architect who doesn't lay every brick. They study the blueprints, decide what needs to happen, hand off the plumbing to the plumber, the wiring to the electrician, and the foundation work to the concrete team. Each specialist focuses on their domain without being distracted by the others.

```
  The Orchestrator-Worker Pattern
  ════════════════════════════════════════════════════════

                   YOU
                    │
                    ▼
          ┌─────────────────┐
          │   ORCHESTRATOR   │
          │   (Lead Agent)   │
          │                 │
          │  "I need to:    │
          │   1. Research   │
          │   2. Fix API    │
          │   3. Update UI  │
          │   4. Run tests" │
          └───────┬─────────┘
                  │
        ┌─────────┼─────────┬──────────┐
        ▼         ▼         ▼          ▼
  ┌───────────┐ ┌──────────┐ ┌────────┐ ┌─────────┐
  │ 🔍 Worker │ │ 🔧 Worker│ │🎨 Worker│ │🧪 Worker│
  │  (Explore)│ │  (API)   │ │  (UI)  │ │ (Tests) │
  │           │ │          │ │        │ │         │
  │ Fresh     │ │ Fresh    │ │ Fresh  │ │ Fresh   │
  │ 200K ctx  │ │ 200K ctx │ │200K ctx│ │200K ctx │
  └─────┬─────┘ └────┬─────┘ └───┬────┘ └────┬────┘
        │            │           │            │
        └────────────┴─────┬─────┴────────────┘
                           ▼
                 ┌───────────────────┐
                 │   ORCHESTRATOR    │
                 │  combines results │
                 │  reports to you   │
                 └───────────────────┘

  Each worker gets its OWN 200K context window.
  No cross-contamination. No pollution.
  4 agents = up to 800K tokens of working memory.
```

**What the evidence shows**: Claude Code's sub-agent architecture scores 72.5% on SWE-bench, and teams using it report 90.2% better performance than single-agent approaches on complex research tasks. In day-to-day work, teams consistently report 3-4x productivity gains when sub-agents are properly configured.

There are costs. Each sub-agent carries roughly 20K tokens of overhead (its own system prompt, tool definitions, and task description). Parallelism caps at around 10 concurrent sub-agents before coordination overhead outweighs the benefits. But for complex, multi-faceted tasks, the gains are substantial.

## Three Execution Patterns That Work

Sub-agents aren't a single trick. There are three distinct patterns, and knowing which one to use is the difference between a 3x speedup and a tangled mess.

### Pattern 1: Parallel Execution

Use this when tasks are **independent** — they touch different files, different domains, different concerns. No task needs the output of another.

```
  Pattern 1: Parallel — Independent Domains
  ════════════════════════════════════════════════════════

            ┌──────────────────────┐
            │     ORCHESTRATOR     │
            │ "Build the feature"  │
            └──────────┬───────────┘
                       │
          ┌────────────┼────────────┐
          ▼            ▼            ▼
    ┌───────────┐ ┌──────────┐ ┌──────────┐
    │ FRONTEND  │ │ BACKEND  │ │ DATABASE │
    │           │ │          │ │          │
    │ React     │ │ API      │ │ Schema   │
    │ components│ │ endpoints│ │ migration│
    │ + styles  │ │ + logic  │ │ + seeds  │
    └─────┬─────┘ └────┬─────┘ └────┬─────┘
          │            │            │
          ▼            ▼            ▼
       [done]       [done]       [done]
          │            │            │
          └────────────┴────────────┘
                       ▼
              All three complete
              roughly simultaneously

  Total time: ~max(frontend, backend, database)
  Instead of: frontend + backend + database
```

**Real example**: "Add a user profile feature" — one sub-agent builds the React form, another writes the API endpoint, a third creates the database migration. They can all run simultaneously because they touch completely separate files.

**When it breaks**: If two sub-agents try to edit the same file, you get conflicts. The orchestrator must ensure non-overlapping file boundaries.

### Pattern 2: Sequential Execution

Use this when there are **dependencies** — each step needs the output of the previous one.

```
  Pattern 2: Sequential — Dependency Chain
  ════════════════════════════════════════════════════════

  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
  │  Step 1:     │     │  Step 2:     │     │  Step 3:     │
  │  DB Schema   │────►│  API Layer   │────►│  Frontend    │
  │              │     │              │     │              │
  │  Creates the │     │  Reads the   │     │  Calls the   │
  │  tables that │     │  schema from │     │  API that    │
  │  Step 2      │     │  Step 1 to   │     │  Step 2      │
  │  depends on  │     │  build       │     │  created     │
  │              │     │  endpoints   │     │              │
  └──────────────┘     └──────────────┘     └──────────────┘

  Each step starts AFTER the previous one completes.
  The orchestrator passes key outputs forward.
```

**Real example**: "Redesign the authentication system" — the schema must exist before the API can reference it, and the API must exist before the frontend can call it.

### Pattern 3: Background Execution

Use this when you don't need the result immediately. Fire off a task and keep working on something else.

```
  Pattern 3: Background — Non-Blocking
  ════════════════════════════════════════════════════════

  ┌──────────────────────────────┐
  │  YOU (working on feature X)  │
  │                              │
  │  "Also, audit the codebase  │
  │   for security issues"       │
  │             │                │
  │             ▼                │
  │   [sent to background]       │     ┌──────────────┐
  │                              │     │  🔍 BACKGROUND│
  │   You keep coding...        │     │  AGENT        │
  │   ...                       │     │              │
  │   ...                       │     │  Scanning... │
  │   ...                       │     │  Analyzing...│
  │   ...                       │     │  Writing     │
  │   "Feature X done!"         │     │  report...   │
  │                              │     │              │
  │   Oh, the audit finished!   │◄────│  "Found 3    │
  │   Let me review it.         │     │   issues"    │
  └──────────────────────────────┘     └──────────────┘

  You stayed productive the entire time.
```

**Best for**: Research, documentation generation, security audits, code quality reports, dependency analysis — anything where you don't need the answer in the next 30 seconds.

**Keep in foreground**: File modifications that need immediate review, sequential dependency chains, anything where the agent's output directly shapes your next step.

## Built-In Sub-Agent Types

Both Claude Code and Cursor ship with specialized sub-agent types, each tuned for a different kind of work.

```
  Built-In Sub-Agent Types
  ════════════════════════════════════════════════════════

  CLAUDE CODE                        CURSOR
  ─────────────────────────────      ─────────────────────
  ┌───────────────────────────┐     ┌────────────────────┐
  │  Explore (Haiku)          │     │  explore           │
  │  Fast codebase search.    │     │  Fast codebase     │
  │  "Find all files that     │     │  search. Glob,     │
  │  import the auth module"  │     │  grep, semantic    │
  │                           │     │  search.           │
  ├───────────────────────────┤     ├────────────────────┤
  │  GeneralPurpose (Sonnet)  │     │  generalPurpose    │
  │  Complex multi-step       │     │  Complex tasks     │
  │  tasks. Research, code    │     │  requiring         │
  │  generation, analysis.    │     │  multiple steps.   │
  │                           │     │                    │
  ├───────────────────────────┤     ├────────────────────┤
  │  Shell                    │     │  shell             │
  │  Command execution.       │     │  Command           │
  │  Git operations, builds,  │     │  execution         │
  │  test runs.               │     │  specialist.       │
  │                           │     │                    │
  ├───────────────────────────┤     ├────────────────────┤
  │  Browser                  │     │  browser-use       │
  │  Web browsing, testing,   │     │  Navigate pages,   │
  │  fetching documentation.  │     │  interact, test    │
  │                           │     │  web apps.         │
  └───────────────────────────┘     └────────────────────┘
```

The key insight is the **model selection per agent type**. Claude Code's Explore sub-agent uses Haiku (a fast, cheap model) because codebase search doesn't need deep reasoning — it needs speed. The GeneralPurpose agent uses Sonnet (a more capable model) because complex tasks demand stronger reasoning. The orchestrator itself typically runs on the most powerful model available (Opus). This tiered approach keeps costs reasonable while maximizing capability where it matters.

**When to use each**:

- **Explore** — "What files handle authentication?" "Find all usages of the deprecated API." Any question about the codebase's structure or contents.
- **GeneralPurpose** — "Research how rate limiting is implemented and suggest an approach." "Refactor the error handling across these modules." Tasks requiring judgment.
- **Shell** — "Run the test suite and report results." "Build the Docker image." Tasks that are primarily about executing commands.
- **Browser** — "Check if the login page renders correctly." "Fetch the API documentation from this URL." Tasks involving web interaction.

## Custom Sub-Agents — Building Your Own Specialists

Built-in types cover common cases. But the real power comes from defining your own specialists — agents with specific expertise, access controls, and behavioral guidelines tailored to your project.

### Where to Define Them

Custom agents live in well-known directories:

```
  Custom Agent Locations
  ════════════════════════════════════════════════════════

  PROJECT-LEVEL (shared with your team):
  ┌─────────────────────────────────────┐
  │  your-project/                      │
  │  └── .claude/                       │
  │      └── agents/                    │
  │          ├── code-reviewer.md       │
  │          ├── security-auditor.md    │
  │          └── test-runner.md         │
  └─────────────────────────────────────┘

  USER-LEVEL (personal, all projects):
  ┌─────────────────────────────────────┐
  │  ~/.claude/                         │
  │  └── agents/                        │
  │      ├── debugger.md                │
  │      └── docs-writer.md             │
  └─────────────────────────────────────┘

  Cursor uses a similar pattern:
  ┌─────────────────────────────────────┐
  │  your-project/                      │
  │  └── .cursor/                       │
  │      └── agents/                    │
  │          └── specialist-name.md     │
  └─────────────────────────────────────┘
```

### Anatomy of a Custom Agent

A custom agent definition is a Markdown file with a few key sections: a name so the orchestrator knows what to call it, a description so the orchestrator knows when to use it, a system prompt that shapes its behavior, and an optional list of tools it can access.

Here's a real example — a code reviewer agent:

```markdown
# Code Reviewer

## Description
Reviews code changes for quality, consistency, and potential bugs.
Use this agent when reviewing pull requests or before committing
significant changes.

## System Prompt
You are a senior code reviewer. Your job is to review code changes
and provide actionable feedback. Focus on:
- Logic errors and edge cases
- Naming clarity and consistency
- Missing error handling
- Performance pitfalls
- Test coverage gaps

Be specific. Point to exact lines. Suggest concrete fixes.
Do NOT nitpick formatting — the linter handles that.

## Allowed Tools
- Read files
- Grep / search
- NO file editing (you review, you don't fix)
```

Notice the last line: the code reviewer is explicitly denied write access. This is intentional. A reviewer that also fixes creates conflicts with the main agent. Separation of concerns applies to AI teams too.

### Custom Agents That Teams Actually Use

Patterns that teams report working well: **code-reviewer** (reviews diffs for bugs and edge cases, read-only, no edits), **security-auditor** (scans for injection, XSS, and exposed secrets, reports only), **test-runner** (runs test suite, interprets failures, suggests fixes, shell access only), **debugger** (reproduces bugs, traces root cause, proposes minimal fix), and **docs-writer** (generates or updates documentation from code changes).

The best practice: start with one custom agent. Get it working reliably. Then add more. Don't design a fleet of twelve agents on day one.

Custom agents can also be defined programmatically via SDKs for CI/CD pipelines and automated workflows, but the Markdown-file approach is where most teams start.

## Agent Skills — Portable Expertise

Configuration files (Chapter 12) tell an agent about your project. Custom agents define specialist roles. **Skills** fill the remaining gap: portable, reusable packages that teach an agent how to perform a specific domain task, step by step.

```
  Config Files vs. Custom Agents vs. Skills
  ════════════════════════════════════════════════════════

  CONFIG FILE              CUSTOM AGENT           SKILL
  (CLAUDE.md)              (.claude/agents/)      (SKILL.md)
  ┌──────────────────┐    ┌──────────────────┐   ┌──────────────────┐
  │ "Who we are"     │    │ "A specialist    │   │ "How to DO a     │
  │                  │    │  role"           │   │  specific thing" │
  │ Static project   │    │                  │   │                  │
  │ context. Loaded  │    │ Persona + tools. │   │ Step-by-step     │
  │ every session.   │    │ Called when its   │   │ instructions.    │
  │                  │    │ expertise is     │   │ Loaded on        │
  │ WHAT is true     │    │ needed.          │   │ demand.          │
  │ about this       │    │                  │   │                  │
  │ project.         │    │ WHO to be.       │   │ HOW to do it.    │
  └──────────────────┘    └──────────────────┘   └──────────────────┘
```

### The SKILL.md Format

A skill is defined in a `SKILL.md` file — plain Markdown with optional YAML frontmatter. The format is designed to be readable by both humans and agents.

```markdown
---
name: "Create Cursor Rule"
description: "Guide for creating .cursor/rules/ files"
triggers:
  - "create a rule"
  - "add coding standards"
  - "set up project conventions"
---

# Create Cursor Rule

## When to Use
Use this skill when the user wants to create persistent
AI guidance for their project.

## Steps

1. Ask the user what behavior they want to standardize
2. Check if `.cursor/rules/` directory exists
3. Read existing rules to avoid duplication
4. Create a new `.mdc` file with the appropriate frontmatter
5. Verify the rule is discoverable by listing the directory

## Key Details
- Rules use `.mdc` extension (Markdown with Components)
- Include `globs` in frontmatter for file-specific rules
- Keep rules concise — under 500 tokens each
```

### How Skills Are Discovered and Used

The lifecycle is automatic. The agent scans known directories (`.agents/skills/`, `.cursor/skills/`, `~/.cursor/skills/`) for skill files. When a user sends a message, the agent matches the intent against skill descriptions and, if a relevant skill exists, reads and follows it step by step.

```
  Skill Lifecycle
  ════════════════════════════════════════════════════════

  User: "Create a rule for my project"
    │
    ▼
  Agent scans skill directories → finds match
    │
    ▼
  Reads SKILL.md → follows steps 1 through 5
    │
    ▼
  Task complete. Skill guided the entire process.
```

Skills can also be invoked manually with `/` and selecting from a list. But automatic discovery is what makes them powerful: the agent recognizes when a skill is relevant without being asked.

### Why Skills Are Token-Efficient

A common objection: "Doesn't loading all those skill files eat up my context window?" The answer is no, because skills use **Dynamic Context Discovery**. The agent reads only the skill's metadata (name, description, triggers) at startup — a few tokens each. The full step-by-step instructions are loaded only when the skill is actually activated. Resources referenced by the skill (templates, examples, reference files) are loaded on demand as each step executes.

This is the difference between carrying every reference book into an exam versus having a librarian who fetches the one you need when you ask.

### When to Create a Skill vs. a Rule

- **Create a rule** when you want to establish a standard that applies broadly: "Always use functional components." "Never commit `.env` files." Rules are passive — they influence behavior across all interactions.
- **Create a skill** when you want to teach a procedure: "How to set up a new microservice in our architecture." "How to create a database migration." Skills are active — they guide a specific workflow from start to finish.

## Background Agents — Fire and Forget

Sub-agents are launched by the orchestrator within a session. Background agents are different: they run independently, outside your current conversation, often for minutes or hours. You start them, switch to other work, and come back to results.

In **Claude Code**, press `Ctrl+B` to send a running agent to the background. It keeps working in a separate process. Use `/tasks` to monitor progress. In **Cursor**, Background Agent launches a task that runs independently while you keep coding. **OpenAI Codex** is background-first by design: you describe a task, Codex works in a sandboxed cloud environment, and produces a pull request when done. You never watch it work — you only review the result.

```
  Background Agent Decision Guide
  ════════════════════════════════════════════════════════

  GOOD FOR BACKGROUND                 KEEP IN FOREGROUND
  ┌────────────────────────┐          ┌────────────────────────┐
  │                        │          │                        │
  │  Research / exploration│          │  File edits needing    │
  │  Documentation updates │          │  immediate review      │
  │  Security audits       │          │                        │
  │  Test generation       │          │  Sequential chains     │
  │  Dependency analysis   │          │  where steps depend    │
  │  Code quality reports  │          │  on each other         │
  │  TODO/FIXME roundups   │          │                        │
  │                        │          │  Architectural         │
  │                        │          │  decisions requiring   │
  │                        │          │  your judgment         │
  │                        │          │                        │
  └────────────────────────┘          └────────────────────────┘
```

The rule of thumb: if you'd be comfortable assigning the task to a junior developer and reviewing their pull request later, background it. If you'd want to sit next to them and guide every decision, keep it in the foreground.

## Agent Teams (Experimental)

Everything above — sub-agents, background agents, skills — is battle-tested. What follows is not. Agent teams represent the experimental frontier, available in limited form as of early 2026.

The distinction matters. Sub-agents are like contractors sent on separate errands — the orchestrator dispatches them, they work independently, and they report back. They don't talk to each other. Agent teams are like a project team sitting in the same room — they share a task list, send messages to each other directly, and coordinate in real time.

```
  Sub-Agents vs. Agent Teams
  ════════════════════════════════════════════════════════

  SUB-AGENTS (proven):

       Orchestrator
       ┌─────────┐
       │ "Do A"  │──────► Agent A (works alone, reports back)
       │ "Do B"  │──────► Agent B (works alone, reports back)
       │ "Do C"  │──────► Agent C (works alone, reports back)
       └─────────┘
       No communication between A, B, C.


  AGENT TEAMS (experimental):

       ┌─────────┐    ┌─────────┐    ┌─────────┐
       │ Agent A  │◄──►│ Agent B  │◄──►│ Agent C  │
       │          │    │          │    │          │
       └────┬─────┘    └────┬─────┘    └────┬─────┘
            │               │               │
            └───────────────┴───────────────┘
                    Shared task list
                    Direct messaging
                    Coordinated work
```

Agent teams use native integration points — shared task lists that all team members can read and update, and direct messaging between agents without going through a central coordinator. The analogy is the difference between a general issuing orders to disconnected battalions and a squad that communicates via radio.

This is genuinely interesting but genuinely early. Mark it as something to watch, not something to depend on.

## What's Battle-Tested vs. What's Experimental

Here is where things stand as of February 2026. Honest assessment, no hedging.

```
  Maturity Scorecard — February 2026
  ════════════════════════════════════════════════════════

  CAPABILITY                STATUS        EVIDENCE
  ───────────────────────────────────────────────────────

  Sub-agents                PROVEN        72.5% SWE-bench,
  (orchestrator-worker)                   3-4x productivity
                                          gains in teams

  Background agents         PROVEN        Reliable for
  (fire-and-forget)        (for right     research, docs,
                            tasks)        audits, tests

  Agent skills              PROVEN        Cursor & Claude
  (SKILL.md)               (ecosystem     Code both support.
                            growing)      Format is stable.

  Custom agent              WORKS         Requires iteration.
  definitions                             Start with one,
  (.claude/agents/)                       refine, add more.

  Built-in sub-agent        PROVEN        Explore, General,
  types                                   Shell, Browser all
                                          reliable.

  Parallel execution        PROVEN        Up to ~10 agents.
                                          Needs non-overlapping
                                          file boundaries.

  Agent teams               EARLY         Interesting but not
  (shared task lists,                     ready for production
   direct messaging)                      workloads yet.

  ───────────────────────────────────────────────────────

  Legend:
  PROVEN    = teams depend on this daily
  WORKS     = reliable with effort and iteration
  EARLY     = promising but not production-ready
```

The practical takeaway: sub-agents and background agents are ready for daily use. Skills are ready but the ecosystem of shared, community-built skills is still young. Custom agent definitions work but require experimentation to get right. Agent teams are a preview of where things are heading, not where they are.

## So Far, Here's the Story...

From the dream of talking machines through every layer we've built — learning from data, Transformers, LLMs, tools, agents, MCP, coding agents, their mechanics, context windows, system prompts, prompt assembly, and configuration files — we've now arrived at the multi-agent frontier. The single-agent model hit its ceiling: context pollution, degraded performance over long tasks, no parallelism. The orchestrator-worker pattern solved this by giving each sub-agent a fresh context window for its piece of the work. Three execution patterns emerged as reliable: parallel for independent tasks, sequential for dependency chains, background for non-blocking work. Built-in sub-agent types (Explore, GeneralPurpose, Shell, Browser) handle common cases; custom agents let you build specialists for your project. Agent skills introduced portable, step-by-step expertise that agents discover and follow automatically. Background agents let you fire off research and audits without blocking your workflow. Agent teams — still experimental — hint at a future where agents coordinate directly rather than through a central orchestrator. The evidence is clear: multi-agent approaches deliver real gains (72.5% SWE-bench, 3-4x productivity) when applied to the right problems. But all of these agents need to be told what to do — and how you tell them matters enormously. The next chapter tackles the art of prompting agents: what genuinely works, what doesn't, and why.

---

[<< Previous: Configuration Files That Are Battle-Tested](12-configuration-files-battle-tested.md) | [Next: Prompting Agents — What Genuinely Works >>](14-prompting-agents.md)
