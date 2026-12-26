type Status = "todo" | "progress" | "completed";
type Priority = "low" | "medium" | "high";

interface Task {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
  status: Status;
  createdAt: number;
}

const columns: { status: Status; name: string; button: string }[] = [
  { status: "todo", name: "To Do", button: "↺ To Do" },
  { status: "progress", name: "In Progress", button: "▶ Start" },
  { status: "completed", name: "Completed", button: "✓ Complete" },
];

// Get an element by its ID
function get<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const board = get<HTMLElement>("board");
const modal = get<HTMLDialogElement>("modal");
const form = get<HTMLFormElement>("taskForm");
const titleInput = get<HTMLInputElement>("title");
const priorityInput = get<HTMLSelectElement>("priority");
const dateInput = get<HTMLInputElement>("dueDate");
const descInput = get<HTMLTextAreaElement>("description");

let tasks: Task[] = JSON.parse(localStorage.getItem("tasks") ?? "[]");
let editId: number | null = null;

function save(): void {
  localStorage.setItem("tasks", JSON.stringify(tasks));
  render();
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function timeAgo(time: number): string {
  const minutes = Math.floor((Date.now() - time) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

function dueBadge(task: Task): string {
  if (task.status === "completed")
    return `<span class="badge done-badge">✓ Done</span>`;
  if (!task.dueDate) return "";
  const today = new Date().setHours(0, 0, 0, 0);
  const due = new Date(`${task.dueDate}T00:00`).getTime();
  const days = Math.round((due - today) / 86400000);
  if (days < 0) return `<span class="badge overdue">Overdue</span>`;
  if (days <= 2) return `<span class="badge soon">Due soon</span>`;
  return "";
}

function card(task: Task): string {
  const moves = columns
    .filter((c) => c.status !== task.status)
    .map(
      (c) =>
        `<button data-id="${task.id}" data-action="${c.status}">${c.button}</button>`,
    )
    .join("");

  return `
    <article class="card ${task.status === "completed" ? "completed" : ""}">
      <div class="top">
        <span class="count">#${String(task.id).padStart(3, "0")}</span>
        <span>
          <button data-id="${task.id}" data-action="edit" aria-label="Edit">✏️</button>
          <button data-id="${task.id}" data-action="delete" aria-label="Delete">🗑️</button>
        </span>
      </div>
      <h3>${escapeHtml(task.title)}</h3>
      <p>${escapeHtml(task.description)}</p>
      <div><span class="badge ${task.priority}">${task.priority}</span>${dueBadge(task)}</div>
      <p>${task.dueDate ? `📅 ${task.dueDate} &nbsp; ` : ""}🕒 ${timeAgo(task.createdAt)}</p>
      <div class="actions">${moves}</div>
    </article>`;
}

// Read
function render(): void {
  board.innerHTML = columns
    .map(({ status, name }) => {
      const list = tasks.filter((t) => t.status === status);
      const content = list.length
        ? list.map(card).join("")
        : `<p class="empty">📂<br>No tasks yet<br>Click + to add one</p>`;
      return `
        <section class="column">
          <h2>${name}</h2>
          <span class="count">${list.length} ${list.length === 1 ? "task" : "tasks"}</span>
          ${content}
        </section>`;
    })
    .join("");
}

function openModal(task?: Task): void {
  form.reset();
  editId = task?.id ?? null;
  if (task) {
    titleInput.value = task.title;
    priorityInput.value = task.priority;
    dateInput.value = task.dueDate;
    descInput.value = task.description;
  }
  get("modalTitle").textContent = task ? "Edit Task" : "Create New Task";
  get("saveBtn").textContent = task ? "Save Changes" : "+ Add Task";
  get("counter").textContent = `${descInput.value.length}/500`;
  get("error").textContent = "";
  modal.showModal();
}

// Create + Update
form.addEventListener("submit", (e: SubmitEvent) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    get("error").textContent = "Task title is required";
    return;
  }

  const data = {
    title,
    description: descInput.value.trim(),
    priority: priorityInput.value as Priority,
    dueDate: dateInput.value,
  };

  if (editId === null) {
    const id = Math.max(0, ...tasks.map((t) => t.id)) + 1;
    tasks.push({ ...data, id, status: "todo", createdAt: Date.now() });
  } else {
    tasks = tasks.map((t) => (t.id === editId ? { ...t, ...data } : t));
  }

  modal.close();
  save();
});

// Edit
board.addEventListener("click", (e: MouseEvent) => {
  const button = (e.target as HTMLElement).closest("button");
  if (!button) return;

  const task = tasks.find((t) => t.id === Number(button.dataset.id));
  if (!task) return;

  const action = button.dataset.action;
  if (action === "edit") {
    openModal(task);
    return;
  }

  if (action === "delete") {
    if (!confirm("Delete this task?")) return;
    tasks = tasks.filter((t) => t.id !== task.id); // Delete
  } else {
    task.status = action as Status;
  }
  save();
});

get("addBtn").addEventListener("click", () => openModal());
get("cancelBtn").addEventListener("click", () => modal.close());
descInput.addEventListener("input", () => {
  get("counter").textContent = `${descInput.value.length}/500`;
});

render();
