const todos = [];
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
