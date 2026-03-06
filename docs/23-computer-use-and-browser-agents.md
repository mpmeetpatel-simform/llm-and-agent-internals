# Chapter 23: Computer Use, Browser Agents, and the Multimodal Frontier

[<< Previous: How Models Are Trained for Agents](22-how-models-are-trained-for-agents.md) | [Next: The Agent Builder's Playbook >>](24-the-agent-builders-playbook.md)

---

## Beyond Text: Agents That Can See and Click

Every agent we've built so far operates through text: reading files as strings, editing text, parsing command output. But many tasks require *visual* interaction: clicking buttons, filling forms, navigating web pages, reading screenshots. This chapter covers agents that bridge the gap between text and pixels.

## The Screenshot-Action Loop

The fundamental architecture of visual agents is a loop that alternates between seeing (screenshot) and doing (action):

```
  The Screenshot-Action Loop
  ══════════════════════════

  ┌──────────────────────────────────────────────────┐
  │  1. SCREENSHOT: Capture the current screen state  │
  │                                                   │
  │  2. ANALYZE: Send screenshot to vision-language   │
  │     model — "What do you see? What should we do?" │
  │                                                   │
  │  3. ACTION: Execute the model's decision          │
  │     (click, type, scroll, wait)                   │
  │                                                   │
  │  4. SCREENSHOT: Capture the new state             │
  │                                                   │
  │  5. REPEAT until task is complete                 │
  └──────────────────────────────────────────────────┘

  Concrete example — filling a web form:

  Screenshot 1: Login page with empty fields
       │
       ▼
  Model: "I see a login form. I'll type the
          username in the first field."
       │
       ▼
  Action: click(username_field), type("admin@example.com")
       │
       ▼
  Screenshot 2: Login page with username filled
       │
       ▼
  Model: "Username is filled. Now I'll enter
          the password."
       │
       ▼
  Action: click(password_field), type("secure123")
       │
       ▼
  Screenshot 3: Login page with both fields filled
       │
       ▼
  Model: "Both fields filled. I'll click Login."
       │
       ▼
  Action: click(login_button)
       │
       ▼
  Screenshot 4: Dashboard page
       │
       ▼
  Model: "Successfully logged in. I can see the dashboard."
```

## Claude Computer Use

Anthropic's Claude Computer Use (launched October 2024) was the first major commercial implementation of the screenshot-action loop [High confidence — based on Anthropic's public documentation and API].

```
  Claude Computer Use Architecture
  ═════════════════════════════════

  ┌──────────────────────────────────────────────────┐
  │  YOUR APPLICATION (host)                          │
  │                                                   │
  │  Captures screenshots from the OS                 │
  │  Sends them to Claude as image inputs             │
  │  Receives action commands from Claude             │
  │  Executes actions on the OS                       │
  └───────────────────┬──────────────────────────────┘
                      │
                      ▼
  ┌──────────────────────────────────────────────────┐
  │  CLAUDE (vision-language model)                    │
  │                                                   │
  │  Tools provided:                                  │
  │  • computer: move mouse, click, type, screenshot │
  │  • text_editor: open, view, edit files            │
  │  • bash: run shell commands                       │
  │                                                   │
  │  For each turn:                                   │
  │  1. Receives screenshot (image tokens)            │
  │  2. Reasons about what it sees                    │
  │  3. Returns an action (click at x,y / type text)  │
  └──────────────────────────────────────────────────┘

  Key design choices:
  • COORDINATE-BASED: model outputs x,y pixel coords
  • SCREENSHOT-DRIVEN: model sees actual pixels,
    not DOM or accessibility tree
  • TOOL-MEDIATED: actions go through defined tools,
    not raw OS events
```

**Capabilities**: Claude Computer Use can navigate web browsers, use desktop applications, fill forms, and interact with GUIs. It treats the screen as a visual workspace and produces mouse/keyboard actions based on what it sees.

**Limitations**: It's slow (each screenshot-analyze-act cycle takes 3-10 seconds), expensive (image tokens are costly), and error-prone (mis-clicking, missing elements, handling dynamic content). It's best suited for tasks that are too complex to automate with traditional scripting but don't require human-level speed.

## Browser Agents: Playwright + LLM

For web-specific tasks, a more practical approach combines **Playwright** (or Puppeteer) with an LLM. Instead of using raw pixel coordinates, the agent accesses the browser's DOM structure and uses selectors to interact with elements.

```
  Browser Agent Architecture
  ══════════════════════════

  ┌──────────────────────────────────────────────────┐
  │  LLM (decision maker)                             │
  │  • Receives: page text, element list, screenshot │
  │  • Decides: which element to interact with        │
  │  • Outputs: action + selector                     │
  └───────────────────┬──────────────────────────────┘
                      │
                      ▼
  ┌──────────────────────────────────────────────────┐
  │  PLAYWRIGHT (browser automation)                   │
  │  • Navigates URLs                                 │
  │  • Clicks elements by selector                    │
  │  • Types text into inputs                         │
  │  • Takes screenshots                              │
  │  • Extracts page content and element lists        │
  └──────────────────────────────────────────────────┘

  Advantages over raw screenshot approach:
  ┌──────────────────────────────────────────────────┐
  │  ✅ Precise: click by selector, not by pixel     │
  │  ✅ Faster: DOM access is instant (no screenshot) │
  │  ✅ Cheaper: text is cheaper than image tokens    │
  │  ✅ Reliable: selectors are deterministic         │
  │  ❌ Web-only: can't interact with desktop apps   │
  │  ❌ Some sites resist automation                  │
  └──────────────────────────────────────────────────┘
```

**Practical implementation**:
```
  Browser Agent Tool Set
  ═══════════════════════

  navigate(url)
    → Loads a URL in the browser

  get_page_content()
    → Returns visible text and interactive elements
    → "[button] Login  [input] Email  [input] Password"

  click(selector)
    → Clicks an element identified by CSS selector or ref

  type(selector, text)
    → Types text into an input field

  screenshot()
    → Captures current page as image (for visual tasks)

  scroll(direction, amount)
    → Scrolls the page

  wait(ms)
    → Waits for dynamic content to load
```

## The Set-of-Mark Approach: Visual Grounding

A key challenge for visual agents: the model sees a screenshot but needs to specify *which* element to interact with. The **Set-of-Mark** approach (2023) solves this by overlaying numbered labels on interactive elements in the screenshot.

```
  Set-of-Mark — Labeled Screenshots
  ═══════════════════════════════════

  BEFORE (raw screenshot):
  ┌──────────────────────────────────────────────────┐
  │  [Screenshot of a web page]                       │
  │  Model: "I need to click the login button."       │
  │  Problem: WHERE is the login button in pixels?    │
  └──────────────────────────────────────────────────┘

  AFTER (Set-of-Mark annotated):
  ┌──────────────────────────────────────────────────┐
  │  [Screenshot with numbered labels on elements]    │
  │                                                   │
  │  [1] Logo    [2] Search bar    [3] Menu           │
  │  [4] "Welcome back"                               │
  │  [5] Email input                                  │
  │  [6] Password input                               │
  │  [7] "Login" button                               │
  │  [8] "Forgot password?" link                      │
  │                                                   │
  │  Model: "Click element [7]"                       │
  │  Much easier than specifying pixel coordinates!   │
  └──────────────────────────────────────────────────┘
```

**Why this works**: By reducing "where to click" from a pixel-coordinate problem to a multiple-choice problem (pick a number), Set-of-Mark dramatically improves accuracy. The model doesn't need pixel-level visual precision — it just needs to identify the right element from a labeled list.

*Reference: Yang et al., "Set-of-Mark Prompting Unleashes Extraordinary Visual Grounding in GPT-4V" (2023).*

## The Reliability Problem

Visual agents are significantly less reliable than text-based agents [High confidence — consistent across published benchmarks and production reports]:

```
  Reliability Comparison
  ═══════════════════════

  TEXT AGENT (file editing):
  ┌──────────────────────────────────────────────────┐
  │  Edit accuracy: ~95%+                             │
  │  Action execution: deterministic (exact paths)    │
  │  Speed: ~1-2 seconds per action                   │
  │  Cost: ~$0.01-0.05 per action                     │
  └──────────────────────────────────────────────────┘

  VISUAL AGENT (browser/GUI):
  ┌──────────────────────────────────────────────────┐
  │  Click accuracy: ~70-85%                          │
  │  Action execution: probabilistic (may mis-click)  │
  │  Speed: ~3-10 seconds per action                  │
  │  Cost: ~$0.05-0.20 per action (image tokens)      │
  │                                                   │
  │  Failure modes:                                   │
  │  • Clicking the wrong element                     │
  │  • Missing dynamically loaded content             │
  │  • Confusion from overlapping elements            │
  │  • Inability to scroll to off-screen elements     │
  │  • Pop-ups and modals breaking the flow           │
  └──────────────────────────────────────────────────┘

  The compound reliability problem hits harder:
  10 steps at 95% accuracy = 60% overall success
  10 steps at 80% accuracy = 11% overall success
```

This reliability gap is why browser agents are best suited for short, well-defined tasks (3-5 actions) rather than complex multi-page workflows.

## Where This Is Heading

```
  The Trajectory of Visual Agents (2024-2027)
  ════════════════════════════════════════════

  2024: Screenshot + pixel coordinates
        (Claude Computer Use, basic browser agents)
        Accuracy: ~70-80% per action

  2025: DOM-aware + Set-of-Mark + multimodal
        (Playwright+LLM hybrid, labeled screenshots)
        Accuracy: ~85-90% per action

  2026-27 (hypothesis): OS-level agent APIs
        • Operating systems provide structured
          accessibility APIs for agents
        • Mobile agents (iOS/Android automation)
        • Application-specific agent interfaces
        • Agents that can use ANY desktop application

  The endgame: agents interact with software
  the same way humans do — through the GUI —
  but with structured accessibility support
  that makes it reliable enough for production.
```

**Note**: The 2026-27 projections are *hypotheses* based on current trajectories, not verified facts. The specific timelines and accuracy numbers may differ significantly from reality.

## Building a Simple Browser Agent

The `src/8-browser-agent/` directory contains a working example of a Playwright + LLM browser agent. The core architecture:

```
  Minimal Browser Agent Loop
  ═══════════════════════════

  1. Navigate to starting URL
  2. Extract page content (text + element list)
  3. Send to LLM: "Here's the page. Task: {task}.
     What action should I take next?"
  4. LLM responds: "click element [5]" or
     "type 'hello' in element [3]"
  5. Execute action via Playwright
  6. Wait for page to settle
  7. Go to step 2

  Exit: LLM responds with "DONE: {result}"
```

## Exercises

1. **Build a browser agent**: Using Playwright and your LLM of choice, build an agent that can navigate to a URL, fill out a form, and submit it. Start with a simple static HTML form you control.

2. **Add Set-of-Mark**: Modify your browser agent to annotate screenshots with numbered labels on interactive elements. Compare accuracy with and without labels.

3. **Measure reliability**: Run your browser agent on the same task 10 times. What's the success rate? Where does it fail?

---

[<< Previous: How Models Are Trained for Agents](22-how-models-are-trained-for-agents.md) | [Next: The Agent Builder's Playbook >>](24-the-agent-builders-playbook.md)
