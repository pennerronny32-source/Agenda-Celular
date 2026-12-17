const STORAGE_KEY = "mi_agenda_eventos_v1";
const TRIGGERED_KEY = "mi_agenda_alertas_disparadas_v1";
const homeView = document.getElementById("homeView");
const agendaView = document.getElementById("agendaView");
const openAgendaBtn = document.getElementById("openAgendaBtn");
const backHomeBtn = document.getElementById("backHomeBtn");

if (openAgendaBtn) {
  openAgendaBtn.addEventListener("click", () => {
    if (homeView) homeView.classList.add("hidden");
    if (agendaView) agendaView.classList.remove("hidden");
  });
}

if (backHomeBtn) {
  backHomeBtn.addEventListener("click", () => {
    if (agendaView) agendaView.classList.add("hidden");
    if (homeView) homeView.classList.remove("hidden");
  });
}
let currentDate = new Date();
let selectedDateStr = formatDateKey(new Date());
let eventsByDate = loadEvents();
let triggeredAlerts = loadTriggered();

let alarmInterval = null;
let audioCtx = null;
let snoozeTimeout = null;

const monthTitle = document.getElementById("monthTitle");
const calendarGrid = document.getElementById("calendarGrid");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const taskForm = document.getElementById("taskForm");
const taskTime = document.getElementById("taskTime");
const taskNotifyBefore = document.getElementById("taskNotifyBefore");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");

const enableNotifBtn = document.getElementById("enableNotifBtn");
const notifStatus = document.getElementById("notifStatus");
const alarmBanner = document.getElementById("alarmBanner");
const alarmTitle = document.getElementById("alarmTitle");
const alarmDetail = document.getElementById("alarmDetail");
const snoozeAlarmBtn = document.getElementById("snoozeAlarmBtn");
const stopAlarmBtn = document.getElementById("stopAlarmBtn");

const NOTIFY_LABELS = {
  0: "A la hora",
  1440: "1 día antes",
  60: "1 hora antes",
  15: "15 min antes"
};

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

function loadTriggered() {
  try {
    return JSON.parse(localStorage.getItem(TRIGGERED_KEY)) || {};
  } catch {
    return {};
  }
}

function saveTriggered() {
  localStorage.setItem(TRIGGERED_KEY, JSON.stringify(triggeredAlerts));
}

function getEventDateTime(dateKey, timeStr) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = (timeStr || "09:00").split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

function playBeep() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.18, audioCtx.currentTime);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.35);
  } catch {
    // Ignorar si el navegador bloquea audio sin interacción previa
  }
}

function startAlarm(titleText, detailText) {
  alarmTitle.textContent = titleText;
  alarmDetail.textContent = detailText;
  alarmBanner.classList.remove("hidden");

  if (navigator.vibrate) {
    navigator.vibrate([300, 150, 300]);
  }

  playBeep();
  clearInterval(alarmInterval);
  alarmInterval = setInterval(playBeep, 1800);
}

function stopAlarm() {
  clearInterval(alarmInterval);
  alarmInterval = null;
  alarmBanner.classList.add("hidden");
}

function triggerSystemNotification(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body });
    } catch {
      // Fallback visual en pantalla
    }
  }
}

function checkDueReminders() {
  const now = new Date();
  let changed = false;

  Object.entries(eventsByDate).forEach(([dateKey, tasks]) => {
    tasks.forEach((task) => {
      if (task.done) return;
      const offsetMinutes = Number(task.notifyBefore || 0);
      const eventDate = getEventDateTime(dateKey, task.time || "09:00");
      const alertTime = new Date(eventDate.getTime() - offsetMinutes * 60 * 1000);
      const alertId = `${dateKey}_${task.id || task.title}_${offsetMinutes}`;

      const diffMs = now.getTime() - alertTime.getTime();
      if (diffMs >= 0 && diffMs <= 12 * 60 * 60 * 1000 && !triggeredAlerts[alertId]) {
        triggeredAlerts[alertId] = true;
        changed = true;

        const label = NOTIFY_LABELS[offsetMinutes] || "Recordatorio";
        const detail = `${task.title} — Fecha: ${dateKey}${task.time ? ` a las ${task.time}` : ""} (${label})`;
        startAlarm("⏰ Alarma de agenda", detail);
        triggerSystemNotification("⏰ Alarma de agenda", detail);
      }
    });
  });

  if (changed) {
    saveTriggered();
  }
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

    const textWrap = document.createElement("div");
    const text = document.createElement("span");
    text.textContent = task.time ? `${task.time} — ${task.title}` : task.title;

    const meta = document.createElement("small");
    meta.className = "task-meta";
    meta.textContent = `Aviso: ${NOTIFY_LABELS[task.notifyBefore || 0] || "A la hora"}`;

    textWrap.append(text, meta);
    left.append(checkbox, textWrap);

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

enableNotifBtn.addEventListener("click", async () => {
  playBeep();
  if (!("Notification" in window)) {
    notifStatus.textContent = "Este navegador no soporta notificaciones externas";
    return;
  }
  const permission = await Notification.requestPermission();
  notifStatus.textContent =
    permission === "granted"
      ? "Avisos activados (al abrir o usar la app)"
      : "Permiso no concedido; sonará en pantalla";
});

stopAlarmBtn.addEventListener("click", () => {
  clearTimeout(snoozeTimeout);
  stopAlarm();
});

snoozeAlarmBtn.addEventListener("click", () => {
  const currentTitle = alarmTitle.textContent;
  const currentDetail = alarmDetail.textContent;
  stopAlarm();
  clearTimeout(snoozeTimeout);
  snoozeTimeout = setTimeout(() => {
    startAlarm(currentTitle, `${currentDetail} (Pospuesto 5 min)`);
  }, 5 * 60 * 1000);
});

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;

  if (!eventsByDate[selectedDateStr]) {
    eventsByDate[selectedDateStr] = [];
  }

  eventsByDate[selectedDateStr].push({
    id: Date.now(),
    time: taskTime.value,
    notifyBefore: Number(taskNotifyBefore.value || 0),
    title,
    done: false
  });

  eventsByDate[selectedDateStr].sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));

  saveEvents();
  taskInput.value = "";
  renderCalendar();
  renderTasks();
  checkDueReminders();
});

prevMonthBtn.addEventListener("click", () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});

nextMonthBtn.addEventListener("click", () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    checkDueReminders();
  }
});

renderCalendar();
renderTasks();
checkDueReminders();
setInterval(checkDueReminders, 15000);

// --- VISTA DE CÁMARA Y GALERÍA ---
const openCameraBtn = document.getElementById("openCameraBtn");
const backFromCameraBtn = document.getElementById("backFromCameraBtn");
const cameraView = document.getElementById("cameraView");
const homeViewEl = document.getElementById("homeView");
const agendaViewEl = document.getElementById("agendaView");
const cameraInput = document.getElementById("cameraInput");
const photoGallery = document.getElementById("photoGallery");
const cameraStatus = document.getElementById("cameraStatus");

const PHOTOS_KEY = "mi_agenda_fotos_v1";

function loadPhotos() {
  try {
    return JSON.parse(localStorage.getItem(PHOTOS_KEY)) || [];
  } catch {
    return [];
  }
}

function savePhotos(list) {
  localStorage.setItem(PHOTOS_KEY, JSON.stringify(list));
}

function renderPhotos() {
  const photos = loadPhotos();
  photoGallery.innerHTML = "";
  if (photos.length === 0) {
    photoGallery.innerHTML = '<p class="notify-status">Aún no hay fotos guardadas.</p>';
    return;
  }
  photos.forEach((photo, index) => {
    const card = document.createElement("div");
    card.className = "photo-card";
    card.innerHTML = `
      <img src="${photo.data}" alt="Foto ${index + 1}" />
      <div class="photo-meta">
        <span>${photo.date}</span>
        <button type="button" class="delete-photo-btn" data-index="${index}">Borrar</button>
      </div>
    `;
    photoGallery.appendChild(card);
  });

  photoGallery.querySelectorAll(".delete-photo-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.index);
      const updated = loadPhotos();
      updated.splice(idx, 1);
      savePhotos(updated);
      renderPhotos();
    });
  });
}

if (openCameraBtn && cameraView) {
  openCameraBtn.addEventListener("click", () => {
    homeViewEl.classList.add("hidden");
    agendaViewEl.classList.add("hidden");
    cameraView.classList.remove("hidden");
    renderPhotos();
  });
}

if (backFromCameraBtn && cameraView) {
  backFromCameraBtn.addEventListener("click", () => {
    cameraView.classList.add("hidden");
    homeViewEl.classList.remove("hidden");
  });
}
const takePhotoBtn = document.getElementById("takePhotoBtn");
if (takePhotoBtn && cameraInput) {
  takePhotoBtn.addEventListener("click", () => {
    cameraInput.click();
  });
}
```[span_6](start_span)[span_6](end_span)
if (cameraInput) {
  cameraInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        // Comprime un poco la foto para que no llene el localStorage
        const canvas = document.createElement("canvas");
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const compressedData = canvas.toDataURL("image/jpeg", 0.7);
        const photos = loadPhotos();
        photos.unshift({
          data: compressedData,
          date: new Date().toLocaleString()
        });

        try {
          savePhotos(photos);
          cameraStatus.textContent = "Foto guardada ✅";
          renderPhotos();
        } catch {
          cameraStatus.textContent = "No hay más espacio. Borra alguna foto.";
        }
        cameraInput.value = "";
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}