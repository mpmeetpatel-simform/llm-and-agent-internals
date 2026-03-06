# Chapter 20: Production Agent Engineering

[<< Previous: Evaluation](19-evaluation.md) | [Next: Advanced Agent Architectures >>](21-advanced-agent-architectures.md)

---

## The Gap Between Demo and Production

A demo agent works when everything goes right. A production agent works when everything goes wrong — and in production, everything goes wrong eventually. This chapter covers the engineering that bridges that gap: streaming, sandboxing, observability, cost control, and deployment.

## Streaming Architecture: Real-Time Agent UIs

Users need to see what the agent is doing *while it's working*, not after. Streaming is the mechanism.

```
  Streaming Architecture for Agent UIs
  ═════════════════════════════════════

  WITHOUT STREAMING:
  ┌──────────────────────────────────────────────────┐
  │  User clicks "Fix bug"                            │
  │         │                                         │
  │         ▼                                         │
  │  [................... 30 seconds ................] │
  │  [user sees nothing — is it working? frozen?]     │
  │         │                                         │
  │         ▼                                         │
  │  "Done! Here's the fix."                          │
  │                                                   │
  │  UX: terrible. User doesn't know what's happening.│
  └──────────────────────────────────────────────────┘

  WITH STREAMING (SSE/WebSocket):
  ┌──────────────────────────────────────────────────┐
  │  User clicks "Fix bug"                            │
  │         │                                         │
  │         ▼                                         │
  │  [thinking] "I'll search for the bug..."          │
  │  [tool_call] grep -r "password" src/              │
  │  [tool_result] Found 3 files                      │
  │  [thinking] "Reading auth.ts..."                  │
  │  [tool_call] readFile("src/auth.ts")              │
  │  [tool_result] (file contents)                    │
  │  [thinking] "Found the bug on line 45..."         │
  │  [tool_call] editFile(...)                        │
  │  [tool_result] "File edited successfully"         │
  │  [text] "Fixed! Passwords are now hashed."        │
  │                                                   │
  │  UX: user sees every step in real-time.           │
  └──────────────────────────────────────────────────┘
```

**Implementation pattern** [High confidence]:

```
  Server-Sent Events (SSE) for Agent Streaming
  ═════════════════════════════════════════════

  Client ──── HTTP GET /agent/stream?task=... ────→ Server

  Server sends events as they happen:

  event: thinking
  data: {"text": "I'll search for the relevant files..."}

  event: tool_call
  data: {"tool": "grep", "args": {"pattern": "password"}}

  event: tool_result
  data: {"tool": "grep", "output": "src/auth.ts:45"}

  event: text_delta
  data: {"delta": "Fixed! "}

  event: text_delta
  data: {"delta": "Passwords are "}

  event: text_delta
  data: {"delta": "now hashed."}

  event: done
  data: {"turns": 8, "tokens": 12450, "cost": 0.04}
```

SSE (Server-Sent Events) is preferred over WebSocket for agent streaming because the communication is predominantly server-to-client (the agent produces output, the user watches). WebSocket's bidirectional capability is unnecessary overhead for most agent UIs.

## Rate Limiting and Retry Strategies

LLM APIs fail. Rate limits hit. Connections drop. A production agent must handle all of these gracefully.

```
  Retry Strategy: Exponential Backoff with Jitter
  ═══════════════════════════════════════════════

  Attempt 1: call API
    → 429 Rate Limited
    Wait: 1s + random(0-0.5s)

  Attempt 2: call API
    → 429 Rate Limited
    Wait: 2s + random(0-1s)

  Attempt 3: call API
    → 500 Server Error
    Wait: 4s + random(0-2s)

  Attempt 4: call API
    → 200 OK ✅

  Why jitter? Without it, all retrying clients hit
  the API simultaneously after the wait period,
  causing another rate limit spike (thundering herd).

  ┌──────────────────────────────────────────────────┐
  │  RETRY DECISION TABLE:                            │
  │                                                   │
  │  429 Rate Limited  → RETRY (with backoff)         │
  │  500 Server Error  → RETRY (with backoff)         │
  │  503 Overloaded    → RETRY (with longer backoff)  │
  │  400 Bad Request   → DON'T RETRY (your bug)       │
  │  401 Unauthorized  → DON'T RETRY (bad API key)    │
  │  Network timeout   → RETRY (up to 3 times)        │
  └──────────────────────────────────────────────────┘
```

## Sandboxing Code Execution

When your agent runs shell commands, it can execute *anything* — including `rm -rf /` or `curl malicious-server.com | bash`. Sandboxing constrains what the agent can do.

```
  Sandboxing Spectrum
  ═══════════════════

  LEAST SECURE ──────────────────────────── MOST SECURE

  No sandbox     Path validation    Docker     Firecracker
  (terrifying)   (Chapter 17)       container  microVM
       │              │                │            │
       ▼              ▼                ▼            ▼
  Agent runs     Agent can only     Agent runs   Agent runs
  as YOUR user   access project     in isolated  in a tiny
  with YOUR      directory files    container    virtual
  permissions                       with limited machine
                                    network/fs   (200ms boot)

  ┌──────────────────────────────────────────────────┐
  │  Docker sandboxing (most common approach):        │
  │                                                   │
  │  • Mount project dir as read-write volume         │
  │  • No network access (--network=none)             │
  │  • Limited CPU/memory (--memory=512m)             │
  │  • Non-root user inside container                 │
  │  • Ephemeral: destroyed after task completes      │
  │                                                   │
  │  SWE-bench uses this exact pattern.               │
  │  Devin uses cloud VMs for full isolation.         │
  └──────────────────────────────────────────────────┘
```

## Observability: Tracing Every Decision

When an agent fails in production, you need to understand *why* — which tool call went wrong, what the model was thinking, what input it received. Observability is the system for capturing this.

```
  Agent Observability Stack
  ═════════════════════════

  ┌──────────────────────────────────────────────────┐
  │  LEVEL 1: REQUEST LOGGING                         │
  │  • Task description, user ID, timestamp           │
  │  • Model used, temperature, max_tokens            │
  └──────────────────────────────────────────────────┘
         │
         ▼
  ┌──────────────────────────────────────────────────┐
  │  LEVEL 2: TURN-BY-TURN TRACES                     │
  │  For each agent turn:                             │
  │  • Input messages (or hash, to save space)        │
  │  • Model response (text + tool calls)             │
  │  • Tool execution results                         │
  │  • Token usage (input + output)                   │
  │  • Latency (ms per turn)                          │
  └──────────────────────────────────────────────────┘
         │
         ▼
  ┌──────────────────────────────────────────────────┐
  │  LEVEL 3: AGGREGATE METRICS                       │
  │  • Success rate (% of tasks completed)            │
  │  • Average turns per task                         │
  │  • Average cost per task                          │
  │  • p50/p95/p99 latency                            │
  │  • Error rate by error type                       │
  │  • Model fallback frequency                       │
  └──────────────────────────────────────────────────┘

  Tools: OpenTelemetry traces, Langfuse, Braintrust,
  or custom logging to your observability stack.
```

**The minimum viable trace**: For every agent run, log: (1) the task, (2) every tool call and result, (3) the final outcome, (4) total tokens and cost. This is enough to debug most failures.

## Cost Optimization Strategies

```
  Cost Optimization — Ranked by Impact
  ═════════════════════════════════════

  1. MODEL ROUTING (biggest impact)
     Route easy tasks to cheap models, hard to expensive.
     Typical savings: 50-70%

  2. PROMPT CACHING (easy win)
     Structure prompts for KV-cache reuse.
     Typical savings: 20-30% on input tokens

  3. TOOL OUTPUT TRUNCATION
     Limit tool results to relevant portions.
     Don't return 2000-line files when 50 lines suffice.
     Typical savings: 30-50% on context growth

  4. CONVERSATION COMPACTION
     Summarize old turns to reclaim context space.
     Prevents session degradation AND reduces cost.
     Typical savings: 20-40% on long sessions

  5. OUTPUT TOKEN BUDGETS
     Set max_tokens to prevent verbose responses.
     Simple edits don't need 2000-token explanations.
     Typical savings: 10-20%

  6. EARLY EXIT DETECTION
     Detect when the task is done and stop the loop.
     Prevents unnecessary "checking" turns.
     Typical savings: 10-30% on turns
```

## The Cancellation Problem

Users change their minds. Tasks go sideways. Production agents need an interrupt mechanism.

```
  The Cancellation Problem
  ════════════════════════

  User: "Refactor the auth module"
  Agent: [turn 1] reading files...
  Agent: [turn 2] planning changes...
  User:  "Wait, stop! I changed my mind."
  Agent: [turn 3] still editing... (didn't hear you)
  Agent: [turn 4] still editing... (can't be stopped)

  SOLUTION: AbortController pattern

  const controller = new AbortController();

  // In the agent loop:
  const response = await llm.generate({
    ...,
    signal: controller.signal,  // pass abort signal
  });

  // On user cancel:
  controller.abort();
  // → Current API call is cancelled
  // → Agent loop exits cleanly
  // → Partial changes can be rolled back with git
```

## Conversation Compaction in Practice

```
  Compaction Trigger and Strategy
  ═══════════════════════════════

  WHEN to compact:
  • Context usage exceeds 70% of window
  • Turn count exceeds threshold (e.g., 30)
  • Explicit user request ("start fresh")

  HOW to compact:
  ┌──────────────────────────────────────────────────┐
  │  Before compaction (80K tokens):                  │
  │  [system][tools][turn1]...[turn25][turn26-30]     │
  │                                                   │
  │  After compaction (30K tokens):                   │
  │  [system][tools][summary of turns 1-25][turn26-30]│
  │                                                   │
  │  Summary is generated by asking the LLM:          │
  │  "Summarize the conversation so far, preserving   │
  │   key decisions, file changes, and current state  │
  │   of the task."                                   │
  └──────────────────────────────────────────────────┘
```

## The Model Fallback Pattern

```
  Model Fallback Chain
  ════════════════════

  Primary: Claude Sonnet 4 ($3/M input)
      │
      ├── 200 OK → use response
      │
      ├── 429/503 → wait, retry once
      │                │
      │                ├── 200 OK → use response
      │                │
      │                └── still failing
      │                         │
      ▼                         ▼
  Fallback 1: GPT-4o ($2.50/M input)
      │
      ├── 200 OK → use response (slightly different style)
      │
      └── also failing
               │
               ▼
  Fallback 2: Claude Haiku ($0.25/M input)
      │
      └── 200 OK → degraded but functional

  Key: fallback models should share tool-call format
  compatibility, or your tool dispatch code breaks.
```

## Deployment Patterns

```
  Deployment Decision Matrix
  ══════════════════════════

  ┌────────────────────┬──────────────┬──────────────┐
  │                    │  SERVERLESS  │  PERSISTENT  │
  │                    │  (Lambda,    │  (VM, K8s,   │
  │                    │   Cloud Run) │   container) │
  ├────────────────────┼──────────────┼──────────────┤
  │ Cold start time    │  2-10s       │  0s          │
  │ Cost at low volume │  Very low    │  Moderate    │
  │ Cost at high volume│  High        │  Efficient   │
  │ Max execution time │  5-15 min    │  Unlimited   │
  │ Agent sessions     │  Short only  │  Any length  │
  │ WebSocket/SSE      │  Limited     │  Full support│
  ├────────────────────┼──────────────┼──────────────┤
  │ BEST FOR:          │ Short tasks, │ Long sessions│
  │                    │ low volume,  │ streaming,   │
  │                    │ cost-        │ background   │
  │                    │ sensitive    │ agents       │
  └────────────────────┴──────────────┴──────────────┘
```

## Checkpointing: Saving Agent State

For long-running agents (hours-long autonomous tasks), you need to save state periodically so the agent can resume after crashes.

```
  Checkpoint Structure
  ════════════════════

  {
    "task_id": "abc-123",
    "checkpoint_at": "2026-03-06T14:30:00Z",
    "turn": 35,
    "messages": [...],           // full conversation
    "files_modified": [...],     // for rollback
    "total_tokens": 84500,
    "total_cost": 0.28,
    "status": "in_progress"
  }

  Save after every N turns (e.g., every 5).
  On crash: load latest checkpoint, resume from turn 35.
```

## Exercises

1. **Add streaming** to the mini coding agent from Chapter 17. Use SSE to stream tool calls and results to a simple web UI.

2. **Add cost tracking**: Modify the agent loop to track input/output tokens per turn and cumulative cost. Stop the agent if cost exceeds $1.

3. **Implement Docker sandboxing**: Wrap the agent's tool execution in a Docker container. Mount only the project directory.

---

[<< Previous: Evaluation](19-evaluation.md) | [Next: Advanced Agent Architectures >>](21-advanced-agent-architectures.md)
