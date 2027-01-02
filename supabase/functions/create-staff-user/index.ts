// Supabase Edge Function: create-staff-user
// Admin-only endpoint to create Admin / Super Admin / Mentor / Staff accounts
// with full_name, email, username, password, and optional WhatsApp number,
// then automatically send login credentials via WhatsApp Business and/or Email (Resend).

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const ALLOWED_ROLES = new Set([
  "student",
  "parent",
  "mentor",
  "staff",
  "admin",
  "super_admin",
]);

const generateSecurePassword = (length = 14): string => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
};

const normalizeWhatsAppNumber = (raw: string): string => {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const sendWhatsApp = async ({
  token,
  phoneNumberId,
  templateName,
  to,
  loginUrl,
  identifier,
  tempPassword,
}: {
  token: string;
  phoneNumberId: string;
  templateName: string;
  to: string;
  loginUrl: string;
  identifier: string;
  tempPassword: string;
}): Promise<string | null> => {
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: templateName,
        language: { code: "en" },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: loginUrl },
              { type: "text", text: identifier },
              { type: "text", text: tempPassword },
            ],
          },
        ],
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`WhatsApp API error (${res.status}): ${await res.text()}`);
  }
  const payload = await res.json();
  return payload?.messages?.[0]?.id ?? null;
};

const sendEmailResend = async ({
  apiKey,
  from,
  to,
  fullName,
  username,
  loginUrl,
  tempPassword,
}: {
  apiKey: string;
  from: string;
  to: string;
  fullName: string;
  username: string;
  loginUrl: string;
  tempPassword: string;
}): Promise<boolean> => {
  const escapeHtml = (value: string) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  const safeName = escapeHtml(fullName);
  const safeUsername = escapeHtml(username);
  const safeUrl = escapeHtml(loginUrl);
  const safeEmail = escapeHtml(to);
  const safePassword = escapeHtml(tempPassword);

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0b0b0e;color:#f4f4f6;border-radius:12px;">
      <h2 style="margin:0 0 12px;font-weight:500;">Way of Furqan</h2>
      <p style="color:#c8c8d2;line-height:1.6;">Assalamu Alaikum ${safeName},</p>
      <p style="color:#c8c8d2;line-height:1.6;">Your account is ready. Use the details below to sign in:</p>
      <div style="background:#15151a;border:1px solid #2b2b34;border-radius:8px;padding:14px 16px;margin:16px 0;font-size:14px;line-height:1.8;">
        <div><strong>Login URL:</strong> <a href="${safeUrl}" style="color:#ffffff;">${safeUrl}</a></div>
        <div><strong>Email:</strong> ${safeEmail}</div>
        <div><strong>Username:</strong> ${safeUsername}</div>
        <div><strong>Temporary Password:</strong> <code>${safePassword}</code></div>
      </div>
      <p style="color:#9e9ea8;font-size:12px;">You will be asked to change this password on your first login.</p>
    </div>
  `;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Your Way of Furqan Login Details",
      html,
    }),
  });

  if (!res.ok) {
    throw new Error(`Resend API error (${res.status}): ${await res.text()}`);
  }
  return true;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const loginUrl = Deno.env.get("LOGIN_PAGE_URL") ?? "";
  const waToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN") ?? "";
  const waPhoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") ?? "";
  const waTemplateName = Deno.env.get("WHATSAPP_TEMPLATE_NAME") ?? "furqan_login_credentials";
  const resendApiKey = Deno.env.get("RESEND_API_KEY") ?? "";
  const emailFrom = Deno.env.get("EMAIL_FROM") ?? "";

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !loginUrl) {
    return jsonResponse({ error: "Missing required server configuration" }, 500);
  }

  // Verify caller session
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: callerData, error: callerErr } = await userClient.auth.getUser();
  if (callerErr || !callerData?.user) {
    return jsonResponse({ error: "Invalid session" }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Verify caller's role from profiles (server-enforced authorization)
  const { data: callerProfile } = await adminClient
    .from("profiles")
    .select("role, status")
    .eq("id", callerData.user.id)
    .maybeSingle();

  if (!callerProfile || callerProfile.status !== "active" || !["admin", "super_admin"].includes(callerProfile.role)) {
    return jsonResponse({ error: "Forbidden: admin access required" }, 403);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const fullName = String(body?.full_name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const username = String(body?.username ?? "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
  const role = String(body?.role ?? "staff").trim().toLowerCase();
  const rawPhone = String(body?.whatsapp_number ?? "").trim();
  const requestedPassword = String(body?.password ?? "");

  if (!fullName || !email || !email.includes("@") || !username || !ALLOWED_ROLES.has(role)) {
    return jsonResponse({ error: "full_name, valid email, username, and valid role are required" }, 400);
  }

  // Only super_admin can create admin or super_admin accounts
  if (["admin", "super_admin"].includes(role) && callerProfile.role !== "super_admin") {
    return jsonResponse({ error: "Forbidden: only super_admin can create admin accounts" }, 403);
  }

  if (requestedPassword && requestedPassword.length < 8) {
    return jsonResponse({ error: "Password must be at least 8 characters" }, 400);
  }

  const tempPassword = requestedPassword || generateSecurePassword(14);
  const whatsappNumber = rawPhone ? normalizeWhatsAppNumber(rawPhone) : null;

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
    app_metadata: { must_change_password: true },
    user_metadata: { full_name: fullName, username },
  });

  if (createError || !created?.user) {
    return jsonResponse({ error: createError?.message || "Failed to create account" }, 400);
  }

  const { error: profileError } = await adminClient.from("profiles").insert({
    id: created.user.id,
    username,
    email,
    role,
    full_name: fullName,
    whatsapp_number: whatsappNumber,
    status: "active",
  });

  if (profileError) {
    await adminClient.auth.admin.deleteUser(created.user.id);
    return jsonResponse({ error: "Failed to create profile (username or email may already exist)" }, 400);
  }

  let whatsappSent = false;
  let emailSent = false;

  if (whatsappNumber && waToken && waPhoneNumberId) {
    try {
      await sendWhatsApp({
        token: waToken,
        phoneNumberId: waPhoneNumberId,
        templateName: waTemplateName,
        to: whatsappNumber,
        loginUrl,
        identifier: email,
        tempPassword,
      });
      whatsappSent = true;
    } catch (err) {
      console.error("WhatsApp delivery failed:", err);
    }
  }

  if (resendApiKey && emailFrom) {
    try {
      emailSent = await sendEmailResend({
        apiKey: resendApiKey,
        from: emailFrom,
        to: email,
        fullName,
        username,
        loginUrl,
        tempPassword,
      });
    } catch (err) {
      console.error("Email delivery failed:", err);
    }
  }

  return jsonResponse({
    ok: true,
    user_id: created.user.id,
    email,
    username,
    role,
    whatsapp_sent: whatsappSent,
    email_sent: emailSent,
  });
});
