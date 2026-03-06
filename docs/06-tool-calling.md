# Chapter 6: Tool Calling — The Invention and How It Works Under the Hood

[<< Previous: How LLMs Shaped the World](05-how-llms-shaped-the-world.md) | [Next: The Birth of Agents >>](07-the-birth-of-agents.md)

---

## The Student with No Calculator

Imagine a really smart student who has memorized every math textbook ever written. They can explain calculus, recite the digits of pi, and discuss the history of mathematics brilliantly. But you put them in front of a real math problem — say, "What's 7,493 × 8,261?" — and they struggle. Not because they don't understand multiplication, but because they never had a **calculator** and doing exact arithmetic in their head is really hard.

```
  🎓 THE BRILLIANT STUDENT... WITHOUT TOOLS

  ┌─────────────────────────────────────────────────────────┐
  │                                                         │
  │   Student's Brain                                       │
  │  ┌───────────────────────────────────┐                  │
  │  │ ✅ Understands calculus            │                  │
  │  │ ✅ Knows the history of math       │                  │
  │  │ ✅ Can explain any concept          │                  │
  │  │ ✅ Recites digits of pi            │                  │
  │  │                                   │                  │
  │  │ ❌ 7,493 × 8,261 = ??? 😰         │                  │
  │  └───────────────────────────────────┘                  │
  │                                                         │
  │   Teacher: "What's 7,493 × 8,261?"                      │
  │   Student: "Uh... about 62 million?... maybe?"          │
  │                                                         │
  └─────────────────────────────────────────────────────────┘

  NOW GIVE THEM A CALCULATOR...

  ┌─────────────────────────────────────────────────────────┐
  │                                                         │
  │   Student's Brain          +    🔧 Calculator           │
  │  ┌────────────────────┐       ┌──────────────┐         │
  │  │ ✅ Deep             │       │              │         │
  │  │    understanding    │──────▶│  7493 × 8261 │         │
  │  │                    │       │  = 61,919,573 │         │
  │  │ "I know I need to  │◀──────│              │         │
  │  │  multiply these!"  │       └──────────────┘         │
  │  └────────────────────┘                                 │
  │                                                         │
  │   Teacher: "What's 7,493 × 8,261?"                      │
  │   Student: "It's exactly 61,919,573!" ✨                 │
  │                                                         │
  │   UNSTOPPABLE: Deep understanding + practical tools     │
  └─────────────────────────────────────────────────────────┘
```

Now imagine you hand them a calculator and say: "You're still the smart one who understands the *concepts*. But when you need to crunch a specific number, use this."

Suddenly, they're unstoppable. They have the deep understanding *and* the practical tool.

This is exactly what **tool calling** did for LLMs. The model has the intelligence — it understands your question, knows what information is needed, and can compose a great answer. But it can't check today's weather, search the internet, query a database, or send an email. Tool calling bridges that gap by letting the model say, "I need to use a tool right now," and having the surrounding system actually run that tool and feed the result back.

## The Core Problem

As we discussed at the end of Chapter 5, LLMs have a fundamental limitation: **they live in a sealed room.** Everything they know comes from their training data, which has a cutoff date. They can't:

- Access the internet to look up current information
- Read files on your computer
- Run code and see the output
- Send emails or messages
- Query databases
- Call APIs (the digital "doors" that let programs talk to each other)
- Take any action in the real world

```
  🔒 SEALED ROOM  ──vs──  🔓 ROOM WITH TOOLS

  BEFORE Tool Calling               AFTER Tool Calling
  ╔═══════════════════╗            ╔═══════════════════╗
  ║                   ║            ║                   ║
  ║   🧠 LLM          ║            ║   🧠 LLM          ║
  ║                   ║            ║       │           ║
  ║  "What's the      ║            ║       ▼           ║
  ║   weather? Hmm    ║            ║  "I'll use the    ║
  ║   probably warm   ║            ║   weather tool!"  ║
  ║   somewhere?"     ║            ║       │           ║
  ║                   ║            ║       ▼           ║
  ║   🚫 🚫 🚫 🚫      ║            ║  ┌──────────┐    ║
  ║   No way out!     ║            ║  │🌤️ Weather │───────▶ Internet
  ║                   ║            ║  │📧 Email   │───────▶ Mail Server
  ╚═══════════════════╝            ║  │🔍 Search  │───────▶ Web
                                   ║  │🗄️ Database│───────▶ Data
  😕 "I can only                   ║  └──────────┘    ║
      guess..."                    ║                   ║
                                   ╚═══════════════════╝
                                   😊 "I KNOW the answer!"
```

Without tool calling, if you asked an LLM, "What's the weather in Mumbai right now?", it could only guess based on historical weather patterns from its training data. It couldn't actually check. With tool calling, the LLM can request a weather lookup, get the live data, and give you a real answer.

## How Tool Calling Works: The Full Loop

Let's walk through exactly how tool calling works, step by step, using a concrete example: asking an LLM "What's the weather in Mumbai?"

### Step 1: You Tell the LLM What Tools Exist

Before the conversation even begins, the developer (the person who built the application) provides the LLM with a list of **tool definitions**. Each definition describes:
- **The tool's name** (e.g., `getWeather`)
- **What it does** (e.g., "Get current weather for a city")
- **What inputs it needs** (e.g., a city name, which must be a text string)

This is like handing the student a toolbox and saying, "Here's what's inside: a calculator, a dictionary, and a ruler. Here's what each one does and how to use it."

The tool definition is written in a structured format (we'll see the exact format shortly). The LLM reads these definitions and now *knows* what tools are available and when it might want to use them.

### Step 2: The User Asks a Question

The user sends a message: "What is the weather in Mumbai?"

### Step 3: The LLM Decides to Use a Tool

The LLM reads the question, looks at its available tools, and thinks: "I can't answer this from my own knowledge because weather changes constantly. But I have a `getWeather` tool that can look this up! I'll use it."

Instead of generating a normal text response, the LLM outputs a **structured tool call request**. This is a precisely formatted message that says:

> "I want to call the `getWeather` tool with the input `city: "Mumbai"`."

This is the critical insight: **the LLM doesn't actually run the tool itself.** It can't — it's just a text-prediction engine. Instead, it outputs a *request* for the tool to be run. The request is formatted as structured data (called **JSON** — a way of organizing information that computers can easily read).

### Step 4: The Host System Executes the Tool

The **host system** — the application that's running the LLM — receives this tool call request and says: "The LLM wants to call `getWeather` with `city: "Mumbai"`. Let me actually do that."

The host system runs the real function — maybe it calls a weather API on the internet and gets back: "Mumbai: 32°C, partly cloudy, humidity 75%."

This is a crucial separation. **The LLM decides *what* to do. The host system *actually does* it.** The LLM never touches the internet, the database, or any external system directly. This separation is important for security — you can control exactly which tools the LLM is allowed to request and add safety checks before executing them.

### Step 5: The Result Is Fed Back

The host system takes the weather data and sends it back to the LLM as a new message in the conversation, essentially saying: "Here's the result of the tool you asked me to call: Mumbai is 32°C, partly cloudy, humidity 75%."

### Step 6: The LLM Composes the Final Answer

Now the LLM has everything it needs. It reads the original question, its own tool call request, and the tool result, and it generates a natural, conversational response:

> "The current weather in Mumbai is 32°C (about 90°F) with partly cloudy skies and 75% humidity. It's a warm and somewhat humid day!"

The user sees only this final, polished answer. They never see the behind-the-scenes tool call.

### The Full Loop Visualized

Here's the complete flow:

```
  🔄 THE COMPLETE TOOL CALLING LOOP (6 Steps)

  ┌──────────┐         ┌──────────────────┐        ┌──────────────┐
  │          │         │                  │        │              │
  │   YOU    │         │      LLM 🧠      │        │  HOST SYSTEM │
  │  (User)  │         │                  │        │  (Your App)  │
  │          │         │                  │        │              │
  └────┬─────┘         └───────┬──────────┘        └──────┬───────┘
       │                       │                          │
       │  STEP 1: Developer defines tools                 │
       │               ┌──────────────────────────┐       │
       │               │ 🧰 Tools Available:       │       │
       │               │  • getWeather(city)       │       │
       │               │  • sendEmail(to, body)    │       │
       │               │  • searchWeb(query)       │       │
       │               └────────────┬─────────────┘       │
       │                            │                     │
       │  STEP 2                    ▼                     │
       │  "What's the         LLM receives                │
       │   weather in ──────▶ question + tool              │
       │   Mumbai?"          definitions                  │
       │                            │                     │
       │                     STEP 3 │                     │
       │                     LLM thinks:                  │
       │                     "I need the                  │
       │                      weather tool!"              │
       │                            │                     │
       │                            ▼                     │
       │                     ┌──────────────┐             │
       │                     │  TOOL CALL   │   STEP 4    │
       │                     │  REQUEST:    │────────────▶ │
       │                     │  getWeather  │             │
       │                     │  city:Mumbai │     Runs the real
       │                     └──────────────┘     function...
       │                                                  │
       │                                          Calls weather
       │                                          API on the
       │                                          internet
       │                                                  │
       │                            ┌─────────────────────┘
       │                     STEP 5 │
       │                            ▼
       │                     ┌──────────────┐
       │                     │  TOOL RESULT │
       │                     │  32°C, partly│
       │                     │  cloudy, 75% │
       │                     │  humidity    │
       │                     └──────┬───────┘
       │                     STEP 6 │
       │                     LLM composes
       │                     final answer
       │                            │
       │                            ▼
       │  ┌─────────────────────────────────────────┐
       │◀─│ "The weather in Mumbai is 32°C with     │
       │  │  partly cloudy skies and 75% humidity.  │
       │  │  It's a warm and somewhat humid day!"   │
       │  └─────────────────────────────────────────┘
       │
       ▼
  😊 You see a perfect answer!
     (The tool-calling dance was invisible to you)
```

The beautiful thing is that to the user, it just looks like the AI "knew" the weather. The whole tool-calling dance happens invisibly in the background.

## How the Three Major APIs Implement Tool Calling

While the concept is the same across all providers, OpenAI, Anthropic, and Google each implemented tool calling with different formats and terminology. Let's look at the real differences.

```
  🔧 API FORMAT COMPARISON AT A GLANCE

  ┌─────────────────┬─────────────────┬─────────────────┐
  │     OpenAI      │    Anthropic    │     Google      │
  │                 │    (Claude)     │    (Gemini)     │
  ├─────────────────┼─────────────────┼─────────────────┤
  │                 │                 │                 │
  │ DEFINING TOOLS  │ DEFINING TOOLS  │ DEFINING TOOLS  │
  │ "parameters"    │ "input_schema"  │ "function-      │
  │                 │                 │  Declarations"  │
  │                 │                 │                 │
  ├─────────────────┼─────────────────┼─────────────────┤
  │                 │                 │                 │
  │ TOOL CALLS      │ TOOL CALLS      │ TOOL CALLS      │
  │ "tool_calls"    │ "tool_use"      │ "functionCall"  │
  │ array in msg    │ content block   │ part in msg     │
  │                 │                 │                 │
  ├─────────────────┼─────────────────┼─────────────────┤
  │                 │                 │                 │
  │ ARGUMENTS       │ ARGUMENTS       │ ARGUMENTS       │
  │ JSON string     │ Parsed object   │ Object in       │
  │ (must parse!)   │ (ready to use!) │ "args" field    │
  │                 │                 │                 │
  ├─────────────────┼─────────────────┼─────────────────┤
  │                 │                 │                 │
  │ RESULTS BACK    │ RESULTS BACK    │ RESULTS BACK    │
  │ role: "tool"    │ role: "user"    │ role: "user"    │
  │ + tool_call_id  │ + tool_use_id   │ + function-     │
  │                 │ (content block) │   Response      │
  │                 │                 │                 │
  └─────────────────┴─────────────────┴─────────────────┘
```

### OpenAI's Approach

OpenAI pioneered the tool-calling format that many others adopted. In their API:

- Tools are defined with a `type: "function"` wrapper and a `function` object inside containing the name, description, and `parameters`
- When the model wants to use a tool, it returns a `tool_calls` array in the assistant message, where each call has an `id`, a `type: "function"`, and the function name plus arguments as a JSON string
- Results are sent back as a message with `role: "tool"` and a `tool_call_id` that matches the original request

Here's what a real tool definition looks like in OpenAI's format (from this project's own code in `src/1-native-tool-calling/1.1-single-tool-call/openai.ts`):

```json
{
  "type": "function",
  "function": {
    "name": "getWeather",
    "description": "Get current weather for a city",
    "parameters": {
      "type": "object",
      "properties": {
        "city": { "type": "string", "description": "City name" }
      },
      "required": ["city"]
    }
  }
}
```

And the tool result gets sent back like this:

```json
{
  "role": "tool",
  "tool_call_id": "call_abc123",
  "content": "Mumbai: 32°C, partly cloudy, humidity 75%"
}
```

A notable detail: OpenAI's format encodes tool arguments as a **JSON string** inside the `arguments` field. The host system must parse this string into actual data before using it.

### Anthropic's (Claude) Approach

Anthropic took a different design approach, using **content blocks** instead of special message fields:

- Tools are defined with `name`, `description`, and `input_schema` (not `parameters`)
- When Claude wants to use a tool, it returns a content block with `type: "tool_use"` that includes an `id`, `name`, and `input` (already parsed as an object, not a string)
- Results are sent back as a content block with `type: "tool_result"` and a `tool_use_id`, wrapped in a `user` role message

Here's the tool definition in Anthropic's format (from `src/1-native-tool-calling/1.1-single-tool-call/anthropic.ts`):

```json
{
  "name": "getWeather",
  "description": "Get current weather for a city",
  "input_schema": {
    "type": "object",
    "properties": {
      "city": { "type": "string", "description": "City name" }
    },
    "required": ["city"]
  }
}
```

And tool results come back differently — wrapped in a user message with content blocks:

```json
{
  "role": "user",
  "content": [{
    "type": "tool_result",
    "tool_use_id": "toolu_abc123",
    "content": "Mumbai: 32°C, partly cloudy, humidity 75%"
  }]
}
```

Key difference: Anthropic uses `input` (already a proper object) instead of OpenAI's `arguments` (a JSON string). This means less parsing work for the developer. Also, tool results go in a `user` message rather than a special `tool` role.

### Google's (Gemini) Approach

Google Gemini uses yet another format, closer to its own API conventions:

- Tools are wrapped in a `functionDeclarations` array
- When Gemini wants to use a tool, it returns a `functionCall` part with `name` and `args`
- Results are sent back as a `functionResponse` part with `name` and a `response` object

Here's Gemini's tool definition (from `src/1-native-tool-calling/1.1-single-tool-call/gemini.ts`):

```json
{
  "functionDeclarations": [{
    "name": "getWeather",
    "description": "Get current weather for a city",
    "parameters": {
      "type": "object",
      "properties": {
        "city": { "type": "string", "description": "City name" }
      },
      "required": ["city"]
    }
  }]
}
```

And tool results:

```json
{
  "role": "user",
  "parts": [{
    "functionResponse": {
      "name": "getWeather",
      "response": { "result": "Mumbai: 32°C, partly cloudy" }
    }
  }]
}
```

Key difference: Gemini uses `functionDeclarations`, `functionCall`, and `functionResponse` as its terminology — more descriptive names that make the purpose of each piece clear. It also groups tools at the array level differently.

### Why Do These Differences Matter?

```
  😩 THE FRAGMENTATION PROBLEM

  Your App wants to support all three providers:

                    ┌──────────────┐
                    │   Your App   │
                    │              │
                    │  Tool: get   │
                    │  Weather     │
                    └──────┬───────┘
                           │
            ┌──────────────┼──────────────┐
            │              │              │
            ▼              ▼              ▼
  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
  │   OpenAI     │ │  Anthropic   │ │   Google     │
  │  "parameters"│ │"input_schema"│ │ "function-   │
  │  "tool_calls"│ │ "tool_use"   │ │  Declarations│
  │  "arguments" │ │ "input"      │ │ "functionCall│
  │  role:"tool" │ │ role:"user"  │ │  Response"   │
  └──────────────┘ └──────────────┘ └──────────────┘
       Format A        Format B        Format C

  Same concept, THREE different formats!
  You need to write different code for each one! 😤

  This is why standards like MCP were invented (Chapter 9)
```

For a beginner, the differences seem like annoying inconsistencies — and they are. If you build an application that works with OpenAI and then want to switch to Claude, you have to rewrite your tool-calling code because the formats are different.

This problem — every provider using their own format — is one of the reasons standards like MCP (which we'll cover in Chapter 9) were invented: to give everyone a single, universal way to define and use tools.

## A More Interesting Example: Web Search

Let's walk through a more complex example. Imagine you give an LLM a `webSearch` tool and ask: "What were the top news stories today?"

1. **LLM receives** the question plus the `webSearch` tool definition
2. **LLM outputs**: `{ "name": "webSearch", "arguments": { "query": "top news stories today" } }`
3. **Host system** takes that query, runs a real web search, gets back a list of headlines and snippets
4. **Host system** sends those results back to the LLM
5. **LLM reads** the search results and composes a natural summary: "Here are today's top stories: 1. ... 2. ... 3. ..."

The user just asked a question and got an up-to-date answer. But behind the scenes, there was a whole dance of requests, executions, and responses.

## Multiple Tool Calls

What if the user asks: "What's the weather in Mumbai AND London?"

Modern LLMs are smart enough to realize they need to call the same tool twice, once for each city. They'll return *multiple* tool call requests in a single response:

```json
[
  { "name": "getWeather", "arguments": { "city": "Mumbai" } },
  { "name": "getWeather", "arguments": { "city": "London" } }
]
```

```
  ⚡ PARALLEL TOOL CALLS: TWO AT ONCE!

  User: "What's the weather in Mumbai AND London?"

  ┌──────────┐
  │   LLM    │
  │  thinks: │
  │ "I need  │
  │  TWO     │
  │  calls!" │
  └────┬─────┘
       │
       ├─────────────────────────────────────┐
       │                                     │
       ▼                                     ▼
  ┌──────────────────┐            ┌──────────────────┐
  │  Tool Call #1    │            │  Tool Call #2    │
  │  getWeather      │            │  getWeather      │
  │  city: "Mumbai"  │            │  city: "London"  │
  └────────┬─────────┘            └────────┬─────────┘
           │                               │
           ▼                               ▼
  ┌──────────────────┐            ┌──────────────────┐
  │  🌤️  Result:      │            │  🌧️  Result:      │
  │  32°C, partly    │            │  12°C, rainy     │
  │  cloudy          │            │                  │
  └────────┬─────────┘            └────────┬─────────┘
           │                               │
           └───────────┬───────────────────┘
                       │
                       ▼
                ┌──────────────┐
                │     LLM     │
                │  combines   │
                │  both       │
                │  results    │
                └──────┬───────┘
                       │
                       ▼
  ┌──────────────────────────────────────────────┐
  │ "Mumbai is 32°C and partly cloudy, while     │
  │  London is 12°C and rainy. Quite a           │
  │  difference!" 🌍                              │
  └──────────────────────────────────────────────┘

  Both calls happen AT THE SAME TIME ──▶ faster! ⚡
```

The host system can execute both calls (even in parallel — at the same time!) and send both results back. The LLM then composes a combined answer.

This ability to make multiple tool calls at once is called **parallel tool calling**, and it's important for efficiency. Without it, the LLM would have to wait for Mumbai's weather before even asking about London's.

## Why Tool Calling Matters So Much

```
  🔄 BEFORE TOOLS vs AFTER TOOLS

  ┌─────────────────────────────────┬─────────────────────────────────┐
  │        BEFORE TOOLS             │         AFTER TOOLS             │
  │     (Impressive Talker)         │     (Practical Assistant)       │
  ├─────────────────────────────────┼─────────────────────────────────┤
  │                                 │                                 │
  │  "The weather in Mumbai is      │  "The weather in Mumbai RIGHT   │
  │   typically warm and humid      │   NOW is 32°C, partly cloudy,  │
  │   this time of year..."        │   humidity 75%."               │
  │        🤷 (guessing)            │        ✅ (checked live data)   │
  │                                 │                                 │
  │  "Here's how to write           │  *Actually writes and sends     │
  │   an email to your boss..."    │   the email for you*           │
  │        📝 (instructions)        │        📧 (action!)             │
  │                                 │                                 │
  │  "To book a flight, go to      │  *Searches flights, finds the  │
  │   the airline website..."      │   best option, starts booking* │
  │        🗣️ (advice)              │        ✈️ (doing it!)           │
  │                                 │                                 │
  │  "Stock prices fluctuate        │  "AAPL is currently $187.42,   │
  │   based on many factors..."    │   up 2.3% today."             │
  │        📚 (textbook answer)     │        💰 (real-time data!)     │
  │                                 │                                 │
  ├─────────────────────────────────┼─────────────────────────────────┤
  │  Like a friend who TALKS        │  Like a friend who actually    │
  │  about restaurants all day     │  MAKES a reservation for you  │
  └─────────────────────────────────┴─────────────────────────────────┘
```

Tool calling transformed LLMs from impressive conversationalists into **practical, useful assistants** that can interact with the real world. It's the difference between a friend who can talk about restaurants all day and a friend who can actually make a reservation for you.

But tool calling also raised a provocative question: if an LLM can decide to use tools... and if you give it *many* tools... and if you let it call tools multiple times in a row, using the results of one tool call to inform the next... doesn't that start to look like something that can *reason and act* on its own?

That question — and its profound answer — is the subject of the next chapter.

## So Far, Here's the Story...

```
  📖 THE STORY SO FAR (Chapters 1–6)

  Ch.1         Ch.2         Ch.3         Ch.4         Ch.5         Ch.6
  Rules        Data         Transform.   Scale        World        TOOLS
  ┌─────┐     ┌─────┐     ┌─────┐     ┌─────┐     ┌─────┐     ┌─────┐
  │IF/  │ ──▶ │Learn│ ──▶ │Attn │ ──▶ │ BIG │ ──▶ │Chat │ ──▶ │🔧   │
  │THEN │     │from │     │is   │     │data │     │GPT  │     │Tool │
  │ELSE │     │data │     │All  │     │+GPU │     │boom!│     │Call │
  └─────┘     └─────┘     └─────┘     └─────┘     └─────┘     └─────┘
  Rigid        Patterns    See all     Smart &      Changes     LLMs can
  rules        in data     at once     helpful      the world   DO things!

                                                    But stuck ──▶ FIXED!
                                                    in sealed     Tools
                                                    room 🔒       break out
                                                                  🔓
```

From hand-written rules (Chapter 1) through learning from data (Chapter 2), the Transformer (Chapter 3), scaled-up LLMs (Chapter 4), and their real-world impact (Chapter 5), we've watched AI evolve from simple pattern matching to fluent conversation. But LLMs were trapped in a sealed room — they could only work with what they'd already learned. Tool calling broke them out by inventing a clever protocol: the LLM outputs a structured request for a tool, the host system executes it in the real world, and the result is fed back so the LLM can compose an informed answer. Each major provider (OpenAI, Anthropic, Google) implemented this differently in their APIs, creating a fragmentation problem. But the bigger realization was just ahead: if you give an LLM tools *and* let it decide when to use them *and* loop the results back in — you get something that can plan, reason, and act across multiple steps. You get an agent.

---

[<< Previous: How LLMs Shaped the World](05-how-llms-shaped-the-world.md) | [Next: The Birth of Agents >>](07-the-birth-of-agents.md)
