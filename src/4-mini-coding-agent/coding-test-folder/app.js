const { addTodo, toggleTodo, getCompleted, getAll } = require("./todo");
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

console.log("\nReport generated: " + formatDate(new Date()));
