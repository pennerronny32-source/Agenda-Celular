const STORAGE_KEY = "mi_agenda_eventos_v1";
const TRIGGERED_KEY = "mi_agenda_alertas_disparadas_v1";
const NOTES_KEY = "mi_agenda_notas_v1";
const MOTO_LOGS_KEY = "mi_agenda_moto_logs_v1";
const MOTO_TRIPS_KEY = "mi_agenda_moto_trips_v1";

const homeView = document.getElementById("homeView");
const agendaView = document.getElementById("agendaView");
const cameraView = document.getElementById("cameraView");
const notesView = document.getElementById("notesView");
const motoView = document.getElementById("motoView");
const motoStatsView = document.getElementById("motoStatsView");
const tripsView = document.getElementById("tripsView");

const openAgendaBtn = document.getElementById("openAgendaBtn");
const backHomeBtn = document.getElementById("backHomeBtn");
const openCameraBtn = document.getElementById("openCameraBtn");
const backFromCameraBtn = document.getElementById("backFromCameraBtn");
const openNotesBtn = document.getElementById("openNotesBtn");
const backFromNotesBtn = document.getElementById("backFromNotesBtn");
const openMotoBtn = document.getElementById("openMotoBtn");
const backFromMotoBtn = document.getElementById("backFromMotoBtn");
const openMotoStatsBtn = document.getElementById("openMotoStatsBtn");
const backFromMotoStatsBtn = document.getElementById("backFromMotoStatsBtn");
const openTripsBtn = document.getElementById("openTripsBtn");
const backFromTripsBtn = document.getElementById("backFromTripsBtn");

function showView(targetView) {
  [homeView, agendaView, cameraView, notesView, motoView, motoStatsView, tripsView].forEach((view) => {
    if (view) view.classList.add("hidden");
  });
  if (targetView) targetView.classList.remove("hidden");
}

if (openAgendaBtn) openAgendaBtn.addEventListener("click", () => showView(agendaView));
if (backHomeBtn) backHomeBtn.addEventListener("click", () => showView(homeView));
if (openCameraBtn) {
  openCameraBtn.addEventListener("click", () => {
    showView(cameraView);
    renderPhotos();
  });
}
if (backFromCameraBtn) backFromCameraBtn.addEventListener("click", () => showView(homeView));
if (openNotesBtn) {
  openNotesBtn.addEventListener("click", () => {
    showView(notesView);
    renderNotes();
  });
}
if (backFromNotesBtn) backFromNotesBtn.addEventListener("click", () => showView(homeView));
if (openMotoBtn) {
  openMotoBtn.addEventListener("click", () => {
    showView(motoView);
    initMotoDateIfEmpty();
    renderMoto();
  });
}
if (backFromMotoBtn) backFromMotoBtn.addEventListener("click", () => showView(homeView));
if (openMotoStatsBtn) {
  openMotoStatsBtn.addEventListener("click", () => {
    showView(motoStatsView);
    renderMotoStats();
  });
}
if (backFromMotoStatsBtn) backFromMotoStatsBtn.addEventListener("click", () => showView(homeView));
if (openTripsBtn) {
  openTripsBtn.addEventListener("click", () => {
    showView(tripsView);
    initTripDefaultsIfEmpty();
    renderTrips();
  });
}
if (backFromTripsBtn) backFromTripsBtn.addEventListener("click", () => showView(homeView));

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

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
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
const takePhotoBtn = document.getElementById("takePhotoBtn");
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
        <span>${escapeHtml(photo.date)}</span>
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

if (takePhotoBtn && cameraInput) {
  takePhotoBtn.addEventListener("click", () => {
    cameraInput.click();
  });
}

if (cameraInput) {
  cameraInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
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
          if (cameraStatus) cameraStatus.textContent = "Foto guardada ✅";
          renderPhotos();
        } catch {
          if (cameraStatus) cameraStatus.textContent = "No hay más espacio. Borra alguna foto.";
        }
        cameraInput.value = "";
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// --- VISTA DE NOTAS ---
const noteForm = document.getElementById("noteForm");
const noteTitle = document.getElementById("noteTitle");
const noteBody = document.getElementById("noteBody");
const notesList = document.getElementById("notesList");
const notesStatus = document.getElementById("notesStatus");

function loadNotes() {
  try {
    return JSON.parse(localStorage.getItem(NOTES_KEY)) || [];
  } catch {
    return [];
  }
}

function saveNotes(list) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(list));
}

function renderNotes() {
  if (!notesList) return;
  const notes = loadNotes();
  notesList.innerHTML = "";

  if (notes.length === 0) {
    notesList.innerHTML = '<p class="notify-status">Aún no hay notas guardadas.</p>';
    return;
  }

  notes.forEach((note, index) => {
    const card = document.createElement("article");
    card.className = "note-card";
    const titleHtml = note.title
      ? `<h3 class="note-card-title">${escapeHtml(note.title)}</h3>`
      : `<h3 class="note-card-title">Sin título</h3>`;

    card.innerHTML = `
      <div class="note-card-header">
        ${titleHtml}
        <button type="button" class="delete-photo-btn" data-index="${index}">Borrar</button>
      </div>
      <p class="note-card-body">${escapeHtml(note.body)}</p>
      <span class="note-card-date">${escapeHtml(note.date)}</span>
    `;
    notesList.appendChild(card);
  });

  notesList.querySelectorAll(".delete-photo-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.index);
      const updated = loadNotes();
      updated.splice(idx, 1);
      saveNotes(updated);
      renderNotes();
      if (notesStatus) notesStatus.textContent = "Nota eliminada";
    });
  });
}

if (noteForm) {
  noteForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = noteTitle ? noteTitle.value.trim() : "";
    const body = noteBody ? noteBody.value.trim() : "";
    if (!body) return;

    const notes = loadNotes();
    notes.unshift({
      title,
      body,
      date: new Date().toLocaleString()
    });

    try {
      saveNotes(notes);
      if (noteTitle) noteTitle.value = "";
      if (noteBody) noteBody.value = "";
      if (notesStatus) notesStatus.textContent = "Nota guardada ✅";
      renderNotes();
    } catch {
      if (notesStatus) notesStatus.textContent = "No se pudo guardar la nota.";
    }
  });
}

// --- MOTO (CARGA CONTINUA POR ODÓMETRO + RESUMEN) ---
const motoLogForm = document.getElementById("motoLogForm");
const motoLogDate = document.getElementById("motoLogDate");
const motoLogKm = document.getElementById("motoLogKm");
const motoLogAmount = document.getElementById("motoLogAmount");
const motoLogList = document.getElementById("motoLogList");
const motoStatus = document.getElementById("motoStatus");

const motoLastTramoKm = document.getElementById("motoLastTramoKm");
const motoLastCostPerKm = document.getElementById("motoLastCostPerKm");
const motoAvgCostPerKm = document.getElementById("motoAvgCostPerKm");

const motoMonthlyCards = document.getElementById("motoMonthlyCards");
const motoHistoryList = document.getElementById("motoHistoryList");

function loadMotoLogs() {
  try {
    const logs = JSON.parse(localStorage.getItem(MOTO_LOGS_KEY)) || [];
    return Array.isArray(logs) ? logs : [];
  } catch {
    return [];
  }
}

function saveMotoLogs(logs) {
  localStorage.setItem(MOTO_LOGS_KEY, JSON.stringify(logs));
}

function initMotoDateIfEmpty() {
  if (motoLogDate && !motoLogDate.value) {
    motoLogDate.value = formatDateKey(new Date());
  }
}

function formatMoney(num) {
  return Number(num || 0).toLocaleString("es-PY", { maximumFractionDigits: 0 });
}

function getSortedLogs(logs) {
  return [...logs].sort((a, b) => {
    const d = String(a.date).localeCompare(String(b.date));
    if (d !== 0) return d;
    return Number(a.km) - Number(b.km);
  });
}

function computeSegments(sortedLogs) {
  const segments = [];
  for (let i = 0; i < sortedLogs.length - 1; i++) {
    const prev = sortedLogs[i];
    const next = sortedLogs[i + 1];
    const kmDiff = Number(next.km) - Number(prev.km);
    if (kmDiff > 0) {
      segments.push({
        fromDate: prev.date,
        toDate: next.date,
        kmDiff,
        amount: Number(prev.amount),
        costPerKm: Number(prev.amount) / kmDiff
      });
    }
  }
  return segments;
}

function renderMoto() {
  const logs = loadMotoLogs();
  const sorted = getSortedLogs(logs);
  const segments = computeSegments(sorted);

  if (segments.length > 0) {
    const lastSeg = segments[segments.length - 1];
    if (motoLastTramoKm) motoLastTramoKm.textContent = `${lastSeg.kmDiff.toLocaleString("es-ES")} km`;
    if (motoLastCostPerKm) {
      motoLastCostPerKm.textContent = `${lastSeg.costPerKm.toLocaleString("es-PY", { maximumFractionDigits: 1 })} / km`;
    }

    const totalSegKm = segments.reduce((acc, s) => acc + s.kmDiff, 0);
    const totalSegCost = segments.reduce((acc, s) => acc + s.amount, 0);
    if (motoAvgCostPerKm) {
      motoAvgCostPerKm.textContent = `${(totalSegCost / totalSegKm).toLocaleString("es-PY", { maximumFractionDigits: 1 })} / km`;
    }
  } else {
    if (motoLastTramoKm) motoLastTramoKm.textContent = "—";
    if (motoLastCostPerKm) motoLastCostPerKm.textContent = "—";
    if (motoAvgCostPerKm) motoAvgCostPerKm.textContent = "—";
  }

  if (!motoLogList) return;
  motoLogList.innerHTML = "";

  if (sorted.length === 0) {
    motoLogList.innerHTML = '<li class="moto-fuel-item"><span>Registra tu primera carga con km y monto.</span></li>';
    return;
  }

  [...sorted].reverse().forEach((item) => {
    const li = document.createElement("li");
    li.className = "moto-fuel-item";
    li.innerHTML = `
      <div>
        <strong>${Number(item.km).toLocaleString("es-ES")} km</strong> — <span>${formatMoney(item.amount)}</span>
        <small class="task-meta">${escapeHtml(item.date)}</small>
      </div>
      <button type="button" class="delete-photo-btn" data-id="${escapeHtml(item.id)}">Borrar</button>
    `;
    motoLogList.appendChild(li);
  });

  motoLogList.querySelectorAll(".delete-photo-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const updated = loadMotoLogs().filter((entry) => String(entry.id) !== String(id));
      saveMotoLogs(updated);
      if (motoStatus) motoStatus.textContent = "Carga eliminada";
      renderMoto();
    });
  });
}

function renderMotoStats() {
  const logs = loadMotoLogs();
  const sorted = getSortedLogs(logs);
  const segments = computeSegments(sorted);

  const byMonth = {};
  sorted.forEach((entry) => {
    const monthKey = String(entry.date || "").slice(0, 7) || "Sin fecha";
    if (!byMonth[monthKey]) {
      byMonth[monthKey] = {
        minKm: Number(entry.km),
        maxKm: Number(entry.km),
        totalSpent: 0,
        count: 0
      };
    }
    const km = Number(entry.km);
    byMonth[monthKey].minKm = Math.min(byMonth[monthKey].minKm, km);
    byMonth[monthKey].maxKm = Math.max(byMonth[monthKey].maxKm, km);
    byMonth[monthKey].totalSpent += Number(entry.amount || 0);
    byMonth[monthKey].count += 1;
  });

  const months = Object.keys(byMonth).sort().reverse();
  if (motoMonthlyCards) {
    motoMonthlyCards.innerHTML = "";
    if (months.length === 0) {
      motoMonthlyCards.innerHTML = '<p class="notify-status">Aún no hay datos mensuales.</p>';
    } else {
      months.forEach((mKey, idx) => {
        const info = byMonth[mKey];
        const prevMonthKey = months[idx + 1];
        const baseKm = prevMonthKey ? byMonth[prevMonthKey].maxKm : info.minKm;
        const kmMonth = Math.max(0, info.maxKm - baseKm);

        const monthSegments = segments.filter((s) => String(s.fromDate).startsWith(mKey));
        const segKm = monthSegments.reduce((acc, s) => acc + s.kmDiff, 0);
        const segCost = monthSegments.reduce((acc, s) => acc + s.amount, 0);
        const costPerKmText = segKm > 0
          ? `${(segCost / segKm).toLocaleString("es-PY", { maximumFractionDigits: 1 })} / km`
          : "Pendiente próxima carga";

        const [y, m] = mKey.split("-");
        const label = y && m
          ? new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" })
          : mKey;

        const card = document.createElement("div");
        card.className = "moto-month-card";
        card.innerHTML = `
          <h3>${escapeHtml(label)}</h3>
          <div class="moto-month-grid">
            <span>Km recorridos: <strong>${kmMonth.toLocaleString("es-ES")} km</strong></span>
            <span>Nafta cargada: <strong>${formatMoney(info.totalSpent)}</strong></span>
            <span>Cargas: <strong>${info.count}</strong></span>
            <span>Costo/km tramo: <strong>${costPerKmText}</strong></span>
          </div>
        `;
        motoMonthlyCards.appendChild(card);
      });
    }
  }

  if (motoHistoryList) {
    motoHistoryList.innerHTML = "";
    if (sorted.length === 0) {
      motoHistoryList.innerHTML = '<li class="moto-fuel-item"><span>Sin cargas en el historial.</span></li>';
      return;
    }

    [...sorted].reverse().forEach((item) => {
      const li = document.createElement("li");
      li.className = "moto-fuel-item";
      li.innerHTML = `
        <div>
          <strong>${escapeHtml(item.date)}</strong> — ${Number(item.km).toLocaleString("es-ES")} km
          <small class="task-meta">Cargado: ${formatMoney(item.amount)}</small>
        </div>
      `;
      motoHistoryList.appendChild(li);
    });
  }
}

if (motoLogForm) {
  motoLogForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const dateVal = motoLogDate && motoLogDate.value ? motoLogDate.value : formatDateKey(new Date());
    const kmVal = motoLogKm ? Number(motoLogKm.value) : NaN;
    const amountVal = motoLogAmount ? Number(motoLogAmount.value) : 0;

    if (Number.isNaN(kmVal) || kmVal < 0 || !amountVal || amountVal <= 0) return;

    const logs = loadMotoLogs();
    const sorted = getSortedLogs(logs);
    const lastEntry = sorted[sorted.length - 1];
    if (lastEntry && kmVal < Number(lastEntry.km) && dateVal >= lastEntry.date) {
      if (motoStatus) {
        motoStatus.textContent = `El km (${kmVal}) es menor al último registrado (${lastEntry.km}).`;
      }
      return;
    }

    logs.push({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      date: dateVal,
      km: kmVal,
      amount: amountVal
    });

    saveMotoLogs(logs);
    if (motoLogAmount) motoLogAmount.value = "";
    if (motoStatus) motoStatus.textContent = "Carga guardada ✅";
    renderMoto();
  });
}

// --- VIAJES MOTO ---
const tripForm = document.getElementById("tripForm");
const tripDestination = document.getElementById("tripDestination");
const tripDate = document.getElementById("tripDate");
const tripStartTime = document.getElementById("tripStartTime");
const tripStartKm = document.getElementById("tripStartKm");
const tripEndTime = document.getElementById("tripEndTime");
const tripEndKm = document.getElementById("tripEndKm");
const tripsStatus = document.getElementById("tripsStatus");
const tripsList = document.getElementById("tripsList");
const tripsCount = document.getElementById("tripsCount");
const tripsTotalKm = document.getElementById("tripsTotalKm");

function loadTrips() {
  try {
    const trips = JSON.parse(localStorage.getItem(MOTO_TRIPS_KEY)) || [];
    return Array.isArray(trips) ? trips : [];
  } catch {
    return [];
  }
}

function saveTrips(trips) {
  localStorage.setItem(MOTO_TRIPS_KEY, JSON.stringify(trips));
}

function initTripDefaultsIfEmpty() {
  if (tripDate && !tripDate.value) {
    tripDate.value = formatDateKey(new Date());
  }
}

function computeTripMinutes(startTime, endTime) {
  if (!startTime || !endTime) return null;
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  let diff = (eh * 60 + em) - (sh * 60 + sm);
  if (diff < 0) diff += 24 * 60;
  return diff;
}

function formatDuration(minutes) {
  if (minutes === null || Number.isNaN(minutes)) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return `${h} h ${m} min (${minutes} min)`;
}

function renderTrips() {
  const trips = loadTrips();
  const totalKm = trips.reduce((acc, t) => acc + Number(t.kmDiff || 0), 0);

  if (tripsCount) tripsCount.textContent = String(trips.length);
  if (tripsTotalKm) tripsTotalKm.textContent = `${totalKm.toLocaleString("es-ES")} km`;

  if (!tripsList) return;
  tripsList.innerHTML = "";

  if (trips.length === 0) {
    tripsList.innerHTML = '<p class="notify-status">Aún no hay viajes registrados.</p>';
    return;
  }

  trips.forEach((trip) => {
    const card = document.createElement("article");
    card.className = "trip-card";
    const speedText = trip.avgSpeed ? `${trip.avgSpeed.toFixed(1)} km/h` : "—";

    card.innerHTML = `
      <div class="trip-card-header">
        <h3 class="trip-card-title">${escapeHtml(trip.destination)}</h3>
        <button type="button" class="delete-photo-btn" data-id="${escapeHtml(trip.id)}">Borrar</button>
      </div>
      <div class="moto-month-grid">
        <span>Fecha: <strong>${escapeHtml(trip.date)}</strong></span>
        <span>Distancia: <strong>${Number(trip.kmDiff).toLocaleString("es-ES")} km</strong></span>
        <span>Salida: <strong>${escapeHtml(trip.startTime)} (${Number(trip.startKm).toLocaleString("es-ES")} km)</strong></span>
        <span>Llegada: <strong>${escapeHtml(trip.endTime)} (${Number(trip.endKm).toLocaleString("es-ES")} km)</strong></span>
        <span>Tiempo: <strong>${escapeHtml(formatDuration(trip.durationMin))}</strong></span>
        <span>Promedio: <strong>${escapeHtml(speedText)}</strong></span>
      </div>
    `;
    tripsList.appendChild(card);
  });

  tripsList.querySelectorAll(".delete-photo-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const updated = loadTrips().filter((t) => String(t.id) !== String(id));
      saveTrips(updated);
      if (tripsStatus) tripsStatus.textContent = "Viaje eliminado";
      renderTrips();
    });
  });
}

if (tripForm) {
  tripForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const destination = tripDestination ? tripDestination.value.trim() : "";
    const dateVal = tripDate && tripDate.value ? tripDate.value : formatDateKey(new Date());
    const startTimeVal = tripStartTime ? tripStartTime.value : "";
    const endTimeVal = tripEndTime ? tripEndTime.value : "";
    const startKmVal = tripStartKm ? Number(tripStartKm.value) : NaN;
    const endKmVal = tripEndKm ? Number(tripEndKm.value) : NaN;

    if (!destination || Number.isNaN(startKmVal) || Number.isNaN(endKmVal)) return;
    if (endKmVal <= startKmVal) {
      if (tripsStatus) tripsStatus.textContent = "El km de llegada debe ser mayor al de salida.";
      return;
    }

    const kmDiff = endKmVal - startKmVal;
    const durationMin = computeTripMinutes(startTimeVal, endTimeVal);
    const avgSpeed = durationMin && durationMin > 0 ? kmDiff / (durationMin / 60) : null;

    const trips = loadTrips();
    trips.unshift({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      destination,
      date: dateVal,
      startTime: startTimeVal,
      endTime: endTimeVal,
      startKm: startKmVal,
      endKm: endKmVal,
      kmDiff,
      durationMin,
      avgSpeed
    });

    saveTrips(trips);
    if (tripDestination) tripDestination.value = "";
    if (tripStartKm) tripStartKm.value = "";
    if (tripEndKm) tripEndKm.value = "";
    if (tripsStatus) tripsStatus.textContent = "Viaje guardado ✅";
    renderTrips();
  });
}

// --- VERSÍCULO DEL DÍA ---
const DAILY_VERSES = [
  { ref: "Salmo 23", text: "Confianza y guía en medio del camino, incluso cuando el trayecto exige calma." },
  { ref: "Proverbios 3:5-6", text: "Apóyate en dirección firme más que en tu propia ansiedad; tus pasos encontrarán rumbo." },
  { ref: "Josué 1:9", text: "Valentía y serenidad para avanzar: no estás solo en lo que toca enfrentar." },
  { ref: "Filipenses 4:13", text: "Fuerza suficiente para sostener tanto los días livianos como las cargas pesadas." },
  { ref: "Isaías 40:31", text: "Renovación de aliento para quienes siguen caminando sin rendirse." },
  { ref: "Mateo 6:34", text: "Atiende lo de hoy sin adelantarte a tormentas que todavía no existen." },
  { ref: "Salmo 121:8", text: "Cuidado constante al salir y al regresar, en cada tramo del recorrido." }
];

function getDayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function renderDailyVerse() {
  const textEl = document.getElementById("dailyVerseText");
  const refEl = document.getElementById("dailyVerseRef");
  if (!textEl || !refEl || DAILY_VERSES.length === 0) return;

  const idx = getDayOfYear(new Date()) % DAILY_VERSES.length;
  const item = DAILY_VERSES[idx];
  textEl.textContent = `“${item.text}”`;
  refEl.textContent = item.ref;
}

renderDailyVerse();