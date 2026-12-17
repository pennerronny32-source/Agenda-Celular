const STORAGE_KEY = "mi_agenda_eventos_v1";

let currentDate = new Date();
let selectedDateStr = formatDateKey(new Date());
let eventsByDate = loadEvents();

const monthTitle = document.getElementById("monthTitle");
const calendarGrid = document.getElementById("calendarGrid");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const taskForm = document.getElementById("taskForm");
const taskTime = document.getElementById("taskTime");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function loadEvents() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(eventsByDate));
}

function renderCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  monthTitle.textContent = currentDate.toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric"
  });

  calendarGrid.innerHTML = "";

  const firstDayOfMonth = new Date(year, month, 1);
  // Convertir Domingo (0) a índice 6 para que la semana empiece en Lunes (0)
  const startWeekday = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = formatDateKey(new Date());

  for (let i = 0; i < startWeekday; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "day-btn empty";
    calendarGrid.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month, day);
    const key = formatDateKey(dateObj);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = day;
    btn.className = "day-btn";

    if (key === todayKey) btn.classList.add("today");
    if (key === selectedDateStr) btn.classList.add("selected");
    if (eventsByDate[key] && eventsByDate[key].length > 0) {
      btn.classList.add("has-tasks");
    }

    btn.addEventListener("click", () => {
      selectedDateStr = key;
      renderCalendar();
      renderTasks();
    });

    calendarGrid.appendChild(btn);
  }
}

function renderTasks() {
  const [y, m, d] = selectedDateStr.split("-");
  const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
  selectedDateLabel.textContent = "Pendientes — " + dateObj.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "short"
  });

  const dayTasks = eventsByDate[selectedDateStr] || [];
  taskList.innerHTML = "";

  if (dayTasks.length === 0) {
    taskList.innerHTML = `<li class="task-item"><span>Sin actividades agendadas este día.</span></li>`;
    return;
  }

  dayTasks.forEach((task, index) => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "");

    const left = document.createElement("div");
    left.className = "task-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.done);
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveEvents();
      renderTasks();
    });

    const text = document.createElement("span");
    text.textContent = task.time ? `${task.time} — ${task.title}` : task.title;

    left.append(checkbox, text);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-btn";
    delBtn.textContent = "✕";
    delBtn.title = "Eliminar";
    delBtn.addEventListener("click", () => {
      eventsByDate[selectedDateStr].splice(index, 1);
      if (eventsByDate[selectedDateStr].length === 0) {
        delete eventsByDate[selectedDateStr];
      }
      saveEvents();
      renderCalendar();
      renderTasks();
    });

    li.append(left, delBtn);
    taskList.appendChild(li);
  });
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;

  if (!eventsByDate[selectedDateStr]) {
    eventsByDate[selectedDateStr] = [];
  }

  eventsByDate[selectedDateStr].push({
    time: taskTime.value,
    title,
    done: false
  });

  // Ordenar por hora si se indicó
  eventsByDate[selectedDateStr].sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));

  saveEvents();
  taskInput.value = "";
  renderCalendar();
  renderTasks();
});

prevMonthBtn.addEventListener("click", () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});

renderCalendar();
renderTasks();