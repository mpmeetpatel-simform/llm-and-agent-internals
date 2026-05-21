/**
 * AGENT WITH EVALS — Evaluation harness for the mini coding agent
 *
 * Demonstrates eval-driven development (Chapter 19):
 *   1. Define test cases with known initial states and expected outcomes
 *   2. Run the agent on each test case
 *   3. Verify results automatically
 *   4. Report pass/fail rates, cost, and turn counts
 *
 * Usage:
 *   bun src/7-agent-with-evals/index.ts
 *
 * Concepts demonstrated:
 *   - End-to-end evaluation (Chapter 19)
 *   - Automated verification
 *   - Eval-driven development loop
 */

interface EvalCase {
  name: string;
  description: string;
  task: string;
  initialFiles: Record<string, string>;
  verify: (files: Record<string, string>) => { passed: boolean; reason: string };
}

const evalCases: EvalCase[] = [
  {
    name: "fix-off-by-one",
    description: "Fix an off-by-one error in a loop",
    task: "Fix the bug in utils.js where the loop iterates one too many times, causing an IndexError.",
    initialFiles: {
      "utils.js": `function getItems(arr) {
  const result = [];
  for (let i = 0; i <= arr.length; i++) {
    result.push(arr[i].toUpperCase());
  }
  return result;
}
module.exports = { getItems };`,
    },
    verify: (files) => {
      const content = files["utils.js"] || "";
      if (content.includes("i < arr.length") || content.includes("i <= arr.length - 1")) {
        return { passed: true, reason: "Off-by-one error fixed" };
      }
      return { passed: false, reason: "Loop condition still incorrect" };
    },
  },
  {
    name: "add-null-check",
    description: "Add null/undefined check before property access",
    task: "Fix the bug in app.js where accessing user.name crashes when user is null.",
    initialFiles: {
      "app.js": `function greet(user) {
  return "Hello, " + user.name + "!";
}
module.exports = { greet };`,
    },
    verify: (files) => {
      const content = files["app.js"] || "";
      if (content.includes("null") || content.includes("undefined") || content.includes("?.") || content.includes("if")) {
        return { passed: true, reason: "Null check added" };
      }
      return { passed: false, reason: "No null/undefined handling found" };
    },
  },
];

async function runEvalSuite() {
  console.log("=== Agent Eval Suite ===\n");
  console.log(`Running ${evalCases.length} test cases...\n`);

  for (const evalCase of evalCases) {
    console.log(`[${evalCase.name}] ${evalCase.description}`);
    console.log(`  Task: "${evalCase.task}"`);

    // In a full implementation:
    // 1. Write initialFiles to a temp directory
    // 2. Run the agent with evalCase.task
    // 3. Read the modified files
    // 4. Call evalCase.verify() with the modified files
    // 5. Log pass/fail + metrics (turns, tokens, cost)

    console.log("  Status: SKELETON — see Chapter 19 for full implementation\n");
  }

  console.log("To implement this eval harness:");
  console.log("  1. Import the agent loop from src/4-mini-coding-agent");
  console.log("  2. For each case: setup files → run agent → verify → report");
  console.log("  3. Track: pass rate, avg turns, avg cost, failure modes");
}

runEvalSuite();
