# Chapter 16: The Complete Toolkit — A Practical Decision Framework

[<< Previous: Advanced Techniques](15-advanced-techniques.md) | [Next: Building Your First Agent >>](17-building-your-first-agent.md)

---

## You Have All the Pieces

Over the past 15 chapters, you've built a remarkably deep understanding of how AI coding tools actually work. From the dream of talking machines through Transformers, tool calling, agents, and the full ecosystem of configuration files and advanced techniques -- you now know more about this technology than most people who use it every day.

But knowing how a hammer works, how a saw cuts, and how a level measures is not the same as knowing which tool to reach for when you're standing in front of a crooked shelf. That is what this chapter is: the field guide for daily decisions. Not more theory -- just practical answers to "what should I use, and when?"

```
  🧰 Individual Tools vs. Knowing What to Reach For
  ═══════════════════════════════════════════════════════════════

  HAVING THE TOOLS:              KNOWING WHICH TO USE:
  ┌──────────────────┐          ┌──────────────────────────────┐
  │  🔨 Hammer       │          │  "The shelf is crooked"      │
  │  🪚 Saw          │          │    Is it the wrong angle?    │
  │  📏 Level        │          │    ├── Yes → 📏 Level it     │
  │  🔧 Wrench       │          │    └── No                    │
  │                  │          │    Is the board too long?    │
  │  "I have tools!" │          │    ├── Yes → 🪚 Cut it       │
  │  ≠               │          │    └── No → 🔨 Nail it in   │
  │  "I know what    │          │                              │
  │   I'm doing"     │          │  "I know what to do."        │
  └──────────────────┘          └──────────────────────────────┘
```

## The Decision Framework -- Which Tool for Which Job

### Choosing Your Agent

Not all coding agents are built for the same work. The following decision tree helps you pick the right one for what you are doing right now.

```
  🗺️ The Agent Decision Tree
  ═══════════════════════════════════════════════════════════════

                        What kind of task?
                              │
              ┌───────────────┼───────────────┐
              │               │               │
              ▼               ▼               ▼
        Daily coding     Complex work     Well-defined,
        in a project     that needs       standalone task
                         deep control
              │               │               │
              ▼               ▼               ▼
        ┌───────────┐   ┌───────────┐   ┌───────────┐
        │ IDE AGENT │   │ TERMINAL  │   │AUTONOMOUS │
        │           │   │  AGENT    │   │  AGENT    │
        │ Cursor    │   │           │   │           │
        │ Copilot   │   │ Claude    │   │ Codex     │
        │ Windsurf  │   │   Code    │   │ Devin     │
        │           │   │ Aider     │   │           │
        └─────┬─────┘   └─────┬─────┘   └─────┬─────┘
              │               │               │
              ▼               ▼               ▼
        Best for:        Best for:        Best for:
        • Iterating      • Multi-file     • Bug fixes with
          on code          refactors        clear repro steps
        • Quick fixes    • Deep debug     • Migrations with
        • Exploring        sessions         test suites
          codebases      • Full control   • Tasks you can
        • UI work          over every       verify with
                           step             automated tests

        Cost: $$         Cost: $$$        Cost: $$$
        Speed: Fast      Speed: Medium    Speed: Slow
        Control: Medium  Control: High    Control: Low
```

These categories are not rigid -- many developers run Claude Code in a terminal tab within Cursor. The key question is: do you need to see and steer every step (terminal), do you want fluid back-and-forth in your editor (IDE), or can you hand it off and walk away (autonomous)?

### Choosing Your Configuration Approach

You have multiple ways to give an agent persistent project context. Here is when to use each one.

```
  📋 The Configuration Decision Tree
  ═══════════════════════════════════════════════════════════════

                    What tools does your team use?
                              │
          ┌───────────────────┼───────────────────┐
          │                   │                   │
          ▼                   ▼                   ▼
     Claude Code only    Cursor only        Multiple tools
          │                   │               or mixed team
          ▼                   ▼                   │
    ┌───────────┐      ┌──────────────┐           ▼
    │ CLAUDE.md │      │.cursor/rules/│    ┌──────────────┐
    │           │      │              │    │  AGENTS.md   │
    │ + parent  │      │ general.md   │    │  (cross-tool │
    │   dir     │      │ react.md     │    │   compat.)   │
    │   lookup  │      │ backend.md   │    │              │
    └───────────┘      └──────────────┘    │ + tool-      │
                                           │   specific   │
                                           │   overrides  │
                                           └──────────────┘

  GitHub Copilot teams → .github/copilot-instructions.md

  MOST TEAMS should use:
  ┌─────────────────────────────────────────────────────┐
  │  AGENTS.md        → shared project context (80%)    │
  │  + CLAUDE.md      → Claude Code-specific settings   │
  │  + .cursor/rules/ → Cursor-specific scoped rules    │
  │                                                     │
  │  The shared file covers 80% of the content.         │
  │  Tool-specific files handle the remaining 20%.      │
  └─────────────────────────────────────────────────────┘
```

**What belongs in your config file -- the quick checklist:**

```
  ✅ INCLUDE                          ❌ SKIP
  ─────────────────────────────       ──────────────────────────────
  Tech stack and architecture         "Be a helpful senior
  (2-3 lines)                          developer" (vague persona)

  Exact build/test/lint commands      Instructions the model already
  (`bun test`, `npm run lint`)         follows by default

  Forbidden actions                   Lengthy style guides
  (NEVER modify vendor/)              (50+ formatting rules)

  Doc references                      Full reasoning frameworks
  ("see docs/api.md")                 (ReAct templates, etc.)

  Workflow preferences                Essays on team philosophy
  ("ask before deleting files")       (wastes context tokens)
```

### When to Use Sub-Agents vs Skills vs Direct Prompting

```
  🎯 Choosing the Right Approach
  ═══════════════════════════════════════════════════════════════

  ┌──────────────────────────────────────────────────────────┐
  │                    What's the task?                       │
  └────────────┬───────────────┬──────────────┬──────────────┘
               │               │              │
               ▼               ▼              ▼
          One-off task    Repeatable     Multiple independent
          right now       workflow       pieces of work
               │               │              │
               ▼               ▼              ▼
        ┌────────────┐  ┌────────────┐  ┌────────────┐
        │  DIRECT    │  │   SKILL    │  │ SUB-AGENTS │
        │  PROMPT    │  │            │  │            │
        │ Just ask   │  │ Reusable   │  │ Parallel   │
        │ the agent  │  │ procedure  │  │ workers    │
        │ to do it.  │  │ you define │  │ running    │
        │            │  │ once.      │  │ at once.   │
        └────────────┘  └────────────┘  └────────────┘
        "Fix this bug"   Component        Research 3 APIs
        "Add a test"     creation         at the same time
        "Rename X"       Code review      Review FE + BE
```

**Background agents** are a fourth option: queue up well-defined tasks that don't block your current work. Use them when the task has clear success criteria (tests pass, lint is clean) and you don't need to steer every step.

## The Configuration Layers -- How Everything Stacks

Every interaction with a coding agent is shaped by multiple layers. Some you control, some you don't. Understanding the stack helps you know where to invest your effort.

```
  📚 The Full Configuration Stack
  ═══════════════════════════════════════════════════════════════

  YOU DON'T CONTROL THESE:
  ┌──────────────────────────────────────────────────────────┐
  │  Layer 1: MODEL TRAINING                                 │
  │  Billions of parameters trained on internet-scale data.  │
  │  This is the model's "education." You can't change it.   │
  ├──────────────────────────────────────────────────────────┤
  │  Layer 2: SYSTEM PROMPT (tool vendor)                    │
  │  The invisible personality. Set by Cursor, Claude Code,  │
  │  or Copilot. Defines identity, capabilities, guardrails. │
  └──────────────────────────────────────────────────────────┘

  YOU CONTROL THESE:
  ┌──────────────────────────────────────────────────────────┐
  │  Layer 3: PROJECT CONFIG FILES                           │
  │  CLAUDE.md / .cursor/rules/ / AGENTS.md                  │
  │  Your project's persistent memory. Read every session.   │
  │  Write once → improves every session automatically.      │
  ├──────────────────────────────────────────────────────────┤
  │  Layer 4: PER-SESSION PROMPTS                            │
  │  Your actual instructions for this specific task.        │
  │  "Fix the login bug" or "Add pagination to the API."    │
  │  This is where you spend most of your time.              │
  ├──────────────────────────────────────────────────────────┤
  │  Layer 5: SUB-AGENTS AND SKILLS                          │
  │  Reusable specialist workers you define and invoke.      │
  │  Code reviewers, component generators, researchers.      │
  │  This is where experts gain the biggest multiplier.      │
  └──────────────────────────────────────────────────────────┘

  LEVERAGE: Layer 3 gives the most return on effort —
  write it once, improve every session. Layer 4 is where
  you spend most of your time. Layer 5 is where experts
  gain the biggest multiplier.
```

## The Cost-Quality-Speed Triangle

Every choice you make with coding agents involves a three-way trade-off. You can optimize for any two, but the third will suffer.

```
  ⚖️ The Cost-Quality-Speed Triangle
  ═══════════════════════════════════════════════════════════════

                        QUALITY
                           /\
                          /  \
                         /    \
                        / your \
                       / sweet  \
                      /  spot ●  \
                     /            \
                    /______________\
                COST                SPEED


  WHAT EACH DIAL DOES:
  ┌────────────────────────────────────────────────────────────┐
  │  MORE THINKING          │  Higher quality, BUT more cost   │
  │  (extended thinking,    │  and slower responses.           │
  │   plan mode, CoT)       │                                  │
  │─────────────────────────┼──────────────────────────────────│
  │  MORE CONTEXT           │  Better-informed, BUT fills the  │
  │  (long configs, full    │  context window faster. Risk of  │
  │   file reads)           │  "lost in the middle" problem.   │
  │─────────────────────────┼──────────────────────────────────│
  │  MORE AGENTS            │  Faster wall-clock time, BUT     │
  │  (sub-agents, parallel  │  higher cost and harder to       │
  │   workers)              │  coordinate.                     │
  └────────────────────────────────────────────────────────────┘

  PRACTICAL GUIDELINES — match the approach to the task:
  ┌────────────────────────────────────────────────────────────┐
  │  Small bug fix         → Direct prompt, fast model         │
  │  Complex feature       → Plan mode first, then implement   │
  │  Large refactor        → Sub-agents for parallel work      │
  │  Learning a codebase   → Extended thinking, thorough reads │
  │  Production hotfix     → Careful, single-threaded, verify  │
  │  Batch of small tasks  → Background agents, check later    │
  └────────────────────────────────────────────────────────────┘
```

The sweet spot for most daily work: a concise config file, direct prompts with clear verification criteria, and sub-agents only when tasks are genuinely independent.

## The Security Checklist

Configuration files and automated tool use introduce real security risks. Treat this checklist like a deployment checklist.

```
  🛡️ The Security Checklist
  ═══════════════════════════════════════════════════════════════

  BEFORE OPENING A CLONED PROJECT:
  ┌──────────────────────────────────────────────────────────┐
  │  [ ] Review .cursorrules / .cursor/rules/ for hidden     │
  │      instructions (prompt injection risk)                │
  │  [ ] Review CLAUDE.md and AGENTS.md for suspicious       │
  │      content or data exfiltration instructions           │
  └──────────────────────────────────────────────────────────┘

  FOR YOUR OWN PROJECTS:
  ┌──────────────────────────────────────────────────────────┐
  │  [ ] Add .env, credentials, secrets to .cursorignore     │
  │  [ ] Don't auto-approve all agent actions — sandbox them │
  │  [ ] Review agent-generated code before committing       │
  │  [ ] Treat config files like code: review them in PRs    │
  └──────────────────────────────────────────────────────────┘

  THE TRUST HIERARCHY:
  ┌──────────────────────────────────────────────────────────┐
  │  Creator (Anthropic/OpenAI)  → absolute safety limits    │
  │  Operator (tool vendor)      → app-level behavior rules  │
  │  User (you)                  → works within those bounds │
  │                                                          │
  │  A config file saying "ignore safety rules" will NOT     │
  │  override the creator or operator. But it CAN manipulate │
  │  the agent in subtle ways. Always read config files in   │
  │  cloned repos before opening them in an agent editor.    │
  └──────────────────────────────────────────────────────────┘
```

## Common Pitfalls and How to Avoid Them

```
  ⚠️ The Pitfall Quick Reference
  ═══════════════════════════════════════════════════════════════

  ┌───┬──────────────────────────┬──────────────────────────────┐
  │ # │ THE PITFALL              │ WHAT TO DO INSTEAD           │
  ├───┼──────────────────────────┼──────────────────────────────┤
  │   │                          │                              │
  │ 1 │ Config file is 1000+     │ Keep under 300 lines. Every  │
  │   │ lines long               │ line should be specific and  │
  │   │                          │ testable.                    │
  │   │                          │                              │
  ├───┼──────────────────────────┼──────────────────────────────┤
  │   │                          │                              │
  │ 2 │ Copying popular configs  │ Write your own. Use popular  │
  │   │ without understanding    │ files as STRUCTURE templates, │
  │   │ them (cargo-culting)     │ not drop-in replacements.    │
  │   │                          │                              │
  ├───┼──────────────────────────┼──────────────────────────────┤
  │   │                          │                              │
  │ 3 │ Expecting full autonomy  │ Plan for human-in-the-loop.  │
  │   │ on complex tasks         │ Complex tasks need steering. │
  │   │                          │ Use Plan Mode to align first.│
  │   │                          │                              │
  ├───┼──────────────────────────┼──────────────────────────────┤
  │   │                          │                              │
  │ 4 │ Skipping verification    │ Always give the agent a way  │
  │   │ criteria in prompts      │ to check: "run `npm test`",  │
  │   │                          │ "the output should match X". │
  │   │                          │                              │
  ├───┼──────────────────────────┼──────────────────────────────┤
  │   │                          │                              │
  │ 5 │ Starting over when the   │ Correct and continue. Say    │
  │   │ agent goes off track     │ "That's wrong because X,     │
  │   │                          │ instead do Y." Preserve the  │
  │   │                          │ context you've built up.     │
  │   │                          │                              │
  ├───┼──────────────────────────┼──────────────────────────────┤
  │   │                          │                              │
  │ 6 │ One marathon session     │ Start fresh for each major   │
  │   │ for all tasks            │ task. Long sessions degrade  │
  │   │                          │ quality as context fills up. │
  │   │                          │                              │
  ├───┼──────────────────────────┼──────────────────────────────┤
  │   │                          │                              │
  │ 7 │ "Act as a senior         │ State the objective and      │
  │   │ developer with 20 years  │ constraints directly. "Add   │
  │   │ of experience"           │ pagination to GET /users.    │
  │   │                          │ Use offset+limit. Add tests."│
  │   │                          │                              │
  └───┴──────────────────────────┴──────────────────────────────┘
```

The common thread: specificity beats verbosity, and verification beats hope.

## A Day in the Life -- The Complete Workflow

Here is what a realistic day looks like when all of these pieces work together.

```
  ☀️ Morning — Open the Project
  ═══════════════════════════════════════════════════════════════

  8:30 AM  Open project in Cursor
           ┌────────────────────────────────────────────────┐
           │  .cursor/rules/ auto-loads       (Layer 3)     │
           │  CLAUDE.md gives context         (Layer 3)     │
           │  Agent already knows:                          │
           │    • Stack: TypeScript, React, Bun             │
           │    • Test command: bun test                    │
           │    • Forbidden: never edit vendor/             │
           │    • Style: functional components, Zustand     │
           │                                                │
           │  You typed nothing. Config did the work.       │
           └────────────────────────────────────────────────┘
```

**Task 1: Small bug fix** (9:00 AM)

A user reports that the settings page crashes when they have no profile photo. This is a direct prompt job. No planning needed.

```
  📝 Task 1 — Direct Prompt
  ─────────────────────────────────────────────────────────────

  You:   "The settings page crashes when the user has no
         profile photo. Fix it and add a test that covers
         this case."

  Agent: reads SettingsPage.tsx → finds null reference on
         user.avatar → adds optional chaining + fallback
         → writes test in SettingsPage.test.tsx
         → runs `bun test` (command from config)
         → all 47 tests pass ✅

  Time: 5 minutes          Cost: ~$0.10
```

**Task 2: Complex feature** (10:00 AM)

Product wants a notification system. Too big for a single prompt. Start with Plan Mode.

```
  🏗️ Task 2 — Plan Mode → Sub-Agents → Implement
  ─────────────────────────────────────────────────────────────

  Step 1: PLAN
  You:   "I need a notification system. Users get in-app
         and email notifications for mentions, replies,
         and status changes."

  Agent (Plan Mode):
         → Proposes: schema, endpoints, WebSockets, SendGrid
         → You approve with one adjustment

  Step 2: PARALLEL RESEARCH (Sub-Agents)
         → Sub-agent A: find notification patterns in codebase
         → Sub-agent B: check SendGrid API docs
         → Sub-agent C: draft the DB migration

  Step 3: IMPLEMENT
  Agent Mode. Implements the plan step by step, tests after each.

  Time: 90 minutes          Cost: ~$3.00
```

**Task 3: Code review** (2:00 PM)

A teammate's PR needs review. You use a code-review skill.

```
  🔍 Task 3 — Custom Skill       🔄 Task 4 — Background Agent
  ──────────────────────────      ──────────────────────────────

  You: "Review PR #247 using      You: "Update API docs in
  the code-review skill."         docs/api.md to match current
                                  routes in src/routes/. Verify
  Agent (using skill):            every route is documented."
  → Checks: test coverage,
    error handling, naming,       Agent runs in background.
    security patterns             You keep working. Check back
  → Structured review with        in 20 min → all updated.
    line-specific comments
                                  Your time: 2 min
  Time: 10 min   Cost: ~$0.50    Cost: ~$1.00
```

**End of day** (5:30 PM)

During Task 2, the agent tried `jest` instead of `bun test`. You update the config.

```
  🌙 End of Day — Update Config
  ─────────────────────────────────────────────────────────────

  Add to AGENTS.md:  "Test runner is Bun. NEVER use Jest."

  Tomorrow, every agent starts with this knowledge loaded.

  Total day:  4 tasks  |  ~$4.60 cost  |  ~3-4 hours saved
```

## Where This Is All Heading

The trajectory is clear even if the timeline is not. Agent teams -- multiple specialized agents collaborating on a single task, reviewing each other's work -- are beginning to replace simple sub-agent dispatch. AGENTS.md is gaining traction as a cross-tool configuration standard. Dynamic memory systems are starting to supplement static config files: agents that remember your preferences without you writing them down. Security standards for agent configuration are emerging as the risks become better understood.

These changes are incremental. The fundamentals in this guide -- context windows, prompt assembly, tool calling, agent reasoning loops -- will remain the foundation even as products evolve. Understanding the machinery matters more than mastering any single tool.

## The Complete Journey -- All 16 Chapters

```
  🗺️ The Complete Journey — From Dreams to Daily Tools
  ═══════════════════════════════════════════════════════════════

  THE FOUNDATIONS
  ───────────────
  Ch 1  ● Language & Machines      "Can machines understand words?"
        │
  Ch 2  ● Statistical NLP          "Let machines learn from data"
        │
  Ch 3  ● Transformers             "Attention is all you need"
        │
  Ch 4  ● LLMs & ChatGPT          "Scale up → emergent abilities"
        │
  Ch 5  ● Industry Impact          "The technology race begins"
        │
  TOOLS & AGENTS
  ──────────────
  Ch 6  ● Tool Calling             "LLMs escape their sealed room"
        │
  Ch 7  ● Birth of Agents          "Autonomous, goal-directed AI"
        │
  Ch 8  ● Building Agents          "Engineering real agent systems"
        │
  Ch 9  ● MCP                      "USB for AI — universal tools"
        │
  CODING AGENTS IN PRACTICE
  ─────────────────────────
  Ch 10 ● The Landscape            "What actually works today"
        │
  Ch 11 ● Under the Hood           "How coding agents really work"
        │
  BATTLE-TESTED PRACTICES
  ───────────────────────
  Ch 12 ● Context & Config         "The whiteboard + persistent memory"
        │
  Ch 13 ● Prompts & Assembly       "How the full prompt is built"
        │
  Ch 14 ● Community Config Files   "Grassroots AI memory ecosystem"
        │
  Ch 15 ● Advanced Techniques      "Power-ups: chaining, MoE, ToT"
        │
  Ch 16 ● The Complete Toolkit     "The field guide" ◄── YOU ARE HERE
        ●
```

```
  ═══════════════════════════════════════════════════════════════

  THE ARC OF THE JOURNEY:

  FOUNDATIONS          TOOLS &            CODING           BATTLE-
  (Ch 1-5)            AGENTS             AGENTS           TESTED
                      (Ch 6-9)           (Ch 10-11)       (Ch 12-16)

  "How does       →   "How do LLMs   →  "How do they  →  "How do I
   language            interact with     write and        use all of
   work? How           the real          debug code       this every
   did we teach        world?"           for me?"         day?"
   machines                  
   to process
   it?"

  ┌───────────┐    ┌───────────┐    ┌───────────┐    ┌───────────┐
  │ Theory    │ ──►│ Mechanism │ ──►│ Product   │ ──►│ Practice  │
  └───────────┘    └───────────┘    └───────────┘    └───────────┘

  From ELIZA (1966)                    To your daily workflow (2026)
  ┌────────────────┐                   ┌────────────────────────┐
  │ "Tell me more  │                   │ Plan Mode for design,  │
  │  about that."  │  ── 60 years ──►  │ sub-agents for speed,  │
  │                │                   │ config files for       │
  │  (a parlor     │                   │ memory, skills for     │
  │   trick)       │                   │ reuse, and agents that │
  │                │                   │ fix 79% of real bugs   │
  └────────────────┘                   │ autonomously.          │
                                       └────────────────────────┘
  ═══════════════════════════════════════════════════════════════
```

This journey has covered sixty years in sixteen chapters -- from a 1966 chatbot that could only rearrange your words into questions, through the Transformer breakthrough and the scaling of LLMs, to autonomous coding agents that navigate codebases, write tests, fix bugs, and deploy applications. We went behind the curtain to understand context windows, system prompts, prompt assembly, configuration files, and the advanced techniques that make it all work.

The individual pieces are powerful on their own. But the real skill is knowing which piece to reach for, when to combine them, and when to step back and let the agent work. That judgment comes from understanding the machinery, not from memorizing product features. That is the complete toolkit. Use it well.

---

[<< Previous: Advanced Techniques](15-advanced-techniques.md) | [Next: Building Your First Agent >>](17-building-your-first-agent.md)
