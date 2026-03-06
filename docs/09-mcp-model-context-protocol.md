# Chapter 9: MCP — The Model Context Protocol

[<< Previous: Building Agents with Tools](08-building-agents-with-tools.md) | [Next: Coding Agents >>](10-coding-agents.md)

---

## The USB Problem

Remember the old days when every phone had a different charger? Your Nokia had one plug, your Motorola had another, your Samsung had a third. Every time you got a new phone, you needed a new charger. Your drawer was full of tangled cables that only worked with one specific device.

```
  ╔══════════════════════════════════════════════════════════════════╗
  ║              🔌  BEFORE USB: The Charger Chaos  🔌              ║
  ╠══════════════════════════════════════════════════════════════════╣
  ║                                                                  ║
  ║    Nokia ──── [====□       Motorola ──── [====○                  ║
  ║    Samsung ── [====△       Sony ──────── [====☆                  ║
  ║    LG ─────── [====◇       Ericsson ──── [====◁                  ║
  ║                                                                  ║
  ║    Every phone → different plug → different cable 😫             ║
  ║    Your drawer: a tangled mess of cables!                        ║
  ╚══════════════════════════════════════════════════════════════════╝

                          ↓ ↓ ↓  Then USB arrived!  ↓ ↓ ↓

  ╔══════════════════════════════════════════════════════════════════╗
  ║              ⚡  AFTER USB: One Standard  ⚡                     ║
  ╠══════════════════════════════════════════════════════════════════╣
  ║                                                                  ║
  ║    Nokia ──────┐                                                 ║
  ║    Samsung ────┤                                                 ║
  ║    Motorola ───┤        ┌──────────────┐                         ║
  ║    Sony ───────┼───────►│  USB  [====]  │  ONE cable for ALL!    ║
  ║    LG ─────────┤        └──────────────┘                         ║
  ║    Ericsson ───┤                                                 ║
  ║    Anyone new ─┘                                                 ║
  ║                                                                  ║
  ║    Every phone → same plug → same cable 🎉                      ║
  ╚══════════════════════════════════════════════════════════════════╝
```

Then USB came along — a single, universal standard. One cable works with almost every device. Any manufacturer can build a USB port into their product, and it just works with everything else that has USB.

Before MCP, the world of AI tools had the exact same problem. Every developer who wanted to connect an LLM to a tool (a weather API, a database, a file system) had to write custom code for that specific combination. If you wired up a weather tool for OpenAI's API, that code wouldn't work with Anthropic's API — the formats were different (as we saw in Chapter 6). And if you wanted to share your tool with other developers, they'd have to understand and adapt your specific implementation.

```
   BEFORE MCP: Every connection is custom 😰
   ─────────────────────────────────────────

   ┌──────────┐     custom code      ┌──────────────┐
   │  Claude   │────────────────────► │  Weather API │
   └──────────┘                       └──────────────┘

   ┌──────────┐    different code     ┌──────────────┐
   │  GPT-4   │────────────────────► │  Weather API │
   └──────────┘                       └──────────────┘

   ┌──────────┐   yet another way     ┌──────────────┐
   │  Gemini  │────────────────────► │  Weather API │
   └──────────┘                       └──────────────┘

   3 apps × 1 tool = 3 custom integrations
   3 apps × 10 tools = 30 custom integrations  😱
   3 apps × 100 tools = 300 custom integrations 🤯


   AFTER MCP: One universal standard 🎉
   ─────────────────────────────────────

   ┌──────────┐                        ┌──────────────┐
   │  Claude   │──┐                ┌──►│  Weather API │
   └──────────┘  │   ┌────────┐   │   └──────────────┘
                  ├──►│        │───┤
   ┌──────────┐  │   │  MCP   │   │   ┌──────────────┐
   │  GPT-4   │──┤   │Protocol│───┼──►│  Database    │
   └──────────┘  │   │        │   │   └──────────────┘
                  ├──►│        │───┤
   ┌──────────┐  │   └────────┘   │   ┌──────────────┐
   │  Gemini  │──┘                └──►│  File System │
   └──────────┘                       └──────────────┘

   3 apps + 3 tools = 6 connections (not 9!)
   Write once, use everywhere!
```

It was a mess. Every connection was custom, fragile, and non-reusable.

**MCP — the Model Context Protocol — is the USB standard for AI tools.** It's an open protocol, created by Anthropic and announced on **November 25, 2024**, that defines a universal way for AI applications to connect to tools and data sources. Build a tool once using MCP, and it works with any AI application that supports MCP — Claude, Cursor, and a growing list of others. Anthropic also released pre-built MCP servers for popular services like **Google Drive, Slack, GitHub, Git, Postgres, and Puppeteer**, giving developers ready-made building blocks.

## The Architecture: Host, Client, Server

MCP uses a clean **client-server architecture**. Let's understand each piece using an analogy.

Imagine a restaurant:

```
  🍽️  THE RESTAURANT ANALOGY  🍽️
  ════════════════════════════════

  ┌───────────────────────────────────────────────────────────┐
  │                 🏪  THE RESTAURANT  (Host)                │
  │            (Claude Desktop, Cursor, your app)             │
  │                                                           │
  │   The restaurant is the whole place you walk into.        │
  │   It manages everything — seating, menu, service.         │
  │                                                           │
  │   ┌─────────────┐ ┌─────────────┐ ┌─────────────┐       │
  │   │  🧑‍🍳 Waiter 1 │ │  🧑‍🍳 Waiter 2 │ │  🧑‍🍳 Waiter 3 │       │
  │   │  (Client 1) │ │  (Client 2) │ │  (Client 3) │       │
  │   │  Handles    │ │  Handles    │ │  Handles    │       │
  │   │  sushi      │ │  grill      │ │  desserts   │       │
  │   │  orders     │ │  orders     │ │  orders     │       │
  │   └──────┬──────┘ └──────┬──────┘ └──────┬──────┘       │
  └──────────┼───────────────┼───────────────┼───────────────┘
             │               │               │
             ▼               ▼               ▼
  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
  │  🍣 Sushi     │ │  🥩 Grill     │ │  🍰 Dessert   │
  │  Station     │ │  Station     │ │  Station     │
  │  (Server A)  │ │  (Server B)  │ │  (Server C)  │
  │              │ │              │ │              │
  │  Makes sushi │ │  Grills meat │ │  Makes cakes │
  └──────────────┘ └──────────────┘ └──────────────┘

  Customer (You) says:  "I'd like sushi and a steak!"
  Restaurant (Host):     Routes the order
  Waiter 1 (Client 1):  Takes sushi order to sushi station
  Waiter 2 (Client 2):  Takes steak order to grill station
  Kitchen stations:      Each prepares their specialty
  Waiters:               Bring food back to your table!
```

- **The Host** is the restaurant itself — the overall application the user interacts with. For AI, this is the application you're using, like Claude Desktop, Cursor, or a custom-built agent. The host manages everything.

- **The Client** is the waiter — the go-between who takes orders from the kitchen (the LLM) and brings them to the appropriate station. Each MCP client connects to one MCP server. A host can have many clients, each talking to a different server.

- **The Server** is a specialized kitchen station — the sushi station, the grill station, the dessert station. Each server provides a specific set of capabilities: one server might provide weather tools, another might provide database access, another might provide file system operations. Each server runs independently.

The flow:

```
┌─────────────────────────────────────────────────────┐
│                    HOST APPLICATION                   │
│                 (Claude, Cursor, etc.)                │
│                                                       │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐         │
│  │ MCP      │   │ MCP      │   │ MCP      │         │
│  │ Client 1 │   │ Client 2 │   │ Client 3 │         │
│  └────┬─────┘   └────┬─────┘   └────┬─────┘         │
└───────┼──────────────┼──────────────┼────────────────┘
        │              │              │
   ┌────▼─────┐   ┌────▼─────┐  ┌────▼─────┐
   │ MCP      │   │ MCP      │  │ MCP      │
   │ Server A │   │ Server B │  │ Server C │
   │ (Weather)│   │ (Files)  │  │ (Database)│
   └──────────┘   └──────────┘  └──────────┘
```

One host can connect to multiple servers simultaneously. You could have a weather server, a file system server, and a database server all active at the same time, and the LLM can use tools from any of them.

## The Three Primitives: Tools, Resources, and Prompts

MCP defines three types of things that a server can provide. These are called **primitives** — the basic building blocks:

```
  🧱  THE THREE BUILDING BLOCKS OF MCP  🧱
  ══════════════════════════════════════════

  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐
  │                      │  │                      │  │                      │
  │   🔧 TOOLS           │  │   📚 RESOURCES       │  │   📋 PROMPTS         │
  │                      │  │                      │  │                      │
  │   Actions the AI     │  │   Data the app       │  │   Templates the      │
  │   can DO             │  │   can READ            │  │   user can PICK      │
  │                      │  │                      │  │                      │
  │   Who decides?       │  │   Who decides?       │  │   Who decides?       │
  │   → The MODEL 🤖    │  │   → The APP 💻       │  │   → The USER 👤     │
  │                      │  │                      │  │                      │
  │   Examples:          │  │   Examples:          │  │   Examples:          │
  │   • Search the web   │  │   • Source code files │  │   • "Review this     │
  │   • Query a database │  │   • Database records  │  │     code for bugs"   │
  │   • Send a message   │  │   • API responses     │  │   • "Summarize these │
  │   • Read a file      │  │   • System logs       │  │     meeting notes"   │
  │                      │  │                      │  │                      │
  │   Like a             │  │   Like a             │  │   Like a             │
  │   Swiss Army knife   │  │   library bookshelf  │  │   recipe card        │
  │   🔪                 │  │   📖                 │  │   🗂️                 │
  └─────────────────────┘  └─────────────────────┘  └─────────────────────┘

              │                      │                      │
              ▼                      ▼                      ▼
       "Do this thing"      "Here's some data"     "Follow this recipe"
```

### Tools (Model-Controlled)

Tools are actions the LLM can execute — just like the tool calls we learned about in Chapter 6. A weather lookup, a file write, a database query, a web search. The key property of tools is that the **model decides** when to use them. The LLM sees the tool definitions, and based on the user's request, it decides whether and when to call them.

This is exactly like the tool calling we've already learned, but now standardized through MCP so the same tool definition works with any compatible host application.

### Resources (Application-Controlled)

Resources are data sources that the AI can read — files, database records, API responses, live system data. Unlike tools, resources are typically controlled by the **application** or the **user**, not the model. Think of resources as a library's reference section: the books are there for anyone to consult, and the application can pull them in when needed.

For example, an MCP server might expose a project's source code files as resources. The host application can then feed specific files into the LLM's context when relevant.

### Prompts (User-Controlled)

Prompts are pre-written message templates that help users interact with the tools effectively. They're like recipe cards in the kitchen — predefined workflows that the user can choose from. A prompt might be "Analyze this code for security vulnerabilities" or "Summarize these meeting notes."

The user picks the prompt, and the system fills in the details with the specific data at hand.

## The Transport Layer: How Client and Server Talk

When a client needs to communicate with a server, how do they actually exchange messages? MCP supports multiple **transport** methods:

```
  📡  TRANSPORT: How Messages Travel  📡
  ═══════════════════════════════════════

  ┌─────────────────────────────┐    ┌─────────────────────────────┐
  │      stdio (Local)          │    │    HTTP / Streamable HTTP   │
  │   ──────────────────────    │    │     (Remote)                │
  │                             │    │   ──────────────────────    │
  │   ┌────────┐  ┌────────┐   │    │   ┌────────┐  ┌────────┐   │
  │   │ Client │  │ Server │   │    │   │ Client │  │ Server │   │
  │   │        │  │        │   │    │   │        │  │        │   │
  │   │ (your  │  │ (runs  │   │    │   │ (your  │  │ (runs  │   │
  │   │  app)  │  │ inside │   │    │   │  app)  │  │  on a  │   │
  │   │        │  │ your   │   │    │   │        │  │ remote │   │
  │   │        │  │ app)   │   │    │   │        │  │ server)│   │
  │   └───┬────┘  └────┬───┘   │    │   └───┬────┘  └────┬───┘   │
  │       │   stdin/    │       │    │       │  internet   │       │
  │       │◄──stdout──►│       │    │       │◄──HTTP───►│       │
  │       │            │       │    │       │   ~~~~      │       │
  │   Like passing notes       │    │   Like a phone call         │
  │   through a door slot 📬   │    │   across the world 📞      │
  │                             │    │                             │
  │   ✅ Fast (no network)     │    │   ✅ Works remotely         │
  │   ✅ Simple                │    │   ✅ Shared servers          │
  │   ❌ Local only            │    │   ❌ More latency           │
  │   ❌ One machine           │    │   ❌ More complex           │
  └─────────────────────────────┘    └─────────────────────────────┘
```

### stdio (Standard Input/Output)

This is the most common transport for local tools. The host application launches the MCP server as a child process (a program running inside another program) on your own computer. They communicate through **stdin** and **stdout** — the same basic input/output channels that every program uses. Think of it as two people passing notes through a mail slot in a door.

In this project's own code, you can see this in action — the MCP weather server starts up and connects via stdio:

```typescript
const server = new McpServer({ name: "weather-server", version: "1.0.0" });
await server.connect(new StdioServerTransport());
```

The `StdioServerTransport` handles reading from stdin and writing to stdout. The host application on the other side does the reverse — writing to the server's stdin and reading from its stdout.

stdio is fast and simple because everything runs on your own machine. No network involved.

### SSE (Server-Sent Events) and HTTP Streaming

For remote servers — tools running on a different computer somewhere on the internet — MCP uses HTTP-based transports. The client makes web requests to the server, and the server can stream results back using **Server-Sent Events** (SSE), a standard web technology for pushing updates from a server to a client.

This is like the difference between talking to someone in the same room (stdio) versus calling them on the phone (HTTP/SSE). The phone works over distance but has more latency (delay).

More recently, MCP has moved toward **Streamable HTTP** as the latest transport, combining the simplicity of regular HTTP requests with the streaming capabilities needed for long-running operations. Streamable HTTP is more flexible than SSE alone and has become the recommended approach for remote MCP servers.

## The Lifecycle of an MCP Tool Call

Let's trace exactly what happens when an LLM uses an MCP-provided tool, step by step:

```
  🔄  LIFECYCLE OF AN MCP TOOL CALL  🔄
  ═══════════════════════════════════════

  ┌──────────────────────────────────────────────────────────────┐
  │  STEP 1: INITIALIZATION                                      │
  │  Host starts up and connects to MCP servers                  │
  │                                                              │
  │  ┌──────┐    launch     ┌──────────┐    "Here are    ┌───┐  │
  │  │ Host │──────────────►│ MCP      │───my tools!───►│LLM│  │
  │  └──────┘               │ Server   │                 └───┘  │
  │                         └──────────┘                         │
  └──────────────────────────────────────────────────────────────┘
                               │
                               ▼
  ┌──────────────────────────────────────────────────────────────┐
  │  STEP 2: TOOL DISCOVERY                                      │
  │  Host collects all tool definitions → sends to LLM           │
  │                                                              │
  │  Server A: "I have getWeather, getForecast"                  │
  │  Server B: "I have readFile, writeFile"     ──► LLM now     │
  │  Server C: "I have queryDB, insertRow"          knows ALL   │
  │                                                  tools!      │
  └──────────────────────────────────────────────────────────────┘
                               │
                               ▼
  ┌──────────────────────────────────────────────────────────────┐
  │  STEP 3: USER REQUEST                                        │
  │                                                              │
  │  👤 User: "What's the weather in Mumbai?"                    │
  └──────────────────────────────────────────────────────────────┘
                               │
                               ▼
  ┌──────────────────────────────────────────────────────────────┐
  │  STEP 4: LLM DECISION                                       │
  │                                                              │
  │  🤖 LLM thinks: "I should call getWeather({city: Mumbai})"  │
  └──────────────────────────────────────────────────────────────┘
                               │
                               ▼
  ┌──────────────────────────────────────────────────────────────┐
  │  STEP 5: HOST ROUTES THE CALL                                │
  │                                                              │
  │  Host: "getWeather belongs to Server A → send it there"      │
  │                                                              │
  │  ┌──────┐  tool_call   ┌──────────┐  forward   ┌─────────┐  │
  │  │ LLM  │────────────►│  Host    │──────────►│Client A │  │
  │  └──────┘              └──────────┘            └─────────┘  │
  └──────────────────────────────────────────────────────────────┘
                               │
                               ▼
  ┌──────────────────────────────────────────────────────────────┐
  │  STEP 6: CLIENT → SERVER COMMUNICATION                       │
  │                                                              │
  │  ┌──────────┐  MCP protocol  ┌──────────┐                   │
  │  │ Client A │───(JSON-RPC)──►│ Server A │                   │
  │  └──────────┘   via stdio    └──────────┘                   │
  │                  or HTTP                                     │
  └──────────────────────────────────────────────────────────────┘
                               │
                               ▼
  ┌──────────────────────────────────────────────────────────────┐
  │  STEP 7: SERVER EXECUTES                                     │
  │                                                              │
  │  ┌──────────┐  calls  ┌───────────────┐  returns            │
  │  │ Server A │────────►│ Weather API   │──────────►  32°C    │
  │  └──────────┘         └───────────────┘      ☀️ Sunny       │
  └──────────────────────────────────────────────────────────────┘
                               │
                               ▼
  ┌──────────────────────────────────────────────────────────────┐
  │  STEP 8: RESULT RETURNS                                      │
  │                                                              │
  │  Server A → Client A → Host → LLM → User                    │
  │                                                              │
  │  ┌────────┐   ┌────────┐   ┌──────┐   ┌─────┐   ┌────┐    │
  │  │Server A│──►│Client A│──►│ Host │──►│ LLM │──►│User│    │
  │  └────────┘   └────────┘   └──────┘   └─────┘   └────┘    │
  │                                                              │
  │  🤖 LLM: "It's currently 32°C and sunny in Mumbai!"         │
  │  👤 User: sees a friendly answer                             │
  └──────────────────────────────────────────────────────────────┘
```

**1. Initialization**
When the host application starts, it launches its MCP clients. Each client connects to its assigned MCP server. During connection, the server tells the client what tools, resources, and prompts it provides — like a kitchen station announcing its menu.

**2. Tool Discovery**
The host collects all tool definitions from all connected servers and includes them in the LLM's prompt (as tool definitions, just like we saw in Chapter 6). The LLM now knows about all available MCP tools.

**3. User Request**
The user asks a question: "What's the weather in Mumbai?"

**4. LLM Decision**
The LLM reads the question and the available tools. It decides to call `getWeather` with `{ city: "Mumbai" }`.

**5. Host Routes the Call**
The host receives the LLM's tool call request. It looks up which MCP server provides the `getWeather` tool and routes the request to the appropriate client.

**6. Client-Server Communication**
The MCP client sends the tool call to the MCP server using the transport layer (stdio or HTTP). The message follows the MCP protocol format — a standardized JSON structure.

**7. Server Executes**
The MCP server receives the request, runs the actual weather lookup (calling a weather API, reading a sensor, whatever the tool does), and generates a result.

**8. Result Returns**
The result travels back: server → client → host → LLM context. The LLM sees the weather data and composes a natural language response for the user.

The entire round trip might take a fraction of a second for local tools (stdio) or a few seconds for remote tools (HTTP).

## Why MCP Matters: The Network Effect

The real power of MCP isn't any single feature — it's the **network effect**. A network effect means something becomes more valuable as more people use it.

```
  🌐  THE NETWORK EFFECT: More = Better  🌐
  ═══════════════════════════════════════════

  Stage 1: A few servers, a few apps
  ┌─────────────────────────────────────────────┐
  │  Apps:    Claude ○                           │
  │  Servers: Weather ◆   GitHub ◆               │
  │  Connections: 2                              │
  └─────────────────────────────────────────────┘

  Stage 2: More apps join → servers become more useful!
  ┌─────────────────────────────────────────────┐
  │  Apps:    Claude ○   Cursor ○   Zed ○        │
  │  Servers: Weather ◆   GitHub ◆               │
  │  Connections: 6                              │
  │  Now each server serves 3 apps!              │
  └─────────────────────────────────────────────┘

  Stage 3: More servers join → apps become more powerful!
  ┌─────────────────────────────────────────────┐
  │  Apps:    Claude ○   Cursor ○   Zed ○        │
  │  Servers: Weather ◆  GitHub ◆  Slack ◆       │
  │           Postgres ◆  Files ◆  Browser ◆     │
  │  Connections: 18                             │
  │  Every app can now do 6 things!              │
  └─────────────────────────────────────────────┘

  Stage 4: The virtuous cycle 🚀
  ┌─────────────────────────────────────────────┐
  │                                              │
  │  More servers ──► More apps want MCP         │
  │       ▲                    │                  │
  │       │                    ▼                  │
  │  More devs build  ◄── More apps adopt MCP    │
  │  servers                                     │
  │                                              │
  │  Just like USB — eventually you CAN'T        │
  │  afford NOT to support it!                   │
  └─────────────────────────────────────────────┘
```

Think about it:
- If a developer builds an MCP server for Slack, **every** MCP-compatible application can now access Slack. Not just Claude, not just Cursor — everything.
- If a new AI application adopts MCP, it **instantly** has access to every MCP server that's already been built. No custom integrations needed.
- The more servers exist, the more applications want to support MCP. The more applications support MCP, the more developers want to build servers. It's a virtuous cycle.

This is exactly what happened with USB. Once enough devices supported it, it became unthinkable to *not* support it. MCP aims to be the same thing for AI tools.

## MCP in the Real World

By early 2025, MCP had been adopted by several major platforms. The early adopters included **Block, Apollo, Zed, Replit, Codeium, and Sourcegraph** — a mix of fintech, developer tools, and AI companies who saw the value of a universal standard.

- **Claude Desktop** — Anthropic's own desktop app, naturally, was one of the first to support MCP
- **Cursor** — The AI-powered code editor supports MCP servers, allowing developers to connect custom tools
- **Zed, Windsurf, Sourcegraph** — Other developer tools adopted MCP
- Community developers built MCP servers for dozens of services: GitHub, Slack, databases, file systems, web browsers, and more

The protocol's momentum continued to grow as **OpenAI and Google DeepMind** also adopted MCP, validating the standard across the industry's biggest AI players. The ecosystem was growing quickly, with MCP servers being shared as open-source projects that anyone could install and use.

## Comparing MCP to Direct Tool Calling

You might wonder: why use MCP when you can just wire up tools directly (like we saw in Chapter 6)?

```
  ⚖️  DIRECT TOOL CALLING vs MCP: Side by Side  ⚖️
  ══════════════════════════════════════════════════

  ┌──────────────────────────────┐  ┌──────────────────────────────┐
  │    DIRECT TOOL CALLING       │  │           MCP                │
  │    (Chapter 6 style)         │  │    (Universal standard)      │
  ├──────────────────────────────┤  ├──────────────────────────────┤
  │                              │  │                              │
  │  ┌─────┐ custom ┌──────┐    │  │  ┌─────┐         ┌──────┐   │
  │  │App A│───────►│Tool 1│    │  │  │App A│──┐      │Tool 1│   │
  │  └─────┘        └──────┘    │  │  └─────┘  │  MCP │Server│   │
  │  ┌─────┐ custom ┌──────┐    │  │  ┌─────┐  ├─────►└──────┘   │
  │  │App B│───────►│Tool 1│    │  │  │App B│──┤      ┌──────┐   │
  │  └─────┘        └──────┘    │  │  └─────┘  │  MCP │Tool 2│   │
  │                              │  │  ┌─────┐  ├─────►│Server│   │
  │  Each app builds its own     │  │  │App C│──┘      └──────┘   │
  │  connection from scratch     │  │  └─────┘                    │
  │                              │  │  Write once, connect many   │
  ├──────────────────────────────┤  ├──────────────────────────────┤
  │  ✅ Simpler for 1 tool       │  │  ✅ Reusable across apps     │
  │  ✅ Less infrastructure      │  │  ✅ Community servers         │
  │  ✅ Quick prototypes         │  │  ✅ Standard format           │
  │  ❌ Doesn't scale            │  │  ✅ Works with any host       │
  │  ❌ Not reusable             │  │  ❌ More setup initially     │
  │  ❌ Different per provider   │  │  ❌ Overkill for 1 tool      │
  └──────────────────────────────┘  └──────────────────────────────┘

  Rule of thumb:
  ┌────────────────────────────────────────────────┐
  │  Quick hack with 1 tool?  → Direct tool call   │
  │  Serious app, many tools? → MCP 🏆             │
  └────────────────────────────────────────────────┘
```

| Aspect | Direct Tool Calling | MCP |
|--------|-------------------|-----|
| Setup | Custom code per tool per provider | Standard protocol, write once |
| Reusability | Code tied to one application | Any MCP host can use any MCP server |
| Multi-provider | Different format per provider | Single format for all |
| Ecosystem | Build everything yourself | Community-built servers available |
| Complexity | Simpler for one-off tools | More infrastructure for small projects |

For a quick prototype with one tool, direct tool calling is simpler. For a serious application with multiple tools that you want to share or reuse, MCP is the better foundation.

## So Far, Here's the Story...

From the dream of talking machines (Chapter 1) through learning from data (Chapter 2), Transformers (Chapter 3), LLM training (Chapter 4), real-world impact (Chapter 5), tool calling (Chapter 6), the agent concept (Chapter 7), and practical agent engineering (Chapter 8), we've seen AI evolve from simple chatbots into systems that can reason, use tools, and pursue multi-step goals. But every developer was building tool connections in their own custom way — fragmented, non-reusable, and incompatible. MCP solved this by creating a universal standard: a clean client-server architecture where any AI application can connect to any tool server through a shared protocol, with tools, resources, and prompts as the three primitives. Like USB for AI tools, MCP is becoming the foundation that the next generation of AI applications is built on. Now, let's zoom into one of the most exciting applications of all this technology: agents that can write and run code.

---

[<< Previous: Building Agents with Tools](08-building-agents-with-tools.md) | [Next: Coding Agents >>](10-coding-agents.md)
