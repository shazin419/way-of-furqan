import {
  DEFAULT_MILESTONES,
  TRACKS,
  calcProgress,
  escapeHtml,
  formatINR,
  initShell,
  initToast,
  loadState,
  resetState,
  saveState,
  statusBadgeClass,
} from "../../shared/portal-core.js";

let state = loadState();
const toast = initToast();
let activeTrackFilter = "All";

const getStudent = () => state.students[0];

const renderAll = () => {
  const student = getStudent();
  if (!student) return;

  const overall = calcProgress(student);
  const mySessions = state.sessions.filter((s) => s.student === student.name);
  const upcoming = mySessions.filter((s) => s.status === "Scheduled");

  const greeting = document.querySelector("#student-greeting");
  if (greeting) greeting.textContent = `Assalamu Alaikum, ${student.name}`;

  document.querySelector("#student-kpi-grid").innerHTML = `
    <article class="kpi-card"><p class="kpi-label">Overall Progress</p><p class="kpi-value">${overall}%</p><p class="kpi-meta">${(student.completedMilestones || []).length} of ${DEFAULT_MILESTONES.length} milestones</p></article>
    <article class="kpi-card"><p class="kpi-label">Next Class</p><p class="kpi-value" style="font-size:24px;">${escapeHtml(upcoming[0]?.day || "TBD")}</p><p class="kpi-meta">${escapeHtml(upcoming[0]?.time || "No class scheduled")}</p></article>
    <article class="kpi-card"><p class="kpi-label">Attendance</p><p class="kpi-value">${escapeHtml(student.attendance)}%</p><p class="kpi-meta">Mentor: ${escapeHtml(student.mentor)}</p></article>
    <article class="kpi-card"><p class="kpi-label">Active Plan</p><p class="kpi-value" style="font-size:26px;">₹499/mo</p><p class="kpi-meta">Demo preview status</p></article>
  `;

  // Track progress bars
  document.querySelector("#student-track-bars").innerHTML = TRACKS.map((t) => {
    const pct = calcProgress(student, t.id);
    return `
      <div class="progress-row">
        <div class="progress-meta"><strong>${escapeHtml(t.id)} <span style="color:var(--muted);font-family:var(--arabic);font-weight:400;margin-left:6px;">${escapeHtml(t.arabic)}</span></strong><span>${pct}%</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join("");

  // Upcoming classes
  document.querySelector("#student-upcoming-list").innerHTML = upcoming.length
    ? upcoming
        .slice(0, 3)
        .map(
          (s) => `
          <div class="stack-item">
            <div class="stack-item-info">
              <strong>${escapeHtml(s.title)}</strong>
              <span>${escapeHtml(s.mentor)} &middot; ${escapeHtml(s.day)}, ${escapeHtml(s.time)}</span>
            </div>
            <span class="${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span>
          </div>
        `,
        )
        .join("")
    : `<div class="empty-state">No upcoming classes scheduled right now.</div>`;

  // Mentor notes
  const notes = student.notes || [];
  document.querySelector("#student-overview-notes").innerHTML = notes.length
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
    : `<div class="empty-state">No mentor notes yet.</div>`;

  // Courses grid
  document.querySelector("#student-courses-grid").innerHTML = TRACKS.map((t) => {
    const pct = calcProgress(student, t.id);
    const trackCount = DEFAULT_MILESTONES.filter((m) => m.track === t.id).length;
    return `
      <article class="track-card">
        <div class="track-head">
          <div>
            <h3>${escapeHtml(t.id)}</h3>
            <p>${escapeHtml(t.desc)}</p>
          </div>
          <span class="track-arabic" lang="ar" dir="rtl">${escapeHtml(t.arabic)}</span>
        </div>
        <div class="progress-row">
          <div class="progress-meta"><strong>${trackCount} milestones</strong><span>${pct}%</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <button class="btn btn-sm" type="button" data-open-track="${escapeHtml(t.id)}">View milestones</button>
      </article>
    `;
  }).join("");

  renderMilestones();

  // Sessions table
  const tbody = document.querySelector("#student-sessions-tbody");
  const sessionList = mySessions.length ? mySessions : state.sessions.slice(0, 3);
  tbody.innerHTML = sessionList
    .map(
      (s) => `
      <tr>
        <td><span class="cell-primary">${escapeHtml(s.title)}</span></td>
        <td>${escapeHtml(s.track)}</td>
        <td>${escapeHtml(s.mentor)}</td>
        <td>${escapeHtml(s.day)}<span class="cell-sub">${escapeHtml(s.time)}</span></td>
        <td><span class="${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span></td>
      </tr>
    `,
    )
    .join("");

  // Billing history
  const billing = state.payments.slice(0, 3);
  document.querySelector("#student-billing-list").innerHTML = billing
    .map(
      (p) => `
      <div class="stack-item">
        <div class="stack-item-info">
          <strong>${escapeHtml(p.plan)} &middot; ${escapeHtml(formatINR(p.amount))}</strong>
          <span>${escapeHtml(p.date)} &middot; Ref: ${escapeHtml(p.ref)}</span>
        </div>
        <span class="${statusBadgeClass(p.status)}">${escapeHtml(p.status)}</span>
      </div>
    `,
    )
    .join("");

  // Profile form
  const fp = state.familyProfile || {};
  document.querySelector("#fp-student").value = student.name || fp.studentName || "";
  document.querySelector("#fp-parent").value = fp.parentName || "";
  document.querySelector("#fp-whatsapp").value = fp.whatsapp || student.whatsapp || "";
  document.querySelector("#fp-email").value = fp.email || student.email || "";
  document.querySelector("#fp-time").value = fp.preferredTime || "";
};

const renderMilestones = () => {
  const student = getStudent();
  if (!student) return;
  const doneSet = new Set(student.completedMilestones || []);
  const items =
    activeTrackFilter === "All"
      ? DEFAULT_MILESTONES
      : DEFAULT_MILESTONES.filter((m) => m.track === activeTrackFilter);
  const doneCount = items.filter((m) => doneSet.has(m.id)).length;

  document.querySelector("#student-milestone-summary").textContent =
    `${activeTrackFilter === "All" ? "Overall" : activeTrackFilter}: ${doneCount}/${items.length} milestones completed (${calcProgress(student, activeTrackFilter === "All" ? null : activeTrackFilter)}%)`;

  document.querySelector("#student-milestone-list").innerHTML = items
    .map((m) => {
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
          <span class="badge ${done ? "badge-ok" : ""}">${done ? "Completed" : "Upcoming"}</span>
        </div>
      `;
    })
    .join("");
};

const shell = initShell(() => renderAll());

document.querySelector("#student-track-filter")?.addEventListener("click", (e) => {
  const pill = e.target.closest("[data-track]");
  if (!pill) return;
  activeTrackFilter = pill.dataset.track;
  document.querySelectorAll("#student-track-filter .tab-pill").forEach((b) => b.classList.toggle("is-active", b === pill));
  renderMilestones();
});

document.addEventListener("click", (event) => {
  const trackBtn = event.target.closest("[data-open-track]");
  if (!trackBtn) return;
  activeTrackFilter = trackBtn.dataset.openTrack;
  document.querySelectorAll("#student-track-filter .tab-pill").forEach((b) => b.classList.toggle("is-active", b.dataset.track === activeTrackFilter));
  shell.activateView("progress");
});

document.addEventListener("change", (event) => {
  const toggle = event.target.closest("[data-toggle-milestone]");
  if (!toggle) return;
  const student = getStudent();
  if (!student) return;
  const id = toggle.dataset.toggleMilestone;
  const set = new Set(student.completedMilestones || []);
  if (toggle.checked) set.add(id);
  else set.delete(id);
  student.completedMilestones = Array.from(set);
  saveState(state);
  renderAll();
  toast(toggle.checked ? "Milestone checked off (demo)." : "Milestone reopened.");
});

document.querySelector("#family-profile-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const student = getStudent();
  const newName = document.querySelector("#fp-student").value.trim();
  const oldName = student?.name;
  if (student && newName) {
    student.name = newName;
    student.whatsapp = document.querySelector("#fp-whatsapp").value.trim();
    student.email = document.querySelector("#fp-email").value.trim();
    // Keep linked demo sessions aligned if the learner renamed their display name
    if (oldName && oldName !== newName) {
      state.sessions.forEach((s) => {
        if (s.student === oldName) s.student = newName;
      });
    }
  }
  state.familyProfile = {
    ...state.familyProfile,
    studentName: newName,
    parentName: document.querySelector("#fp-parent").value.trim(),
    whatsapp: document.querySelector("#fp-whatsapp").value.trim(),
    email: document.querySelector("#fp-email").value.trim(),
    preferredTime: document.querySelector("#fp-time").value.trim(),
  };
  saveState(state);
  renderAll();
  toast("Family preferences saved locally.");
});

document.querySelector("#student-reset-btn")?.addEventListener("click", () => {
  state = resetState();
  activeTrackFilter = "All";
  document.querySelectorAll("#student-track-filter .tab-pill").forEach((b) => b.classList.toggle("is-active", b.dataset.track === "All"));
  renderAll();
  toast("Demo data restored to defaults.");
});

renderAll();
