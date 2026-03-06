# Chapter 22: How Models Are Trained for Agent Behavior

[<< Previous: Advanced Agent Architectures](21-advanced-agent-architectures.md) | [Next: Computer Use and Browser Agents >>](23-computer-use-and-browser-agents.md)

---

## Why Builders Need to Understand Training

Chapter 4 covered how LLMs are trained in general — pre-training, fine-tuning, RLHF, DPO. This chapter goes deeper into the specific training that makes models good at *agent behavior*: calling tools, following complex instructions, reasoning through multi-step problems, and knowing when to act versus when to ask.

Understanding this training helps you predict model behavior, write better tool descriptions, choose the right model for your agent, and know when fine-tuning is worth the investment.

## How Tool-Calling Gets Baked into Models

Models don't naturally produce structured tool calls. This capability is trained in through several stages [High confidence — based on published papers and open-source training pipelines]:

```
  Tool-Call Training Pipeline
  ═══════════════════════════

  STAGE 1: Synthetic Data Generation
  ┌──────────────────────────────────────────────────┐
  │  A capable model (GPT-4, Claude) generates        │
  │  thousands of tool-calling conversations:         │
  │                                                   │
  │  System: "You have tools: search(query),          │
  │           calculator(expression)"                 │
  │  User: "What's the population of France times 2?" │
  │  Assistant: [calls search("population of France")]│
  │  Tool: "67.75 million"                            │
  │  Assistant: [calls calculator("67750000 * 2")]    │
  │  Tool: "135500000"                                │
  │  Assistant: "The population of France times 2     │
  │              is approximately 135.5 million."     │
  │                                                   │
  │  Thousands of these across hundreds of tool       │
  │  schemas, covering diverse usage patterns.        │
  └──────────────────────────────────────────────────┘

  STAGE 2: Supervised Fine-Tuning on Tool Conversations
  ┌──────────────────────────────────────────────────┐
  │  The model being trained learns from these         │
  │  conversations:                                   │
  │  • When to call a tool (vs. answer directly)      │
  │  • How to format tool calls (correct JSON)        │
  │  • How to use tool results in responses           │
  │  • Multi-step tool chains                         │
  └──────────────────────────────────────────────────┘

  STAGE 3: Preference Training on Tool Quality
  ┌──────────────────────────────────────────────────┐
  │  Preferred: correct tool, correct args, uses      │
  │             result properly, minimal calls        │
  │                                                   │
  │  Rejected: wrong tool, hallucinated args,         │
  │            ignores result, unnecessary calls      │
  │                                                   │
  │  DPO/RLHF on these pairs teaches JUDGMENT:        │
  │  "Is this the RIGHT tool for this task?"          │
  └──────────────────────────────────────────────────┘
```

**Why this matters for builders**: The quality of your tool descriptions determines how well the model's training generalizes to your specific tools. Models were trained on clear, descriptive tool schemas — if yours are vague, you're working against the training distribution.

## The RLHF → DPO Evolution

```
  Why DPO Took Over for Agent Fine-Tuning
  ═══════════════════════════════════════

  RLHF for tool-calling:
  ┌──────────────────────────────────────────────────┐
  │  1. Generate tool-calling responses (expensive)   │
  │  2. Have humans rank them (very expensive)        │
  │  3. Train a reward model (complex, unstable)      │
  │  4. RL-train the agent model (complex, unstable)  │
  │                                                   │
  │  Total: 4 stages, 2 models, many failure modes   │
  └──────────────────────────────────────────────────┘

  DPO for tool-calling:
  ┌──────────────────────────────────────────────────┐
  │  1. Collect preferred/rejected tool-call pairs    │
  │     (can be generated synthetically)              │
  │  2. Train the model directly on these pairs       │
  │                                                   │
  │  Total: 2 stages, 1 model, simpler pipeline      │
  └──────────────────────────────────────────────────┘

  For builders doing custom fine-tuning:
  DPO is dramatically more practical.
  You need preference pairs, not a reward model.
```

[High confidence] DPO and variants are the dominant approach for fine-tuning open-source models for tool-calling behavior. Zephyr, Hermes, and many fine-tuned models use DPO.

## How Reasoning Models Differ

Standard models and reasoning models (o1/o3, DeepSeek-R1, QwQ) are trained differently, with different strengths for agent use:

```
  Standard vs. Reasoning Models for Agents
  ═════════════════════════════════════════

  STANDARD MODEL (GPT-4o, Claude Sonnet, Llama):
  ┌──────────────────────────────────────────────────┐
  │  Training: pre-train → SFT → RLHF/DPO            │
  │                                                   │
  │  Behavior: generates tokens left-to-right         │
  │  without pausing to "think"                       │
  │                                                   │
  │  For agents:                                      │
  │  ✅ Fast (good for interactive agents)            │
  │  ✅ Good at simple tool calls                      │
  │  ✅ Cost-effective                                 │
  │  ❌ Can miss multi-step reasoning                  │
  │  ❌ May not plan ahead effectively                 │
  └──────────────────────────────────────────────────┘

  REASONING MODEL (o1, o3, DeepSeek-R1):
  ┌──────────────────────────────────────────────────┐
  │  Training: pre-train → SFT → RL on reasoning      │
  │  (specifically trained to produce chains of       │
  │   thought that lead to correct answers)           │
  │                                                   │
  │  Behavior: generates "thinking" tokens (often     │
  │  hidden) before producing the answer              │
  │                                                   │
  │  For agents:                                      │
  │  ✅ Excellent at complex debugging                 │
  │  ✅ Better planning and architecture decisions     │
  │  ✅ Can reason through multi-step problems         │
  │  ❌ Slower (thinking takes time)                   │
  │  ❌ More expensive (thinking tokens cost money)    │
  │  ❌ Sometimes "overthinks" simple tasks            │
  └──────────────────────────────────────────────────┘

  Builder's decision:
  Use standard models for the agent loop (fast, cheap).
  Use reasoning models for planning and hard problems.
```

## The Alignment Tax

Training models to be safe sometimes reduces their utility for agent tasks [Medium confidence — observed empirically, but quantification varies]:

```
  The Alignment Tax
  ═════════════════

  Safety training teaches models to:
  • Refuse harmful requests
  • Ask for clarification instead of assuming
  • Be cautious about irreversible actions
  • Explain limitations and uncertainties

  For chat: these are GOOD behaviors.

  For agents: some of these become OBSTACLES.
  ┌──────────────────────────────────────────────────┐
  │  Chat: "Delete all test files"                    │
  │  Model: "I'd be happy to help! Are you sure       │
  │          you want to delete these files?"          │
  │  User: Appreciates the caution ✅                 │
  │                                                   │
  │  Agent loop (turn 15 of 20):                      │
  │  Agent decides: "I need to delete temp files"     │
  │  Model: "I want to make sure — should I delete?"  │
  │  Problem: there's no human watching! The agent    │
  │  is asking for confirmation in an autonomous loop.│
  │  The question goes nowhere. ❌                    │
  └──────────────────────────────────────────────────┘

  The builder's solution:
  Agent system prompts often explicitly address this:
  "You are operating autonomously. Make decisions
   without asking for confirmation. If unsure,
   choose the safer option and proceed."
```

## LoRA and Adapter Fine-Tuning

**LoRA** (Low-Rank Adaptation) is the most practical technique for fine-tuning open-source models for custom agent behavior. Instead of updating all model weights (billions of parameters), LoRA adds small "adapter" layers that capture the new behavior while leaving the base model unchanged.

```
  LoRA Fine-Tuning for Agent Behavior
  ════════════════════════════════════

  BASE MODEL (frozen — not modified):
  ┌──────────────────────────────────────────────────┐
  │  7B parameters (Llama, Mistral, etc.)             │
  │  General knowledge, language understanding        │
  │  [FROZEN — these weights don't change]            │
  └──────────────────────────────────────────────────┘
            +
  LORA ADAPTER (tiny — trained for your agent):
  ┌──────────────────────────────────────────────────┐
  │  ~10M parameters (0.1% of base model)             │
  │  Trained on YOUR tool-calling examples            │
  │  [THESE weights are trained]                      │
  └──────────────────────────────────────────────────┘
            =
  YOUR CUSTOM AGENT MODEL:
  ┌──────────────────────────────────────────────────┐
  │  Base model's knowledge + your tool behaviors     │
  │  Training cost: $5-50 (vs. $1M+ for full train)  │
  │  Training time: 30 min - 2 hours                  │
  │  Hardware: single GPU (A100 or similar)            │
  └──────────────────────────────────────────────────┘
```

## When to Fine-Tune vs. When to Prompt

```
  The Decision Framework
  ══════════════════════

  ┌──────────────────────────────────────────────────┐
  │  USE PROMPTING when:                              │
  │  • Your tools use standard formats                │
  │  • A frontier model handles your schema well      │
  │  • Your tool set changes frequently               │
  │  • You need to iterate quickly                    │
  │  • Budget is limited                              │
  │                                                   │
  │  Cost: $0 (just prompt engineering time)           │
  │  Time to iterate: minutes                         │
  └──────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────┐
  │  USE FINE-TUNING when:                            │
  │  • You need >95% tool-call accuracy               │
  │  • Your tools have unusual schemas                │
  │  • You're deploying open-source models            │
  │  • Prompting alone isn't reliable enough          │
  │  • You have enough training examples (50+)        │
  │  • Your tool set is stable                        │
  │                                                   │
  │  Cost: $5-50 per training run                     │
  │  Time to iterate: hours                           │
  └──────────────────────────────────────────────────┘

  Most production agents today use prompting.
  Fine-tuning is the escalation path when
  prompting hits its limits.
```

## Open-Source Model Fine-Tuning: Practical Guide

```
  Practical Steps for Agent Fine-Tuning
  ═════════════════════════════════════

  1. CHOOSE A BASE MODEL
     Llama 3.x (8B or 70B), Mistral, Qwen
     Pick based on: size budget, license, language

  2. PREPARE TRAINING DATA
     50-200 tool-calling conversations
     Format: OpenAI-compatible chat format
     Include: success cases, error handling,
              multi-tool chains, edge cases

  3. FINE-TUNE WITH LORA
     Tools: unsloth, axolotl, or Hugging Face TRL
     Config: rank 16-64, alpha = 2x rank
     Epochs: 2-3 (more risks overfitting)

  4. EVALUATE
     Run your eval suite (Chapter 19)
     Compare: base model vs. fine-tuned
     Check for: tool accuracy, false positives,
                regression on general tasks

  5. DEPLOY
     Merge LoRA weights into base model
     Or serve as adapter (vLLM, TGI support this)
```

## Exercises

1. **Create tool-call training data**: Write 20 examples of tool-calling conversations for the mini coding agent's 3 tools (listFiles, readFile, editFile). Include 5 error cases.

2. **Evaluate prompting vs. fine-tuning**: Take a small open-source model (Llama 3 8B), test its tool-calling accuracy with just prompting, then fine-tune with your 20 examples and compare.

3. **Alignment exploration**: Give your mini agent a task that triggers safety refusals. Modify the system prompt to address the refusal while maintaining appropriate safety boundaries.

---

[<< Previous: Advanced Agent Architectures](21-advanced-agent-architectures.md) | [Next: Computer Use and Browser Agents >>](23-computer-use-and-browser-agents.md)
