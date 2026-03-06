# Chapter 8: Building Agents with Tools — How People Actually Did It

[<< Previous: The Birth of Agents](07-the-birth-of-agents.md) | [Next: MCP — The Model Context Protocol >>](09-mcp-model-context-protocol.md)

---

## From Concept to Engineering

In Chapter 7, we learned *what* an agent is — a system that can observe, think, act, and loop. But knowing what something is and knowing how to *build* one are very different things. It's like knowing what a house is versus knowing how to actually construct one — you need blueprints, materials, techniques, and the hard-won knowledge of what goes wrong.

This chapter is about the engineering: how developers actually built agents in practice, what challenges they faced, and the frameworks and patterns that emerged to help.

## The Simplest Possible Agent

At its core, the simplest agent is just a **while loop** — the programming equivalent of "keep doing this until you're done":

```
while (not finished):
    1. Send the conversation so far to the LLM (with tool definitions)
    2. Get the LLM's response
    3. If the response contains tool calls:
       a. Execute each tool
       b. Add the results to the conversation
       c. Go back to step 1
    4. If the response is just text (no tool calls):
       a. Show the answer to the user
       b. We're finished!
```

Here's that same logic as a visual flowchart:

```
  The Simplest Agent — A While Loop Flowchart
  ────────────────────────────────────────────

  ┌────────────────────────────┐
  │  👤 User sends a message   │
  │  "Book me a flight to      │
  │   London next Friday"      │
  └─────────────┬──────────────┘
                │
                ▼
  ┌────────────────────────────┐
  │  📦 Build the prompt:      │
  │  • System instructions     │
  │  • Conversation history    │◀─────────────────┐
  │  • Available tools         │                  │
  └─────────────┬──────────────┘                  │
                │                                 │
                ▼                                 │
  ┌────────────────────────────┐                  │
  │  🧠 Send to LLM            │                  │
  │  "Here's everything —      │                  │
  │   what should we do?"      │                  │
  └─────────────┬──────────────┘                  │
                │                                 │
                ▼                                 │
  ┌────────────────────────────┐                  │
  │  📨 Get LLM's response     │                  │
  └─────────────┬──────────────┘                  │
                │                                 │
                ▼                                 │
       ┌────────────────┐                         │
       │  Does response  │                         │
       │  contain tool   │                         │
       │  calls?         │                         │
       └───┬─────────┬───┘                         │
           │         │                             │
          YES        NO                            │
           │         │                             │
           ▼         ▼                             │
  ┌──────────────┐  ┌──────────────────┐           │
  │ ⚡ Execute    │  │ 💬 Show text     │           │
  │ each tool    │  │ answer to user   │           │
  │              │  │                  │           │
  │ Add results  │  │ ✅ DONE!         │           │
  │ to the       │  └──────────────────┘           │
  │ conversation │                                 │
  └──────┬───────┘                                 │
         │                                         │
         └─────────────────────────────────────────┘
                    (loop back!)
```

That's it. The model keeps getting called in a loop. Each time, it either decides to use a tool (and the loop continues) or gives a final answer (and the loop ends). Every agent framework in existence, no matter how complex, is a variation of this simple loop.

## Prompt Engineering for Agents

The way you write the instructions for an agent — the **prompt** — matters enormously. A well-prompted agent is systematic and effective. A poorly-prompted one is chaotic and wasteful.

Here are the key techniques developers learned:

### Give the Agent a Clear Identity and Goal

Instead of just saying "You are a helpful assistant," effective agent prompts are specific:

> "You are a travel planning assistant. Your job is to help the user plan a complete trip. You have access to tools for searching flights, finding hotels, checking weather, and creating calendar events. Break complex requests into steps, complete each step using the appropriate tool, and present a complete plan at the end."

This gives the agent a role, a goal, a list of capabilities, and a work strategy.

### Instruct the Agent to Think Before Acting

Inspired by ReAct (Chapter 7), developers found that explicitly telling the model to reason before each action improved performance dramatically:

> "Before using any tool, explain your reasoning: what do you currently know, what do you still need, and why you're choosing this particular tool. After receiving a tool result, analyze what you learned before deciding your next step."

This makes the agent more deliberate and reduces random, unfocused tool calls.

### Define Stopping Conditions

Without clear instructions about when to stop, agents can loop forever — calling tools endlessly without converging on an answer. Good prompts include:

> "When you have gathered all necessary information and completed all required actions, present your final answer directly to the user without making additional tool calls."

### Handle Errors Gracefully

Tools fail. APIs go down. Search results come back empty. A robust agent prompt includes guidance for these situations:

> "If a tool call fails or returns an error, explain what went wrong, try an alternative approach if possible, and inform the user if you cannot complete the task."

```
  Prompt Engineering — Good vs. Bad Examples
  ───────────────────────────────────────────

  ❌ BAD PROMPT:                    ✅ GOOD PROMPT:

  ┌────────────────────────────┐    ┌────────────────────────────┐
  │ "You are a helpful         │    │ "You are a travel planning │
  │  assistant."               │    │  assistant. Your job is to │
  │                            │    │  help the user plan a      │
  │                            │    │  complete trip.             │
  │                            │    │                            │
  │                            │    │  You have access to:       │
  │                            │    │  • searchFlights           │
  │                            │    │  • findHotels              │
  │                            │    │  • checkWeather            │
  │                            │    │  • createCalendarEvent     │
  │                            │    │                            │
  │                            │    │  Before using any tool,    │
  │                            │    │  explain your reasoning.   │
  │                            │    │                            │
  │                            │    │  When done, present a      │
  │                            │    │  complete plan."           │
  └────────────────────────────┘    └────────────────────────────┘
       │                                 │
       ▼                                 ▼
  Agent behavior:                   Agent behavior:

  😵 Vague, unfocused              🎯 Clear identity
  😵 Doesn't know when to stop     🎯 Knows its tools
  😵 No strategy                   🎯 Reasons before acting
  😵 Random tool calls             🎯 Has a stopping condition


  The 4 Keys to a Great Agent Prompt:
  ┌──────────────────────────────────────────────┐
  │  1. 🏷️  IDENTITY    — Who is the agent?      │
  │  2. 🎯 GOAL        — What is its mission?    │
  │  3. 🧠 STRATEGY    — How should it think?    │
  │  4. 🛑 STOP RULES  — When is it done?        │
  └──────────────────────────────────────────────┘
```

## Chaining Tool Calls: Building Multi-Step Workflows

Real-world tasks rarely require just one tool call. They require *chains* of tool calls where each step builds on the results of the previous one.

Let's walk through a realistic example: **"Book me a flight from New York to London next Friday and send a calendar invite."**

Here's the full chain as a visual flow:

```
  Flight Booking — A Multi-Step Tool Chain
  ─────────────────────────────────────────

  👤 "Book me a flight from NYC to London
      next Friday and send a calendar invite."
       │
       ▼
  ┌─────────┐   ┌──────────────────────────────────────────┐
  │ TURN 1  │   │ 💭 "I need the exact date for 'next     │
  │         │──▶│    Friday' first."                       │
  │         │   │ ⚡ getDate("next Friday")                 │
  │         │   │ 📥 Result: "March 7, 2025"               │
  └─────────┘   └──────────────────────┬───────────────────┘
                                       │
                                       ▼
  ┌─────────┐   ┌──────────────────────────────────────────┐
  │ TURN 2  │   │ 💭 "OK, March 7. Now search for flights."│
  │         │──▶│ ⚡ searchFlights(NYC → LHR, Mar 7)        │
  │         │   │ 📥 Result: 5 flights found                │
  │         │   │    BA 117 7pm $450  ← cheapest           │
  │         │   │    AA 100 9pm $520                        │
  │         │   │    VS 4   8pm $480                        │
  └─────────┘   └──────────────────────┬───────────────────┘
                                       │
                                       ▼
  ┌─────────┐   ┌──────────────────────────────────────────┐
  │ TURN 3  │   │ 💭 "BA 117 is cheapest. Book it."        │
  │         │──▶│ ⚡ bookFlight(BA 117, Mar 7)              │
  │         │   │ 📥 Result: Confirmed! BA-2025-XYZ789     │
  └─────────┘   └──────────────────────┬───────────────────┘
                                       │
                                       ▼
  ┌─────────┐   ┌──────────────────────────────────────────┐
  │ TURN 4  │   │ 💭 "Flight booked! Now the calendar."    │
  │         │──▶│ ⚡ createCalendarEvent(Mar 7, 7pm, 7hrs)  │
  │         │   │ 📥 Result: Event created!                 │
  └─────────┘   └──────────────────────┬───────────────────┘
                                       │
                                       ▼
  ┌─────────┐   ┌──────────────────────────────────────────┐
  │ TURN 5  │   │ 💬 "Done! You're on BA 117 departing     │
  │  FINAL  │──▶│    NYC at 7pm March 7. Confirmation:     │
  │         │   │    BA-2025-XYZ789. Added to calendar."   │
  └─────────┘   └──────────────────────────────────────────┘

  Summary:  5 turns  │  4 tool calls  │  Each builds on the last
```

Here's how an agent would handle this internally:

**Turn 1 — Agent thinks and acts:**
> Thought: The user wants to fly from New York to London next Friday. I need to find the exact date for "next Friday" first, then search for flights.
> Action: Call `getDate` tool with input "next Friday"

**Turn 1 — Tool result:**
> Next Friday is March 7, 2025.

**Turn 2 — Agent thinks and acts:**
> Thought: Next Friday is March 7. Now I need to search for flights from New York to London on that date.
> Action: Call `searchFlights` tool with input { from: "NYC", to: "LHR", date: "2025-03-07" }

**Turn 2 — Tool result:**
> Found 5 flights: [BA 117 at 7pm $450, AA 100 at 9pm $520, VS 4 at 8pm $480, ...]

**Turn 3 — Agent thinks and acts:**
> Thought: I have flight options. The cheapest is BA 117 at 7pm for $450. I should present options to the user and let them choose, or if they said "book," I should book the best option.
> Action: Call `bookFlight` tool with input { flight: "BA 117", date: "2025-03-07", passenger: "user" }

**Turn 3 — Tool result:**
> Flight booked! Confirmation number: BA-2025-XYZ789.

**Turn 4 — Agent thinks and acts:**
> Thought: The flight is booked. Now I need to create a calendar invite for the departure.
> Action: Call `createCalendarEvent` tool with input { title: "Flight to London (BA 117)", date: "2025-03-07", time: "19:00", duration: "7 hours" }

**Turn 4 — Tool result:**
> Calendar event created.

**Turn 5 — Agent responds:**
> "Done! I've booked you on British Airways flight 117, departing New York at 7:00 PM on Friday, March 7th, arriving in London Saturday morning. Your confirmation number is BA-2025-XYZ789, and I've added it to your calendar."

Five turns, four tool calls, each building on the last. The agent planned the sequence, handled intermediate results, and composed a final summary. This is the power of chaining.

## Handling Errors and Recovery

In the real world, things go wrong constantly. A well-built agent needs to handle failures:

**What if the flight search returns no results?**
The agent might try:
- Broadening the search to nearby airports
- Checking the day before or after
- Informing the user and asking for flexibility

**What if the booking API fails?**
The agent might:
- Retry the request
- Try a different flight
- Report the error and suggest the user try manually

**What if the agent gets confused or stuck in a loop?**
Developers implement **guardrails**:
- **Maximum turn limits**: The agent is stopped after, say, 25 tool calls to prevent infinite loops
- **Repetition detection**: If the agent calls the same tool with the same inputs three times in a row, something is wrong — intervene
- **Cost limits**: Each API call costs money, so agents often have budget caps

```
  Error Handling — What Happens When Things Go Wrong
  ──────────────────────────────────────────────────

  SCENARIO 1: No Search Results
  ─────────────────────────────

  ⚡ searchFlights(NYC → LHR, Mar 7)
       │
       ▼
  ┌────────────────────┐
  │ ❌ "No flights      │
  │    found."          │
  └─────────┬──────────┘
            │
            ▼
  ┌──────────────────┐     ┌──────────────────┐
  │ 💭 "No direct    │     │  Try nearby      │
  │  flights. Let me │────▶│  airports:       │
  │  try alternatives│     │  JFK, EWR, LGA   │
  │  ..."            │     └────────┬─────────┘
  └──────────────────┘              │
                              ┌─────┴─────┐
                              │ Still no?  │
                              └─────┬─────┘
                                    │
                              ┌─────┴─────┐
                              │ Try nearby │
                              │ dates:     │
                              │ Mar 6 or 8 │
                              └─────┬─────┘
                                    │
                              ┌─────┴──────┐
                              │ Still no?   │
                              │ Tell the    │
                              │ user: "No   │
                              │ flights     │
                              │ available." │
                              └────────────┘


  SCENARIO 2: API Failure
  ───────────────────────

  ⚡ bookFlight(BA 117)
       │
       ▼
  ┌────────────────────┐
  │ ❌ "Error 500:      │
  │ Server unavailable" │
  └─────────┬──────────┘
            │
            ▼
       ┌────────┐    ┌────────────────┐    ┌────────────┐
       │ Retry  │───▶│ Still failing? │───▶│ Try a      │
       │ once   │    │                │    │ different  │
       └────────┘    └────────────────┘    │ flight     │
                                           └──────┬─────┘
                                                  │
                                           ┌──────┴──────┐
                                           │ Still fails? │
                                           │ Tell user:   │
                                           │ "I couldn't  │
                                           │ book. Here's │
                                           │ the link to  │
                                           │ try manually"│
                                           └─────────────┘


  SCENARIO 3: Stuck in a Loop (Guardrails Activate!)
  ──────────────────────────────────────────────────

  ⚡ search("best flights") → no good result
  ⚡ search("best flights") → no good result     ← same call!
  ⚡ search("best flights") → no good result     ← AGAIN!
       │
       ▼
  ┌────────────────────────────────────────────┐
  │  🛡️ GUARDRAILS KICK IN:                    │
  │                                            │
  │  • 🔁 Repetition detected → STOP looping  │
  │  • 🔢 Max 25 turns reached → STOP agent   │
  │  • 💰 Cost limit hit ($2) → STOP spending  │
  │                                            │
  │  Agent: "I'm having trouble. Here's what   │
  │  I found so far, and here's what you can   │
  │  try on your own..."                       │
  └────────────────────────────────────────────┘
```

Error handling is where the difference between a demo and a production system becomes stark. Demos work when everything goes right. Production systems need to work when everything goes wrong.

## Orchestration Frameworks

As developers built more agents, common patterns emerged. Instead of writing the same agent loop, error handling, and tool management code over and over, developers created **orchestration frameworks** — reusable toolkits for building agents.

```
  Orchestration Frameworks — Compared
  ────────────────────────────────────

  ┌──────────────┬──────────────┬──────────────┬──────────────┐
  │  LangChain   │  LlamaIndex  │   CrewAI     │   AutoGen    │
  │  🔗          │  🦙          │   👥         │   🤖🤖       │
  ├──────────────┼──────────────┼──────────────┼──────────────┤
  │              │              │              │              │
  │ FOCUS:       │ FOCUS:       │ FOCUS:       │ FOCUS:       │
  │ General-     │ Your own     │ Multi-agent  │ Multi-agent  │
  │ purpose      │ private data │ teams with   │ conversations│
  │ agent        │ (documents,  │ roles        │ (agents talk │
  │ building     │ databases)   │              │ to each      │
  │              │              │              │ other)       │
  ├──────────────┼──────────────┼──────────────┼──────────────┤
  │              │              │              │              │
  │ ANALOGY:     │ ANALOGY:     │ ANALOGY:     │ ANALOGY:     │
  │ A Swiss Army │ A librarian  │ A film crew: │ A group chat │
  │ knife — does │ who finds    │ director,    │ where experts│
  │ everything   │ the right    │ camera, sound│ debate until │
  │ (maybe too   │ book for any │ each has a   │ they agree   │
  │ much?)       │ question     │ specialty    │              │
  │              │              │              │              │
  ├──────────────┼──────────────┼──────────────┼──────────────┤
  │              │              │              │              │
  │ ✅ Tons of   │ ✅ Great at   │ ✅ Clean role │ ✅ Flexible   │
  │  integrations│  private data│  separation  │  agent-to-   │
  │ ✅ Quick to   │ ✅ Smart      │ ✅ Easy to    │  agent chat  │
  │  get started │  retrieval   │  understand  │ ✅ Human-in-  │
  │              │              │              │  the-loop    │
  │ ❌ Complex   │ ❌ Narrower   │ ❌ Less       │ ❌ Can get    │
  │  abstractions│  focus       │  flexible    │  complex     │
  │ ❌ Hard to   │              │              │              │
  │  debug       │              │              │              │
  │              │              │              │              │
  ├──────────────┼──────────────┼──────────────┼──────────────┤
  │ BY:          │ BY:          │ BY:          │ BY:          │
  │ Harrison     │ Jerry Liu    │ Joao Moura   │ Microsoft    │
  │ Chase        │              │              │ Research     │
  └──────────────┴──────────────┴──────────────┴──────────────┘
```

### LangChain

We introduced LangChain in Chapter 7. It was the first major framework and became enormously popular. LangChain provided:
- Pre-built integrations with dozens of LLM providers and tools
- A standard way to define chains (sequences of operations)
- Agent implementations (ReAct, plan-and-execute, etc.)
- Memory management components

**The problem it solved**: Getting started quickly. You could have a working agent in under an hour.

**The criticism it received**: It added many layers of abstraction that made it hard to understand what was actually happening. When things went wrong (and with agents, things go wrong *a lot*), debugging through LangChain's layers was frustrating. Many experienced developers moved toward simpler, more transparent implementations.

### LlamaIndex

**LlamaIndex** (originally called GPT Index) focused on a specific problem: helping LLMs work with your own private data. If you have a collection of company documents, research papers, or personal notes, LlamaIndex helps you:
- Index and organize those documents
- Retrieve the most relevant pieces when the agent needs them
- Feed that context into the LLM's prompt

**The problem it solved**: Making LLMs useful with private, domain-specific information that wasn't in their training data.

### CrewAI

**CrewAI** introduced a different concept: **multi-agent systems** where multiple specialized agents work together, each with their own role, like a crew on a ship.

For example, you might set up:
- A "Researcher" agent that specializes in gathering information
- A "Writer" agent that specializes in composing content
- A "Reviewer" agent that checks the writer's work for errors

These agents would pass work to each other in a defined workflow: Research → Write → Review → Final Output.

```
  CrewAI — Agents Working as a Team
  ──────────────────────────────────

  👤 User: "Write a blog post about electric cars."

       │
       ▼
  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
  │  🔍 Researcher│    │  ✍️  Writer    │    │  🔎 Reviewer │
  │              │    │              │    │              │
  │  Searches    │───▶│  Takes the   │───▶│  Checks for  │
  │  the web,    │    │  research    │    │  errors,     │
  │  gathers     │    │  and writes  │    │  clarity,    │
  │  facts and   │    │  a polished  │    │  accuracy    │
  │  data        │    │  blog post   │    │              │
  └──────────────┘    └──────────────┘    └──────┬───────┘
                                                 │
                                   ┌─────────────┴──┐
                                   │ Looks good?     │
                                   └──┬──────────┬───┘
                                     YES         NO
                                      │          │
                                      ▼          ▼
                               ┌──────────┐  (send back
                               │ ✅ Final  │   to Writer
                               │ Output!  │   for fixes)
                               └──────────┘
```

**The problem it solved**: Complex tasks where different subtasks require different expertise or prompting strategies.

### AutoGen (Microsoft)

**AutoGen**, built by Microsoft Research, focused on **multi-agent conversations** where agents could talk to each other (and to humans) in a chat-like format. It made it easy to set up scenarios where:
- An "engineer" agent writes code
- A "reviewer" agent critiques it
- A "user proxy" passes messages to and from the human
- They iterate until the code is satisfactory

**The problem it solved**: Collaborative workflows where multiple agents need to interact dynamically.

## The Real Architecture of an Agent Application

Under all the frameworks and abstractions, a real agent application has these components:

```
  The Real Architecture of an Agent Application
  ──────────────────────────────────────────────

  ┌─────────────────────────────────────────────────────┐
  │                                                     │
  │  👤 USER INTERFACE                                   │
  │  (chat window, CLI, API, web app)                   │
  │                                                     │
  ├─────────────────────────────────────────────────────┤
  │                                                     │
  │  🎛️  ORCHESTRATION LAYER                             │
  │  (the agent loop: observe → think → act)            │
  │                                                     │
  │  ┌───────────────────┐   ┌────────────────────────┐ │
  │  │  📝 Prompt          │   │  🔧 Tool Manager       │ │
  │  │  Construction      │   │                        │ │
  │  │                    │   │  • Tool definitions    │ │
  │  │  • System message  │   │  • Execute tools       │ │
  │  │  • Chat history    │   │  • Parse results       │ │
  │  │  • Tool schemas    │   │  • Handle errors       │ │
  │  │  • Retrieved       │   │  • Format output       │ │
  │  │    context         │   │                        │ │
  │  └───────────────────┘   └────────────────────────┘ │
  │                                                     │
  │  ┌───────────────────┐   ┌────────────────────────┐ │
  │  │  💾 Memory          │   │  🛡️ Guardrails         │ │
  │  │  Manager           │   │                        │ │
  │  │                    │   │  • Max turn limit      │ │
  │  │  • In-context      │   │  • Cost tracking       │ │
  │  │    (conversation)  │   │    ($0.42 / $5 max)    │ │
  │  │  • Vector DB       │   │  • Loop detection      │ │
  │  │    (long-term)     │   │  • Content filters     │ │
  │  │  • Summaries       │   │  • Safety checks       │ │
  │  └───────────────────┘   └────────────────────────┘ │
  │                                                     │
  ├────────────────────┬────────────────────────────────┤
  │                    │                                │
  │  🧠 LLM PROVIDER   │    🌐 EXTERNAL TOOLS            │
  │                    │                                │
  │  ┌──────────────┐  │    ┌───┐ ┌───┐ ┌───┐ ┌───┐   │
  │  │   OpenAI     │  │    │🔍 │ │📁 │ │💻 │ │📧 │   │
  │  │   Anthropic  │  │    │Web│ │File│ │Code│ │Mail│  │
  │  │   Google     │  │    └───┘ └───┘ └───┘ └───┘   │
  │  │   Open-src   │  │    ┌───┐ ┌───┐ ┌───┐ ┌───┐   │
  │  │   ...        │  │    │📅 │ │🗄️ │ │💳 │ │📊 │   │
  │  └──────────────┘  │    │Cal│ │ DB │ │Pay│ │Data│  │
  │                    │    └───┘ └───┘ └───┘ └───┘   │
  └────────────────────┴────────────────────────────────┘

  KEY INSIGHT: The LLM is just ONE component!
  The orchestration, tools, memory, and guardrails
  are all just as important.
```

The key insight: **the LLM is just one component**. The orchestration layer, tool manager, memory system, and guardrails are all just as important. The LLM provides the intelligence; everything else provides the structure that makes that intelligence *useful and safe*.

## Why Building Agents Is Still Hard

Despite all these frameworks, building reliable agents remains one of the hardest problems in AI engineering. Here's why:

1. **Non-determinism**: The same input to an LLM doesn't always produce the same output. This makes agents unpredictable — the same task might be handled differently each time.

2. **Error cascading**: One wrong tool call early in a chain can send the agent down a completely wrong path. And unlike a human, the agent might not realize it's off-track.

3. **Context management**: Long tasks generate lots of text (tool calls, results, reasoning). Eventually, this overflows the context window, and the agent starts "forgetting" earlier steps.

4. **Evaluation**: How do you test whether an agent works well? Traditional software testing checks specific inputs and outputs. But an agent might solve the same problem in 10 different valid ways.

5. **Cost**: Each LLM call costs money. An agent that makes 30 tool calls to complete a task might cost several dollars — fine for high-value tasks, but not for casual use.

```
  Why Building Agents Is Hard — The 5 Challenges
  ────────────────────────────────────────────────

  ┌───────────────────────────────────────────────────────┐
  │                                                       │
  │  1. 🎲 NON-DETERMINISM                                │
  │  ┌─────────────────────────────────────────────────┐  │
  │  │                                                 │  │
  │  │  Same input → Different output EVERY time!      │  │
  │  │                                                 │  │
  │  │  Input: "Find flights"  ──▶  Run 1: searches AA │  │
  │  │  Input: "Find flights"  ──▶  Run 2: searches BA │  │
  │  │  Input: "Find flights"  ──▶  Run 3: asks user   │  │
  │  │                               for preferences   │  │
  │  └─────────────────────────────────────────────────┘  │
  │                                                       │
  │  2. 💥 ERROR CASCADING                                │
  │  ┌─────────────────────────────────────────────────┐  │
  │  │                                                 │  │
  │  │  One wrong step ruins EVERYTHING after it:      │  │
  │  │                                                 │  │
  │  │  Step 1  ──▶  Step 2  ──▶  Step 3  ──▶  Step 4 │  │
  │  │   ✅          ❌ wrong!     ❌ worse    ❌ total │  │
  │  │               (searched     (booked      mess!  │  │
  │  │                wrong city)   wrong hotel)       │  │
  │  └─────────────────────────────────────────────────┘  │
  │                                                       │
  │  3. 🧠 CONTEXT OVERFLOW                               │
  │  ┌─────────────────────────────────────────────────┐  │
  │  │                                                 │  │
  │  │  Context window fills up → agent "forgets":     │  │
  │  │                                                 │  │
  │  │  ┌──────────────────────────────────────┐       │  │
  │  │  │ Step 1 │ Step 2 │ ... │ Step 28 │ 29 │       │  │
  │  │  └──────────────────────────────────────┘       │  │
  │  │   ← forgotten! →          ← remembers  →       │  │
  │  │                                                 │  │
  │  │  "Wait, what was the user's original request?"  │  │
  │  └─────────────────────────────────────────────────┘  │
  │                                                       │
  │  4. 🧪 EVALUATION IS TRICKY                           │
  │  ┌─────────────────────────────────────────────────┐  │
  │  │                                                 │  │
  │  │  Traditional:  input → expected output → pass?  │  │
  │  │                                                 │  │
  │  │  Agent: input → 10 valid paths → which is best? │  │
  │  │                                                 │  │
  │  │  Path A: Search → Book → Calendar     ✅        │  │
  │  │  Path B: Calendar → Search → Book     ✅        │  │
  │  │  Path C: Ask user → Search → Book     ✅        │  │
  │  │  All correct! But HOW do you test this?         │  │
  │  └─────────────────────────────────────────────────┘  │
  │                                                       │
  │  5. 💸 COST ADDS UP FAST                              │
  │  ┌─────────────────────────────────────────────────┐  │
  │  │                                                 │  │
  │  │  Each LLM call = $$$                            │  │
  │  │                                                 │  │
  │  │  Simple question:  1 call  =  $0.01   ← cheap  │  │
  │  │  Agent task:      30 calls =  $3.00   ← adds up│  │
  │  │  Complex agent:  100 calls = $10.00+  ← ouch   │  │
  │  │                                                 │  │
  │  │  💡 A confused agent burning through loops       │  │
  │  │     can cost $20+ and STILL not finish!         │  │
  │  └─────────────────────────────────────────────────┘  │
  │                                                       │
  └───────────────────────────────────────────────────────┘
```

These challenges are active areas of research and engineering. The field is moving fast, but agents are still more "promising but fragile" than "reliable and battle-tested."

## From Frameworks to First Principles: The Builder's Perspective

Everything in this chapter so far has described how to build agents *using frameworks* — LangChain, CrewAI, AutoGen. These are useful for getting started quickly, but they hide the mechanics. The framework handles the loop, the tool dispatch, the message accumulation — and when something goes wrong, you're debugging through layers of abstraction you didn't write.

There's another path: building from first principles. Writing the agent loop yourself, defining tools as plain functions, managing the conversation array directly. This approach is more work upfront, but it gives you complete understanding and control.

```
  Framework Approach vs. First-Principles Approach
  ────────────────────────────────────────────────

  FRAMEWORK APPROACH:
  ┌──────────────────────────────────────────────┐
  │  import { Agent } from "some-framework"       │
  │  const agent = new Agent({ tools, model })    │
  │  const result = agent.run("fix the bug")      │
  │                                               │
  │  ✅ Fast to start                              │
  │  ✅ Handles boilerplate                        │
  │  ❌ Hard to debug                              │
  │  ❌ Framework's abstractions may not fit       │
  │  ❌ You don't understand what's happening      │
  └──────────────────────────────────────────────┘

  FIRST-PRINCIPLES APPROACH:
  ┌──────────────────────────────────────────────┐
  │  const messages = [{ role: "user", ... }]     │
  │  while (turn < MAX_TURNS) {                   │
  │    const response = await llm.generate(...)   │
  │    if (response.hasToolCalls) {                │
  │      execute tools, append results             │
  │    } else {                                    │
  │      return response.text                      │
  │    }                                           │
  │  }                                             │
  │                                               │
  │  ✅ Full understanding                         │
  │  ✅ Full control                                │
  │  ✅ Easy to debug (it's YOUR code)             │
  │  ❌ More initial work                           │
  │  ❌ You handle everything yourself              │
  └──────────────────────────────────────────────┘

  For learning: first-principles is better.
  For production: the right choice depends on your team.
```

The `src/4-mini-coding-agent/` directory in this project contains a complete working agent built from first principles — roughly 250 lines of TypeScript that implement the full loop: system prompt, tool definitions, message accumulation, tool dispatch, and termination detection. No framework, no magic, just the patterns described in this chapter made concrete.

**If you want to understand agents at the deepest level**, read Chapter 17 (Building Your First Agent from Scratch), which walks through that code line by line — every design decision, every trade-off, and how to extend it with new tools.

The key insight from building agents from scratch: **the hard part is never the loop.** The while loop is trivial. The hard parts are:

1. **Tool description quality** — a vague tool description causes bad tool calls
2. **Error messages that help the model self-correct** — "Error: file not found" is better than returning a stack trace
3. **Sandboxing** — the agent runs arbitrary commands, so containment matters
4. **Knowing when to stop** — without clear exit signals, agents loop forever
5. **Context management** — long sessions degrade as the message array grows

These are engineering problems, not AI problems. And they're solvable by any developer who understands the fundamentals covered in this chapter.

## So Far, Here's the Story...

We've traced the path from language dreams (Chapter 1) through statistical learning (Chapter 2), Transformers (Chapter 3), LLM training (Chapter 4), real-world impact (Chapter 5), tool calling (Chapter 6), and the concept of agents (Chapter 7). In this chapter, we got our hands dirty with the engineering: agents are built around a simple loop (observe, think, act, repeat), powered by carefully crafted prompts, chains of tool calls, error handling, and guardrails. Frameworks like LangChain, LlamaIndex, CrewAI, and AutoGen emerged to make building agents easier, though each brought trade-offs. But a persistent problem lurked underneath all of this: every developer was wiring up tools to models in their own custom, incompatible way. That fragmentation problem demanded a universal standard — and that standard is MCP.

---

[<< Previous: The Birth of Agents](07-the-birth-of-agents.md) | [Next: MCP — The Model Context Protocol >>](09-mcp-model-context-protocol.md)
