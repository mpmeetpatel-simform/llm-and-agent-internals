# Chapter 15: Advanced Techniques — The Tricks That Actually Matter

[<< Previous: Prompting Agents](14-prompting-agents.md) | [Next: The Complete Toolkit >>](16-the-complete-toolkit.md)

---

## Beyond the Basics — Techniques Worth Knowing

There are dozens of "advanced AI techniques" floating around in research papers and blog posts. Most of them are interesting in theory but irrelevant to your daily work. This chapter covers only the ones that have practical impact — the techniques that are actively making your coding agents faster, smarter, and cheaper right now.

Some of these techniques are things you use directly. You invoke them, structure your work around them, or benefit from understanding how they shape agent behavior. Others work entirely behind the scenes — baked into the model architecture or the inference engine — and you benefit from them without ever thinking about them.

Knowing the difference matters. You don't need to understand the internals of your car's transmission to drive well, but knowing when to shift gears makes you a better driver.

```
  Techniques That Affect Your Daily Work
  ================================================================

  TECHNIQUES YOU USE DIRECTLY       TECHNIQUES BEHIND THE SCENES
  (you shape how these work)        (you benefit automatically)

  ┌─────────────────────────┐      ┌─────────────────────────────┐
  │                         │      │                             │
  │  🔗 Prompt Chaining     │      │  🏥 Mixture of Experts      │
  │     Break big tasks     │      │     Fast despite being big  │
  │     into steps          │      │                             │
  │                         │      │  ⚡ Speculative Decoding     │
  │  📦 Structured Outputs  │      │     Speed trick for tokens  │
  │     Machine-readable    │      │                             │
  │     AI responses        │      │  🗳️ Self-Consistency        │
  │                         │      │     Ask multiple times,     │
  │  📚 RAG                 │      │     trust the majority      │
  │     Retrieve relevant   │      │                             │
  │     context on demand   │      │  🌳 Tree-of-Thought         │
  │                         │      │     Explore before          │
  │  👁️ Multimodality       │      │     committing              │
  │     Images, screenshots │      │                             │
  │     alongside text      │      │                             │
  └─────────────────────────┘      └─────────────────────────────┘
       ▲                                ▲
       │                                │
  You control these.              These just make things
  Understanding them              faster and better
  changes how you work.           without you doing
                                  anything.
```

Let's start with the techniques you directly interact with.

---

## Techniques You Use Directly

### Prompt Chaining — Breaking Big Tasks into Steps

Imagine an assembly line in a factory. One worker doesn't build an entire car from raw steel. Instead, Station 1 stamps the body panels. Station 2 welds the frame. Station 3 paints it. Station 4 installs the engine. Each station does one thing well, and the output of one station becomes the input to the next.

**Prompt chaining** applies this exact principle to LLM calls. Instead of asking one model to do everything in a single massive prompt, you break the task into a sequence of focused steps, each handled by a separate LLM call.

```
  🏭 The Assembly Line — Prompt Chaining
  ================================================================

  WITHOUT CHAINING (one giant ask):

  ┌──────────────────────────────────────────────────────┐
  │  "Read this customer review, figure out what the     │
  │   complaint is about, classify the severity, draft   │
  │   a response, include a discount if appropriate,     │
  │   and format it as an email."                        │
  │                                                      │
  │   🤖 → 😵 too many goals at once, drops details     │
  └──────────────────────────────────────────────────────┘


  WITH CHAINING (focused stations):

  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
  │  STATION 1   │    │  STATION 2   │    │  STATION 3   │
  │              │    │              │    │              │
  │  Extract the │───►│  Classify:   │───►│  Draft a     │
  │  complaint   │    │  logistics,  │    │  response    │
  │              │    │  quality, or │    │  for this    │
  │  Output:     │    │  service?    │    │  category    │
  │  "Shipping   │    │              │    │              │
  │   was slow"  │    │  Output:     │    │  Output:     │
  │              │    │  "Logistics" │    │  Final ✉️     │
  └──────────────┘    └──────────────┘    └──────────────┘

  Each station is FOCUSED → better results at every step.
```

**Why this matters for your daily work**: This is exactly what coding agents do under the hood. When you ask Cursor or Claude Code to "add authentication to this app," the agent doesn't try to do it in one shot. It chains through distinct phases:

1. **Explore** — read the codebase, understand the structure
2. **Plan** — decide on an approach (JWT? sessions? OAuth?)
3. **Implement** — write the code, file by file
4. **Test** — run the tests, check for errors
5. **Fix** — if tests fail, diagnose and patch

Each phase is a separate LLM call (or series of calls) where the output of one feeds into the next. Sub-agents (Chapter 11) are prompt chains given physical form — separate agent instances, each handling one phase.

**Practical tip**: When your task has distinct phases, break them up explicitly in your prompt. Instead of "build me a login system," try "first, read the existing auth files and tell me what you find. Then propose an approach. Then implement it." You're manually creating a prompt chain, and it consistently produces better results than a single monolithic request.

### Structured Outputs — Making AI Speak Machine

When you talk to a friend, you use natural language: "The meeting is at 3pm in Room 204." But when a computer program needs that information, it needs something precise and parseable:

```json
{ "time": "15:00", "room": "204" }
```

**Structured outputs** force the model to respond in a specific, machine-readable format — typically JSON matching a predefined schema. Instead of free-flowing prose that another program would have to guess how to interpret, you get exactly the shape of data you asked for, every time.

```
  📦 Why Structured Outputs Matter — Tool Calling Depends on This
  ================================================================

  Remember tool calling from Chapter 6?

  When an agent decides to read a file, it doesn't say:
  ┌──────────────────────────────────────────────────┐
  │  "I'd like to read the file called auth.ts,     │
  │   which is in the src directory"                 │
  └──────────────────────────────────────────────────┘
                    ❌ A program can't reliably parse this

  It produces a STRUCTURED output:
  ┌──────────────────────────────────────────────────┐
  │  {                                               │
  │    "tool": "read_file",                          │
  │    "arguments": {                                │
  │      "path": "src/auth.ts"                       │
  │    }                                             │
  │  }                                               │
  └──────────────────────────────────────────────────┘
                    ✅ A program reads this perfectly

  HOW IT WORKS — Constrained Decoding:
  ┌──────────────────────────────────────────────────┐
  │  Normal generation:                              │
  │  Model can pick ANY next token from vocabulary   │
  │  "The" "file" "is" "{"  "null" "pizza" ...       │
  │                                                  │
  │  Constrained generation:                         │
  │  Model can ONLY pick tokens that produce         │
  │  valid JSON matching the schema                  │
  │  "{" → "tool" → ":" → "read_file" ...           │
  │                                                  │
  │  It's like autocomplete that only suggests       │
  │  words that form a grammatically valid sentence. │
  └──────────────────────────────────────────────────┘
```

Some API providers (OpenAI, Anthropic, Google) support a feature called **constrained decoding**, where the model is literally prevented from generating tokens that would break the schema. It's not just "asked nicely" to produce JSON — it's physically unable to produce anything else.

**Why this matters for your daily work**: Every single tool call your coding agent makes is a structured output. Every file read, every file write, every bash command — the agent produces structured JSON that the host application parses and executes. Without structured outputs, tool calling (Chapter 6) wouldn't work reliably, and agents (Chapter 7) would fall apart.

**Practical tip**: If you're building custom tools or MCP servers (Chapter 9), define clear JSON schemas for your inputs and outputs. The more precise your schema, the more reliably the agent will call your tool correctly.

### RAG (Retrieval-Augmented Generation) — The Librarian Approach

Imagine you're a student taking an open-book exam. You don't have every fact memorized, but you know which textbook to check and which page to turn to. You retrieve the relevant information, read it, and then answer the question with that fresh context in front of you.

That's **RAG** — Retrieval-Augmented Generation. Instead of expecting the model to know everything from its training data, you store knowledge externally (in a database, a codebase index, a set of documents) and retrieve only the relevant pieces when needed.

```
  📚 RAG — The Open-Book Exam
  ================================================================

  WITHOUT RAG (closed-book):

  ┌───────────────────────┐      ┌──────────────────────┐
  │  "What does the       │      │  🤖 Model guesses    │
  │   handleAuth function │─────►│  from training data   │
  │   do in this project?"│      │  (might be wrong!)    │
  └───────────────────────┘      └──────────────────────┘


  WITH RAG (open-book):

  ┌───────────────────────┐
  │  "What does the       │
  │   handleAuth function │
  │   do in this project?"│
  └──────────┬────────────┘
             │
             ▼
  ┌──────────────────────────────────────────────┐
  │  📚 RETRIEVAL STEP                           │
  │                                              │
  │  Search codebase index for "handleAuth"      │
  │  ┌────────────────────────────────────────┐  │
  │  │  🔍 Query: "handleAuth"               │  │
  │  │       │                                │  │
  │  │       ▼                                │  │
  │  │  ┌──────────┐ ┌──────────┐ ┌────────┐ │  │
  │  │  │ auth.ts  │ │ login.ts │ │ ...    │ │  │
  │  │  │ score:   │ │ score:   │ │        │ │  │
  │  │  │ 0.95 ✅  │ │ 0.72     │ │ 0.31   │ │  │
  │  │  └──────────┘ └──────────┘ └────────┘ │  │
  │  └────────────────────────────────────────┘  │
  │                                              │
  │  Retrieve top matches → inject into prompt   │
  └──────────────────────┬───────────────────────┘
                         │
                         ▼
  ┌──────────────────────────────────────────────┐
  │  🤖 Model answers WITH the actual code       │
  │  in front of it — accurate, specific,        │
  │  grounded in YOUR project                    │
  └──────────────────────────────────────────────┘
```

**How Cursor uses this**: When you open a project in Cursor, it indexes your codebase by computing **embeddings** — numerical representations of your code's meaning (the same concept from Chapter 2, but applied to code). When you ask a question or start a task, Cursor searches these embeddings to find the most semantically relevant files and injects them into the prompt. That's why the agent can find files related to your question even if you didn't mention them by name — semantic search finds meaning, not just keywords.

**Why this matters for your daily work**: RAG is the reason coding agents can work on large codebases without reading every file. It's the mechanism behind codebase indexing, semantic search, and the `@codebase` feature. Understanding RAG also explains a common quirk: sometimes semantic search finds unexpected but genuinely useful results, because it's matching by meaning rather than exact text. A search for "authentication" might surface a file about "session management" — because semantically, they're closely related.

**Practical tip**: When semantic search gives you surprising results, don't dismiss them immediately. The embedding model might be seeing a connection you haven't considered. Conversely, if search consistently misses files you expect, the issue might be that those files use very different terminology from your query.

---

## Techniques Working Behind the Scenes

### Mixture of Experts (MoE) — Why Some Models Are Surprisingly Fast

Imagine a hospital where every doctor is a general practitioner. Every patient — whether they have a broken bone, a heart condition, or a skin rash — sees the same kind of doctor who knows a little about everything. Now imagine a different hospital with specialists: a cardiologist, an orthopedist, a dermatologist. When a patient arrives, a triage nurse quickly assesses the situation and routes them to the right specialist. Most doctors are idle at any given moment, but the one handling your case is an expert in exactly your problem.

That's **Mixture of Experts (MoE)** — a model architecture where the network is divided into specialist sub-networks ("experts"), and a small routing network (the "triage nurse") selects which experts to activate for each input. Most of the model stays idle for any given token, which makes inference dramatically faster.

```
  🏥 Mixture of Experts — The Specialist Hospital
  ================================================================

  REGULAR MODEL (every neuron works on everything):
  ┌──────────────────────────────────────────────┐
  │  All 70B parameters active for EVERY token   │
  │  🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠🧠  │
  │  = slow, expensive, thorough                 │
  └──────────────────────────────────────────────┘

  MoE MODEL (specialists + triage):

  Input: "Write a Python function to sort a list"
               │
               ▼
  ┌─────────────────────────┐
  │  🏥 TRIAGE / ROUTER     │
  │  "This needs Expert 1   │
  │   and Expert 5"         │
  └────────────┬────────────┘
               │
     ┌─────────┼──────────────────────────┐
     │         │                          │
     ▼         ▼         ▼         ▼      ▼
  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ...
  │ E1   │ │ E2   │ │ E3   │ │ E4   │ │ E5   │
  │ Code │ │ Math │ │ Lang │ │ Sci  │ │Logic │
  │💻 ON │ │😴 off│ │😴 off│ │😴 off│ │🧠 ON │
  └──┬───┘ └──────┘ └──────┘ └──────┘ └──┬───┘
     │                                    │
     └────────────┬───────────────────────┘
                  ▼
        Combined output from
        Expert 1 + Expert 5 only

  ┌──────────────────────────────────────────────┐
  │  REAL EXAMPLE: Mixtral 8x7B                  │
  │                                              │
  │  8 experts x 7B params each = 56B total      │
  │  Only 2 experts active     = 14B running     │
  │                                              │
  │  Knowledge of a 56B model   ← big brain      │
  │  Speed of a 14B model       ← fast legs      │
  └──────────────────────────────────────────────┘
```

**Why this matters for your daily work**: You don't control MoE — it's an architectural decision made by the model creators. But it explains why some models feel surprisingly fast for their capability level. When you use Mixtral, Gemini, or other MoE-based models and wonder "how is this so fast for a model this smart?", the answer is MoE. The model has 56 billion parameters of knowledge but only runs 14 billion of them for any given token. You get the brain of a large model at the speed of a small one.

### Speculative Decoding — The Fast Typist Trick

Imagine a famous author who writes brilliant prose but types slowly — one careful word at a time. Now give that author a fast typist assistant. The typist reads the author's previous sentences, guesses what comes next, and types out a draft of the next several words. The author then glances at the draft: if it's right (which it often is for predictable phrases like "the United States of America"), the author just nods and moves on. If a word is wrong, the author corrects just that word. Either way, it's faster than the author typing everything from scratch.

```
  ⚡ Speculative Decoding — Draft and Verify
  ================================================================

  WITHOUT speculative decoding:

  🐢 Big Model: "The" ... "capital" ... "of" ... "France" ... "is"
                  ↑ slow    ↑ slow    ↑ slow    ↑ slow     ↑ slow
                  Each token costs full computation


  WITH speculative decoding:

  Step 1: Small fast model drafts several tokens at once
  ┌───────────────────────────────────────────┐
  │  ⚡ Small model: "The capital of France   │
  │                   is Paris and it"        │  ← fast!
  └─────────────────────┬─────────────────────┘
                        │
  Step 2: Big model verifies the entire draft in ONE pass
                        │
                        ▼
  ┌───────────────────────────────────────────┐
  │  🐢 Big model checks all at once:        │
  │     "The"     ✅ accept                   │
  │     "capital" ✅ accept                   │
  │     "of"      ✅ accept                   │
  │     "France"  ✅ accept                   │
  │     "is"      ✅ accept                   │
  │     "Paris"   ✅ accept                   │
  │     "and"     ✅ accept                   │
  │     "it"      ❌ reject → correct to "," │
  └───────────────────────────────────────────┘

  Result: 7 tokens verified in ONE pass instead of SEVEN.
  Quality is IDENTICAL — the big model has final say.

  ┌───────────────────────────────────────────┐
  │  Why verification is fast:                │
  │                                           │
  │  Generating token N requires running      │
  │  the model once per token (serial).       │
  │                                           │
  │  VERIFYING tokens 1-7 can be done in      │
  │  a single forward pass (parallel).        │
  │                                           │
  │  Generation = serial = slow               │
  │  Verification = parallel = fast           │
  └───────────────────────────────────────────┘
```

The key insight is asymmetry: generating tokens is inherently serial (each token depends on the previous one), but verifying a batch of tokens can be done in parallel. The small model does the slow serial work cheaply, and the big model does the fast parallel verification.

**Why this matters for your daily work**: You benefit from this automatically. When responses from Claude, GPT, or Gemini arrive faster than you'd expect for a model of that size, speculative decoding (or a similar technique) is likely part of the reason. You don't configure it or think about it — it just makes the experience snappier. It also explains why some responses stream noticeably faster than others: predictable text (boilerplate, common patterns) gets speculated correctly more often, so it flies by. Novel, surprising text requires more corrections, so it's slower.

### Multimodality — Seeing Beyond Text

For most of the history we've covered in this guide, AI models lived in a text-only world. You typed words in, you got words out. They couldn't see a screenshot, hear a voice, or look at a diagram. It was like communicating with someone through a mail slot — words only, no pointing, no showing.

**Multimodal** models broke through that wall. They can process images, audio, video, and text together, all within the same Transformer architecture (Chapter 3). An image is broken into patches, each patch is converted into a token-like embedding, and these visual tokens are processed alongside text tokens through the same attention mechanism.

```
  👁️ Multimodality — How Coding Agents Use Vision
  ================================================================

  THE OLD WAY (text only):

  You:   "The button is misaligned and the wrong color"
  Agent: "Can you tell me which button, what file it's in,
          what color it should be, and how it's misaligned?"
         ... 5 minutes of back-and-forth ...


  THE NEW WAY (multimodal):

  You:   [pastes screenshot] "Fix this"
  Agent: "I can see the Submit button has a red background
          instead of blue, and the text is shifted 8px left.
          Let me check the CSS..."
         ... fixes it in one shot ...

  ┌──────────────────────────────────────────────────┐
  │  HOW IT WORKS UNDER THE HOOD:                    │
  │                                                  │
  │  ┌───┬───┬───┐                                   │
  │  │ 🟥│ 🟧│ 🟨│  Screenshot is split into         │
  │  ├───┼───┼───┤  patches (small squares).          │
  │  │ 🟩│ 🟦│ 🟪│  Each patch → a visual token.      │
  │  └───┴───┴───┘                                   │
  │       │                                          │
  │       ▼                                          │
  │  Visual tokens:  [v1] [v2] [v3] [v4] [v5] [v6]  │
  │  Text tokens:    [Fix] [this]                    │
  │                    │                             │
  │                    ▼                             │
  │  ALL tokens go through the SAME attention        │
  │  mechanism — the model "sees" the image and      │
  │  "reads" the text simultaneously.                │
  └──────────────────────────────────────────────────┘
```

**Current state**: GPT-4o, Gemini, and Claude all support image input. Gemini also handles audio and video natively. This is already shipping in the tools you use — Cursor supports pasting screenshots into conversations, and Claude can analyze images you share.

**Why this matters for your daily work**: Multimodality is a technique you use directly. Instead of spending five messages describing a visual bug, you paste a screenshot. Instead of trying to explain a complex UI layout in words, you show it. Instead of transcribing an error dialog, you photograph it. The model sees what you see.

**Practical tip**: Get in the habit of screenshotting bugs, UI issues, error dialogs, and architecture diagrams and pasting them directly into your agent conversation. A picture genuinely is worth a thousand tokens of description.

### Self-Consistency — Ask Multiple Times, Trust the Majority

Imagine you're not sure about the answer to a tricky math problem. So you solve it three different ways: algebraically, geometrically, and by estimation. If all three approaches give you 42, you're confident. If two say 42 and one says 37, you go with 42. If all three disagree, you know something is off and you need to think harder.

**Self-consistency** applies this principle to LLMs. You run the same prompt through the model multiple times (with some randomness, so each response differs slightly), then look at which answer appears most often. The majority answer is usually more reliable than any single attempt.

```
  🗳️ Self-Consistency — Solve It Three Ways, Then Vote
  ================================================================

  Same question, three attempts (with randomness):

  "What's the time complexity of binary search?"

  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
  │  Attempt 1   │  │  Attempt 2   │  │  Attempt 3   │
  │              │  │              │  │              │
  │  "Each step  │  │  "We halve   │  │  "The input  │
  │   halves the │  │   the array  │  │   shrinks by │
  │   search     │  │   each time, │  │   half each  │
  │   space..."  │  │   so log2..."│  │   step..."   │
  │              │  │              │  │              │
  │  → O(log n)  │  │  → O(log n)  │  │  → O(log n)  │
  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘
         │                 │                 │
         ▼                 ▼                 ▼
  ┌──────────────────────────────────────────────┐
  │  🗳️  VOTE:  O(log n) = 3/3 votes  ✅        │
  │  High confidence — all agree.                │
  └──────────────────────────────────────────────┘

  What if one attempt had a bad reasoning chain?

  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
  │  → O(log n)  │  │  → O(log n)  │  │  → O(n)     │
  │              │  │              │  │  (mistake!) │
  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘
         ▼                 ▼                 ▼
  ┌──────────────────────────────────────────────┐
  │  🗳️  VOTE:  O(log n) = 2 votes  ✅ majority │
  │             O(n)     = 1 vote              │
  │  The mistake gets outvoted.                  │
  └──────────────────────────────────────────────┘
```

**Why this matters for your daily work**: You rarely use self-consistency directly. But some agent systems use it internally for critical decisions — like choosing which approach to take for a complex refactor, or verifying that a generated fix is correct. It also explains a behavior you might have noticed: some agents appear to "re-think" or "double-check" their reasoning internally before committing to an answer. That's a form of self-consistency at work.

The trade-off is cost: running three attempts costs three times as much as one. So self-consistency is reserved for high-stakes decisions where being right matters more than being fast.

### Tree-of-Thought — Exploring Multiple Paths

Imagine you're navigating a maze. The simplest strategy is to just walk forward and hope for the best — that's regular LLM reasoning. A smarter strategy is to stop at each fork, peek down each path for a few steps, evaluate which looks most promising, and commit to the best one. If you hit a dead end, you backtrack and try another branch.

**Tree-of-Thought (ToT)** applies this to LLM reasoning. Instead of generating one linear chain of thought, the model considers multiple possible approaches, evaluates each one partway through, and pursues the most promising path.

```
  🌳 Tree-of-Thought — The Maze Strategy
  ================================================================

  REGULAR REASONING (one path, fingers crossed):

  START → → → → → → → → → ❌ Dead end. Too late.


  TREE-OF-THOUGHT (explore, evaluate, choose):

                       "How should I refactor
                        this auth module?"
                             │
               ┌─────────────┼──────────────┐
               │             │              │
               ▼             ▼              ▼
         ┌──────────┐  ┌──────────┐  ┌──────────────┐
         │ Branch A │  │ Branch B │  │  Branch C    │
         │ Extract  │  │ Use a    │  │  Rewrite     │
         │ helper   │  │ middleware│  │  from scratch│
         │ functions│  │ pattern  │  │              │
         └────┬─────┘  └────┬─────┘  └──────┬───────┘
              │             │               │
          Evaluate:     Evaluate:       Evaluate:
          "Clean,       "Good for       "Too risky,
           minimal       request         too much
           changes"      pipeline"       churn"
              │             │               │
              ▼             ▼               ✖ ABANDON
         ┌──────────┐  ┌──────────┐
         │ Develop  │  │ Develop  │
         │ further  │  │ further  │
         └────┬─────┘  └────┬─────┘
              │             │
              ▼             ▼
          ✅ BEST!     Also viable,
          (least risk,  but more
           cleanest)    invasive
```

**Why this matters for your daily work**: This is conceptually what Plan Mode does in tools like Cursor. When you ask for a plan before implementation, you're asking the agent to explore multiple branches, evaluate trade-offs, and recommend the best path before committing to writing code. Modern agents increasingly use branching exploration internally — considering multiple approaches to a problem before settling on one.

You use this indirectly every time you ask an agent to "consider different approaches before implementing" or when you use a planning step before a coding step.

---

## The Builder's Advanced Techniques

The techniques above are what every agent *user* benefits from. The techniques below are what agent *builders* need to understand — they determine how you engineer, optimize, and scale agent systems.

### Function-Calling Fine-Tuning: Teaching Models Your Tools

When you deploy an agent with custom tools, the base model may not call your tools reliably. The tool schema helps, but for specialized tools with non-obvious parameters or complex calling patterns, fine-tuning on tool-call examples can dramatically improve reliability.

```
  Function-Calling Fine-Tuning Pipeline
  ═════════════════════════════════════

  STEP 1: Collect (or generate) tool-call examples
  ┌──────────────────────────────────────────────┐
  │  {                                            │
  │    "messages": [                              │
  │      {"role": "system", "content": "..."},    │
  │      {"role": "user", "content":              │
  │       "Deploy the staging build to prod"},    │
  │      {"role": "assistant", "tool_calls": [    │
  │        {"function": {                         │
  │          "name": "deploy",                    │
  │          "arguments": {                       │
  │            "env": "production",               │
  │            "source": "staging",               │
  │            "dry_run": true                    │
  │          }                                    │
  │        }}                                     │
  │      ]}                                       │
  │    ]                                          │
  │  }                                            │
  │                                               │
  │  Create 50-200 examples covering:             │
  │  • Normal usage patterns                      │
  │  • Edge cases (missing params, ambiguity)     │
  │  • Multi-tool sequences                       │
  │  • When NOT to call a tool                    │
  └──────────────────────────────────────────────┘

  STEP 2: Fine-tune with the provider's API
  ┌──────────────────────────────────────────────┐
  │  OpenAI:    openai api fine_tuning.jobs.create│
  │  Together:  together fine-tuning create        │
  │  Anyscale:  custom training jobs              │
  │                                               │
  │  Cost: $5-50 for a small fine-tune job        │
  │  Time: 30 minutes to a few hours              │
  └──────────────────────────────────────────────┘

  RESULT: Model calls YOUR tools with higher
  accuracy, better argument formatting, and
  fewer hallucinated parameters.
```

**The builder's decision framework** [High confidence]: Fine-tune when (a) your tools have specialized schemas that general models struggle with, (b) you need >95% tool-call accuracy, or (c) you're deploying open-source models. Don't fine-tune when (a) good tool descriptions achieve sufficient accuracy, (b) your tools change frequently, or (c) you're using a frontier model that already handles your schema well.

### Reasoning Token Budgets: Controlling Extended Thinking

Reasoning models (o1, o3, Claude with extended thinking, DeepSeek-R1) use "thinking tokens" — hidden tokens where the model reasons before producing visible output. These tokens cost money and time but improve quality on hard problems.

```
  Reasoning Token Budgets — The Control Knob
  ═══════════════════════════════════════════

  The trade-off:

  Thinking      Quality     Speed    Cost
  Tokens
  ──────────    ────────    ─────    ────
  0 (off)       Baseline    Fast     Cheap
  1K            +15%        Slower   +$0.01
  4K            +25%        Slow     +$0.04
  16K           +30%        Very     +$0.16
                            slow
  64K           +32%        Crawl    +$0.64

  Diminishing returns: most of the quality gain
  comes in the first 1-4K thinking tokens.

  ┌──────────────────────────────────────────────┐
  │  SMART BUDGETING (what builders actually do): │
  │                                               │
  │  Simple edit (rename variable):      0 tokens │
  │  Moderate task (add validation):    1K tokens │
  │  Complex debugging:                 4K tokens │
  │  Architecture planning:            16K tokens │
  │                                               │
  │  Allocate thinking budget based on            │
  │  task complexity — not one-size-fits-all.     │
  └──────────────────────────────────────────────┘
```

**The builder's implication** [High confidence]: Anthropic's API exposes `max_tokens` for thinking budgets. OpenAI's o-series models have `reasoning_effort` (low/medium/high). The pattern across production agents: use a classifier or heuristic to estimate task difficulty, then set the thinking budget accordingly. This is a form of compute-optimal inference — spending compute where it matters.

### Model Routing: The Cheap Model / Expensive Model Pattern

One of the most impactful patterns in production agent systems is **model routing**: using a cheap, fast model for easy decisions and an expensive, capable model for hard ones.

```
  Model Routing — The Two-Tier Pattern
  ═════════════════════════════════════

  INCOMING TASK
       │
       ▼
  ┌──────────────────────┐
  │  ROUTER / CLASSIFIER  │
  │  (cheap model or      │
  │   heuristic)          │
  │                       │
  │  "Is this task hard?" │
  └──────┬───────┬────────┘
         │       │
       EASY    HARD
         │       │
         ▼       ▼
  ┌──────────┐ ┌──────────┐
  │ GPT-4o-  │ │ Claude   │
  │ mini     │ │ Sonnet 4 │
  │          │ │          │
  │ $0.15/M  │ │ $3/M     │
  │ Fast     │ │ Slower   │
  │ "Good    │ │ "Great   │
  │  enough" │ │  quality"│
  └──────────┘ └──────────┘

  Examples of routing decisions:
  ┌────────────────────────────────────────────┐
  │  Rename a variable    → cheap model        │
  │  Add a log statement  → cheap model        │
  │  Fix type error       → cheap model        │
  │  Debug race condition → expensive model    │
  │  Architecture review  → expensive model    │
  │  Security fix         → expensive model    │
  └────────────────────────────────────────────┘

  COST IMPACT:
  Without routing:  all tasks → expensive model
    Average cost per task: $0.30

  With routing (70% easy, 30% hard):
    Easy: 70% × $0.02 = $0.014
    Hard: 30% × $0.30 = $0.090
    Average cost per task: $0.10
    Savings: 67%
```

**The builder's implication** [High confidence]: Model routing is used in production by many agent systems. The router can be as simple as a keyword classifier ("does the prompt mention 'debug' or 'architecture'?"), a small fine-tuned model, or even the LLM's own self-assessment of difficulty. The key insight: most agent tasks are routine, and paying frontier-model prices for routine tasks is wasteful. Route intelligently, and you can serve 3x the volume at the same cost.

### Constrained Decoding: Guaranteed Valid Output

We mentioned constrained decoding briefly under structured outputs. For builders, it's worth understanding the mechanism more deeply, because it determines how reliably your agent produces valid tool calls.

```
  Constrained Decoding — How It Actually Works
  ═════════════════════════════════════════════

  Normal generation (unconstrained):
  ┌──────────────────────────────────────────────┐
  │  At each token position, the model picks      │
  │  from ~100,000 possible tokens (its vocab).   │
  │                                               │
  │  Token 1: { ✅  "The" ✅  null ✅  7 ✅        │
  │  Any token is valid.                          │
  └──────────────────────────────────────────────┘

  Constrained generation (JSON schema):
  ┌──────────────────────────────────────────────┐
  │  At each position, a grammar mask filters     │
  │  the vocabulary to ONLY valid continuations.  │
  │                                               │
  │  Token 1: { ✅  "The" ❌  null ❌  7 ❌        │
  │  (must start with {)                          │
  │                                               │
  │  Token 2: " ✅  } ❌  [ ❌                     │
  │  (must start a key string)                    │
  │                                               │
  │  Token 3: "tool" ✅  "name" ❌  "x" ❌         │
  │  (only "tool" matches the schema)             │
  │                                               │
  │  The model CANNOT produce invalid JSON.       │
  │  100% format compliance, guaranteed.          │
  └──────────────────────────────────────────────┘
```

**The builder's implication** [High confidence]: If you're building agents with OpenAI's API, use `response_format: { type: "json_schema", json_schema: ... }` to guarantee valid tool calls. With open-source models, libraries like `outlines` and `guidance` implement constrained decoding on the inference side. This eliminates an entire class of agent failures (malformed tool calls) at zero quality cost.

---

## How These Techniques Combine in Real Systems

None of these techniques exist in isolation. In a real coding agent session, many of them fire simultaneously, forming a pipeline that's greater than the sum of its parts.

Here's what happens when you paste a screenshot of a UI bug into Cursor and say "fix this":

```
  🔧 A Real Agent Session — Techniques Working Together
  ================================================================

  YOU: [screenshot] + "Fix this button alignment"
        │
        ▼
  ┌──────────────────────────────────────────────────────────┐
  │  STEP 1: 👁️ MULTIMODALITY                                │
  │  The model processes the screenshot as visual tokens     │
  │  alongside your text — sees the misaligned button        │
  │  Output: "The Submit button has 8px left offset and      │
  │          wrong background color"                         │
  └──────────────────────┬───────────────────────────────────┘
                         │  prompt chaining
                         ▼
  ┌──────────────────────────────────────────────────────────┐
  │  STEP 2: 📚 RAG RETRIEVAL                                │
  │  Codebase index searched for button/submit components    │
  │  Embeddings find: Button.tsx, styles.css, LoginForm.tsx  │
  │  These files are injected into the context               │
  └──────────────────────┬───────────────────────────────────┘
                         │  prompt chaining
                         ▼
  ┌──────────────────────────────────────────────────────────┐
  │  STEP 3: 📦 STRUCTURED OUTPUT (tool calls)               │
  │  Agent produces structured JSON to read and edit files   │
  │  { "tool": "edit_file", "path": "Button.tsx", ... }     │
  └──────────────────────┬───────────────────────────────────┘
                         │
                         ▼
  ┌──────────────────────────────────────────────────────────┐
  │  ALL OF THIS RUNS ON:                                    │
  │                                                          │
  │  🏥 MoE architecture    → model is fast despite          │
  │     (behind the scenes)   having massive knowledge       │
  │                                                          │
  │  ⚡ Speculative decoding → tokens stream quickly,        │
  │     (behind the scenes)   especially boilerplate code    │
  └──────────────────────────────────────────────────────────┘
```

The key insight: individual techniques are building blocks. Multimodality lets the model see the bug. RAG finds the relevant code. Prompt chaining structures the work into phases. Structured outputs enable tool calls. MoE and speculative decoding keep it all fast enough for interactive use. No single technique is the magic ingredient — the power comes from combining them.

```
  The Building Block View
  ================================================================

  Each technique solves ONE problem:

  ┌──────────────────────┬──────────────────────────────────┐
  │  TECHNIQUE           │  WHAT IT SOLVES                  │
  ├──────────────────────┼──────────────────────────────────┤
  │  Prompt Chaining     │  Complex tasks need structure    │
  │  Structured Outputs  │  Programs need parseable data    │
  │  RAG                 │  Models can't memorize everything│
  │  Multimodality       │  Text alone can't describe UI    │
  │  MoE                 │  Big models are too slow         │
  │  Speculative Decoding│  Token generation is serial      │
  │  Self-Consistency    │  Single attempts can be wrong    │
  │  Tree-of-Thought     │  First approach isn't always best│
  └──────────────────────┴──────────────────────────────────┘

  A modern coding agent uses MOST of these simultaneously.
  That's why they feel almost magical — it's not one trick,
  it's eight tricks working in concert.
```

---

## So Far, Here's the Story...

```
  📖 The Journey So Far
  ================================================================

  Ch 1-5:  THE FOUNDATIONS
           Language → statistics → Transformers → LLMs
           "How do machines understand and generate text?"

  Ch 6-9:  THE TOOL REVOLUTION
           Tool calling → agents → building agents → MCP
           "How do LLMs interact with the real world?"

  Ch 10-11: CODING AGENTS
            Landscape → under the hood
            "How do agents write and modify code?"

  Ch 12-14: THE INVISIBLE ARCHITECTURE
            Context windows → system prompts → prompt assembly
            → sub-agents → prompting agents
            "What shapes every AI interaction behind the scenes?"

  Ch 15:   ADVANCED TECHNIQUES  ◄── YOU ARE HERE
           Prompt chaining, structured outputs, RAG,
           multimodality, MoE, speculative decoding,
           self-consistency, tree-of-thought
           "What makes modern agents fast, smart, and capable?"

  Ch 16:   THE COMPLETE TOOLKIT  ◄── NEXT
           "Putting it all together."
```

We've now covered the techniques that power modern coding agents — from the ones you directly control (prompt chaining, structured outputs, RAG, multimodality) to the ones working silently behind the scenes (MoE, speculative decoding, self-consistency, tree-of-thought). These aren't academic curiosities; they're the engineering that makes the difference between an agent that feels slow and dumb and one that feels fast and capable. The landscape chapter laid out the territory. The mechanics chapters explained how the gears turn. The architecture chapters revealed the invisible scaffolding. The prompting chapter showed you how to communicate effectively. This chapter showed you the power-ups that make the whole machine hum. One chapter remains: bringing the complete toolkit together.

---

[<< Previous: Prompting Agents](14-prompting-agents.md) | [Next: The Complete Toolkit >>](16-the-complete-toolkit.md)
