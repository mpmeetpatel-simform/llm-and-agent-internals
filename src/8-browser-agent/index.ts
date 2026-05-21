/**
 * BROWSER AGENT — Playwright + LLM for web automation
 *
 * Demonstrates the browser agent architecture (Chapter 23):
 *   1. Navigate to a URL
 *   2. Extract page content and interactive elements
 *   3. Ask LLM what action to take
 *   4. Execute the action via Playwright
 *   5. Repeat until task is complete
 *
 * Prerequisites:
 *   bun add playwright
 *   bunx playwright install chromium
 *
 * Usage:
 *   bun src/8-browser-agent/index.ts
 *
 * Concepts demonstrated:
 *   - Screenshot-action loop (Chapter 23)
 *   - Browser automation with Playwright
 *   - LLM-driven web interaction
 */

// import { chromium, type Page } from "playwright";
// import { generateText } from "ai";

const BROWSER_AGENT_PROMPT = `You are a browser automation agent. You can interact with web pages.

Available actions:
- navigate(url): Go to a URL
- click(selector): Click an element
- type(selector, text): Type text into an input
- scroll(direction): Scroll up or down
- screenshot(): Take a screenshot
- done(result): Task is complete

Current page content:
{page_content}

Interactive elements:
{elements}

Task: {task}

What action should I take next? Respond with exactly one action.`;

async function runBrowserAgent() {
  console.log("=== Browser Agent ===\n");
  console.log("Architecture: Playwright + LLM in a screenshot-action loop\n");
  console.log("To implement:");
  console.log("  1. Launch Playwright browser");
  console.log("  2. Navigate to starting URL");
  console.log("  3. Extract page content + element list");
  console.log("  4. Send to LLM with task description");
  console.log("  5. Parse LLM response as action");
  console.log("  6. Execute action via Playwright");
  console.log("  7. Repeat until LLM says 'done'");
  console.log("\nSee Chapter 23 for the full implementation guide.");
  console.log("\nPrerequisites:");
  console.log("  bun add playwright");
  console.log("  bunx playwright install chromium");
}

runBrowserAgent();
