# Chapter 21: Advanced Agent Architectures

[<< Previous: Production Agent Engineering](20-production-agent-engineering.md) | [Next: How Models Are Trained for Agents >>](22-how-models-are-trained-for-agents.md)

---

## Beyond the Simple Loop

Chapter 17 built a single-loop agent: observe → think → act → repeat. That's the foundation. But production agent systems use more sophisticated architectures to handle harder problems: multi-step planning, self-correction, parallel execution, and human oversight.

This chapter maps the architectures that actually work in production — not as academic curiosities, but as engineering patterns you can implement.

## Architecture 1: Plan-and-Execute

**When to use**: Tasks that benefit from upfront planning before committing to action — feature implementations, multi-file refactors, migration tasks.

```
  Plan-and-Execute Architecture
  ═════════════════════════════

  ┌──────────────────────────────────────────────────┐
  │  PLANNER (high-level reasoning, no tools)          │
  │                                                   │
  │  Input: "Add user authentication to the Express   │
  │          app using JWT."                           │
  │                                                   │
  │  Output (plan):                                   │
  │  1. Read routes/index.js and package.json         │
  │  2. Install jsonwebtoken and bcrypt               │
  │  3. Create models/User.js with password hashing   │
  │  4. Create routes/auth.js with /register & /login │
  │  5. Create middleware/auth.js for route protection │
  │  6. Add middleware to protected routes             │
  │  7. Run tests                                     │
  └───────────────────┬──────────────────────────────┘
                      │ plan
                      ▼
  ┌──────────────────────────────────────────────────┐
  │  EXECUTOR (has tools, follows plan step by step)  │
  │                                                   │
  │  Step 1: ✅ Read files → understood structure     │
  │  Step 2: ✅ npm install → packages added          │
  │  Step 3: ✅ Created User.js                       │
  │  Step 4: ✅ Created auth.js                       │
  │  Step 5: ❌ Middleware import error                │
  │           └──→ REPLAN                             │
  └───────────────────┬──────────────────────────────┘
                      │ failure report
                      ▼
  ┌──────────────────────────────────────────────────┐
  │  PLANNER (revises)                                │
  │                                                   │
  │  "Step 5 failed due to circular import. Revised:  │
  │   5a. Move User model to shared/models.js         │
  │   5b. Update imports in auth.js                   │
  │   5c. Create middleware with updated import path" │
  └──────────────────────────────────────────────────┘
```

**Implementation sketch**:
```
  // Simplified plan-and-execute loop
  let plan = await planner.createPlan(task);

  for (const step of plan.steps) {
    const result = await executor.execute(step);

    if (result.failed) {
      plan = await planner.revisePlan(plan, step, result.error);
      // restart from the revised step
    }
  }
```

**Trade-offs**: Planning adds latency (one extra LLM call) and cost, but prevents the agent from going down a wrong path for 20 turns before realizing its approach was flawed. For complex tasks, the planning cost pays for itself many times over.

## Architecture 2: Reflexion (Self-Critique)

**When to use**: Tasks where first attempts often fail and the agent needs to learn from its mistakes within a session.

```
  Reflexion Architecture
  ══════════════════════

  ┌──────────────────────────────────────────────────┐
  │  ATTEMPT 1: Act normally                          │
  │                                                   │
  │  Task: "Fix the memory leak in the event handler" │
  │  Agent: reads code → edits → runs tests           │
  │  Result: ❌ Tests still failing (3 of 12 fail)    │
  └───────────────────┬──────────────────────────────┘
                      │
                      ▼
  ┌──────────────────────────────────────────────────┐
  │  REFLECTION: Self-critique                        │
  │                                                   │
  │  "My fix removed the event listener but didn't    │
  │   address the closure that captures the DOM       │
  │   reference. The real issue is that the callback  │
  │   holds a reference to the parent element even    │
  │   after removal. I need to nullify the reference  │
  │   in the cleanup function."                       │
  │                                                   │
  │  Stored in REFLECTION MEMORY                      │
  └───────────────────┬──────────────────────────────┘
                      │
                      ▼
  ┌──────────────────────────────────────────────────┐
  │  ATTEMPT 2: Act with reflection context           │
  │                                                   │
  │  Agent reads its own reflection from memory       │
  │  Agent: edits cleanup function + nullifies ref    │
  │  Result: ✅ All 12 tests passing                  │
  └──────────────────────────────────────────────────┘
```

**Implementation**: The reflection step is just another LLM call with a specific prompt: "You just attempted a task and failed. Here's what you did and the error. Analyze what went wrong and what to try differently." The reflection output is prepended to the next attempt's context.

## Architecture 3: State Machine Agents

**When to use**: Workflows with well-defined phases and transitions — code review pipelines, deployment workflows, multi-stage data processing.

```
  State Machine Agent
  ═══════════════════

  States and transitions for a code review agent:

        ┌──────────┐
        │  INTAKE  │ ← PR submitted
        └────┬─────┘
             │
             ▼
        ┌──────────┐
        │ ANALYZE  │ read changed files
        └────┬─────┘
             │
        ┌────┴────────────────┐
        │                     │
        ▼                     ▼
  ┌──────────┐         ┌──────────┐
  │ SECURITY │         │  STYLE   │  (parallel)
  │  CHECK   │         │  CHECK   │
  └────┬─────┘         └────┬─────┘
       │                     │
       └──────────┬──────────┘
                  │
                  ▼
        ┌──────────────┐
        │   COMPOSE    │ write review comment
        │   REVIEW     │
        └────┬─────────┘
             │
        ┌────┴─────┐
        │          │
        ▼          ▼
  ┌──────────┐ ┌──────────┐
  │ APPROVE  │ │ REQUEST  │
  │          │ │ CHANGES  │
  └──────────┘ └──────────┘
```

**Why state machines over free-form loops**: State machines constrain the agent's behavior to valid transitions. The agent can't skip the security check or submit a review before analyzing the code. This predictability is essential for workflows where compliance or audit trails matter.

## Architecture 4: Orchestrator-Worker (Hierarchical)

**When to use**: Large tasks that benefit from parallel execution — exploring a large codebase, making changes across many files simultaneously, running multiple independent subtasks.

```
  Orchestrator-Worker Architecture
  ═════════════════════════════════

  ┌──────────────────────────────────────────────────┐
  │  ORCHESTRATOR (plans and coordinates)              │
  │                                                   │
  │  Task: "Migrate all API endpoints from            │
  │         Express to Hono"                          │
  │                                                   │
  │  Plan:                                            │
  │  ├── Worker 1: Migrate /api/users                 │
  │  ├── Worker 2: Migrate /api/products              │
  │  ├── Worker 3: Migrate /api/orders                │
  │  └── Worker 4: Update shared middleware           │
  └───┬─────────┬─────────┬─────────┬───────────────┘
      │         │         │         │
      ▼         ▼         ▼         ▼
  ┌────────┐┌────────┐┌────────┐┌────────┐
  │Worker 1││Worker 2││Worker 3││Worker 4│ (parallel)
  │ /users ││/products││/orders ││ middleware│
  │        ││        ││        ││        │
  │Each has││Each has││Each has││Each has│
  │its own ││its own ││its own ││its own │
  │context ││context ││context ││context │
  │window  ││window  ││window  ││window  │
  └───┬────┘└───┬────┘└───┬────┘└───┬────┘
      │         │         │         │
      └─────────┴─────────┴─────────┘
                    │
                    ▼
  ┌──────────────────────────────────────────────────┐
  │  ORCHESTRATOR (assembles results)                 │
  │                                                   │
  │  Worker 1: ✅ /users migrated                     │
  │  Worker 2: ✅ /products migrated                  │
  │  Worker 3: ❌ /orders has circular dependency     │
  │  Worker 4: ✅ middleware updated                   │
  │                                                   │
  │  → Spawn Worker 3b to resolve dependency,         │
  │    then re-attempt /orders migration              │
  └──────────────────────────────────────────────────┘
```

This is exactly what Claude Code's sub-agent system implements. The `Task` tool spawns child agents (workers), each with their own context window and tool access. The parent (orchestrator) coordinates.

## Architecture 5: Human-in-the-Loop

**When to use**: Tasks where the agent should do most of the work but needs human approval at key decision points — destructive operations, deployments, security-sensitive changes.

```
  Human-in-the-Loop Patterns
  ═══════════════════════════

  PATTERN 1: Approval Gates
  ┌──────────────────────────────────────────────────┐
  │  Agent works autonomously                         │
  │       │                                           │
  │       ▼                                           │
  │  Reaches destructive action (delete, deploy, push)│
  │       │                                           │
  │       ▼                                           │
  │  [PAUSE — request human approval]                 │
  │       │                                           │
  │  Human: "approved" / "denied" / "modify to X"    │
  │       │                                           │
  │       ▼                                           │
  │  Agent resumes with human's decision              │
  └──────────────────────────────────────────────────┘

  PATTERN 2: Confidence Thresholds
  ┌──────────────────────────────────────────────────┐
  │  Agent assesses its own confidence:               │
  │                                                   │
  │  High confidence (>90%): proceed autonomously     │
  │  Medium (70-90%): show plan, ask for confirmation │
  │  Low (<70%): present options, let human decide    │
  └──────────────────────────────────────────────────┘

  PATTERN 3: Progressive Autonomy
  ┌──────────────────────────────────────────────────┐
  │  New agent: every action requires approval        │
  │  After 10 successful tasks: skip approval for     │
  │    read-only operations                           │
  │  After 50 tasks: skip approval for edits to       │
  │    non-critical files                             │
  │  After 200 tasks: full autonomy within sandbox    │
  └──────────────────────────────────────────────────┘
```

## The Skill Library Pattern

Inspired by Voyager (Chapter 7), the skill library pattern lets agents accumulate reusable capabilities over time.

```
  Skill Library Implementation
  ════════════════════════════

  After completing a task:
  ┌──────────────────────────────────────────────────┐
  │  Agent: "I successfully set up JWT auth.          │
  │          Should I save this as a reusable skill?" │
  │                                                   │
  │  Skill saved:                                     │
  │  ┌────────────────────────────────────────────┐   │
  │  │  Name: setup-jwt-auth                      │   │
  │  │  Description: "Set up JWT authentication   │   │
  │  │    for Express apps with bcrypt hashing"   │   │
  │  │  Steps:                                    │   │
  │  │    1. Install jsonwebtoken, bcrypt          │   │
  │  │    2. Create User model with hashPassword  │   │
  │  │    3. Create /register and /login routes   │   │
  │  │    4. Create verifyToken middleware         │   │
  │  │  Files modified: [list]                    │   │
  │  │  Tested: yes (12/12 tests pass)            │   │
  │  └────────────────────────────────────────────┘   │
  └──────────────────────────────────────────────────┘

  Next time a similar task appears:
  ┌──────────────────────────────────────────────────┐
  │  Task: "Add authentication to the API"            │
  │                                                   │
  │  Agent searches skill library                     │
  │  Match: setup-jwt-auth (similarity: 0.92)         │
  │                                                   │
  │  Agent loads the skill and ADAPTS it               │
  │  to the current project structure.                │
  │                                                   │
  │  Result: 10-turn task completed in 4 turns.       │
  └──────────────────────────────────────────────────┘
```

Cursor's SKILL.md files are a practical implementation of this pattern.

## When Simple Beats Complex: The Complexity Budget

```
  The Complexity Budget
  ═════════════════════

  Architecture complexity has COSTS:

  Simple loop      Plan-Execute     Orchestrator+Workers
  ┌───────────┐   ┌───────────┐   ┌───────────────────┐
  │ 1 LLM call│   │ 2+ LLM    │   │ N+1 LLM calls     │
  │ per turn   │   │ calls per │   │ per task           │
  │           │   │ phase     │   │                    │
  │ Easy debug│   │ Moderate  │   │ Hard to debug      │
  │ Low cost  │   │ Medium    │   │ High cost          │
  │ Fast      │   │ Slower    │   │ Slowest            │
  └───────────┘   └───────────┘   └───────────────────┘

  THE RULE: Use the SIMPLEST architecture that
  solves your problem reliably.

  ┌──────────────────────────────────────────────────┐
  │  Fix a bug       → simple loop                    │
  │  Add a feature   → simple loop or plan-execute   │
  │  Major refactor  → plan-execute                  │
  │  Multi-file migration → orchestrator + workers   │
  │  Long autonomous task → plan-execute + checkpoints│
  │  Compliance workflow → state machine              │
  └──────────────────────────────────────────────────┘

  Don't build an orchestrator when a while loop will do.
```

## Exercises

1. **Implement reflection**: Add a self-critique step to the mini coding agent. When tests fail, have the agent write a reflection before retrying.

2. **Build a planner**: Create a plan-and-execute version of the mini agent. Use one LLM call for planning (no tools) and a separate loop for execution (with tools).

3. **State machine**: Design a state machine for a code review agent with states: ANALYZE → SECURITY_CHECK → STYLE_CHECK → COMPOSE_REVIEW → SUBMIT.

---

[<< Previous: Production Agent Engineering](20-production-agent-engineering.md) | [Next: How Models Are Trained for Agents >>](22-how-models-are-trained-for-agents.md)
