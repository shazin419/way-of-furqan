import {
  TRACKS,
  calcProgress,
  escapeHtml,
  formatINR,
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
let studentTrackFilter = "All";
let paymentStatusFilter = "All";

const renderAll = () => {
  const activeStudents = state.students.filter((s) => s.status === "Active");
  const approvedMentors = state.mentors.filter((m) => m.status === "Approved");
  const pendingMentors = state.mentors.filter((m) => m.status === "Pending");
  const capturedTotal = state.payments
    .filter((p) => p.status === "Captured")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  document.querySelector("#nav-student-count").textContent = String(state.students.length);
  document.querySelector("#nav-pending-count").textContent = String(pendingMentors.length);

  // Overview KPIs
  document.querySelector("#admin-kpi-grid").innerHTML = `
    <article class="kpi-card">
      <p class="kpi-label">Active Students</p>
      <p class="kpi-value">${activeStudents.length}</p>
      <p class="kpi-meta">${state.students.length} total demo learners</p>
    </article>
    <article class="kpi-card">
      <p class="kpi-label">Approved Team</p>
      <p class="kpi-value">${approvedMentors.length}</p>
      <p class="kpi-meta">${pendingMentors.length} pending review</p>
    </article>
    <article class="kpi-card">
      <p class="kpi-label">Captured Revenue</p>
      <p class="kpi-value">${escapeHtml(formatINR(capturedTotal))}</p>
      <p class="kpi-meta">Sample ₹499/mo entries</p>
    </article>
    <article class="kpi-card">
      <p class="kpi-label">Scheduled Classes</p>
      <p class="kpi-value">${state.sessions.filter((s) => s.status === "Scheduled").length}</p>
      <p class="kpi-meta">${state.sessions.filter((s) => s.status === "Completed").length} completed</p>
    </article>
  `;

  // Revenue bar chart
  const maxRev = Math.max(...state.monthlyRevenueSeries.map((r) => r.value), 1);
  document.querySelector("#admin-revenue-chart").innerHTML = state.monthlyRevenueSeries
    .map((item) => {
      const pct = Math.max(12, Math.round((item.value / maxRev) * 100));
      return `
        <div class="bar-col">
          <span class="bar-val">₹${Math.round(item.value / 100) / 10}k</span>
          <div class="bar-track"><div class="bar-fill" style="height: ${pct}%"></div></div>
          <span class="bar-lbl">${escapeHtml(item.label)}</span>
        </div>
      `;
    })
    .join("");

  // Pending approvals panel
  const pendingEl = document.querySelector("#admin-pending-list");
  if (!pendingMentors.length) {
    pendingEl.innerHTML = `<div class="empty-state">All mentor applications reviewed.</div>`;
  } else {
    pendingEl.innerHTML = pendingMentors
      .map(
        (m) => `
        <div class="stack-item">
          <div class="stack-item-info">
            <strong>${escapeHtml(m.name)}</strong>
            <span>${escapeHtml(m.specialty)} &middot; ${escapeHtml(m.email)}</span>
          </div>
          <div class="row-actions">
            <button class="btn btn-sm btn-ok" type="button" data-approve-mentor="${escapeHtml(m.id)}">Approve</button>
            <button class="btn btn-sm btn-danger" type="button" data-decline-mentor="${escapeHtml(m.id)}">Decline</button>
          </div>
        </div>
      `,
      )
      .join("");
  }

  // Track progress snapshot
  document.querySelector("#admin-track-bars").innerHTML = TRACKS.map((t) => {
    const enrolled = state.students.filter((s) => s.track === t.id);
    const avg = enrolled.length
      ? Math.round(enrolled.reduce((sum, s) => sum + calcProgress(s, t.id), 0) / enrolled.length)
      : 0;
    return `
      <div class="progress-row">
        <div class="progress-meta">
          <strong>${escapeHtml(t.id)} <span style="color:var(--muted);font-weight:400;">(${enrolled.length} learners)</span></strong>
          <span>${avg}%</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${avg}%"></div></div>
      </div>
    `;
  }).join("");

  // Upcoming sessions preview
  const upcoming = state.sessions.filter((s) => s.status === "Scheduled").slice(0, 4);
  document.querySelector("#admin-upcoming-list").innerHTML = upcoming.length
    ? upcoming
        .map(
          (s) => `
          <div class="stack-item">
            <div class="stack-item-info">
              <strong>${escapeHtml(s.title)}</strong>
              <span>${escapeHtml(s.student)} &middot; ${escapeHtml(s.mentor)} &middot; ${escapeHtml(s.day)}, ${escapeHtml(s.time)}</span>
            </div>
            <span class="${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span>
          </div>
        `,
        )
        .join("")
    : `<div class="empty-state">No upcoming sessions scheduled.</div>`;

  renderStudentsTable();
  renderMentorsTable();
  renderCoursesGrid();
  renderSessionsTable();
  renderPaymentsView();
  populateFormSelects();
};

const renderStudentsTable = () => {
  const query = (document.querySelector("#student-search")?.value || "").trim().toLowerCase();
  const list = state.students.filter((s) => {
    const matchTrack = studentTrackFilter === "All" || s.track === studentTrackFilter;
    const matchQuery =
      !query ||
      s.name.toLowerCase().includes(query) ||
      (s.email || "").toLowerCase().includes(query) ||
      s.mentor.toLowerCase().includes(query);
    return matchTrack && matchQuery;
  });

  const tbody = document.querySelector("#admin-students-tbody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No matching students found.</td></tr>`;
    return;
  }

  tbody.innerHTML = list
    .map((s) => {
      const pct = calcProgress(s);
      return `
        <tr>
          <td>
            <span class="cell-primary">${escapeHtml(s.name)}</span>
            <span class="cell-sub">${escapeHtml(s.email || s.username)} &middot; ${escapeHtml(s.whatsapp || "—")}</span>
          </td>
          <td>${escapeHtml(s.track)}</td>
          <td>${escapeHtml(s.mentor)}</td>
          <td>
            <div class="progress-inline">
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <span>${pct}%</span>
            </div>
          </td>
          <td><span class="${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span></td>
          <td>
            <div class="row-actions">
              <button class="btn btn-sm" type="button" data-toggle-student="${escapeHtml(s.id)}">${s.status === "Active" ? "Pause" : "Activate"}</button>
              <button class="btn btn-sm btn-danger" type="button" data-delete-student="${escapeHtml(s.id)}">Remove</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
};

const renderMentorsTable = () => {
  const tbody = document.querySelector("#admin-mentors-tbody");
  tbody.innerHTML = state.mentors
    .map(
      (m) => `
      <tr>
        <td>
          <span class="cell-primary">${escapeHtml(m.name)}</span>
          <span class="cell-sub">${escapeHtml(m.email)} &middot; ${escapeHtml(m.whatsapp || "—")}</span>
        </td>
        <td><span class="badge">${escapeHtml(m.role)}</span></td>
        <td>${escapeHtml(m.specialty)}</td>
        <td><span class="${statusBadgeClass(m.status)}">${escapeHtml(m.status)}</span></td>
        <td>
          <div class="row-actions">
            ${
              m.status === "Pending"
                ? `<button class="btn btn-sm btn-ok" type="button" data-approve-mentor="${escapeHtml(m.id)}">Approve</button>
                   <button class="btn btn-sm btn-danger" type="button" data-decline-mentor="${escapeHtml(m.id)}">Decline</button>`
                : `<button class="btn btn-sm btn-danger" type="button" data-remove-mentor="${escapeHtml(m.id)}">Remove</button>`
            }
          </div>
        </td>
      </tr>
    `,
    )
    .join("");
};

const renderCoursesGrid = () => {
  document.querySelector("#admin-courses-grid").innerHTML = TRACKS.map((t) => {
    const enrolled = state.students.filter((s) => s.track === t.id);
    const avg = enrolled.length
      ? Math.round(enrolled.reduce((sum, s) => sum + calcProgress(s, t.id), 0) / enrolled.length)
      : 0;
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
          <div class="progress-meta"><strong>${enrolled.length} enrolled</strong><span>${avg}% avg</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${avg}%"></div></div>
        </div>
      </article>
    `;
  }).join("");
};

const renderSessionsTable = () => {
  const tbody = document.querySelector("#admin-sessions-tbody");
  tbody.innerHTML = state.sessions
    .map(
      (s) => `
      <tr>
        <td><span class="cell-primary">${escapeHtml(s.title)}</span><span class="cell-sub">${escapeHtml(s.track)}</span></td>
        <td>${escapeHtml(s.student)}</td>
        <td>${escapeHtml(s.mentor)}</td>
        <td>${escapeHtml(s.day)}<span class="cell-sub">${escapeHtml(s.time)}</span></td>
        <td><span class="${statusBadgeClass(s.status)}">${escapeHtml(s.status)}</span></td>
        <td>
          <div class="row-actions">
            ${
              s.status === "Scheduled"
                ? `<button class="btn btn-sm btn-ok" type="button" data-complete-session="${escapeHtml(s.id)}">Mark done</button>`
                : ""
            }
            <button class="btn btn-sm btn-danger" type="button" data-delete-session="${escapeHtml(s.id)}">Delete</button>
          </div>
        </td>
      </tr>
    `,
    )
    .join("");
};

const renderPaymentsView = () => {
  const captured = state.payments.filter((p) => p.status === "Captured");
  const pending = state.payments.filter((p) => p.status === "Pending");
  const refunded = state.payments.filter((p) => p.status === "Refunded");
  const capturedSum = captured.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  document.querySelector("#admin-payment-kpis").innerHTML = `
    <article class="kpi-card"><p class="kpi-label">Captured Volume</p><p class="kpi-value">${escapeHtml(formatINR(capturedSum))}</p><p class="kpi-meta">${captured.length} sample payments</p></article>
    <article class="kpi-card"><p class="kpi-label">Active Plans</p><p class="kpi-value">${state.students.filter((s) => s.status === "Active").length}</p><p class="kpi-meta">₹499 / month preview</p></article>
    <article class="kpi-card"><p class="kpi-label">Pending</p><p class="kpi-value">${pending.length}</p><p class="kpi-meta">Awaiting confirmation</p></article>
    <article class="kpi-card"><p class="kpi-label">Refunded</p><p class="kpi-value">${refunded.length}</p><p class="kpi-meta">Sample history</p></article>
  `;

  const query = (document.querySelector("#payment-search")?.value || "").trim().toLowerCase();
  const list = state.payments.filter((p) => {
    const matchStatus = paymentStatusFilter === "All" || p.status === paymentStatusFilter;
    const matchQuery =
      !query || p.ref.toLowerCase().includes(query) || p.student.toLowerCase().includes(query);
    return matchStatus && matchQuery;
  });

  const tbody = document.querySelector("#admin-payments-tbody");
  tbody.innerHTML = list.length
    ? list
        .map(
          (p) => `
          <tr>
            <td><span class="cell-primary">${escapeHtml(p.ref)}</span></td>
            <td>${escapeHtml(p.student)}</td>
            <td>${escapeHtml(p.plan)}</td>
            <td>${escapeHtml(formatINR(p.amount))}</td>
            <td>${escapeHtml(p.date)}</td>
            <td><span class="${statusBadgeClass(p.status)}">${escapeHtml(p.status)}</span></td>
          </tr>
        `,
        )
        .join("")
    : `<tr><td colspan="6" class="empty-state">No matching payments found.</td></tr>`;
};

const populateFormSelects = () => {
  const mentorOpts = state.mentors
    .filter((m) => m.status === "Approved")
    .map((m) => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}</option>`)
    .join("");
  const studentOpts = state.students
    .map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`)
    .join("");
  const stMentor = document.querySelector("#st-mentor");
  const ssMentor = document.querySelector("#ss-mentor");
  const ssStudent = document.querySelector("#ss-student");
  if (stMentor) stMentor.innerHTML = mentorOpts || `<option value="Unassigned">Unassigned</option>`;
  if (ssMentor) ssMentor.innerHTML = mentorOpts || `<option value="Unassigned">Unassigned</option>`;
  if (ssStudent) ssStudent.innerHTML = studentOpts || `<option value="Sample Learner">Sample Learner</option>`;
};

/* Global delegated actions */
document.addEventListener("click", (event) => {
  const openBtn = event.target.closest("[data-open-modal]");
  if (openBtn) {
    document.querySelector(`#${openBtn.dataset.openModal}`)?.showModal();
    return;
  }

  const approveBtn = event.target.closest("[data-approve-mentor]");
  if (approveBtn) {
    const m = state.mentors.find((x) => x.id === approveBtn.dataset.approveMentor);
    if (m) {
      m.status = "Approved";
      saveState(state);
      renderAll();
      toast(`${m.name} approved (demo).`);
    }
    return;
  }

  const declineBtn = event.target.closest("[data-decline-mentor]");
  if (declineBtn) {
    const m = state.mentors.find((x) => x.id === declineBtn.dataset.declineMentor);
    if (m) {
      m.status = "Declined";
      saveState(state);
      renderAll();
      toast(`${m.name} marked declined (demo).`);
    }
    return;
  }

  const removeMentorBtn = event.target.closest("[data-remove-mentor]");
  if (removeMentorBtn) {
    state.mentors = state.mentors.filter((x) => x.id !== removeMentorBtn.dataset.removeMentor);
    saveState(state);
    renderAll();
    toast("Team member removed from demo state.");
    return;
  }

  const toggleSt = event.target.closest("[data-toggle-student]");
  if (toggleSt) {
    const s = state.students.find((x) => x.id === toggleSt.dataset.toggleStudent);
    if (s) {
      s.status = s.status === "Active" ? "Paused" : "Active";
      saveState(state);
      renderAll();
      toast(`${s.name} is now ${s.status}.`);
    }
    return;
  }

  const delSt = event.target.closest("[data-delete-student]");
  if (delSt) {
    state.students = state.students.filter((x) => x.id !== delSt.dataset.deleteStudent);
    saveState(state);
    renderAll();
    toast("Student removed from demo preview.");
    return;
  }

  const doneSs = event.target.closest("[data-complete-session]");
  if (doneSs) {
    const ss = state.sessions.find((x) => x.id === doneSs.dataset.completeSession);
    if (ss) {
      ss.status = "Completed";
      saveState(state);
      renderAll();
      toast("Session marked completed.");
    }
    return;
  }

  const delSs = event.target.closest("[data-delete-session]");
  if (delSs) {
    state.sessions = state.sessions.filter((x) => x.id !== delSs.dataset.deleteSession);
    saveState(state);
    renderAll();
    toast("Session removed.");
  }
});

/* Search & Filter listeners */
document.querySelector("#student-search")?.addEventListener("input", renderStudentsTable);
document.querySelector("#payment-search")?.addEventListener("input", renderPaymentsView);

document.querySelector("#student-track-filters")?.addEventListener("click", (e) => {
  const pill = e.target.closest("[data-filter]");
  if (!pill) return;
  studentTrackFilter = pill.dataset.filter;
  document.querySelectorAll("#student-track-filters .tab-pill").forEach((b) => b.classList.toggle("is-active", b === pill));
  renderStudentsTable();
});

document.querySelector("#payment-status-filters")?.addEventListener("click", (e) => {
  const pill = e.target.closest("[data-filter]");
  if (!pill) return;
  paymentStatusFilter = pill.dataset.filter;
  document.querySelectorAll("#payment-status-filters .tab-pill").forEach((b) => b.classList.toggle("is-active", b === pill));
  renderPaymentsView();
});

/* Forms */
document.querySelector("#form-add-student")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const student = {
    id: makeId("st"),
    name: document.querySelector("#st-name").value.trim(),
    username: document.querySelector("#st-username").value.trim(),
    email: document.querySelector("#st-email").value.trim(),
    whatsapp: document.querySelector("#st-whatsapp").value.trim(),
    track: document.querySelector("#st-track").value,
    level: "Foundation",
    mentor: document.querySelector("#st-mentor").value,
    attendance: 100,
    status: "Active",
    plan: "Monthly ₹499",
    completedMilestones: ["m1"],
    notes: [],
  };
  state.students.unshift(student);
  saveState(state);
  e.target.reset();
  document.querySelector("#modal-add-student").close();
  renderAll();
  toast(`Added ${student.name} to demo preview.`);
});

document.querySelector("#form-add-staff")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const member = {
    id: makeId("mt"),
    name: document.querySelector("#sf-name").value.trim(),
    username: document.querySelector("#sf-username").value.trim(),
    email: document.querySelector("#sf-email").value.trim(),
    whatsapp: document.querySelector("#sf-whatsapp").value.trim(),
    role: document.querySelector("#sf-role").value,
    specialty: document.querySelector("#sf-specialty").value.trim() || "General",
    status: "Approved",
    bio: "Added in demo preview.",
    availability: "TBD",
  };
  state.mentors.unshift(member);
  saveState(state);
  e.target.reset();
  document.querySelector("#modal-add-staff").close();
  renderAll();
  toast(`Added ${member.name} (${member.role}). Connect Supabase to send live invites.`);
});

document.querySelector("#form-add-session")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const studentName = document.querySelector("#ss-student").value;
  const studentObj = state.students.find((s) => s.name === studentName);
  state.sessions.unshift({
    id: makeId("ss"),
    title: document.querySelector("#ss-title").value.trim(),
    student: studentName,
    mentor: document.querySelector("#ss-mentor").value,
    track: studentObj?.track || "Tajweed",
    day: document.querySelector("#ss-day").value.trim(),
    time: document.querySelector("#ss-time").value.trim(),
    status: "Scheduled",
  });
  saveState(state);
  e.target.reset();
  document.querySelector("#modal-add-session").close();
  renderAll();
  toast("Class scheduled in demo preview.");
});

document.querySelector("#reset-demo-btn")?.addEventListener("click", () => {
  state = resetState();
  renderAll();
  toast("Demo data restored to defaults.");
});

document.querySelectorAll(".portal-dialog").forEach(wireDialogClose);
initShell(() => renderAll());
renderAll();
