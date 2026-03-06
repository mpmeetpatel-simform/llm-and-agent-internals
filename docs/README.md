# The Complete Guide to Large Language Models

**From the Dream of Talking Machines to Building Autonomous Coding Agents**

*Written for a curious mind who knows nothing about AI — and wants to understand everything, then build it.*

---

## What This Guide Is

This is a 24-chapter journey through the entire world of Large Language Models (LLMs). It starts from the very beginning — why humans have always dreamed of machines that understand language — and builds, chapter by chapter, through understanding and using coding agents (Chapters 1-16) to *building, evaluating, and shipping them* (Chapters 17-24).

Every concept is explained with everyday analogies first, then the technical details. Each chapter builds on the ones before it, like stacking LEGO blocks.

---

## Two Reading Paths

### Path A: The Agent User (Chapters 1-16)
For anyone who wants to understand AI coding agents and use them effectively. No programming required for most chapters. You'll learn how LLMs work, what agents are, how to configure them, and how to prompt them for reliable results.

### Path B: The Agent Builder (Chapters 1-24)
For developers who want to *build* agent systems. Read Path A first, then continue through Chapters 17-24. You'll learn to build agents from scratch, write production system prompts, evaluate agents rigorously, deploy them safely, and architect advanced agent systems.

---

## Table of Contents

### Part I: Foundations — How We Got Here

| # | Chapter | What You'll Learn |
|---|---------|-------------------|
| 1 | [The History of Language and Machines](01-history-of-language-and-machines.md) | Why humans dreamed of talking machines, and why every early attempt (ELIZA, symbolic AI, expert systems) failed. The fundamental problem of teaching language through rules. |
| 2 | [The Rise of Statistical NLP and Neural Networks](02-statistical-nlp-and-neural-networks.md) | How researchers stopped writing rules and let machines learn from data. N-grams, bag-of-words, neural networks as "brains made of switches," and the breakthrough of Word2Vec — words as meaningful numbers. |
| 3 | [The Transformer Revolution](03-the-transformer-revolution.md) | The 2017 "Attention Is All You Need" paper that changed everything. Self-attention explained through classroom analogies. Why Transformers crushed RNNs and LSTMs. |
| 4 | [How LLMs Were Born and Trained](04-how-llms-were-born-and-trained.md) | Pre-training on billions of words, the GPT series (1 through 4), scaling laws, fine-tuning, RLHF, DPO, Constitutional AI, reasoning training, tool-use training, and the birth of ChatGPT. |
| 5 | [How LLMs Started Shaping the World](05-how-llms-shaped-the-world.md) | Real-world impact on coding, customer support, education, and medicine. The key players: OpenAI, Anthropic, Google DeepMind, Meta, and Mistral. |

### Part II: Tools and Agents — Giving LLMs the Ability to Act

| # | Chapter | What You'll Learn |
|---|---------|-------------------|
| 6 | [Tool Calling](06-tool-calling.md) | Why LLMs needed tools, how tool calling works mechanically (the full JSON request/execute/respond loop), and how OpenAI, Anthropic, and Google each implemented it differently. |
| 7 | [The Birth of the Agent Concept](07-the-birth-of-agents.md) | The leap from tool user to autonomous worker. The ReAct paper, AutoGPT, Reflexion, Plan-and-Execute, LATS, Voyager skill libraries, SWE-agent, LangChain, and the agent loop. |
| 8 | [Building Agents with Tools](08-building-agents-with-tools.md) | How developers actually built agents: prompt engineering, multi-step tool chains, error handling, guardrails, orchestration frameworks, and the first-principles approach. |
| 9 | [MCP — The Model Context Protocol](09-mcp-model-context-protocol.md) | Why MCP was invented (the "USB standard for AI tools"), the host/client/server architecture, stdio vs HTTP transport, the three primitives (tools, resources, prompts), and the full lifecycle of an MCP tool call. |

### Part III: Coding Agents — What's Real and What Works (Feb 2026)

| # | Chapter | What You'll Learn |
|---|---------|-------------------|
| 10 | [Coding Agents Today — The Real Landscape](10-coding-agents.md) | Terminal agents (Claude Code, Aider) vs IDE agents (Cursor, Copilot, Windsurf) vs autonomous agents (Devin, Codex). SWE-bench evidence. Architecture deep-dives: how Claude Code, Cursor, SWE-agent, and Devin are actually built. |
| 11 | [The Mechanics That Matter](11-the-mechanics-that-matter.md) | The agent loop, primitive tools, context windows, system prompts, prompt assembly, instruction budget, prompt caching, conversation compaction, context budget allocation, and token economics. |

### Part IV: Battle-Tested Practices — Configuration, Skills, and Prompting

| # | Chapter | What You'll Learn |
|---|---------|-------------------|
| 12 | [Configuration Files That Are Battle-Tested](12-configuration-files-battle-tested.md) | CLAUDE.md, Cursor Rules (.cursor/rules/), AGENTS.md, copilot-instructions.md — evidence-based analysis of what works, what doesn't, the instruction budget (~150 instructions), the cargo-cult problem, and security risks. |
| 13 | [Sub-Agents, Background Agents, and Skills](13-sub-agents-skills-multi-agent.md) | The orchestrator-worker pattern, three execution patterns (parallel/sequential/background), custom sub-agents, Agent Skills (SKILL.md), background agents, and agent teams. What's proven vs experimental. |
| 14 | [Prompting Agents — What Genuinely Works](14-prompting-agents.md) | The "manager not driver" paradigm, verification criteria (the #1 technique), extended thinking and /effort levels, Plan Mode, what genuinely doesn't work ("act as senior developer"), and the iterative refinement loop. |

### Part V: Advanced Techniques and the Complete Toolkit

| # | Chapter | What You'll Learn |
|---|---------|-------------------|
| 15 | [Advanced Techniques That Matter](15-advanced-techniques.md) | Prompt chaining, structured outputs, RAG, Mixture of Experts, speculative decoding, multimodality, self-consistency, tree-of-thought. Builder techniques: function-calling fine-tuning, reasoning token budgets, model routing, constrained decoding. |
| 16 | [The Complete Toolkit — Putting It All Together](16-the-complete-toolkit.md) | Decision frameworks for choosing agents, configuration approaches, and prompting strategies. The cost-quality-speed triangle. Security checklist. Common pitfalls. A day-in-the-life workflow. Where this is all heading. |

### Part VI: The Builder's Path — From User to Creator

| # | Chapter | What You'll Learn |
|---|---------|-------------------|
| 17 | [Building Your First Agent from Scratch](17-building-your-first-agent.md) | Full code walkthrough of `src/4-mini-coding-agent/`: the agent loop, tool definitions (listFiles, readFile, editFile), sandboxing, message accumulation, exit conditions, and how to add new tools. Every design decision explained. |
| 18 | [System Prompt Engineering — The Dark Art](18-system-prompt-engineering.md) | The 6 layers of a production system prompt. Tool description quality. The XML convention. Prompt caching optimization. Progressive tool disclosure. Real patterns from Aider, SWE-agent, and Claude Code. |
| 19 | [Evaluation — The Skill That Separates Amateurs from Experts](19-evaluation.md) | Eval-driven development. Unit/trajectory/end-to-end evals. LLM-as-judge. How SWE-bench works under the hood. Building your own mini-benchmark. Offline evals vs online monitoring. |
| 20 | [Production Agent Engineering](20-production-agent-engineering.md) | Streaming (SSE), retry strategies, Docker sandboxing, observability and tracing, cost optimization, cancellation, conversation compaction, model fallback chains, deployment patterns, checkpointing. |
| 21 | [Advanced Agent Architectures](21-advanced-agent-architectures.md) | Plan-and-Execute, Reflexion, state machine agents, orchestrator-worker (hierarchical), human-in-the-loop patterns, skill libraries, and the complexity budget — when simple beats complex. |
| 22 | [How Models Are Trained for Agent Behavior](22-how-models-are-trained-for-agents.md) | Tool-call training pipelines, RLHF vs DPO for agents, reasoning model differences, the alignment tax, LoRA fine-tuning, and the decision framework for when to fine-tune vs when to prompt. |
| 23 | [Computer Use, Browser Agents, and the Multimodal Frontier](23-computer-use-and-browser-agents.md) | The screenshot-action loop, Claude Computer Use, Playwright+LLM browser agents, Set-of-Mark visual grounding, the reliability problem with visual agents, and where this is heading. |
| 24 | [The Agent Builder's Playbook](24-the-agent-builders-playbook.md) | 10 production patterns, the compound reliability problem, systematic debugging with trace analysis, anti-patterns, security model for agents, the cost-quality-speed triangle, and what to build next. |

---

## How to Read This Guide

**Path A — Agent User** (recommended for most readers): Read Chapters 1-16 sequentially. Each chapter builds on the ones before it. By the end, you'll understand how AI coding agents work and how to use them effectively.

**Path B — Agent Builder**: Read all 24 chapters. Chapters 1-16 give you the foundation. Chapters 17-24 teach you to build, evaluate, and ship agent systems. Coding experience (any language) is required for Part VI.

**By interest**: Jump to what matters most to you:
- Curious about agents? Start at Chapter 6.
- Want to know what coding agents actually work today? Start at Chapter 10.
- Want the battle-tested configuration guide? Go to Chapter 12.
- Looking for effective prompting techniques? Go to Chapter 14.
- Ready to build your own agent? Start at Chapter 17.
- Need the complete decision framework? Jump to Chapter 16 or 24.

---

## About This Project

This guide accompanies the `mini-opencode` project, which contains working code examples for many of the concepts discussed:

- **`src/1-native-tool-calling/`** — Real implementations of tool calling with OpenAI, Anthropic, and Google APIs (Chapter 6)
- **`src/2-tool-calling-standard/`** — Tool calling using the MCP standard (Chapter 9)
- **`src/3-ai-sdk/`** — Using the Vercel AI SDK to unify across providers (Chapters 6, 9)
- **`src/4-mini-coding-agent/`** — A minimal coding agent implementation (Chapters 10, 11, 17)
- **`src/5-agent-with-reflection/`** — Agent with self-critique after failures (Chapters 7, 21)
- **`src/6-plan-and-execute-agent/`** — Separate planner and executor agents (Chapters 7, 21)
- **`src/7-agent-with-evals/`** — Agent plus evaluation harness (Chapter 19)
- **`src/8-browser-agent/`** — Playwright + LLM for web tasks (Chapter 23)

The code examples bring the concepts in this guide to life with real, runnable implementations.

---

## Evidence and Factuality Standard

This guide follows a strict evidence policy:

- **All non-obvious technical claims include a confidence tag**: `[High]` (well-documented, multiple sources), `[Medium]` (reasonable inference from public data), or `[Low]` (hypothesis or extrapolation).
- **Sources are verifiable**: official documentation, published papers, benchmark reports, and open-source repositories.
- **Facts are separated from hypotheses**: any forward-looking statement is explicitly labeled as a hypothesis.
- **No unverifiable claims**: no insider leaks, no "I heard from someone at X company," no absolute ecosystem claims ("everyone uses X").
