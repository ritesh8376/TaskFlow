const storageKeys = {
  users: "taskflow.users",
  session: "taskflow.session",
  theme: "taskflow.theme",
};

const statusLabels = {
  todo: "To do",
  "in-progress": "In progress",
  done: "Done",
};

const priorityLabels = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const priorityRank = {
  high: 3,
  medium: 2,
  low: 1,
};

const state = {
  mode: "login",
  currentUser: null,
  tasks: [],
  activeView: "dashboard",
};

const $ = (selector) => document.querySelector(selector);

const elements = {
  authPanel: $("#authPanel"),
  workspace: $("#workspace"),
  loginTab: $("#loginTab"),
  registerTab: $("#registerTab"),
  authTitle: $("#authTitle"),
  authForm: $("#authForm"),
  nameInput: $("#nameInput"),
  emailInput: $("#emailInput"),
  passwordInput: $("#passwordInput"),
  authSubmit: $("#authSubmit"),
  demoLoginButton: $("#demoLoginButton"),
  authMessage: $("#authMessage"),
  logoutButton: $("#logoutButton"),
  themeToggle: $("#themeToggle"),
  navItems: document.querySelectorAll(".nav-item"),
  workspaceTitle: $("#workspaceTitle"),
  dashboardView: $("#dashboardView"),
  tasksView: $("#tasksView"),
  profileView: $("#profileView"),
  taskForm: $("#taskForm"),
  taskIdInput: $("#taskIdInput"),
  taskTitleInput: $("#taskTitleInput"),
  taskDescriptionInput: $("#taskDescriptionInput"),
  taskStatusInput: $("#taskStatusInput"),
  taskPriorityInput: $("#taskPriorityInput"),
  taskDueInput: $("#taskDueInput"),
  taskSubmit: $("#taskSubmit"),
  cancelEditButton: $("#cancelEditButton"),
  taskList: $("#taskList"),
  focusList: $("#focusList"),
  emptyState: $("#emptyState"),
  searchInput: $("#searchInput"),
  statusFilter: $("#statusFilter"),
  priorityFilter: $("#priorityFilter"),
  sortSelect: $("#sortSelect"),
  totalTasks: $("#totalTasks"),
  openTasks: $("#openTasks"),
  completedTasks: $("#completedTasks"),
  highPriorityTasks: $("#highPriorityTasks"),
  sidebarOpenCount: $("#sidebarOpenCount"),
  dueSoonCount: $("#dueSoonCount"),
  profileAvatar: $("#profileAvatar"),
  profileName: $("#profileName"),
  profileEmail: $("#profileEmail"),
};

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getUsers() {
  return readJson(storageKeys.users, []);
}

function saveUsers(users) {
  writeJson(storageKeys.users, users);
}

function getTaskKey(userId) {
  return `taskflow.tasks.${userId}`;
}

function saveTasks() {
  if (!state.currentUser) return;
  writeJson(getTaskKey(state.currentUser.id), state.tasks);
}

function showMessage(message, isError = true) {
  elements.authMessage.textContent = message;
  elements.authMessage.style.color = isError ? "var(--danger)" : "var(--success)";
}

function setAuthMode(mode) {
  state.mode = mode;
  const isRegistering = mode === "register";
  elements.loginTab.classList.toggle("active", !isRegistering);
  elements.registerTab.classList.toggle("active", isRegistering);
  elements.authTitle.textContent = isRegistering ? "Create your account" : "Welcome back";
  elements.authSubmit.textContent = isRegistering ? "Create account" : "Sign in";
  elements.nameInput.closest(".field").classList.toggle("hidden", !isRegistering);
  elements.nameInput.required = isRegistering;
  elements.passwordInput.autocomplete = isRegistering ? "new-password" : "current-password";
  showMessage("");
}

function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

function createSeedTasks() {
  const now = Date.now();
  const tomorrow = new Date(now + 86400000).toISOString().slice(0, 10);
  const later = new Date(now + 86400000 * 4).toISOString().slice(0, 10);

  return [
    {
      id: createId(),
      title: "Set up project milestones",
      description: "Define the first delivery checkpoints and owners.",
      status: "in-progress",
      priority: "high",
      due: tomorrow,
      createdAt: now - 4000,
      updatedAt: now - 2000,
    },
    {
      id: createId(),
      title: "Review task labels",
      description: "Keep status and priority labels easy to scan.",
      status: "todo",
      priority: "medium",
      due: later,
      createdAt: now - 3000,
      updatedAt: now - 3000,
    },
  ];
}

function ensureDemoUser() {
  const users = getUsers();
  const demoEmail = "demo@taskflow.local";
  let demoUser = users.find((user) => user.email === demoEmail);

  if (!demoUser) {
    demoUser = {
      id: "demo-user",
      name: "Demo Manager",
      email: demoEmail,
      password: "demo123",
      role: "manager",
      createdAt: Date.now(),
    };
    users.push(demoUser);
    saveUsers(users);
  }

  const taskKey = getTaskKey(demoUser.id);
  if (readJson(taskKey, []).length === 0) {
    writeJson(taskKey, createSeedTasks());
  }

  return demoUser;
}

function handleAuth(event) {
  event.preventDefault();
  const users = getUsers();
  const email = normalizeEmail(elements.emailInput.value);
  const password = elements.passwordInput.value;

  if (state.mode === "register") {
    const name = elements.nameInput.value.trim();
    if (users.some((user) => user.email === email)) {
      showMessage("An account already exists for this email.");
      return;
    }

    const user = {
      id: createId(),
      name,
      email,
      password,
      role: "member",
      createdAt: Date.now(),
    };
    users.push(user);
    saveUsers(users);
    writeJson(getTaskKey(user.id), createSeedTasks());
    startSession(user);
    return;
  }

  const user = users.find((item) => item.email === email && item.password === password);
  if (!user) {
    showMessage("Email or password is incorrect.");
    return;
  }
  startSession(user);
}

function handleDemoLogin() {
  startSession(ensureDemoUser());
}

function startSession(user) {
  const publicUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
  writeJson(storageKeys.session, publicUser);
  state.currentUser = publicUser;
  state.tasks = readJson(getTaskKey(publicUser.id), []);
  elements.authForm.reset();
  showWorkspace();
}

function showWorkspace() {
  elements.authPanel.classList.add("hidden");
  elements.workspace.classList.remove("hidden");
  renderProfile();
  renderAll();
}

function showAuth() {
  state.currentUser = null;
  state.tasks = [];
  localStorage.removeItem(storageKeys.session);
  elements.authPanel.classList.remove("hidden");
  elements.workspace.classList.add("hidden");
  setAuthMode("login");
}

function setActiveView(view) {
  state.activeView = view;
  const title = view.charAt(0).toUpperCase() + view.slice(1);
  elements.workspaceTitle.textContent = title;
  elements.navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  elements.dashboardView.classList.toggle("hidden", view !== "dashboard");
  elements.tasksView.classList.toggle("hidden", view !== "tasks");
  elements.profileView.classList.toggle("hidden", view !== "profile");
}

function resetTaskForm() {
  elements.taskForm.reset();
  elements.taskIdInput.value = "";
  elements.taskSubmit.textContent = "Add task";
  elements.cancelEditButton.classList.add("hidden");
}

function handleTaskSubmit(event) {
  event.preventDefault();
  const taskId = elements.taskIdInput.value;
  const payload = {
    title: elements.taskTitleInput.value.trim(),
    description: elements.taskDescriptionInput.value.trim(),
    status: elements.taskStatusInput.value,
    priority: elements.taskPriorityInput.value,
    due: elements.taskDueInput.value,
    updatedAt: Date.now(),
  };

  if (taskId) {
    state.tasks = state.tasks.map((task) => (task.id === taskId ? { ...task, ...payload } : task));
  } else {
    state.tasks.unshift({
      id: createId(),
      ...payload,
      createdAt: Date.now(),
    });
  }

  saveTasks();
  resetTaskForm();
  renderAll();
}

function updateTaskStatus(taskId, status) {
  state.tasks = state.tasks.map((task) =>
    task.id === taskId ? { ...task, status, updatedAt: Date.now() } : task,
  );
  saveTasks();
  renderAll();
}

function editTask(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) return;

  elements.taskIdInput.value = task.id;
  elements.taskTitleInput.value = task.title;
  elements.taskDescriptionInput.value = task.description;
  elements.taskStatusInput.value = task.status;
  elements.taskPriorityInput.value = task.priority;
  elements.taskDueInput.value = task.due;
  elements.taskSubmit.textContent = "Update task";
  elements.cancelEditButton.classList.remove("hidden");
  setActiveView("dashboard");
  elements.taskTitleInput.focus();
}

function deleteTask(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) return;

  const confirmed = window.confirm(`Delete "${task.title}"? This cannot be undone.`);
  if (!confirmed) return;

  state.tasks = state.tasks.filter((item) => item.id !== taskId);
  saveTasks();
  renderAll();
}

function getFilteredTasks() {
  const query = elements.searchInput.value.trim().toLowerCase();
  const status = elements.statusFilter.value;
  const priority = elements.priorityFilter.value;
  const sort = elements.sortSelect.value;

  const filtered = state.tasks.filter((task) => {
    const matchesQuery = [task.title, task.description].some((value) => value.toLowerCase().includes(query));
    const matchesStatus = status === "all" || task.status === status;
    const matchesPriority = priority === "all" || task.priority === priority;
    return matchesQuery && matchesStatus && matchesPriority;
  });

  return filtered.sort((a, b) => {
    if (sort === "due") {
      return (a.due || "9999-12-31").localeCompare(b.due || "9999-12-31");
    }
    if (sort === "priority") {
      return priorityRank[b.priority] - priorityRank[a.priority];
    }
    return b.createdAt - a.createdAt;
  });
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDueDate(value) {
  if (!value) return "No due date";
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function taskTemplate(task, compact = false) {
  const doneButton = task.status === "done" ? "Reopen" : "Complete";
  const nextStatus = task.status === "done" ? "todo" : "done";
  const description = task.description
    ? `<p>${escapeHtml(task.description)}</p>`
    : compact
      ? ""
      : "<p>No description added.</p>";

  return `
    <article class="task-card ${task.status === "done" ? "done" : ""}">
      <div class="task-head">
        <h3>${escapeHtml(task.title)}</h3>
        <span class="priority-badge priority-${task.priority}">${priorityLabels[task.priority]}</span>
      </div>
      ${description}
      <div class="task-meta">
        <span class="status-badge status-${task.status}">${statusLabels[task.status]}</span>
        <span>Due ${formatDueDate(task.due)}</span>
      </div>
      ${
        compact
          ? ""
          : `<div class="task-actions">
              <button type="button" data-action="toggle" data-id="${task.id}" data-status="${nextStatus}">${doneButton}</button>
              <button type="button" data-action="edit" data-id="${task.id}">Edit</button>
              <button class="delete-button" type="button" data-action="delete" data-id="${task.id}">Delete</button>
            </div>`
      }
    </article>
  `;
}

function renderStats() {
  const total = state.tasks.length;
  const complete = state.tasks.filter((task) => task.status === "done").length;
  const open = total - complete;
  const high = state.tasks.filter((task) => task.priority === "high" && task.status !== "done").length;

  elements.totalTasks.textContent = total;
  elements.openTasks.textContent = open;
  elements.completedTasks.textContent = complete;
  elements.highPriorityTasks.textContent = high;
  elements.sidebarOpenCount.textContent = `${open} open ${open === 1 ? "task" : "tasks"}`;
}

function renderFocusList() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const limit = new Date(today);
  limit.setDate(limit.getDate() + 7);

  const focusTasks = state.tasks
    .filter((task) => task.status !== "done")
    .sort((a, b) => {
      const dueCompare = (a.due || "9999-12-31").localeCompare(b.due || "9999-12-31");
      return dueCompare || priorityRank[b.priority] - priorityRank[a.priority];
    })
    .slice(0, 4);

  const dueSoon = state.tasks.filter((task) => {
    if (!task.due || task.status === "done") return false;
    const dueDate = new Date(`${task.due}T00:00:00`);
    return dueDate >= today && dueDate <= limit;
  }).length;

  elements.dueSoonCount.textContent = `${dueSoon} due soon`;
  elements.focusList.innerHTML = focusTasks.length
    ? focusTasks.map((task) => taskTemplate(task, true)).join("")
    : '<div class="empty-state"><strong>No open priority tasks</strong><p>Your queue is clear.</p></div>';
}

function renderTasks() {
  const tasks = getFilteredTasks();
  elements.taskList.innerHTML = tasks.map((task) => taskTemplate(task)).join("");
  elements.emptyState.classList.toggle("hidden", tasks.length > 0);
}

function renderProfile() {
  if (!state.currentUser) return;
  const initial = state.currentUser.name?.charAt(0) || state.currentUser.email.charAt(0);
  elements.profileAvatar.textContent = initial.toUpperCase();
  elements.profileName.textContent = state.currentUser.name || "TaskFlow user";
  elements.profileEmail.textContent = `${state.currentUser.email} / ${state.currentUser.role} / private workspace`;
}

function renderAll() {
  renderStats();
  renderFocusList();
  renderTasks();
  renderProfile();
}

function applyTheme(theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem(storageKeys.theme, theme);
}

function bindEvents() {
  elements.loginTab.addEventListener("click", () => setAuthMode("login"));
  elements.registerTab.addEventListener("click", () => setAuthMode("register"));
  elements.authForm.addEventListener("submit", handleAuth);
  elements.demoLoginButton.addEventListener("click", handleDemoLogin);
  elements.logoutButton.addEventListener("click", showAuth);
  elements.taskForm.addEventListener("submit", handleTaskSubmit);
  elements.cancelEditButton.addEventListener("click", resetTaskForm);
  elements.searchInput.addEventListener("input", renderTasks);
  elements.statusFilter.addEventListener("change", renderTasks);
  elements.priorityFilter.addEventListener("change", renderTasks);
  elements.sortSelect.addEventListener("change", renderTasks);

  elements.themeToggle.addEventListener("click", () => {
    const nextTheme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    applyTheme(nextTheme);
  });

  elements.navItems.forEach((item) => {
    item.addEventListener("click", () => setActiveView(item.dataset.view));
  });

  elements.taskList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const taskId = button.dataset.id;

    if (button.dataset.action === "toggle") updateTaskStatus(taskId, button.dataset.status);
    if (button.dataset.action === "edit") editTask(taskId);
    if (button.dataset.action === "delete") deleteTask(taskId);
  });
}

function boot() {
  bindEvents();
  setAuthMode("login");
  applyTheme(localStorage.getItem(storageKeys.theme) || "light");
  const session = readJson(storageKeys.session, null);
  if (session) {
    state.currentUser = session;
    state.tasks = readJson(getTaskKey(session.id), []);
    showWorkspace();
  }
}

boot();
