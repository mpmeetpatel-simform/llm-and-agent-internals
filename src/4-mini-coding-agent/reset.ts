/**
 * Project files + reset script for coding-test-folder/.
 *
 * Two uses:
 *   import { PROJECT_DIR, PROJECT_FILES } from "./reset.ts"   (used by index.ts)
 *   bun src/4-mini-coding-agent/reset.ts                      (restores buggy state)
 *
 * Bugs (4 total):
 *   app.js:17  → "all.lenght"           (typo — should be "length")
 *   todo.js:25 → "!todo.done"           (wrong prop — should be "!todo.completed")
 *   todo.js:31 → "t.done === true"      (wrong prop — should be "t.completed")
 *   utils.js:2 → "date.toLocalString()" (typo — should be "toLocaleString()")
 */

import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { log } from "../shared/log.ts";

export const PROJECT_DIR = join(import.meta.dir, "coding-test-folder");

export const PROJECT_FILES: Record<string, string> = {
  "package.json": `{
  "name": "todo-app",
  "version": "1.0.0",
  "description": "A simple todo list app",
  "main": "app.js"
}
`,

  "app.js": `const { addTodo, toggleTodo, getCompleted, getAll } = require("./todo");
const { formatDate, capitalize } = require("./utils");

// Add some todos
addTodo("Buy groceries");
addTodo("Walk the dog");
addTodo("Write tests");

// Complete the first todo
toggleTodo(1);

// Show results
const all = getAll();
const completed = getCompleted();

console.log("=== Todo App ===");
console.log("Total: " + all.lenght);
console.log("Completed: " + completed.length);

for (const todo of all) {
  const status = todo.completed ? "done" : "pending";
  const title = capitalize(todo.title);
  console.log("  [" + status + "] " + title);
}

console.log("\\nReport generated: " + formatDate(new Date()));
`,

  "todo.js": `const todos = [];
let nextId = 1;

function addTodo(title) {
  const todo = {
    id: nextId++,
    title,
    completed: false,
  };
  todos.push(todo);
  return todo;
}

function removeTodo(id) {
  const index = todos.findIndex((t) => t.id === id);
  if (index !== -1) {
    todos.splice(index, 1);
  }
  return todos;
}

function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.completed = !todo.done;
  }
  return todo;
}

function getCompleted() {
  return todos.filter((t) => t.done === true);
}

function getAll() {
  return [...todos];
}

module.exports = { addTodo, removeTodo, toggleTodo, getCompleted, getAll };
`,

  "utils.js": `function formatDate(date) {
  return date.toLocalString();
}

function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

module.exports = { formatDate, capitalize };
`,
};

// ── Reset (only runs when executed directly) ─────────────────────

async function reset(): Promise<void> {
  if (!existsSync(PROJECT_DIR)) mkdirSync(PROJECT_DIR, { recursive: true });
  for (const [name, content] of Object.entries(PROJECT_FILES)) {
    await Bun.write(join(PROJECT_DIR, name), content);
  }
  log.success("Reset to original (buggy) state.");
  for (const name of Object.keys(PROJECT_FILES)) {
    log.bullet(name);
  }
  log.hint(`Run: ${log.prompt("bun src/4-mini-coding-agent/index.ts")}`);
}

if (import.meta.main) reset();
