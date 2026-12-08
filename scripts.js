const toggle = document.querySelector(".theme-toggle");
const toggleIcon = toggle.querySelector("img");
const root = document.documentElement;
const img = document.querySelector(".back-image");
const themeStorageKey = "todo-app-theme";

function updateBackground() {
  const theme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  const device = window.matchMedia("(max-width: 480px)").matches
    ? "mobile"
    : "desktop";
  img.src = `bg-${device}-${theme}.jpg`;
}

function applyTheme(theme, persist = false) {
  const isDark = theme === "dark";
  root.setAttribute("data-theme", isDark ? "dark" : "light");
  toggleIcon.src = isDark ? "icon-sun.svg" : "icon-moon.svg";
  toggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode",
  );
  updateBackground();

  if (persist) {
    try {
      localStorage.setItem(themeStorageKey, isDark ? "dark" : "light");
    } catch {
      // Theme changes still apply for this page view if storage is unavailable.
    }
  }
}

toggle.addEventListener("click", () => {
  const isDark = root.getAttribute("data-theme") === "dark";
  applyTheme(isDark ? "light" : "dark", true);
});
window.addEventListener("resize", updateBackground);

let savedTheme = "light";
try {
  savedTheme =
    localStorage.getItem(themeStorageKey) === "dark" ? "dark" : "light";
} catch {
  savedTheme = "light";
}
applyTheme(savedTheme);

const form = document.querySelector(".create-todo");
const input = document.querySelector(".todo-input");
const list = document.querySelector(".list");
const itemsLeft = document.querySelector(".items-left");
const filterButtons = document.querySelectorAll(".filter-btn");
const clearCompletedButton = document.querySelector(".clear-completed");
const storageKey = "todo-app-items";
let currentFilter = "all";
let todos = loadTodos();
let pendingConfirmation = null;
const deleteDialog = document.querySelector(".delete-dialog");
const deleteDialogTitle = document.querySelector("#delete-dialog-title");
const deleteDialogMessage = document.querySelector(".delete-dialog-message");
const keepTodoButton = document.querySelector(".keep-todo");
const confirmActionButton = document.querySelector(".confirm-action");

function loadTodos() {
  try {
    const savedTodos = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(savedTodos)
      ? savedTodos.filter(
          (todo) =>
            todo &&
            typeof todo.id === "string" &&
            typeof todo.text === "string" &&
            typeof todo.completed === "boolean",
        )
      : [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(storageKey, JSON.stringify(todos));
}

function showConfirmation(title, message, action, confirmLabel) {
  pendingConfirmation = action;
  deleteDialogTitle.textContent = title;
  deleteDialogMessage.textContent = message;
  confirmActionButton.textContent = confirmLabel;
  deleteDialog.showModal();
}

function renderTodos() {
  const visibleTodos = todos.filter((todo) => {
    if (currentFilter === "active") return !todo.completed;
    if (currentFilter === "completed") return todo.completed;
    return true;
  });

  list.replaceChildren();
  visibleTodos.forEach((todo) => {
    const row = document.createElement("div");
    row.className = "todo";

    const checkbox = document.createElement("input");
    checkbox.className = "todo-check";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.dataset.todoId = todo.id;
    checkbox.setAttribute(
      "aria-label",
      `Mark ${todo.text} as ${todo.completed ? "active" : "completed"}`,
    );

    const text = document.createElement("p");
    text.className = "todo-text";
    text.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-todo";
    deleteButton.type = "button";
    deleteButton.dataset.todoId = todo.id;
    deleteButton.setAttribute("aria-label", `Delete ${todo.text}`);

    const deleteIcon = document.createElement("img");
    deleteIcon.src = "icon-cross.svg";
    deleteIcon.alt = "";
    deleteButton.append(deleteIcon);

    row.append(checkbox, text, deleteButton);
    list.append(row);
  });

  const activeCount = todos.filter((todo) => !todo.completed).length;
  itemsLeft.textContent = `${activeCount} ${activeCount === 1 ? "item" : "items"} left`;
  clearCompletedButton.disabled = !todos.some((todo) => todo.completed);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (text === "") return;

  todos.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    completed: false,
  });
  saveTodos();
  renderTodos();
  input.value = "";
});

list.addEventListener("change", (event) => {
  if (!event.target.matches(".todo-check")) return;

  const todo = todos.find((item) => item.id === event.target.dataset.todoId);
  if (!todo) return;

  todo.completed = event.target.checked;
  saveTodos();
  renderTodos();
});

list.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".delete-todo");
  if (!deleteButton) return;

  const todo = todos.find((item) => item.id === deleteButton.dataset.todoId);
  if (!todo) return;

  showConfirmation(
    "Delete this todo?",
    `Delete "${todo.text}"? You can keep it instead.`,
    { type: "delete", id: todo.id },
    "Delete Todo",
  );
});

keepTodoButton.addEventListener("click", () => {
  deleteDialog.close();
});

confirmActionButton.addEventListener("click", () => {
  if (!pendingConfirmation) return;

  if (pendingConfirmation.type === "delete") {
    todos = todos.filter((todo) => todo.id !== pendingConfirmation.id);
  } else if (pendingConfirmation.type === "clear-completed") {
    todos = todos.filter((todo) => !todo.completed);
  }

  pendingConfirmation = null;
  saveTodos();
  renderTodos();
  deleteDialog.close();
});

deleteDialog.addEventListener("close", () => {
  pendingConfirmation = null;
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isSelected = filterButton === button;
      filterButton.classList.toggle("is-selected", isSelected);
      filterButton.setAttribute("aria-pressed", String(isSelected));
    });
    renderTodos();
  });
});

clearCompletedButton.addEventListener("click", () => {
  const completedCount = todos.filter((todo) => todo.completed).length;
  if (completedCount === 0) return;

  showConfirmation(
    "Clear completed todos?",
    `This will remove ${completedCount} completed ${completedCount === 1 ? "todo" : "todos"}. You can keep them instead.`,
    { type: "clear-completed" },
    "Clear Completed",
  );
});

renderTodos();
