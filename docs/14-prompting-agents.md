# Chapter 14: Prompting Agents — What Actually Works and What Doesn't

[<< Previous: Sub-Agents, Background Agents, and Skills](13-sub-agents-skills-multi-agent.md) | [Next: Advanced Techniques That Matter >>](15-advanced-techniques.md)

---

## The Manager Mindset — Prompting Agents Is Not Prompting Chatbots

Everything you know about prompting chatbots is subtly wrong when applied to agents. Not completely wrong — the words still matter — but the *posture* is wrong. The shift is this: when you prompt a chatbot, you're driving. When you prompt an agent, you're managing.

Think about the difference between giving directions to a taxi driver versus hiring a general contractor to renovate your kitchen.

With the taxi driver, you *should* be specific: "Turn left on Oak Street, then right at the light, then drop me at the third building on the left." The driver doesn't know where you're going, and their job is to follow your route.

With the contractor, the opposite is true. You say: "I want an open-concept kitchen with an island, gas range, and enough storage for a family of four. Budget is $40K. Must pass inspection." You do *not* say: "First, buy 14 two-by-fours from Home Depot. Cut them to 8-foot lengths. Nail them at 16-inch intervals..." If you micro-manage a contractor like that, you slow them down and override their expertise with your amateur guesses.

```
  THE FUNDAMENTAL SHIFT
  ======================================================================

  CHATBOT PROMPTING                    AGENT PROMPTING
  (you are the DRIVER)                 (you are the MANAGER)

  ┌────────────────────────┐           ┌────────────────────────┐
  │                        │           │                        │
  │   You: "Turn left,     │           │   You: "Renovate the   │
  │   then right, then     │           │   kitchen. Open-concept │
  │   stop at #42."        │           │   island, gas range,   │
  │                        │           │   $40K budget."        │
  │          │              │           │          │              │
  │          ▼              │           │          ▼              │
  │   ┌──────────────┐     │           │   ┌──────────────┐     │
  │   │  🚕 Taxi     │     │           │   │  🏗️  Contractor│     │
  │   │  follows     │     │           │   │  decides HOW  │     │
  │   │  YOUR route  │     │           │   │  to achieve   │     │
  │   └──────────────┘     │           │   │  YOUR goal    │     │
  │                        │           │   └──────────────┘     │
  │   You control HOW      │           │   You control WHAT     │
  │   (step by step)       │           │   (outcome + limits)   │
  └────────────────────────┘           └────────────────────────┘

  Why this matters for AGENTS specifically:

  ┌──────────────────────────────────────────────────────────────┐
  │  Agents have TOOLS. They can read files, run commands,      │
  │  search codebases, execute tests. They KNOW how to use      │
  │  these tools — that's what they were trained for.            │
  │                                                              │
  │  When you tell an agent HOW to do something step-by-step,   │
  │  you're replacing its trained expertise with your guesses.   │
  │                                                              │
  │  When you tell an agent WHAT you want and WHY it matters,   │
  │  you let it use its tools the way it was designed to.        │
  └──────────────────────────────────────────────────────────────┘
```

This isn't just a metaphor. Anthropic's published best practices for Claude Code and Cursor's agent documentation both confirm the same finding: agents produce better results when given clear objectives and constraints than when given step-by-step instructions. [CONFIRMED]

The reason is structural. An agent operates in a loop — observe, think, act, repeat (the ReAct pattern from Chapter 7). Each iteration, it decides what tool to use based on what it just observed. When you dictate every step in advance, you're asking the agent to follow a script written by someone who hasn't yet seen the codebase, the errors, or the test output. The agent can see all of that. Let it.

## The Four Parts of an Effective Agent Prompt

If you're the manager, not the driver, what does a good "work order" look like? It has four parts. [CONSENSUS]

```
  THE FOUR-PART AGENT PROMPT
  ======================================================================

  ┌──────────────────────────────────────────────────────────────┐
  │                                                              │
  │   1. OBJECTIVE         "WHAT do you want?"                   │
  │   ┌──────────────────────────────────────────────────────┐   │
  │   │  The problem + the desired outcome.                  │   │
  │   │  State WHAT, not HOW.                                │   │
  │   └──────────────────────────────────────────────────────┘   │
  │                          │                                   │
  │                          ▼                                   │
  │   2. CONTEXT           "WHAT should the agent know?"         │
  │   ┌──────────────────────────────────────────────────────┐   │
  │   │  Business logic, tech stack, relevant constraints    │   │
  │   │  the agent cannot infer from the code alone.         │   │
  │   └──────────────────────────────────────────────────────┘   │
  │                          │                                   │
  │                          ▼                                   │
  │   3. CONSTRAINTS       "What are the guardrails?"            │
  │   ┌──────────────────────────────────────────────────────┐   │
  │   │  What NOT to do. Hard limits. Boundaries.            │   │
  │   │  Strong, clear language: "NEVER do X."               │   │
  │   └──────────────────────────────────────────────────────┘   │
  │                          │                                   │
  │                          ▼                                   │
  │   4. VERIFICATION      "How do we know it worked?"           │
  │   ┌──────────────────────────────────────────────────────┐   │
  │   │  Tests to run, expected output, success criteria.    │   │
  │   │  Anything the agent can CHECK automatically.         │   │
  │   └──────────────────────────────────────────────────────┘   │
  │                                                              │
  └──────────────────────────────────────────────────────────────┘
```

Let's look at each part with good and bad examples.

### Part 1: Objective — State WHAT, Not HOW

The objective describes the problem and the desired outcome. It answers "what do you want?" — not "how should you do it?"

**Bad prompt (too much HOW):**
> "Open `src/auth/login.ts`, find the `handleLogin` function, add a try-catch block around the database call on line 47, and return a 500 status code in the catch block."

**Good prompt (clear WHAT):**
> "Users are getting a white screen when the database is down during login. The login endpoint should return a proper error response instead of crashing."

The bad prompt prescribes a specific implementation. What if line 47 has changed? What if a try-catch isn't the right fix? The agent can read the file, understand the code, and choose the right fix. Your job is to describe the problem clearly.

### Part 2: Context — What the Agent Can't Infer

Agents can read your code, but they can't read your mind. Context is the information that exists in your head but not in the codebase: business rules, historical decisions, team conventions, deployment constraints.

**Bad prompt (no context):**
> "Add caching to the search endpoint."

**Good prompt (with context):**
> "Add caching to the search endpoint. We use Redis (already configured in `config/redis.ts`). Search results are acceptable up to 5 minutes stale. The endpoint serves roughly 10K requests per minute in production."

Without this context, the agent might implement in-memory caching that won't survive a restart, or set a cache TTL of 60 seconds that barely helps.

### Part 3: Constraints — The Guardrails

Constraints are the "NEVER do X" rules. They define the boundaries of what's acceptable. Research shows that strong, clear language works best here — "NEVER" and "MUST NOT" outperform polite hedging. [CONFIRMED]

**Bad prompt (vague limits):**
> "Try not to change too much."

**Good prompt (clear constraints):**
> "NEVER modify the public API signatures — other services depend on them. Do not add new dependencies. Keep changes within the `src/payments/` directory."

### Part 4: Verification Checkpoints — How the Agent Checks Its Work

This is the most important of the four parts, and it gets its own section next.

## Verification Criteria — The Single Most Important Technique

If you take only one thing from this chapter, take this: **tell the agent how to verify its own work.** This is the single highest-leverage technique for improving agent outcomes. Both Anthropic (in their Claude Code best practices) and Cursor (in their agent documentation) confirm this independently. [CONFIRMED]

Why is verification so powerful? Because without it, the agent has no way to know if it succeeded. It generates code that *looks* right — syntactically valid, stylistically consistent, plausible — but might not actually *work*. The agent has no feedback signal. It's flying blind.

With verification criteria, the agent can close the loop: write code, check it, see the result, and fix what's wrong. This transforms a one-shot generation into an iterative refinement cycle — and iterative refinement is where agents genuinely shine.

```
  WHY VERIFICATION IS THE #1 TECHNIQUE
  ======================================================================

  WITHOUT verification criteria:

       Prompt ──► Agent writes code ──► "Looks good to me!" ──► DONE
                                              │
                                        (but is it correct?)
                                              ▼
                                        ┌───────────┐
                                        │  Maybe.    │
                                        │  Maybe not.│
                                        │  🎲 🤷     │
                                        └───────────┘

  WITH verification criteria:

       Prompt ──► Agent writes code ──► Runs tests ──► FAIL
                       ▲                                  │
                       │                                  ▼
                       └── Reads errors, fixes code ──► Runs tests ──► PASS ✅

  ┌────────────────────────────────────────────────────────────────┐
  │  Without verification  →  code that LOOKS right               │
  │  With verification     →  code that IS right                  │
  │                                                                │
  │  This is the single biggest differentiator between good       │
  │  and bad agent outcomes.                                       │
  └────────────────────────────────────────────────────────────────┘
```

### Types of Verification

Verification criteria come in several forms, and you can combine them:

```
  TYPES OF VERIFICATION — from fastest to most thorough
  ======================================================================

  ┌──────────────────────────────────────────────────────────────┐
  │                                                              │
  │  1. TYPE CHECKING                                            │
  │     "Run `tsc --noEmit` — zero errors."                      │
  │     Catches: type mismatches, missing properties.            │
  │                                                              │
  │  2. LINTING                                                  │
  │     "Run `eslint src/` and fix any new warnings."            │
  │     Catches: style violations, unused variables.             │
  │                                                              │
  │  3. EXISTING TESTS                                           │
  │     "Run `pytest tests/` — all tests must pass."             │
  │     Catches: regressions, broken behavior, edge cases.       │
  │                                                              │
  │  4. NEW TESTS                                                │
  │     "Write tests for the new behavior, then run them."       │
  │     Ensures new code does what it should.                    │
  │                                                              │
  │  5. EXPECTED OUTPUT                                          │
  │     "After the fix, `curl localhost:3000/api/health`         │
  │      should return `{ "status": "ok" }`."                    │
  │                                                              │
  │  6. BUILD VERIFICATION                                       │
  │     "Run `npm run build` — zero errors."                     │
  │     Catches: import errors, missing dependencies.            │
  │                                                              │
  └──────────────────────────────────────────────────────────────┘
```

### A Real Example

Here's the difference verification criteria make in practice. Same task, two prompts:

**Without verification:**
> "Refactor the payment processing module to use the Strategy pattern."

**With verification:**
> "Refactor the payment processing module to use the Strategy pattern. After refactoring, run `npm run test:payments` — all 23 existing tests must still pass. Also run `tsc --noEmit` to confirm no type errors. The refactored code should support adding new payment methods by creating a single new file, without modifying existing payment method implementations."

The second prompt gives the agent three automatic checkpoints and a design criterion it can verify by inspection. The agent works autonomously, checking itself at each step, fixing problems before presenting the result.

## Extended Thinking — When to Use More Brain Power

Modern Claude models have a feature called **extended thinking**: before generating a visible response, the model performs an internal chain-of-thought — reasoning through the problem step by step, considering approaches, and evaluating trade-offs. This thinking happens "inside the model's head" and is not shown to you (though some interfaces let you see a summary). [CONFIRMED]

Extended thinking is now enabled by default, but its *budget* — how much thinking the model does — is configurable.

```
  EXTENDED THINKING — The Brain Power Dial
  ======================================================================

  Think of it as a dimmer switch for how hard the model thinks:

            /effort low        /effort medium       /effort high        /effort max
           ┌──────────┐       ┌──────────┐        ┌──────────┐       ┌──────────┐
           │  💡       │       │  💡💡     │        │  💡💡💡   │       │  💡💡💡💡 │
           │  Quick    │       │  Normal  │        │  Deep    │       │  Maximum │
           │  glance   │       │  thought │        │  analysis│       │  effort  │
           └──────────┘       └──────────┘        └──────────┘       └──────────┘
               │                   │                   │                   │
               ▼                   ▼                   ▼                   ▼
           Rename a         Fix a bug           Architect a         Debug a race
           variable         in known file       new system          condition in
                                                                    production

  When to use each:

  ┌─────────────┬──────────────────────────────────────────────┐
  │ /effort low │ Simple, mechanical tasks. Rename, reformat,  │
  │             │ add a comment, generate boilerplate.          │
  ├─────────────┼──────────────────────────────────────────────┤
  │ /effort med │ Typical development work. Fix a bug, add a   │
  │  (default)  │ feature, write a test. Good for most tasks.  │
  ├─────────────┼──────────────────────────────────────────────┤
  │ /effort high│ Complex decisions. Architectural planning,    │
  │             │ security analysis, performance optimization.  │
  ├─────────────┼──────────────────────────────────────────────┤
  │ /effort max │ Maximum reasoning. Subtle bugs, complex       │
  │             │ refactors, multi-file architectural changes.  │
  └─────────────┴──────────────────────────────────────────────┘
```

A note on history: before January 2026, some users discovered that writing "ultrathink" or "megathink" in their prompts nudged older Claude models into deeper reasoning. These keywords are now deprecated — the `/effort` command is the official, calibrated way to control thinking depth. If you see "ultrathink" in old tutorials, know that `/effort max` is its replacement. [CONFIRMED]

The key insight about extended thinking is knowing when *not* to use it. `/effort max` on a simple variable rename wastes time and money without improving the result. But `/effort max` on "find why this distributed system deadlocks under high load" can be the difference between a real answer and a plausible-sounding wrong one.

## Plan Mode — Think Before You Build

Both Claude Code and Cursor offer a **Plan Mode** — a mode where the agent researches and plans without making any changes. In Cursor, you activate it with Shift+Tab. In Claude Code, you can type "plan" or use the `/plan` command.

Plan Mode separates thinking from doing. The agent reads files, searches the codebase, and analyzes the problem — but writes no code and edits no files. It produces a plan: what needs to change, which files are involved, what the approach should be, and what risks exist.

```
  THE THREE-PHASE APPROACH: Explore -> Plan -> Code
  ======================================================================

  Most developers jump straight to Phase 3. Better results
  come from going through all three:

  ╔════════════════╗    ╔════════════════╗    ╔════════════════╗
  ║  PHASE 1       ║    ║  PHASE 2       ║    ║  PHASE 3       ║
  ║  EXPLORE       ║───►║  PLAN          ║───►║  CODE          ║
  ║                ║    ║                ║    ║                ║
  ║  "What exists?"║    ║  "What's the   ║    ║  "Build it."   ║
  ║                ║    ║   approach?"   ║    ║                ║
  ║  - Read code   ║    ║  - Outline     ║    ║  - Write code  ║
  ║  - Search      ║    ║    changes     ║    ║  - Run tests   ║
  ║  - Understand  ║    ║  - Identify    ║    ║  - Fix errors  ║
  ║    structure   ║    ║    risks       ║    ║  - Verify      ║
  ║  - Find deps   ║    ║  - Estimate    ║    ║                ║
  ║                ║    ║    scope       ║    ║                ║
  ╚════════════════╝    ╚════════════════╝    ╚════════════════╝

       Plan Mode            Plan Mode            Agent Mode
      (read-only)          (read-only)          (read-write)


  WITHOUT the three phases (common mistake):

       "Add auth" ──► Agent immediately starts writing code ──►
                      Wrong approach, has to undo ──►
                      Tries again ──► Still wrong ──►
                      Context window filling up ──► 😰

  WITH the three phases:

       "Add auth" ──► Explores: finds existing middleware,
                      session config, user model ──►
                      Plans: JWT + middleware approach,
                      4 files to modify ──►
                      Codes: implements with confidence ──► ✅
```

This "explore first, then plan, then code" approach is confirmed as a best practice by both Anthropic and Cursor. [CONFIRMED]

### "Revving the Engine" — Peak Performance Through Repeated Planning

Experienced users have discovered that running Plan Mode multiple times before coding — especially with high extended thinking — deepens the agent's understanding. The first plan is surface-level; the second catches edge cases; the third considers interactions between components. Plan Mode with Sonnet 4.5 and extended thinking can approach Opus-level performance at a fraction of the cost. [EXPERIMENTAL]

When is Plan Mode essential versus overkill?

```
  WHEN TO USE PLAN MODE
  ======================================================================

  ESSENTIAL:                             OVERKILL:
  ┌────────────────────────────┐        ┌────────────────────────────┐
  │  - Touching 5+ files      │        │  - Fix a typo              │
  │  - Changing shared APIs   │        │  - Add a log statement     │
  │  - Unfamiliar codebase    │        │  - Rename a variable       │
  │  - Architectural decisions│        │  - Update a dependency     │
  │  - Data migrations        │        │  - You already know the fix│
  └────────────────────────────┘        └────────────────────────────┘
```

## What Genuinely Doesn't Work — The Evidence

Not everything that sounds like good prompting advice actually helps agents. Some widely repeated techniques are, at best, useless and, at worst, actively harmful. Here's what the evidence shows.

### "Act as a Senior Developer" — Cargo Cult Prompting

This is perhaps the most popular prompting tip on the internet, and it does not work the way people think it does. Telling an agent to "act as a senior developer with 20 years of experience" does not make it reason better. The model generates more confident-sounding prose — longer variable names, more comments, more authoritative tone — but the actual reasoning quality doesn't improve. [CONSENSUS]

```
  "ACT AS A SENIOR DEVELOPER" — What actually happens
  ======================================================================

  What people THINK happens:

       "Act as a senior            ┌──────────────────┐
        developer" ──────────►     │  🧠 Model gains  │
                                   │  expert-level    │
                                   │  reasoning!      │
                                   └──────────────────┘

  What ACTUALLY happens:

       "Act as a senior            ┌──────────────────┐
        developer" ──────────►     │  🎭 Model adopts │
                                   │  the TONE of an  │
                                   │  expert. Same    │
                                   │  reasoning, more │
                                   │  confident words.│
                                   └──────────────────┘

  The model is pattern-matching on what "senior developer text"
  looks like in its training data — not actually thinking harder.

  Compare:
  ┌────────────────────────────────────────────────────────┐
  │  "Act as a senior dev. Fix the auth bug."              │
  │   Result: Confident explanation + maybe a fix          │
  │                                                        │
  │  "Fix the auth bug. Run the test suite after and       │
  │   ensure all tests pass."                              │
  │   Result: A fix that actually works (verified)         │
  └────────────────────────────────────────────────────────┘

  The verification criteria help more than the persona ever will.
```

This is what's called **cargo cult prompting** — imitating the form of something effective without understanding the mechanism. The mechanism that helps agents isn't persona assignment; it's clear objectives, relevant context, and verifiable success criteria.

### Over-Specified Step-by-Step Instructions

When you give an agent a numbered list of exact steps to follow ("1. Open file X. 2. Go to line 47. 3. Add this exact code..."), you're converting an agent back into a chatbot. You're throwing away its ability to explore, adapt, and recover from surprises.

Agents work better when given phases rather than micro-steps: "First understand the existing auth flow, then implement the changes, then verify with tests." This gives structure without removing autonomy. [CONSENSUS]

### Over-Constraining — Too Many Rules

There's a counterintuitive finding: adding more rules to your prompt doesn't always produce better-behaved agents. After a point, additional constraints cause **uniform performance degradation** — the agent gets worse at everything, not just the thing you're constraining. [EXPERIMENTAL]

The reason is attention competition (recall "lost in the middle" from Chapter 12). When you pack the prompt with dozens of rules, the model spreads its attention across all of them, potentially missing the ones that matter. Five critical rules enforced consistently beat twenty rules half-remembered.

### Expecting Full Autonomy

Research on production agent systems shows that **68% of agent runs require human intervention within 10 steps.** This isn't a failure — it's the reality of the technology. [EXPERIMENTAL]

Agents are collaborative partners, not "set it and forget it" tools. The most effective workflow is "give a task, review, correct course, continue." This expectation-setting alone prevents enormous frustration.

### Ignoring Security

A separate but critical finding: **21% of agent trajectories contain at least one insecure action** — hardcoded credentials, SQL injection vulnerabilities, disabled security checks. [EXPERIMENTAL]

Agents optimize for "does it work?" not "is it secure?" Adding security constraints ("NEVER hardcode credentials") and security-focused verification ("run `npm audit` after adding dependencies") significantly reduces these risks.

## The Iterative Refinement Loop

The most productive relationship with a coding agent isn't a single prompt followed by a single response. It's a conversation — a loop of task, review, correction, and continuation.

```
  THE ITERATIVE REFINEMENT LOOP
  ======================================================================

  ┌──────────────────────────────────────────────────────────────┐
  │                                                              │
  │         ┌──────────┐                                         │
  │         │  1. TASK  │  You: describe what you want           │
  │         └────┬─────┘                                         │
  │              │                                               │
  │              ▼                                               │
  │         ┌──────────┐                                         │
  │         │ 2. AGENT │  Agent: explores, plans, codes          │
  │         │    WORKS │                                         │
  │         └────┬─────┘                                         │
  │              │                                               │
  │              ▼                                               │
  │         ┌──────────┐                                         │
  │         │ 3. YOU   │  You: review the output                 │
  │         │   REVIEW │  - Does it match intent?                │
  │         └────┬─────┘  - Any issues?                          │
  │              │                                               │
  │         ┌────┴────┐                                          │
  │         │         │                                          │
  │     ┌───▼───┐ ┌───▼───┐                                     │
  │     │  GOOD │ │  NEEDS │                                     │
  │     │  ✅   │ │  FIXES │                                     │
  │     └───┬───┘ └───┬───┘                                     │
  │         │         │                                          │
  │         ▼         ▼                                          │
  │       DONE    ┌──────────┐                                   │
  │               │ 4. YOU   │  You: describe specific issues    │
  │               │  CORRECT │  "The cache TTL is too short —    │
  │               └────┬─────┘   change to 5 minutes. Also,     │
  │                    │         the error message on line 23    │
  │                    │         isn't user-friendly."           │
  │                    │                                          │
  │                    └──────────► back to step 2               │
  │                                                              │
  └──────────────────────────────────────────────────────────────┘
```

### Why Iteration Beats Starting Over

When an agent produces a result that's 80% right, many people start a new conversation and try again with a "better prompt." This is almost always the wrong move. The agent has already built up context — it's read files, understood structure, made decisions. Starting over loses all of that. Correcting the 20% that's wrong is almost always faster than regenerating the whole 100%.

### How to Give Effective Corrections

**Bad correction:** "This is wrong. Try again." — The agent doesn't know *what's* wrong. It might change the one thing that was right and keep the thing that was wrong.

**Good correction:** "The approach is correct, but two issues: (1) `processPayment` doesn't handle gateway timeouts — add a 30-second timeout with retry. (2) The test on line 45 asserts status 200 but should be 202."

Specific corrections let the agent keep what works and fix what doesn't.

### When to Start Fresh

Sometimes starting over *is* the right call:

- The agent went down a fundamentally wrong architectural path
- The context window is nearly full and the agent is forgetting instructions
- Your original prompt was misleading — the agent did what you asked, but you asked for the wrong thing

```
  ITERATE vs. START FRESH — A Decision Guide
  ======================================================================

      "Is the APPROACH right but the DETAILS wrong?"
                   │                    │
                  YES                  NO
                   │                    │
                   ▼                    ▼
            ┌────────────┐      "Is the context window full,
            │  ITERATE.  │       or was your prompt wrong?"
            │  Fix the   │              │
            │  details.  │         YES to either
            └────────────┘              │
                                        ▼
                                 ┌────────────────┐
                                 │  START FRESH   │
                                 │  with a better │
                                 │  prompt.       │
                                 └────────────────┘
```

## Putting It All Together — A Complete Example

Here's what a well-structured agent prompt looks like, combining all four parts with verification criteria and appropriate context:

```
  A COMPLETE, WELL-STRUCTURED AGENT PROMPT
  ======================================================================

  ┌──────────────────────────────────────────────────────────────┐
  │                                                              │
  │  OBJECTIVE:                                                  │
  │  Our checkout flow doesn't handle expired credit cards       │
  │  gracefully. When a card is declined, users see a generic   │
  │  "Error" message with no guidance. Add proper error          │
  │  handling that shows the specific decline reason and         │
  │  suggests next steps.                                        │
  │                                                              │
  │  CONTEXT:                                                    │
  │  - Payment processing is in src/payments/checkout.ts         │
  │  - We use Stripe — decline codes come back in                │
  │    error.decline_code                                        │
  │  - The error display component is                            │
  │    src/components/ErrorBanner.tsx                             │
  │  - We support 3 payment methods: credit card, debit card,   │
  │    and bank transfer                                         │
  │                                                              │
  │  CONSTRAINTS:                                                │
  │  - NEVER log full card numbers — only last 4 digits         │
  │  - Do not modify the Stripe integration layer               │
  │    (src/payments/stripe-client.ts)                           │
  │  - Error messages must be user-friendly, not technical       │
  │                                                              │
  │  VERIFICATION:                                               │
  │  - Run `npm test -- --grep "checkout"` — all existing       │
  │    tests must pass                                           │
  │  - Add new tests for: expired card, insufficient funds,     │
  │    and network error cases                                   │
  │  - Run `tsc --noEmit` — zero type errors                    │
  │  - Run `npm run lint` — zero new warnings                   │
  │                                                              │
  └──────────────────────────────────────────────────────────────┘
```

Compare that to: "Fix the checkout error handling." Same intent, wildly different results.

## So Far, Here's the Story...

Through all the chapters so far, we've built up from how language models work to how agents operate, how they manage context, and how their prompts are assembled. In this chapter, we tackled something different: how *you* — the human — should talk to these agents to get the best results. The core insight is a mindset shift: you're a manager delegating outcomes, not a driver dictating turns. Effective agent prompts have four parts — objective, context, constraints, and verification checkpoints — with verification being the single highest-leverage technique, confirmed independently by both Anthropic and Cursor. Extended thinking and Plan Mode give you dials to control how deeply the agent reasons before acting. And some popular prompting advice — like "act as a senior developer" — turns out to be cargo cult prompting: imitating the form without the substance. The real substance is clear goals, relevant context, hard guardrails, and checkable success criteria. The next chapter explores the advanced techniques and workflow patterns that push these ideas even further.

---

[<< Previous: Sub-Agents, Background Agents, and Skills](13-sub-agents-skills-multi-agent.md) | [Next: Advanced Techniques That Matter >>](15-advanced-techniques.md)
