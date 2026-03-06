# Chapter 19: Evaluation — The Skill That Separates Amateurs from Experts

[<< Previous: System Prompt Engineering](18-system-prompt-engineering.md) | [Next: Production Agent Engineering >>](20-production-agent-engineering.md)

---

## Why Evals Matter More Than Agent Code

Here's a counterintuitive truth that experienced agent builders converge on: **the quality of your evaluation system usually matters more than the quality of your agent code**.

Why? Because without evals, every change to your agent — a prompt tweak, a new tool, a model upgrade — is a gamble. You *think* it's better, but you can't prove it. With evals, you know. You change the prompt, run the eval suite, and get a number: 78% → 82%. That's progress. Or 78% → 71%. That's a regression you caught before shipping.

```
  The Eval-Driven Development Loop
  ═════════════════════════════════

  ┌──────────────────────────────────────────────────┐
  │                                                   │
  │  1. CHANGE something                              │
  │     (prompt, tool, model, architecture)           │
  │              │                                    │
  │              ▼                                    │
  │  2. RUN the eval suite                            │
  │     (automated tests against known tasks)         │
  │              │                                    │
  │              ▼                                    │
  │  3. MEASURE the result                            │
  │     (pass rate, cost, speed, quality score)        │
  │              │                                    │
  │              ▼                                    │
  │  4. DECIDE: ship it or revert?                    │
  │     (data-driven, not vibes-driven)               │
  │              │                                    │
  │              └──────→ back to 1                   │
  │                                                   │
  └──────────────────────────────────────────────────┘

  Without evals: "I think this prompt is better" (hope)
  With evals:    "This prompt scores 82% vs 78%" (proof)
```

## Types of Agent Evaluations

### Unit Evals: Testing Individual Tools

The simplest eval: does each tool work correctly in isolation?

```
  Unit Evals — Tool-Level Testing
  ════════════════════════════════

  Test: readFile tool
  ┌──────────────────────────────────────────────────┐
  │  Input: { filePath: "/project/src/auth.ts" }      │
  │  Expected: file contents (non-empty string)       │
  │  Assert: output contains "export"                 │
  │  Assert: no error in output                       │
  │                                                   │
  │  Input: { filePath: "/etc/passwd" }               │
  │  Expected: access denied error                    │
  │  Assert: output contains "Error: access denied"   │
  │                                                   │
  │  Input: { filePath: "/project/nonexistent.ts" }   │
  │  Expected: file not found error                   │
  │  Assert: output contains "Error: file not found"  │
  └──────────────────────────────────────────────────┘

  These don't test the LLM — they test YOUR code.
  Run them like any other unit test.
```

### Trajectory Evals: Testing Agent Behavior

A trajectory eval gives the agent a task and evaluates the *sequence of actions* it takes, not just the final result.

```
  Trajectory Eval — Evaluating the Path
  ══════════════════════════════════════

  Task: "Fix the bug in auth.ts where passwords aren't hashed"

  GOOD trajectory:
  ┌──────────────────────────────────────────────────┐
  │  1. grep for "password" across project            │
  │  2. read auth.ts                                  │
  │  3. edit: add bcrypt hashing                      │
  │  4. read auth.ts to verify edit                   │
  │  5. run tests                                     │
  │  6. report: "Fixed — passwords now hashed"        │
  │                                                   │
  │  Evaluation:                                      │
  │  ✅ Read before editing                           │
  │  ✅ Verified edit by re-reading                    │
  │  ✅ Ran tests                                      │
  │  ✅ Completed in 6 turns                           │
  │  Score: 4/4 behavior criteria met                 │
  └──────────────────────────────────────────────────┘

  BAD trajectory:
  ┌──────────────────────────────────────────────────┐
  │  1. edit auth.ts (without reading first!)         │
  │  2. edit auth.ts again (wrong edit)               │
  │  3. read auth.ts                                  │
  │  4. edit auth.ts (third attempt)                  │
  │  5. report: "Fixed"                               │
  │                                                   │
  │  Evaluation:                                      │
  │  ❌ Edited without reading first                   │
  │  ❌ Required 3 edit attempts                       │
  │  ❌ Didn't run tests                               │
  │  ❌ 5 turns for a 2-turn task                      │
  │  Score: 0/4 behavior criteria met                 │
  └──────────────────────────────────────────────────┘
```

Trajectory evals are powerful because they catch *process* problems, not just outcome problems. An agent might accidentally produce a correct fix through a messy process — trajectory evals expose that fragility.

### End-to-End Evals: Testing Final Results

The most important eval: does the agent actually solve the problem?

```
  End-to-End Eval Structure
  ══════════════════════════

  For each test case:
  ┌──────────────────────────────────────────────────┐
  │                                                   │
  │  1. SETUP: Start from a known initial state       │
  │     (reset files, clean git state)                │
  │                                                   │
  │  2. TASK: Give the agent a specific task          │
  │     "Fix the off-by-one error in pagination"     │
  │                                                   │
  │  3. RUN: Let the agent work autonomously          │
  │     (record all actions and token usage)          │
  │                                                   │
  │  4. VERIFY: Check the result automatically        │
  │     • Do the tests pass? (strongest signal)       │
  │     • Does a diff match expected changes?         │
  │     • Does a linter report zero errors?           │
  │     • Does an LLM judge rate it correct?          │
  │                                                   │
  │  5. SCORE: Binary (pass/fail) or graded (0-10)   │
  │                                                   │
  └──────────────────────────────────────────────────┘
```

## LLM-as-Judge: Using Models to Evaluate Models

Some eval criteria are hard to express as automated checks. "Is this code readable?" "Does this error message help the user?" For these, you can use an LLM to judge another LLM's output.

```
  LLM-as-Judge Pattern
  ═════════════════════

  ┌──────────────────────────────────────────────────┐
  │  AGENT OUTPUT (what we're evaluating):            │
  │  "Fixed the pagination bug by changing             │
  │   offset calculation from (page-1)*size           │
  │   to page*size in getPosts.ts"                    │
  │                                                   │
  │  JUDGE PROMPT:                                    │
  │  "You are an expert code reviewer. Evaluate       │
  │   the following agent output for correctness,     │
  │   completeness, and code quality.                 │
  │                                                   │
  │   Task: {original_task}                           │
  │   Agent output: {agent_output}                    │
  │   Files changed: {diff}                           │
  │   Test results: {test_output}                     │
  │                                                   │
  │   Rate on a scale of 1-5:                         │
  │   - Correctness: Does the change fix the bug?     │
  │   - Completeness: Are all related issues fixed?   │
  │   - Quality: Is the code clean and idiomatic?     │
  │                                                   │
  │   Respond with JSON: {correctness, completeness,  │
  │   quality, explanation}"                          │
  └──────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────┐
  │  JUDGE RESPONSE:                                  │
  │  {                                                │
  │    "correctness": 5,                              │
  │    "completeness": 4,                             │
  │    "quality": 4,                                  │
  │    "explanation": "The fix correctly changes the  │
  │     offset formula. However, it doesn't add a     │
  │     boundary check for negative page values."     │
  │  }                                                │
  └──────────────────────────────────────────────────┘
```

**Best practices for LLM-as-Judge** [High confidence]:
- Use a stronger model as judge than the model being evaluated
- Provide structured rubrics (not "is this good?")
- Include the original task, expected behavior, and actual output
- Use structured output (JSON) for parseable scores
- Calibrate by having humans score the same examples, then compare

## How SWE-bench Works Under the Hood

SWE-bench is the gold standard for coding agent evaluation. Understanding how it works teaches general principles for building your own benchmarks.

```
  SWE-bench Pipeline
  ═══════════════════

  For each problem instance:

  1. SETUP
  ┌──────────────────────────────────────────────────┐
  │  • Clone the exact repo version (pre-fix commit) │
  │  • Install dependencies in a Docker container     │
  │  • Provide: bug report text + repo contents       │
  │  • Do NOT provide: the fix or failing test        │
  └──────────────────────────────────────────────────┘

  2. AGENT RUNS
  ┌──────────────────────────────────────────────────┐
  │  • Agent receives bug report + full codebase      │
  │  • Agent explores, edits, tests autonomously     │
  │  • Agent produces a patch (set of file changes)   │
  └──────────────────────────────────────────────────┘

  3. VERIFICATION
  ┌──────────────────────────────────────────────────┐
  │  • Apply the agent's patch to the pre-fix repo   │
  │  • Run the REAL test suite (including the test    │
  │    that was written for the actual fix)            │
  │  • Pass: the failing test now passes AND          │
  │    no previously-passing tests break              │
  └──────────────────────────────────────────────────┘

  The verification is AUTOMATED — no human judgment.
  Tests are the ground truth.
```

**Key design decisions in SWE-bench**:
- **Docker isolation**: Each instance runs in its own container, preventing cross-contamination
- **Real bugs from real repos**: Django, scikit-learn, Flask — not synthetic toy problems
- **Test-based verification**: The ground truth is the test suite, not human judgment
- **No leaked information**: The agent doesn't get the fix or the test — just the bug report

## Building Your Own Mini-Benchmark

You don't need SWE-bench's scale to benefit from evals. A 10-case benchmark for your specific agent is infinitely more useful than no benchmark at all.

```
  Building a 10-Case Benchmark
  ═════════════════════════════

  Step 1: Create 10 reproducible tasks
  ┌──────────────────────────────────────────────────┐
  │  Case 1: Fix off-by-one in pagination             │
  │  Case 2: Add input validation to signup           │
  │  Case 3: Fix SQL injection vulnerability          │
  │  Case 4: Refactor duplicate code into function    │
  │  Case 5: Add error handling to API endpoint       │
  │  Case 6: Fix broken import path                   │
  │  Case 7: Add unit tests for auth module           │
  │  Case 8: Update deprecated API usage              │
  │  Case 9: Fix race condition in async handler      │
  │  Case 10: Add TypeScript types to JS module       │
  └──────────────────────────────────────────────────┘

  Step 2: For each case, define:
  ┌──────────────────────────────────────────────────┐
  │  • Initial state (files before the fix)           │
  │  • Task description (what to tell the agent)      │
  │  • Verification (test command or check script)    │
  │  • Expected behavior (what the fix should do)     │
  └──────────────────────────────────────────────────┘

  Step 3: Automate the run
  ┌──────────────────────────────────────────────────┐
  │  for case in cases:                               │
  │    reset_to_initial_state(case)                   │
  │    result = run_agent(case.task)                   │
  │    passed = run_verification(case.check)          │
  │    log(case.name, passed, result.turns,           │
  │        result.tokens, result.cost)                │
  └──────────────────────────────────────────────────┘
```

**The testing tax**: Running 10 evals with a frontier model costs roughly $3-10 per run. Running them after every prompt change adds up. This is the "testing tax" — and it's worth it. One bad prompt change deployed to production costs far more than $10 in wasted compute and user frustration.

## Offline Evals vs. Online Monitoring

```
  Two Complementary Evaluation Strategies
  ═══════════════════════════════════════

  OFFLINE EVALS (before deployment):
  ┌──────────────────────────────────────────────────┐
  │  • Run on a fixed benchmark                       │
  │  • Controlled environment                         │
  │  • Reproducible results                           │
  │  • Catches regressions before they ship           │
  │  • Cost: $3-50 per run                            │
  └──────────────────────────────────────────────────┘

  ONLINE MONITORING (after deployment):
  ┌──────────────────────────────────────────────────┐
  │  • Track real user tasks and outcomes             │
  │  • Measure: success rate, turns, cost, errors     │
  │  • Detect: model degradation, new failure modes   │
  │  • Captures issues benchmarks miss                │
  │  • Cost: infrastructure + observability tooling    │
  └──────────────────────────────────────────────────┘

  Best practice: use BOTH.
  Offline evals gate releases.
  Online monitoring catches the rest.
```

## Exercises

1. **Build a 5-case eval** for the mini coding agent from Chapter 17. Define 5 tasks, their initial states, and automated verification checks.

2. **Implement LLM-as-Judge** for one of your eval cases. Write a judge prompt that scores the agent's output on correctness (1-5) and efficiency (1-5).

3. **A/B test a prompt change**: Take the mini agent's system prompt, make one change (e.g., add "think step by step before each action"), run your 5-case eval before and after, and compare scores.

---

[<< Previous: System Prompt Engineering](18-system-prompt-engineering.md) | [Next: Production Agent Engineering >>](20-production-agent-engineering.md)
