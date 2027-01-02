# Way of Furqan — Supabase Auth & WhatsApp Business Setup

This branch (`login`) adds a single, universal login page (`login/index.html`) powered by **Supabase Auth**, plus two Edge Functions to automatically create accounts and send credentials over **WhatsApp Business Cloud API** when a course fee is captured.

The public landing page (`index.html`) does **not** link to `login/`.

---

## 1. Create the Supabase Project & Run Schema

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [schema.sql](./schema.sql).
3. In **Authentication → Providers**, keep **Email** enabled. Disable public sign-ups (**Enable Sign Ups → OFF**) so accounts are only created after verified payment or by an admin.

## 2. Configure the Frontend (`login/config.js`)

In **Project Settings → API**, copy your **Project URL** and **anon public key** into `login/config.js`:

```js
export const APP_CONFIG = {
  supabaseUrl: "https://YOUR_PROJECT_REF.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_KEY",
  usernameEmailDomain: "auth.wayoffurqan.com",
  roleRoutes: {
    student: "../apps/students/",
    parent: "../apps/students/",
    mentor: "../apps/mentors/",
    staff: "../apps/mentors/",
    admin: "../apps/admin/",
    super_admin: "../apps/admin/",
  },
};
```

> **Security:** Never put `service_role`, `RAZORPAY_WEBHOOK_SECRET`, or `WHATSAPP_ACCESS_TOKEN` in any frontend file.

## 3. Create Your First Admin / Mentor / Staff Accounts

Create users in **Supabase Dashboard → Authentication → Users**, then insert their profile row in **SQL Editor**:

```sql
insert into public.profiles (id, username, email, role, full_name, status)
values ('AUTH_USER_UUID', 'admin_furqan', 'admin@yourdomain.com', 'super_admin', 'Super Admin', 'active');
```

Once your first `super_admin` exists, you can add more **Admin / Mentor / Staff** accounts through the `create-staff-user` Edge Function (passing `full_name`, `email`, `username`, `role`, optional `password`, and optional `whatsapp_number`). It automatically sends login details over **WhatsApp Business** and/or **Email** (via Resend).

Valid roles: `student`, `parent`, `mentor`, `staff`, `admin`, `super_admin`.

Everyone logs in through the exact same `login/index.html` page (no role tabs are shown). After sign-in, `profiles.role` routes them to the correct workspace.

## 4. WhatsApp Business Cloud API Template

1. Create a Meta App with **WhatsApp** product enabled in [developers.facebook.com](https://developers.facebook.com).
2. Get a permanent System User **Access Token** and your **Phone Number ID**.
3. Create and submit an **Utility** or **Authentication** template named `furqan_login_credentials` (language `en`) with 3 body variables:
   - `{{1}}` → Login page URL
   - `{{2}}` → Username
   - `{{3}}` → Temporary password

Example template body:
> Assalamu Alaikum! Your Way of Furqan account is ready.
> Login: {{1}}
> Username: {{2}}
> Temporary password: {{3}}
> Please change your password after signing in.

## 5. Deploy Supabase Edge Functions & Secrets

Using the Supabase CLI:

```bash
supabase secrets set \
  RAZORPAY_WEBHOOK_SECRET="your_razorpay_webhook_secret" \
  WHATSAPP_ACCESS_TOKEN="your_meta_permanent_token" \
  WHATSAPP_PHONE_NUMBER_ID="your_phone_number_id" \
  WHATSAPP_TEMPLATE_NAME="furqan_login_credentials" \
  LOGIN_PAGE_URL="https://YOUR_DOMAIN/login/" \
  USERNAME_EMAIL_DOMAIN="auth.wayoffurqan.com" \
  RESEND_API_KEY="your_resend_api_key_optional" \
  EMAIL_FROM="Way of Furqan <no-reply@yourdomain.com>"

supabase functions deploy payment-webhook --no-verify-jwt
supabase functions deploy complete-password-setup
supabase functions deploy create-staff-user
```

## 6. Connect Your Payment Webhook (Razorpay)

1. In **Razorpay Dashboard → Settings → Webhooks**, add:
   - **URL:** `https://YOUR_PROJECT_REF.supabase.co/functions/v1/payment-webhook`
   - **Secret:** Same value as `RAZORPAY_WEBHOOK_SECRET`
   - **Event:** `payment.captured`
2. Pass `full_name` and `whatsapp` inside payment `notes` (or rely on Razorpay's `contact` field).

> **Note:** On first login with the WhatsApp temporary password, `login/index.html` automatically requires the user to choose a new password before redirecting them to their workspace.
