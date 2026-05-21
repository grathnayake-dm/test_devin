const storageKey = "day-to-day-tasks";

const taskForm = document.querySelector("#taskForm");
const taskList = document.querySelector("#taskList");
const taskTemplate = document.querySelector("#taskTemplate");
const emptyState = document.querySelector("#emptyState");
const searchInput = document.querySelector("#taskSearch");
const filterButtons = document.querySelectorAll(".filter-button");
const totalTasks = document.querySelector("#totalTasks");
const openTasks = document.querySelector("#openTasks");
const doneTasks = document.querySelector("#doneTasks");

let tasks = loadTasks();
let activeFilter = "all";
let editingTaskId = null;

render();

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(taskForm);
  const title = formData.get("title").trim();

  if (!title) {
    return;
  }

  const taskData = {
    title,
    dueDate: formData.get("date"),
    priority: formData.get("priority"),
    notes: formData.get("notes").trim(),
  };

  if (editingTaskId) {
    tasks = tasks.map((task) =>
      task.id === editingTaskId ? { ...task, ...taskData } : task,
    );
    editingTaskId = null;
    taskForm.querySelector(".primary-button").textContent = "Add task";
  } else {
    tasks.unshift({
      id: crypto.randomUUID(),
      completed: false,
      createdAt: new Date().toISOString(),
      ...taskData,
    });
  }

  taskForm.reset();
  document.querySelector("#taskPriority").value = "Medium";
  saveTasks();
  render();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    render();
  });
});

searchInput.addEventListener("input", render);

function loadTasks() {
  const savedTasks = localStorage.getItem(storageKey);

  if (!savedTasks) {
    return [];
  }

  try {
    return JSON.parse(savedTasks);
  } catch {
    localStorage.removeItem(storageKey);
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(storageKey, JSON.stringify(tasks));
}

function render() {
  taskList.innerHTML = "";

  const visibleTasks = getVisibleTasks();
  emptyState.classList.toggle("hidden", visibleTasks.length > 0);

  visibleTasks.forEach((task) => {
    const taskItem = taskTemplate.content.firstElementChild.cloneNode(true);
    const checkbox = taskItem.querySelector("input");
    const title = taskItem.querySelector("h2");
    const priority = taskItem.querySelector(".priority");
    const notes = taskItem.querySelector(".notes");
    const dueDate = taskItem.querySelector(".due-date");
    const createdDate = taskItem.querySelector(".created-date");
    const editButton = taskItem.querySelector(".edit-button");
    const deleteButton = taskItem.querySelector(".delete-button");

    taskItem.classList.toggle("completed", task.completed);
    checkbox.checked = task.completed;
    title.textContent = task.title;
    priority.textContent = task.priority;
    priority.className = `priority ${task.priority.toLowerCase()}`;
    notes.textContent = task.notes || "No notes added.";
    dueDate.textContent = task.dueDate
      ? `Due ${formatDate(task.dueDate)}`
      : "No due date";
    dueDate.classList.toggle("overdue", isOverdue(task));
    createdDate.textContent = `Created ${formatDate(task.createdAt)}`;

    checkbox.addEventListener("change", () => toggleTask(task.id));
    editButton.addEventListener("click", () => editTask(task));
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    taskList.append(taskItem);
  });

  totalTasks.textContent = tasks.length;
  openTasks.textContent = tasks.filter((task) => !task.completed).length;
  doneTasks.textContent = tasks.filter((task) => task.completed).length;
}

function getVisibleTasks() {
  const query = searchInput.value.trim().toLowerCase();

  return tasks.filter((task) => {
    const matchesFilter =
      activeFilter === "all" ||
      (activeFilter === "open" && !task.completed) ||
      (activeFilter === "done" && task.completed);
    const matchesSearch = [task.title, task.notes, task.priority]
      .join(" ")
      .toLowerCase()
      .includes(query);

    return matchesFilter && matchesSearch;
  });
}

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task,
  );
  saveTasks();
  render();
}

function editTask(task) {
  editingTaskId = task.id;
  taskForm.elements.title.value = task.title;
  taskForm.elements.date.value = task.dueDate;
  taskForm.elements.priority.value = task.priority;
  taskForm.elements.notes.value = task.notes;
  taskForm.querySelector(".primary-button").textContent = "Save changes";
  taskForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);

  if (editingTaskId === id) {
    editingTaskId = null;
    taskForm.reset();
    taskForm.querySelector(".primary-button").textContent = "Add task";
  }

  saveTasks();
  render();
}

function formatDate(dateValue) {
  const date = parseDate(dateValue);

  if (!date) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function parseDate(dateValue) {
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);

  if (isoDate) {
    return new Date(Number(isoDate[1]), Number(isoDate[2]) - 1, Number(isoDate[3]));
  }

  const date = new Date(dateValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) {
    return false;
  }

  const dueDate = parseDate(task.dueDate);

  if (!dueDate) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return dueDate < today;
}
