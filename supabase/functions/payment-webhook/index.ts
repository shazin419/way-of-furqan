// Supabase Edge Function: payment-webhook
// Verifies a Razorpay payment.captured webhook, provisions a Supabase Auth user
// with a strong random temporary password, records the payment & profile,
// and sends the login link, username, and temporary password via WhatsApp Business Cloud API.

import { createClient } from "jsr:@supabase/supabase-js@2";

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const hexToBytes = (hex: string): Uint8Array => {
  const clean = hex.trim().toLowerCase();
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-f]+$/.test(clean)) {
    return new Uint8Array(0);
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
};

const constantTimeEqual = (a: Uint8Array, b: Uint8Array): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
};

const verifyRazorpaySignature = async (
  rawBody: string,
  signatureHeader: string,
  secret: string,
): Promise<boolean> => {
  if (!signatureHeader || !secret) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody)),
  );
  return constantTimeEqual(signed, hexToBytes(signatureHeader));
};

const generateSecurePassword = (length = 14): string => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
};

const generateUsername = (baseName: string): string => {
  const cleaned = baseName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 10) || "learner";
  const suffixBytes = new Uint8Array(3);
  crypto.getRandomValues(suffixBytes);
  const suffix = Array.from(suffixBytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${cleaned}_${suffix}`;
};

const normalizeWhatsAppNumber = (raw: string): string => {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`; // Default India country code if 10 digits
  return digits;
};

const sendWhatsAppCredentials = async ({
  token,
  phoneNumberId,
  templateName,
  to,
  loginUrl,
  username,
  tempPassword,
}: {
  token: string;
  phoneNumberId: string;
  templateName: string;
  to: string;
  loginUrl: string;
  username: string;
  tempPassword: string;
}): Promise<string | null> => {
  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;
  const res = await fetch(endpoint, {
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
              { type: "text", text: username },
              { type: "text", text: tempPassword },
            ],
          },
        ],
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`WhatsApp API error (${res.status}): ${errText}`);
  }

  const payload = await res.json();
  return payload?.messages?.[0]?.id ?? null;
};

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const razorpaySecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET") ?? "";
  const waToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN") ?? "";
  const waPhoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") ?? "";
  const waTemplateName = Deno.env.get("WHATSAPP_TEMPLATE_NAME") ?? "furqan_login_credentials";
  const loginUrl = Deno.env.get("LOGIN_PAGE_URL") ?? "";
  const usernameEmailDomain = Deno.env.get("USERNAME_EMAIL_DOMAIN") ?? "auth.wayoffurqan.com";

  if (!supabaseUrl || !serviceRoleKey || !razorpaySecret || !waToken || !waPhoneNumberId || !loginUrl) {
    return jsonResponse({ error: "Missing required server environment variables" }, 500);
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const isValid = await verifyRazorpaySignature(rawBody, signature, razorpaySecret);
  if (!isValid) {
    return jsonResponse({ error: "Invalid webhook signature" }, 401);
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  // Only provision accounts after confirmed payment capture.
  if (event?.event !== "payment.captured") {
    return jsonResponse({ ignored: true, event: event?.event ?? "unknown" });
  }

  const payment = event?.payload?.payment?.entity;
  const paymentId = String(payment?.id ?? "");
  const amountPaise = Number(payment?.amount ?? 0);
  const currency = String(payment?.currency ?? "INR");
  const rawPhone = String(payment?.contact ?? payment?.notes?.whatsapp ?? "");
  const fullName = String(payment?.notes?.full_name ?? "Student").trim();
  const providedEmail = String(payment?.email ?? "").trim().toLowerCase();

  if (!paymentId || !rawPhone || amountPaise <= 0) {
    return jsonResponse({ error: "Incomplete payment entity" }, 400);
  }

  const whatsappNumber = normalizeWhatsAppNumber(rawPhone);
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Idempotency check: never create duplicate users or send duplicate messages for the same payment.
  const { data: existingPayment } = await supabase
    .from("payments")
    .select("id")
    .eq("provider_payment_id", paymentId)
    .maybeSingle();

  if (existingPayment) {
    return jsonResponse({ ok: true, duplicate: true });
  }

  const username = generateUsername(fullName);
  const tempPassword = generateSecurePassword(14);
  // Always use `${username}@${usernameEmailDomain}` as the Auth email so the
  // WhatsApp username always resolves cleanly at login/index.html.
  const authEmail = `${username}@${usernameEmailDomain}`;

  // Create Supabase Auth user (server-only service_role)
  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email: authEmail,
    password: tempPassword,
    email_confirm: true,
    app_metadata: { must_change_password: true },
    user_metadata: {
      full_name: fullName,
      username,
      contact_email: providedEmail && providedEmail.includes("@") ? providedEmail : null,
    },
  });

  if (createError || !created?.user) {
    return jsonResponse({ error: "Failed to provision user account" }, 500);
  }

  const userId = created.user.id;

  const { error: profileError } = await supabase.from("profiles").insert({
    id: userId,
    username,
    email: providedEmail && providedEmail.includes("@") ? providedEmail : null,
    role: "student",
    full_name: fullName,
    whatsapp_number: whatsappNumber,
    status: "active",
  });

  if (profileError) {
    await supabase.auth.admin.deleteUser(userId);
    return jsonResponse({ error: "Failed to create profile" }, 500);
  }

  // Send login page link, username, and temporary password via WhatsApp Business Cloud API
  let messageId: string | null = null;
  try {
    messageId = await sendWhatsAppCredentials({
      token: waToken,
      phoneNumberId: waPhoneNumberId,
      templateName: waTemplateName,
      to: whatsappNumber,
      loginUrl,
      username,
      tempPassword,
    });
  } catch (err) {
    console.error("WhatsApp delivery failed for payment:", paymentId, err);
  }

  await supabase.from("payments").insert({
    provider: "razorpay",
    provider_payment_id: paymentId,
    user_id: userId,
    amount_paise: amountPaise,
    currency,
    status: "captured",
    whatsapp_number: whatsappNumber,
    whatsapp_message_id: messageId,
  });

  return jsonResponse({ ok: true, delivered: Boolean(messageId) });
});
