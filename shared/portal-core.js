// Shared client-side demo state & UI helpers for Way of Furqan portals.
// All names, schedules, progress records, and amounts are fictional sample data
// stored only in your browser's localStorage for preview purposes.

const STORAGE_KEY = "wof_portal_demo_v1";

export const TRACKS = [
  { id: "Thartheel", arabic: "ترتيل", desc: "Build reading fluency, letter flow, and calm recitation." },
  { id: "Tajweed", arabic: "تجويد", desc: "Master articulation points (Makharij) and recitation rules." },
  { id: "Hifz", arabic: "حفظ", desc: "Structured memorisation with steady daily revision." },
];

export const DEFAULT_MILESTONES = [
  { id: "m1", track: "Thartheel", title: "Letter recognition & vowel marks", sub: "Fatha, Kasra, Damma fluency" },
  { id: "m2", track: "Thartheel", title: "Connecting letters & Sukoon", sub: "Smooth word joining" },
  { id: "m3", track: "Thartheel", title: "Short Surah recitation", sub: "Surah Ad-Duha to An-Nas" },
  { id: "m4", track: "Thartheel", title: "Steady pace & breath control", sub: "1 full Juz uninterrupted" },
  { id: "m5", track: "Tajweed", title: "Makharij al-Huruf basics", sub: "Articulation points overview" },
  { id: "m6", track: "Tajweed", title: "Noon Sakinah & Tanween", sub: "Izhar, Idgham, Iqlab, Ikhfa" },
  { id: "m7", track: "Tajweed", title: "Meem Sakinah & Ghunnah", sub: "Nasal resonance balance" },
  { id: "m8", track: "Tajweed", title: "Madd elongation rules", sub: "Natural and secondary Madd" },
  { id: "m9", track: "Hifz", title: "Surah Al-Fatiha & last 10 Surahs", sub: "Foundation memorisation" },
  { id: "m10", track: "Hifz", title: "Juz Amma — first half", sub: "Daily new lesson + Sabqi" },
  { id: "m11", track: "Hifz", title: "Juz Amma — full revision", sub: "Verified with mentor" },
  { id: "m12", track: "Hifz", title: "Weekly Manzil revision cycle", sub: "Consistent retention habit" },
];

export function createSeedState() {
  return {
    students: [
      {
        id: "st-1",
        name: "Amina Rahman",
        username: "amina_demo",
        email: "amina@example.invalid",
        whatsapp: "+91 90000 00101",
        track: "Tajweed",
        level: "Intermediate",
        mentor: "Ustadh Bilal",
        attendance: 94,
        status: "Active",
        plan: "Monthly ₹499",
        completedMilestones: ["m1", "m2", "m3", "m4", "m5", "m6", "m9"],
        notes: [
          { date: "Today", text: "Strong clarity on Ikhfa letters. Practice Madd Munfasil for next class." },
          { date: "3 days ago", text: "Completed Surah Al-Mulk opening verses with steady pacing." },
        ],
      },
      {
        id: "st-2",
        name: "Yusuf Karim",
        username: "yusuf_demo",
        email: "yusuf@example.invalid",
        whatsapp: "+91 90000 00102",
        track: "Hifz",
        level: "Juz Amma",
        mentor: "Ustadha Maryam",
        attendance: 90,
        status: "Active",
        plan: "Monthly ₹499",
        completedMilestones: ["m1", "m2", "m3", "m9", "m10"],
        notes: [
          { date: "Yesterday", text: "Revise Surah An-Naba ayat 1–20 before Thursday class." },
        ],
      },
      {
        id: "st-3",
        name: "Zayd Ali",
        username: "zayd_demo",
        email: "zayd@example.invalid",
        whatsapp: "+91 90000 00103",
        track: "Thartheel",
        level: "Foundation",
        mentor: "Ustadh Bilal",
        attendance: 86,
        status: "Active",
        plan: "Monthly ₹499",
        completedMilestones: ["m1", "m2"],
        notes: [
          { date: "2 days ago", text: "Great progress on joining three-letter words smoothly." },
        ],
      },
      {
        id: "st-4",
        name: "Hana Siddiqui",
        username: "hana_demo",
        email: "hana@example.invalid",
        whatsapp: "+91 90000 00104",
        track: "Tajweed",
        level: "Beginner",
        mentor: "Ustadha Maryam",
        attendance: 96,
        status: "Paused",
        plan: "Monthly ₹499",
        completedMilestones: ["m1", "m2", "m3", "m5"],
        notes: [],
      },
    ],
    mentors: [
      {
        id: "mt-1",
        name: "Ustadh Bilal",
        username: "bilal_mentor",
        email: "bilal@example.invalid",
        whatsapp: "+91 90000 00201",
        role: "Mentor",
        specialty: "Tajweed & Thartheel",
        status: "Approved",
        bio: "Dedicated Quran educator focusing on calm recitation, clear Makharij, and steady weekly habits.",
        availability: "Mon–Sat · 6:00 AM – 10:00 AM & 5:00 PM – 9:00 PM IST",
      },
      {
        id: "mt-2",
        name: "Ustadha Maryam",
        username: "maryam_mentor",
        email: "maryam@example.invalid",
        whatsapp: "+91 90000 00202",
        role: "Mentor",
        specialty: "Hifz & Revision",
        status: "Approved",
        bio: "Guides learners and families through structured Juz Amma memorisation and consistent revision cycles.",
        availability: "Mon–Fri · 4:00 PM – 8:30 PM IST",
      },
      {
        id: "mt-3",
        name: "Ustadh Idris",
        username: "idris_apply",
        email: "idris@example.invalid",
        whatsapp: "+91 90000 00203",
        role: "Mentor",
        specialty: "Thartheel & Kids",
        status: "Pending",
        bio: "Applicant focused on gentle beginner recitation for young learners.",
        availability: "Weekends & Evenings IST",
      },
      {
        id: "mt-4",
        name: "Salma Noor",
        username: "salma_staff",
        email: "salma@example.invalid",
        whatsapp: "+91 90000 00204",
        role: "Staff",
        specialty: "Student Onboarding",
        status: "Approved",
        bio: "Coordinates onboarding messages and parent scheduling support.",
        availability: "Mon–Sat · 10:00 AM – 6:00 PM IST",
      },
    ],
    sessions: [
      { id: "ss-1", title: "Noon Sakinah Practice", student: "Amina Rahman", mentor: "Ustadh Bilal", track: "Tajweed", day: "Today", time: "6:30 PM IST", status: "Scheduled" },
      { id: "ss-2", title: "Surah An-Naba Review", student: "Yusuf Karim", mentor: "Ustadha Maryam", track: "Hifz", day: "Today", time: "7:30 PM IST", status: "Scheduled" },
      { id: "ss-3", title: "Sukoon & Joining Drill", student: "Zayd Ali", mentor: "Ustadh Bilal", track: "Thartheel", day: "Tomorrow", time: "6:00 PM IST", status: "Scheduled" },
      { id: "ss-4", title: "Makharij Assessment", student: "Amina Rahman", mentor: "Ustadh Bilal", track: "Tajweed", day: "2 days ago", time: "6:30 PM IST", status: "Completed" },
      { id: "ss-5", title: "Juz Amma Sabqi Check", student: "Yusuf Karim", mentor: "Ustadha Maryam", track: "Hifz", day: "3 days ago", time: "7:30 PM IST", status: "Completed" },
    ],
    payments: [
      { id: "pay-1", ref: "DEMO_PAY_1041", student: "Amina Rahman", plan: "Monthly Plan", amount: 499, date: "Jan 01, 2027", status: "Captured" },
      { id: "pay-2", ref: "DEMO_PAY_1040", student: "Yusuf Karim", plan: "Monthly Plan", amount: 499, date: "Dec 28, 2026", status: "Captured" },
      { id: "pay-3", ref: "DEMO_PAY_1039", student: "Zayd Ali", plan: "Monthly Plan", amount: 499, date: "Dec 24, 2026", status: "Captured" },
      { id: "pay-4", ref: "DEMO_PAY_1038", student: "Hana Siddiqui", plan: "Monthly Plan", amount: 499, date: "Dec 19, 2026", status: "Pending" },
      { id: "pay-5", ref: "DEMO_PAY_1037", student: "Sample Renewal", plan: "Monthly Plan", amount: 499, date: "Dec 10, 2026", status: "Refunded" },
    ],
    familyProfile: {
      studentName: "Amina Rahman",
      parentName: "Tariq Rahman",
      whatsapp: "+91 90000 00101",
      email: "family@example.invalid",
      preferredTime: "Evenings (6:00 PM – 8:00 PM IST)",
      reminderNote: "WhatsApp class reminders enabled (preview only).",
    },
    monthlyRevenueSeries: [
      { label: "Aug", value: 3992 },
      { label: "Sep", value: 4990 },
      { label: "Oct", value: 5988 },
      { label: "Nov", value: 6487 },
      { label: "Dec", value: 7485 },
      { label: "Jan", value: 8982 },
    ],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    return { ...createSeedState(), ...parsed };
  } catch {
    return createSeedState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted preview browsers
  }
}

export function resetState() {
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function calcProgress(student, track = null) {
  const doneSet = new Set(student?.completedMilestones || []);
  const relevant = track
    ? DEFAULT_MILESTONES.filter((m) => m.track === track)
    : DEFAULT_MILESTONES;
  if (!relevant.length) return 0;
  const completed = relevant.filter((m) => doneSet.has(m.id)).length;
  return Math.round((completed / relevant.length) * 100);
}

export function statusBadgeClass(status) {
  const s = String(status ?? "").toLowerCase();
  if (["active", "approved", "completed", "captured"].includes(s)) return "badge badge-ok";
  if (["pending", "scheduled", "rescheduled"].includes(s)) return "badge badge-warn";
  if (["paused", "declined", "refunded", "suspended"].includes(s)) return "badge badge-danger";
  return "badge";
}

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

export function makeId(prefix) {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function initToast() {
  let el = document.querySelector("#portal-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "portal-toast";
    el.className = "portal-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  let timer;
  return (message) => {
    clearTimeout(timer);
    el.textContent = message;
    el.classList.add("is-open");
    timer = setTimeout(() => el.classList.remove("is-open"), 2800);
  };
}

export function initShell(onViewChange) {
  const sidebar = document.querySelector(".portal-sidebar");
  const backdrop = document.querySelector("#sidebar-backdrop");
  const menuBtn = document.querySelector("#mobile-menu-btn");
  const topbarTitle = document.querySelector("#topbar-title");
  const navButtons = Array.from(document.querySelectorAll("[data-nav]"));
  const panels = Array.from(document.querySelectorAll("[data-view]"));

  const closeSidebar = () => {
    sidebar?.classList.remove("is-open");
    if (backdrop) backdrop.hidden = true;
    menuBtn?.setAttribute("aria-expanded", "false");
  };

  menuBtn?.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("is-open");
    if (backdrop) backdrop.hidden = !isOpen;
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  backdrop?.addEventListener("click", closeSidebar);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && sidebar?.classList.contains("is-open")) {
      closeSidebar();
    }
  });

  const activateView = (viewId) => {
    navButtons.forEach((btn) => {
      const active = btn.dataset.nav === viewId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-current", active ? "page" : "false");
      if (active && topbarTitle) {
        topbarTitle.textContent = btn.dataset.title || btn.textContent.trim();
      }
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.view !== viewId;
    });
    closeSidebar();
    onViewChange?.(viewId);
  };

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateView(btn.dataset.nav));
  });

  document.querySelectorAll("[data-jump]").forEach((el) => {
    el.addEventListener("click", () => activateView(el.dataset.jump));
  });

  hydrateLogoMarks();
  return { activateView };
}

export function hydrateLogoMarks() {
  const imgs = document.querySelectorAll(".js-portal-logo");
  if (!imgs.length) return;
  const loader = new Image();
  loader.onload = () => {
    const w = loader.naturalWidth;
    const h = loader.naturalHeight;
    if (!w || !h) return;
    const work = document.createElement("canvas");
    work.width = w;
    work.height = h;
    const ctx = work.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(loader, 0, 0);
    let data;
    try {
      data = ctx.getImageData(0, 0, w, h).data;
    } catch {
      return;
    }
    let minX = w, minY = h, maxX = 0, maxY = 0;
    const mask = new Uint8ClampedArray(w * h);
    for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const a = lum <= 72 ? 255 : lum < 176 ? Math.round(((176 - lum) / 104) * 255) : 0;
      mask[p] = a;
      if (a > 24) {
        const x = p % w;
        const y = (p - x) / w;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (maxX <= minX || maxY <= minY) return;
    const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.12);
    const cropX = Math.max(0, minX - pad);
    const cropY = Math.max(0, minY - pad);
    const cropW = Math.min(w - cropX, maxX - minX + 1 + pad * 2);
    const cropH = Math.min(h - cropY, maxY - minY + 1 + pad * 2);
    const size = Math.max(cropW, cropH);
    const ox = Math.round((size - cropW) / 2);
    const oy = Math.round((size - cropH) / 2);
    const out = document.createElement("canvas");
    out.width = size;
    out.height = size;
    const octx = out.getContext("2d");
    const layer = octx.createImageData(size, size);
    const ld = layer.data;
    for (let y = 0; y < cropH; y += 1) {
      for (let x = 0; x < cropW; x += 1) {
        const a = mask[(cropY + y) * w + (cropX + x)];
        if (!a) continue;
        const idx = ((oy + y) * size + (ox + x)) * 4;
        ld[idx] = 246;
        ld[idx + 1] = 246;
        ld[idx + 2] = 250;
        ld[idx + 3] = a;
      }
    }
    octx.putImageData(layer, 0, 0);
    const url = out.toDataURL("image/png");
    imgs.forEach((img) => {
      img.src = url;
      img.classList.add("is-clean");
    });
  };
  loader.src = "../../assets/logo.jpeg";
}

export function wireDialogClose(dialog) {
  if (!dialog) return;
  dialog.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => dialog.close());
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}
