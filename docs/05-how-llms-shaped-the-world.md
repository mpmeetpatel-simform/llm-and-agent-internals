# Chapter 5: How LLMs Started Shaping the World

[<< Previous: How LLMs Were Born and Trained](04-how-llms-were-born-and-trained.md) | [Next: Tool Calling >>](06-tool-calling.md)

---

## From Research Toy to World-Changing Tool

Imagine someone invents a new kind of engine in a university lab. For a while, only scientists study it. They publish papers. They argue about its efficiency. Then one day, someone puts it in a car — and suddenly everyone wants one. The engine goes from a curiosity to something that reshapes cities, economies, and daily life.

```
  THE JOURNEY: RESEARCH TOY → WORLD-CHANGING TOOL

  🔬 University Lab              🏭 Industry               🌍 Everywhere
  ┌─────────────┐   ┌─────────────────┐   ┌──────────────────────┐
  │  Scientists  │   │   Companies     │   │  Millions of People  │
  │  write       │──▶│   build         │──▶│  use it every        │
  │  papers      │   │   products      │   │  single day          │
  └─────────────┘   └─────────────────┘   └──────────────────────┘

  "Interesting           "This could          "I can't imagine
   research..."          make money!"          life without it!"

  ◄──── 2018-2021 ────►◄──── 2022-2023 ────►◄──── 2024-2025 ────►
```

That's what happened with LLMs between 2022 and 2025. In just a few years, these models went from "interesting research" to "tools that millions of people and businesses depend on every single day."

Let's look at how LLMs started changing different parts of the world.

## Coding Assistants: The First Killer App

One of the first places LLMs had a massive impact was in helping people write computer code.

Writing code is a lot like writing in a very strict language. You have to spell everything perfectly, put every comma in the right place, and follow very precise rules. Even experienced programmers spend a lot of time looking up how to do things, fixing small mistakes, and writing repetitive, boring code.

**GitHub Copilot**, which had its technical preview on June 29, 2021 and its full product launch in June 2022 (built on OpenAI's Codex model), was one of the first major coding assistants. It worked right inside the text editor programmers use, suggesting code completions as they typed — like autocomplete on your phone, but for entire blocks of code.

```
  ✏️  CODING: BEFORE vs AFTER AI ASSISTANTS

  BEFORE (The Old Way)                    AFTER (With AI Assistants)
  ┌──────────────────────────┐            ┌──────────────────────────┐
  │  Programmer thinks:      │            │  Programmer types:       │
  │  "I need to sort names"  │            │  // sort names A-Z       │
  │           │               │            │           │               │
  │           ▼               │            │           ▼               │
  │  Opens Google...         │            │  💡 AI suggests:         │
  │  Reads 3 Stack Overflow  │            │  ┌──────────────────┐    │
  │  posts...                │            │  │ function sortNames│    │
  │  Copies snippet...       │            │  │   (names) {       │    │
  │  Modifies it...          │            │  │   return names    │    │
  │  Fixes 2 bugs...        │            │  │    .sort();       │    │
  │                          │            │  │ }                 │    │
  │  ⏱️  Time: 25 minutes    │            │  └──────────────────┘    │
  │                          │            │                          │
  │                          │            │  Programmer hits Tab ✓   │
  │                          │            │  ⏱️  Time: 10 seconds     │
  └──────────────────────────┘            └──────────────────────────┘
```

Programmers were stunned. Instead of typing out a whole function line by line, they could write a comment describing what they wanted ("sort this list of names alphabetically") and Copilot would write the code for them. Studies showed it could help programmers work **55% faster** on certain tasks.

By 2024, coding assistants had become standard tools for software developers. Companies like **Cursor** built entire code editors around AI, where the AI wasn't just suggesting lines — it could understand entire projects, make changes across multiple files, and even run and test the code it wrote.

## Customer Support and Business

Before LLMs, if you called a company's customer support line, you'd often get a robotic phone tree: "Press 1 for billing, press 2 for technical support..." These systems were frustrating because they could only handle a few pre-programmed scenarios.

```
  📞 CUSTOMER SUPPORT: OLD vs NEW

  THE OLD WAY (Pre-programmed Robot)
  ┌────────────────────────────────────────────────────┐
  │  Customer: "My package hasn't shown up"            │
  │       │                                            │
  │       ▼                                            │
  │  🤖 Robot: "Press 1 for billing"                   │
  │            "Press 2 for technical support"         │
  │            "Press 3 for shipping"      ← Maybe?   │
  │       │                                            │
  │       ▼                                            │
  │  Customer presses 3...                             │
  │  🤖 Robot: "Press 1 for domestic"                  │
  │            "Press 2 for international"             │
  │       │                                            │
  │       ▼                                            │
  │  😤 Customer: "JUST HELP ME!!"                     │
  └────────────────────────────────────────────────────┘

  THE NEW WAY (LLM-Powered)
  ┌────────────────────────────────────────────────────┐
  │  Customer: "my package hasn't shown up             │
  │             and it's been like two weeks"          │
  │       │                                            │
  │       ▼                                            │
  │  🧠 AI: Understands → shipping delay complaint     │
  │       │                                            │
  │       ▼                                            │
  │  🔍 Looks up order #4821 automatically             │
  │       │                                            │
  │       ▼                                            │
  │  💬 AI: "I see your order #4821 shipped on the     │
  │         3rd and seems delayed. Here's the latest   │
  │         tracking info and your options..."         │
  │                                                    │
  │  😊 Customer: problem solved in 2 minutes!         │
  └────────────────────────────────────────────────────┘
```

LLMs changed this dramatically. Companies started using AI chatbots that could actually *understand* what customers were asking, even if they phrased it in unexpected ways. A customer could write "my package hasn't shown up and it's been like two weeks" and the AI could understand this is a shipping delay complaint, look up the order, and provide relevant information.

Companies like Klarna (a payment company) reported that their AI assistant was doing the equivalent work of 700 agents. Other companies used LLMs to summarize long customer emails, draft responses for human agents to review, and automatically categorize support tickets.

## Content Creation and Writing

Writers, marketers, and content creators found LLMs incredibly useful as brainstorming partners and first-draft generators.

Need ideas for a blog post? Ask the AI. Need to translate a product description into six languages? Done in seconds. Need to rewrite a formal email in a more casual tone? Easy. Need a first draft of an article that you'll then edit and improve? The AI gets you 80% of the way there.

This didn't replace human writers — the AI's output still needed human judgment, creativity, and fact-checking. But it dramatically sped up the process. A marketing team that used to spend a week writing campaign copy could now do it in a day.

## Education and Tutoring

LLMs turned out to be surprisingly good tutors. A student struggling with algebra could ask the AI to explain a concept, and unlike a textbook, the AI would adjust its explanation based on the student's questions. "I still don't get it" would prompt the AI to try a different analogy or simpler language.

Organizations like **Khan Academy** built AI tutoring tools (called Khanmigo) that could guide students through problems step by step, ask Socratic questions (instead of just giving the answer), and provide personalized practice.

The power of AI tutoring wasn't that it was better than a great human teacher — it wasn't. But it was *available to everyone, all the time*. A student in a rural village with no access to tutors could now get personalized help at midnight on a Sunday.

## Medicine and Science

In medicine, LLMs began assisting doctors in several ways:
- **Summarizing patient records**: Doctors spend huge amounts of time reading through medical files. AI could read thousands of pages and highlight the key information.
- **Medical literature review**: When a doctor encounters an unusual case, the AI could quickly summarize relevant research papers.
- **Note-taking**: AI could listen to doctor-patient conversations and automatically generate clinical notes, freeing doctors to focus on the patient.

In science more broadly, AI helped researchers read and synthesize vast amounts of published research, generate hypotheses, and even write the boring parts of scientific papers.

## The Key Players: Who Built All of This?

The LLM revolution wasn't driven by one company. Several organizations, each with their own approach and philosophy, shaped the field:

```
  🏢 THE FIVE KEY PLAYERS OF THE LLM REVOLUTION

  ┌──────────────────────────────────────────────────────────────┐
  │                                                              │
  │   OpenAI             Anthropic          Google DeepMind      │
  │  ┌──────────┐       ┌──────────┐       ┌──────────┐         │
  │  │  ◉ GPT   │       │  ◉ Claude│       │  ◉Gemini │         │
  │  │  Series & │       │  Safety  │       │  Multi-  │         │
  │  │  ChatGPT │       │  First   │       │  modal   │         │
  │  └──────────┘       └──────────┘       └──────────┘         │
  │  🏷️ "The             🏷️ "The             🏷️ "The             │
  │   Trailblazer"       Safety Pioneer"     Data Giant"        │
  │  Partner:            Founded by:         Merged:             │
  │  Microsoft           Ex-OpenAI           Brain+DeepMind      │
  │                      leaders             Apr 20, 2023        │
  │                                                              │
  │   Meta                Mistral                                │
  │  ┌──────────┐       ┌──────────┐                             │
  │  │  ◉ Llama │       │  ◉ Small │                             │
  │  │  Open    │       │  but     │                             │
  │  │  Source  │       │  Mighty  │                             │
  │  └──────────┘       └──────────┘                             │
  │  🏷️ "The             🏷️ "The European                        │
  │   Democratizer"      Challenger"                             │
  │  Strategy:           Founded by:                             │
  │  Free for all        Ex-DeepMind &                           │
  │                      Meta researchers                        │
  │                                                              │
  └──────────────────────────────────────────────────────────────┘
```

### OpenAI
Founded in 2015 as a nonprofit AI research lab (it later became a capped-profit company), OpenAI built the GPT series and ChatGPT. They were the first to demonstrate that scaling up Transformers produced increasingly powerful models, and ChatGPT was the product that introduced LLMs to the world. OpenAI partnered closely with Microsoft, which invested billions of dollars.

**What makes them interesting**: OpenAI moved fastest and set the pace for the entire industry. Their API (a way for programmers to use their models in their own applications) became the standard that others imitated.

### Anthropic
Founded in 2021 by **Dario and Daniela Amodei**, former OpenAI leaders who left due to disagreements about safety. Anthropic built **Claude**, a family of models designed with a strong emphasis on being helpful, harmless, and honest.

**What makes them interesting**: Anthropic pioneered research on AI safety and a technique called **Constitutional AI**, where the model is trained with a set of principles (a "constitution") that guides its behavior. They also invested heavily in understanding how models work internally (interpretability research).

### Google DeepMind
Google merged its two AI labs — Google Brain and DeepMind — into **Google DeepMind** on April 20, 2023. They built the **Gemini** family of models, which were designed from the ground up to be multimodal (handling text, images, audio, and video natively).

**What makes them interesting**: Google had a huge advantage because they owned massive amounts of data (Google Search, YouTube, Gmail, Google Books) and had vast computing resources. DeepMind had also created AlphaFold, which solved the protein-folding problem — one of the biggest breakthroughs in biology.

### Meta (Facebook)
Meta took a different approach: **open source**. They released the **Llama** family of models (Llama, Llama 2, Llama 3) for free, allowing anyone to download, modify, and use them.

**What makes them interesting**: By making powerful models freely available, Meta democratized access to AI technology. Researchers, startups, and hobbyists around the world could now experiment with state-of-the-art models without paying for expensive API access. This sparked an enormous ecosystem of innovation.

### Mistral
A French startup founded in 2023 by former Google DeepMind and Meta researchers, **Mistral** quickly became known for building surprisingly capable small models. Their early models showed that you didn't always need the biggest model — a well-trained, efficient model could punch far above its weight.

**What makes them interesting**: Mistral represented European AI ambition and showed that the LLM race wasn't just between American tech giants. They also embraced open-source principles.

## The Shift in Perception

Perhaps the most important change was psychological. Before ChatGPT, most people thought of AI as either science fiction (robots in movies) or narrow tools (spam filters, recommendation algorithms). After ChatGPT, the public conversation shifted dramatically:

- **Businesses** went from "this is interesting" to "how do we integrate this into everything?"
- **Educators** went from "is this cheating?" to "how do we teach students to use this responsibly?"
- **Governments** went from "we should think about AI regulation someday" to "we need AI policy now."
- **Developers** went from "I wonder if AI could help me code" to "I can't imagine coding without it."

The speed of adoption was breathtaking. Technologies that usually take a decade to go mainstream (like smartphones or the internet itself) were being matched in months.

```
  📅 TIMELINE: THE AI RACE (2022–2025)

  2022                2023                2024                2025
  ──┬───────────────────┬───────────────────┬───────────────────┬──
    │                   │                   │                   │
    ▼                   ▼                   ▼                   ▼
  ┌─────────┐      ┌──────────┐       ┌──────────┐       ┌──────────┐
  │ ChatGPT │      │ GPT-4    │       │ Gemini   │       │ Models   │
  │ launches│      │ launches │       │ Ultra    │       │ are now  │
  │ Nov 2022│      │ Mar 2023 │       │ launches │       │ standard │
  │         │      │          │       │          │       │ business │
  │ 🔥 100M │      │ Claude   │       │ Llama 3  │       │ tools    │
  │ users in│      │ launches │       │ released │       │          │
  │ 2 months│      │          │       │          │       │ Agents   │
  │         │      │ DeepMind │       │ Coding   │       │ emerge   │
  │ Copilot │      │ merger   │       │ AIs go   │       │          │
  │ product │      │ Apr 2023 │       │ mainstream│      │          │
  │ launch  │      │          │       │          │       │          │
  │ Jun 2022│      │ Mistral  │       │          │       │          │
  │         │      │ founded  │       │          │       │          │
  └─────────┘      └──────────┘       └──────────┘       └──────────┘
    "Whoa!"         "The Race          "Everyone's         "Can't work
                     Begins"            Using It"           Without It"
```

## But LLMs Had a Fundamental Limitation

For all their remarkable capabilities, LLMs had a critical limitation that became increasingly frustrating as people tried to use them for real work:

**LLMs could only read and write text. They couldn't actually *do* anything.**

An LLM could tell you the weather forecast — but it couldn't check the actual current weather. It could write an email for you — but it couldn't send it. It could explain how to book a flight — but it couldn't go to a website and book one. It could describe the contents of a database — but it couldn't query the real database.

```
  🔒 THE SEALED ROOM: THE LLM'S FUNDAMENTAL LIMITATION

  The Outside World                    The LLM's Room
  ┌─────────────────────┐    ╔══════════════════════════╗
  │ 🌤️  Live Weather     │    ║                          ║
  │ 📧 Email Systems    │    ║   🧠 LLM                  ║
  │ 🌐 The Internet     │    ║                          ║
  │ 🗄️  Databases        │    ║  "I KNOW so much...      ║
  │ ✈️  Booking Sites    │    ║   but I can't reach      ║
  │ 📰 Today's News     │    ║   any of it!"            ║
  │ 💰 Stock Prices     │    ║                          ║
  │ 📁 Your Files       │    ║  Knowledge frozen at     ║
  │                     │    ║  training date 🧊        ║
  │  All of this is     │    ║                          ║
  │  UNREACHABLE ✗ ✗ ✗  │    ║  No windows 🪟 ✗         ║
  │                     │    ║  No phone   📱 ✗         ║
  └─────────────────────┘    ║  No internet 🌐 ✗        ║
                             ║                          ║
                             ╚══════════════════════════╝
               ▲                          ▲
               │   🚫 NO CONNECTION 🚫    │
               └──────────────────────────┘
```

An LLM's knowledge was frozen at its training cutoff date. It lived in a sealed room with no windows, no phone, and no internet connection. It could only work with whatever knowledge had been baked into its weights during training, plus whatever information you typed into your conversation.

This limitation would drive the next major innovation: giving LLMs the ability to use **tools**. And that's where our story gets really interesting.

## So Far, Here's the Story...

```
  📖 THE STORY SO FAR (Chapters 1–5)

  Ch.1              Ch.2              Ch.3              Ch.4              Ch.5
  Rules             Data              Transformers      Scale Up          Real World
  ┌─────┐          ┌─────┐          ┌─────┐          ┌─────┐          ┌─────┐
  │IF   │   ──▶    │Learn│   ──▶    │Attn │   ──▶    │BIG  │   ──▶    │Chat │
  │THEN │          │from │          │is   │          │data │          │GPT  │
  │ELSE │          │data │          │All  │          │+GPU │          │boom!│
  └─────┘          └─────┘          └─────┘          └─────┘          └─────┘
  Hand-written      Statistics       Self-attention    Pre-training     Coding, support,
  rules that        + neural nets    lets models       + RLHF makes     writing, medicine
  always break      find patterns    see everything    models smart     ... but stuck in
                                     at once           and helpful      a sealed room 🔒
```

From rule-based failures (Chapter 1) through the discovery of learning from data (Chapter 2), the Transformer revolution (Chapter 3), and the scaling-up of LLMs through pre-training and RLHF (Chapter 4), AI finally reached the public through ChatGPT in late 2022. Within months, LLMs were transforming coding, customer support, writing, education, and medicine. Companies like OpenAI, Anthropic, Google DeepMind, Meta, and Mistral raced to build ever-more-capable models. But these models had a fundamental limitation: they were locked in a text-only world, unable to take actions or access live information. Breaking out of that sealed room — by giving LLMs tools they could actually use — is the breakthrough we'll explore next.

---

[<< Previous: How LLMs Were Born and Trained](04-how-llms-were-born-and-trained.md) | [Next: Tool Calling >>](06-tool-calling.md)
