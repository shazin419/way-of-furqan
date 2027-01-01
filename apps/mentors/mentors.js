import {
  DEFAULT_MILESTONES,
  calcProgress,
  escapeHtml,
  initShell,
  initToast,
  loadState,
  makeId,
  resetState,
  saveState,
  statusBadgeClass,
  wireDialogClose,
} from "../../shared/portal-core.js";

let state = loadState();
const toast = initToast();
let selectedStudentId = state.students[0]?.id || "";

const getActiveMentor = () => state.mentors[0] || { name: "Ustadh Bilal", specialty: "Tajweed & Thartheel", availability: "", bio: "" };
const getSelectedStudent = () => state.students.find((s) => s.id === selectedStudentId) || state.students[0];

const renderAll = () => {
  const mentor = getActiveMentor();
  const greeting = document.querySelector("#mentor-greeting");
  if (greeting) greeting.textContent = `Assalamu Alaikum, ${mentor.name}`;

  const avgProgress = state.students.length
    ? Math.round(state.students.reduce((sum, s) => sum + calcProgress(s), 0) / state.students.length)
    : 0;
  const scheduled = state.sessions.filter((s) => s.status === "Scheduled");
  const completed = state.sessions.filter((s) => s.status === "Completed");

  document.querySelector("#mentor-student-count").textContent = String(state.students.length);

  document.querySelector("#mentor-kpi-grid").innerHTML = `
    <article class="kpi-card"><p class="kpi-label">Assigned Learners</p><p class="kpi-value">${state.students.length}</p><p class="kpi-meta">Demo roster</p></article>
    <article class="kpi-card"><p class="kpi-label">Upcoming Classes</p><p class="kpi-value">${scheduled.length}</p><p class="kpi-meta">Next: ${escapeHtml(scheduled[0]?.day || "None")}</p></article>
    <article class="kpi-card"><p class="kpi-label">Average Progress</p><p class="kpi-value">${avgProgress}%</p><p class="kpi-meta">Across all tracks</p></article>
    <article class="kpi-card"><p class="kpi-label">Completed Sessions</p><p class="kpi-value">${completed.length}</p><p class="kpi-meta">Recorded in preview</p></article>
  `;

  // Upcoming list
  document.querySelector("#mentor-upcoming-list").innerHTML = scheduled.length
    ? scheduled
        .slice(0, 4)
        .map(
          (s) => `
          <div class="stack-item">
            <div class="stack-item-info">
              <strong>${escapeHtml(s.title)}</strong>
              <span>${escapeHtml(s.student)} &middot; ${escapeHtml(s.day)}, ${escapeHtml(s.time)}</span>
            </div>
            <button class="btn btn-sm" type="button" data-video-preview>Join (planned)</button>
          </div>
        `,
        )
        .join("")
    : `<div class="empty-state">No upcoming classes scheduled.</div>`;

  // Learner progress snapshot
  document.querySelector("#mentor-progress-bars").innerHTML = state.students
    .map((s) => {
      const pct = calcProgress(s);
      return `
        <div class="progress-row">
          <div class="progress-meta"><strong>${escapeHtml(s.name)} <span style="color:var(--muted);font-weight:400;">(${escapeHtml(s.track)})</span></strong><span>${pct}%</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    })
    .join("");

  renderStudentsTable();
  renderProgressTracker();
  renderSessionsTable();
  populateStudentSelects();
  fillProfileForm();
};

const renderStudentsTable = () => {
  const query = (document.querySelector("#mentor-student-search")?.value || "").trim().toLowerCase();
  const list = state.students.filter(
    (s) =>
      !query ||
      s.name.toLowerCase().includes(query) ||
      s.track.toLowerCase().includes(query) ||
      s.level.toLowerCase().includes(query),
  );
  const tbody = document.querySelector("#mentor-students-tbody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No matching learners found.</td></tr>`;
    return;
  }
  tbody.innerHTML = list
    .map((s) => {
      const pct = calcProgress(s);
      return `
        <tr>
          <td><span class="cell-primary">${escapeHtml(s.name)}</span><span class="cell-sub">${escapeHtml(s.whatsapp || "—")}</span></td>
          <td>${escapeHtml(s.track)}<span class="cell-sub">${escapeHtml(s.level)}</span></td>
          <td>${escapeHtml(s.attendance)}%</td>
          <td>
            <div class="progress-inline">
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <span>${pct}%</span>
            </div>
          </td>
          <td><span class="${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span></td>
          <td><button class="btn btn-sm" type="button" data-open-progress="${escapeHtml(s.id)}">Log progress</button></td>
        </tr>
      `;
    })
    .join("");
};

const renderProgressTracker = () => {
  const student = getSelectedStudent();
  const summary = document.querySelector("#mentor-progress-summary");
  const milestoneList = document.querySelector("#mentor-milestone-list");
  const notesList = document.querySelector("#mentor-notes-list");

  if (!student) {
    summary.textContent = "No students available.";
    milestoneList.innerHTML = "";
    notesList.innerHTML = "";
    return;
  }

  selectedStudentId = student.id;
  const doneSet = new Set(student.completedMilestones || []);
  summary.textContent = `${student.name} · ${calcProgress(student)}% overall (${doneSet.size}/${DEFAULT_MILESTONES.length} milestones)`;

  milestoneList.innerHTML = DEFAULT_MILESTONES.map((m) => {
    const done = doneSet.has(m.id);
    return `
      <div class="milestone-item ${done ? "is-done" : ""}">
        <label class="milestone-check">
          <input type="checkbox" data-toggle-milestone="${escapeHtml(m.id)}" ${done ? "checked" : ""} />
          <span>
            <span class="milestone-title">${escapeHtml(m.title)}</span><br />
            <span class="milestone-sub">${escapeHtml(m.track)} &middot; ${escapeHtml(m.sub)}</span>
          </span>
        </label>
        <span class="badge ${done ? "badge-ok" : ""}">${done ? "Done" : "Open"}</span>
      </div>
    `;
  }).join("");

  const notes = student.notes || [];
  notesList.innerHTML = notes.length
    ? notes
        .map(
          (n) => `
          <div class="stack-item">
            <div class="stack-item-info">
              <strong>${escapeHtml(n.date)}</strong>
              <span>${escapeHtml(n.text)}</span>
            </div>
          </div>
        `,
        )
        .join("")
    : `<div class="empty-state">No mentor notes yet for ${escapeHtml(student.name)}.</div>`;
};

const renderSessionsTable = () => {
  document.querySelector("#mentor-sessions-tbody").innerHTML = state.sessions
    .map(
      (s) => `
      <tr>
        <td><span class="cell-primary">${escapeHtml(s.title)}</span><span class="cell-sub">${escapeHtml(s.track)}</span></td>
        <td>${escapeHtml(s.student)}</td>
        <td>${escapeHtml(s.day)}<span class="cell-sub">${escapeHtml(s.time)}</span></td>
        <td><span class="${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span></td>
        <td>
          <div class="row-actions">
            ${
              s.status === "Scheduled"
                ? `<button class="btn btn-sm btn-ok" type="button" data-complete-session="${escapeHtml(s.id)}">Mark done</button>
                   <button class="btn btn-sm" type="button" data-reschedule-session="${escapeHtml(s.id)}">Reschedule</button>`
                : `<span class="cell-sub">Completed</span>`
            }
          </div>
        </td>
      </tr>
    `,
    )
    .join("");
};

const populateStudentSelects = () => {
  const opts = state.students
    .map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === selectedStudentId ? "selected" : ""}>${escapeHtml(s.name)} (${escapeHtml(s.track)})</option>`)
    .join("");
  const pSelect = document.querySelector("#mentor-progress-student");
  if (pSelect) pSelect.innerHTML = opts;

  const msSelect = document.querySelector("#ms-student");
  if (msSelect) {
    msSelect.innerHTML = state.students
      .map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`)
      .join("");
  }
};

const fillProfileForm = () => {
  const mentor = getActiveMentor();
  document.querySelector("#mp-name").value = mentor.name || "";
  document.querySelector("#mp-specialty").value = mentor.specialty || "";
  document.querySelector("#mp-availability").value = mentor.availability || "";
  document.querySelector("#mp-bio").value = mentor.bio || "";
};

const shell = initShell(() => renderAll());

document.querySelector("#mentor-student-search")?.addEventListener("input", renderStudentsTable);
document.querySelector("#mentor-progress-student")?.addEventListener("change", (e) => {
  selectedStudentId = e.target.value;
  renderProgressTracker();
});

document.addEventListener("click", (event) => {
  const openModal = event.target.closest("[data-open-modal]");
  if (openModal) {
    document.querySelector(`#${openModal.dataset.openModal}`)?.showModal();
    return;
  }

  const openProg = event.target.closest("[data-open-progress]");
  if (openProg) {
    selectedStudentId = openProg.dataset.openProgress;
    shell.activateView("progress");
    return;
  }

  if (event.target.closest("[data-video-preview]")) {
    toast("Live video calling will be added when the backend is connected.");
    return;
  }

  const doneBtn = event.target.closest("[data-complete-session]");
  if (doneBtn) {
    const ss = state.sessions.find((x) => x.id === doneBtn.dataset.completeSession);
    if (ss) {
      ss.status = "Completed";
      saveState(state);
      renderAll();
      toast("Session marked completed.");
    }
    return;
  }

  const reschedBtn = event.target.closest("[data-reschedule-session]");
  if (reschedBtn) {
    const ss = state.sessions.find((x) => x.id === reschedBtn.dataset.rescheduleSession);
    if (ss) {
      ss.status = "Rescheduled";
      saveState(state);
      renderAll();
      toast("Session marked rescheduled (demo).");
    }
  }
});

document.addEventListener("change", (event) => {
  const toggle = event.target.closest("[data-toggle-milestone]");
  if (!toggle) return;
  const student = getSelectedStudent();
  if (!student) return;
  const id = toggle.dataset.toggleMilestone;
  const set = new Set(student.completedMilestones || []);
  if (toggle.checked) set.add(id);
  else set.delete(id);
  student.completedMilestones = Array.from(set);
  saveState(state);
  renderAll();
  toast(`Updated progress for ${student.name}.`);
});

document.querySelector("#mentor-note-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const student = getSelectedStudent();
  const input = document.querySelector("#mentor-note-input");
  const text = input.value.trim();
  if (!student || !text) return;
  student.notes = student.notes || [];
  student.notes.unshift({ date: "Just now", text });
  saveState(state);
  input.value = "";
  renderProgressTracker();
  toast("Feedback note added (demo).");
});

document.querySelector("#form-mentor-session")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const studentName = document.querySelector("#ms-student").value;
  const studentObj = state.students.find((s) => s.name === studentName);
  state.sessions.unshift({
    id: makeId("ss"),
    title: document.querySelector("#ms-title").value.trim(),
    student: studentName,
    mentor: getActiveMentor().name,
    track: studentObj?.track || "Tajweed",
    day: document.querySelector("#ms-day").value.trim(),
    time: document.querySelector("#ms-time").value.trim(),
    status: "Scheduled",
  });
  saveState(state);
  e.target.reset();
  document.querySelector("#modal-mentor-session").close();
  renderAll();
  toast("Class scheduled in demo preview.");
});

document.querySelector("#mentor-profile-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const mentor = state.mentors[0];
  if (!mentor) return;
  mentor.name = document.querySelector("#mp-name").value.trim();
  mentor.specialty = document.querySelector("#mp-specialty").value.trim();
  mentor.availability = document.querySelector("#mp-availability").value.trim();
  mentor.bio = document.querySelector("#mp-bio").value.trim();
  saveState(state);
  renderAll();
  toast("Mentor profile updated locally.");
});

document.querySelector("#mentor-reset-btn")?.addEventListener("click", () => {
  state = resetState();
  selectedStudentId = state.students[0]?.id || "";
  renderAll();
  toast("Demo data restored to defaults.");
});

document.querySelectorAll(".portal-dialog").forEach(wireDialogClose);
renderAll();
