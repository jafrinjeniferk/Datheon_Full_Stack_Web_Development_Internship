
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskCategory = document.getElementById("taskCategory");
const taskDate = document.getElementById("taskDate");
const taskPriority = document.getElementById("taskPriority");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const themeBtn = document.getElementById("themeBtn");

// EDIT MODAL ELEMENTS
const editModal = document.getElementById("editModal");
const editTaskForm = document.getElementById("editTaskForm");
const editTaskId = document.getElementById("editTaskId");
const editTitle = document.getElementById("editTitle");
const editCategory = document.getElementById("editCategory");
const editDate = document.getElementById("editDate");
const editPriority = document.getElementById("editPriority");

// DELETE MODAL ELEMENTS
const deleteModal = document.getElementById("deleteModal");
const cancelDelete = document.getElementById("cancelDelete");
const confirmDelete = document.getElementById("confirmDelete");

let tasks = JSON.parse(localStorage.getItem("taskflow_tasks")) || [];
let currentFilter = "all";
let currentCategory = null;
let draggedTaskId = null;
let taskToDelete = null;

const categoryColors = {
    Work: "work",
    Personal: "personal",
    Study: "study",
    Other: "other"
};

const priorityOrder = {
    High: 1,
    Medium: 2,
    Low: 3
};

// DATE

function getToday() {
    const now = new Date();
    const offset = now.getTimezoneOffset();

    return new Date(now.getTime() - offset * 60000)
        .toISOString()
        .split("T")[0];
}

function formatDate(dateString) {
    if (!dateString) return "No due date";

    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

document.getElementById("todayDate").textContent =
    new Date().toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric"
    });

// STORAGE

function saveTasks() {
    localStorage.setItem("taskflow_tasks", JSON.stringify(tasks));
}

// TASK CREATION

taskForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const title = taskTitle.value.trim();

    if (!title) {
        taskTitle.focus();
        return;
    }

    const newTask = {
        id: Date.now().toString(),
        title: title,
        category: taskCategory.value,
        dueDate: taskDate.value,
        priority: taskPriority.value,
        completed: false,
        createdAt: Date.now()
    };

    tasks.unshift(newTask);

    saveTasks();
    taskForm.reset();

    taskCategory.value = "Work";
    taskPriority.value = "Medium";

    currentFilter = "all";
    currentCategory = null;
    searchInput.value = "";

    updateActiveNavigation();
    renderTasks();

    taskTitle.focus();
});

// TASK COMPLETION

function toggleTask(id) {
    const task = tasks.find(task => task.id === id);

    if (!task) return;

    task.completed = !task.completed;

    saveTasks();
    renderTasks();
}

// TASK DELETION - CUSTOM MODAL

function deleteTask(id) {
    taskToDelete = id;

    if (deleteModal) {
        deleteModal.classList.add("show");
    }
}

function closeDeleteModal() {
    taskToDelete = null;

    if (deleteModal) {
        deleteModal.classList.remove("show");
    }
}

// CONFIRM DELETION

if (confirmDelete) {
    confirmDelete.addEventListener("click", function () {
        if (taskToDelete === null) return;

        tasks = tasks.filter(task => task.id !== taskToDelete);

        saveTasks();
        closeDeleteModal();
        renderTasks();
    });
}

// CANCEL DELETION

if (cancelDelete) {
    cancelDelete.addEventListener("click", closeDeleteModal);
}

// CLOSE DELETE MODAL WHEN CLICKING OUTSIDE

if (deleteModal) {
    deleteModal.addEventListener("click", function (e) {
        if (e.target === deleteModal) {
            closeDeleteModal();
        }
    });
}

// TASK EDITING - MODAL

function editTask(id) {
    const task = tasks.find(task => task.id === id);

    if (!task) return;

    editTaskId.value = task.id;
    editTitle.value = task.title;
    editCategory.value = task.category;
    editDate.value = task.dueDate || "";
    editPriority.value = task.priority;

    editModal.classList.add("show");

    editTitle.focus();
}

function closeEditModal() {
    editModal.classList.remove("show");
    editTaskForm.reset();
}

// SAVE EDITED TASK

editTaskForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const task = tasks.find(task => task.id === editTaskId.value);

    if (!task) return;

    const updatedTitle = editTitle.value.trim();

    if (!updatedTitle) {
        editTitle.focus();
        return;
    }

    task.title = updatedTitle;
    task.category = editCategory.value;
    task.dueDate = editDate.value;
    task.priority = editPriority.value;

    saveTasks();
    closeEditModal();
    renderTasks();
});

// CLOSE EDIT MODAL BUTTONS

document.getElementById("closeEditModal")
    .addEventListener("click", closeEditModal);

document.getElementById("cancelEdit")
    .addEventListener("click", closeEditModal);

// CLOSE EDIT MODAL WHEN CLICKING OUTSIDE

editModal.addEventListener("click", function (e) {
    if (e.target === editModal) {
        closeEditModal();
    }
});

// CLOSE MODALS USING ESCAPE

document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
        closeEditModal();
        closeDeleteModal();
    }
});

// FILTERING

function setFilter(filter) {
    currentFilter = filter;
    currentCategory = null;

    updateActiveNavigation();
    renderTasks();
}

function setCategory(category) {
    currentCategory = category;
    currentFilter = "all";

    updateActiveNavigation();
    renderTasks();
}

// ACTIVE NAVIGATION

function updateActiveNavigation() {
    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === currentFilter && !currentCategory
        );
    });

    document.querySelectorAll(".filter-tab").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === currentFilter && !currentCategory
        );
    });

    document.querySelectorAll(".category-item").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.category === currentCategory
        );
    });
}

// NAVIGATION LISTENERS

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        setFilter(button.dataset.filter);
    });
});

document.querySelectorAll(".filter-tab").forEach(button => {
    button.addEventListener("click", () => {
        setFilter(button.dataset.filter);
    });
});

document.querySelectorAll(".category-item").forEach(button => {
    button.addEventListener("click", () => {
        setCategory(button.dataset.category);
    });
});

// SEARCH

searchInput.addEventListener("input", renderTasks);

// SORTING

sortSelect.addEventListener("change", renderTasks);

// STATISTICS

function updateStatistics() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const active = total - completed;

    const overdue = tasks.filter(task =>
        !task.completed &&
        task.dueDate &&
        task.dueDate < getToday()
    ).length;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("inProgressTasks").textContent = active;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("overdueTasks").textContent = overdue;

    document.getElementById("allCount").textContent = total;
    document.getElementById("activeCount").textContent = active;
    document.getElementById("completedCount").textContent = completed;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("progressPercent").textContent =
        percentage + "%";

    document.getElementById("progressBar").style.width =
        percentage + "%";
}

// RENDER TASKS

function renderTasks() {
    updateStatistics();

    let filteredTasks = [...tasks];

    // STATUS FILTER

    if (currentFilter === "active") {
        filteredTasks = filteredTasks.filter(task => !task.completed);
    }

    if (currentFilter === "completed") {
        filteredTasks = filteredTasks.filter(task => task.completed);
    }

    // CATEGORY FILTER

    if (currentCategory) {
        filteredTasks = filteredTasks.filter(
            task => task.category === currentCategory
        );
    }

    // SEARCH FILTER

    const searchTerm = searchInput.value.trim().toLowerCase();

    if (searchTerm) {
        filteredTasks = filteredTasks.filter(task =>
            task.title.toLowerCase().includes(searchTerm)
        );
    }

    // SORTING

    const sortValue = sortSelect.value;

    if (sortValue === "dueDate") {
        filteredTasks.sort((a, b) => {
            if (!a.dueDate && !b.dueDate) return 0;
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;

            return a.dueDate.localeCompare(b.dueDate);
        });
    }

    if (sortValue === "priority") {
        filteredTasks.sort(
            (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
        );
    }

    if (sortValue === "newest") {
        filteredTasks.sort(
            (a, b) => b.createdAt - a.createdAt
        );
    }

    // CLEAR LIST

    taskList.innerHTML = "";

    const hasTasks = filteredTasks.length > 0;

    emptyState.classList.toggle("show", !hasTasks);
    taskList.style.display = hasTasks ? "flex" : "none";

    // EMPTY STATE

    if (!hasTasks) {
        if (searchTerm || currentCategory || currentFilter !== "all") {
            emptyState.querySelector("h3").textContent =
                "No matching tasks";

            emptyState.querySelector("p").textContent =
                "Try changing your search or filters.";
        } else {
            emptyState.querySelector("h3").textContent =
                "No tasks yet";

            emptyState.querySelector("p").textContent =
                "Add your first task above and start organizing your day.";
        }

        return;
    }

    // DISPLAY TASKS

    filteredTasks.forEach(task => {
        const taskElement = document.createElement("div");

        taskElement.className = "task-item";
        taskElement.dataset.id = task.id;

        if (task.completed) {
            taskElement.classList.add("completed");
        }

        const isOverdue =
            !task.completed &&
            task.dueDate &&
            task.dueDate < getToday();

        taskElement.innerHTML = `
            <button class="task-check" title="Toggle completion">
                ${task.completed ? "✓" : ""}
            </button>

            <div class="task-details">
                <h3>${escapeHTML(task.title)}</h3>

                <div class="task-meta">
                    <span class="task-tag ${categoryColors[task.category] || "other"}">
                        ${escapeHTML(task.category)}
                    </span>

                    <span class="priority-tag ${(task.priority || "Medium").toLowerCase()}">
                        ${escapeHTML(task.priority || "Medium")}
                    </span>

                    <span class="task-date ${isOverdue ? "overdue" : ""}">
                        ${
                            task.dueDate
                                ? (isOverdue ? "Overdue · " : "Due · ") +
                                  formatDate(task.dueDate)
                                : "No due date"
                        }
                    </span>
                </div>
            </div>

            <div class="task-actions">
                <button class="task-action-btn edit-btn" title="Edit task">✎</button>
                <button class="task-action-btn delete-btn" title="Delete task">✕</button>
            </div>
        `;

        // COMPLETION

        taskElement.querySelector(".task-check").addEventListener(
            "click",
            () => toggleTask(task.id)
        );

        // EDITING

        taskElement.querySelector(".edit-btn").addEventListener(
            "click",
            () => editTask(task.id)
        );

        // DELETION

        taskElement.querySelector(".delete-btn").addEventListener(
            "click",
            () => deleteTask(task.id)
        );

        // DRAG AND DROP

        taskElement.draggable = true;

        taskElement.addEventListener("dragstart", () => {
            draggedTaskId = task.id;
            taskElement.classList.add("dragging");
        });

        taskElement.addEventListener("dragend", () => {
            taskElement.classList.remove("dragging");
            draggedTaskId = null;
        });

        taskElement.addEventListener("dragover", e => {
            e.preventDefault();
        });

        taskElement.addEventListener("drop", e => {
            e.preventDefault();

            const targetId = task.id;

            if (!draggedTaskId || draggedTaskId === targetId) {
                return;
            }

            const draggedIndex = tasks.findIndex(
                item => item.id === draggedTaskId
            );

            const targetIndex = tasks.findIndex(
                item => item.id === targetId
            );

            if (draggedIndex === -1 || targetIndex === -1) {
                return;
            }

            const [draggedTask] = tasks.splice(draggedIndex, 1);

            tasks.splice(targetIndex, 0, draggedTask);

            saveTasks();
            renderTasks();
        });

        taskList.appendChild(taskElement);
    });
}

// ESCAPE HTML

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// THEME

function applyTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");

    themeBtn.textContent = theme === "dark" ? "☀" : "☾";

    localStorage.setItem("taskflow_theme", theme);
}

themeBtn.addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark");

    applyTheme(isDark ? "light" : "dark");
});

// INITIALIZATION

const savedTheme = localStorage.getItem("taskflow_theme") || "light";

applyTheme(savedTheme);
updateActiveNavigation();
renderTasks();
