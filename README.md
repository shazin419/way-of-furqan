# Way of Furqan

A modern, dark monochrome Quran learning platform built with plain HTML, CSS, and JavaScript (no build step required), paired with a Supabase Auth & WhatsApp Business backend blueprint.

## What's included

### Public Landing Page (`index.html`)
- Interactive **3D calligraphy logo emblem** with orbital astrolabe rings, pointer/touch drag orbiting, specular glass sheen, and scroll-driven parallax.
- Staggered **3D scroll-reveal animations**, morphing frosted header, scroll progress bar, and subtle celestial dust canvas.
- Full `prefers-reduced-motion: reduce` support and no-JS-safe visibility fallbacks.
- **Thartheel (`ترتيل`)**, **Tajweed (`تجويد`)**, and **Hifz (`حفظ`)** pathway cards and a direct **WhatsApp (`+91 97477 58156`)** subscription & contact flow.

### Interactive Role Portals (`apps/`)
All three portals share [shared/app.css](shared/app.css) and [shared/portal-core.js](shared/portal-core.js) and currently run in **Demo Preview** mode using fictional sample data persisted in `localStorage`:
- `/apps/admin/` — **Super Admin Portal**: KPI overview, revenue bar chart, student & mentor/staff management, mentor approvals, class schedule, courses, and sample payment history.
- `/apps/mentors/` — **Mentors Portal**: learner roster, interactive milestone progress tracker with feedback notes, class schedule, and editable mentor profile.
- `/apps/students/` — **Students & Parents Portal**: overview dashboard, course paths, interactive milestone checklist, class schedule, ₹499/mo subscription preview, and family profile.

### Universal Login & Backend (`login/`, `supabase/`)
- `/login/` — single, minimal **Supabase Auth** login page (not linked from the landing page) with role-based routing via `profiles.role`, forced temporary password change on first login, and inline password reset.
- `shared/auth-guard.js` — reusable client-side role check helper (always paired with server-side Supabase RLS).
- `supabase/` — Postgres schema + RLS policies (`schema.sql`), Razorpay webhook Edge Function (`payment-webhook`), staff/admin onboarding Edge Function (`create-staff-user`), password-setup completion function (`complete-password-setup`), and full instructions in [supabase/SETUP.md](supabase/SETUP.md).

## Preview locally

```bash
python3 -m http.server 8000
```

Then open:
- `http://localhost:8000/` — Landing page
- `http://localhost:8000/apps/admin/` — Super Admin portal
- `http://localhost:8000/apps/mentors/` — Mentors portal
- `http://localhost:8000/apps/students/` — Students & Parents portal
- `http://localhost:8000/login/` — Universal login page

> Running via a local HTTP server (or GitHub Pages / Vercel) enables automatic canvas cropping and transparent 3D logo layering for `assets/logo.jpeg`.

## Security note

The three role portals currently use client-side demo data (`localStorage`). When connecting to production, configure Supabase Auth, deploy the Edge Functions, and enforce **all** access control and role checks server-side via Supabase Row Level Security (RLS). Never place `service_role` keys, webhook secrets, or WhatsApp API tokens in frontend code.
