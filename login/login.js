import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { APP_CONFIG } from "./config.js";

const subtitle = document.querySelector("#auth-subtitle");
const setupBanner = document.querySelector("#setup-banner");
const statusMessage = document.querySelector("#status-message");
const loginForm = document.querySelector("#login-form");
const resetForm = document.querySelector("#reset-form");
const newPasswordForm = document.querySelector("#new-password-form");
const loginSubmit = document.querySelector("#login-submit");
const resetSubmit = document.querySelector("#reset-submit");
const newPasswordSubmit = document.querySelector("#new-password-submit");
const identifierInput = document.querySelector("#identifier");
const passwordInput = document.querySelector("#password");
const togglePasswordBtn = document.querySelector("#toggle-password");
const openResetBtn = document.querySelector("#open-reset");
const backToLoginBtn = document.querySelector("#back-to-login");
const resetEmailInput = document.querySelector("#reset-email");
const newPasswordInput = document.querySelector("#new-password");
const confirmPasswordInput = document.querySelector("#confirm-password");
const currentYear = document.querySelector("#current-year");
const brandLogo = document.querySelector("#brand-logo");

currentYear.textContent = new Date().getFullYear();

/* Clean transparent crop for the brand mark when served over HTTP(S) */
const cleanBrandLogo = () => {
  if (!brandLogo) return;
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
    let imageData;
    try {
      imageData = ctx.getImageData(0, 0, w, h);
    } catch {
      return;
    }
    const d = imageData.data;
    let minX = w, minY = h, maxX = 0, maxY = 0;
    const mask = new Uint8ClampedArray(w * h);
    for (let i = 0, p = 0; i < d.length; i += 4, p += 1) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const alpha = lum <= 72 ? 255 : lum < 176 ? Math.round(((176 - lum) / 104) * 255) : 0;
      mask[p] = alpha;
      if (alpha > 24) {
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
        ld[idx] = 248;
        ld[idx + 1] = 248;
        ld[idx + 2] = 252;
        ld[idx + 3] = a;
      }
    }
    octx.putImageData(layer, 0, 0);
    brandLogo.src = out.toDataURL("image/png");
    brandLogo.classList.add("is-clean");
  };
  loader.src = "../assets/logo.jpeg";
};
cleanBrandLogo();

/* UI helpers */
const showStatus = (message, kind = "error") => {
  statusMessage.textContent = message;
  statusMessage.className = `status-message is-${kind}`;
  statusMessage.hidden = false;
};

const clearStatus = () => {
  statusMessage.hidden = true;
  statusMessage.textContent = "";
};

const setLoading = (button, isLoading) => {
  button.disabled = isLoading;
  button.classList.toggle("is-loading", isLoading);
};

const showView = (view) => {
  clearStatus();
  loginForm.hidden = view !== "login";
  resetForm.hidden = view !== "reset";
  newPasswordForm.hidden = view !== "new-password";

  if (view === "login") subtitle.textContent = "Sign in to continue";
  if (view === "reset") subtitle.textContent = "Reset your password";
  if (view === "new-password") subtitle.textContent = "Set a new password to continue";
};

togglePasswordBtn.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.textContent = isHidden ? "Hide" : "Show";
  togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
  togglePasswordBtn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
});

openResetBtn.addEventListener("click", () => {
  if (identifierInput.value.includes("@")) {
    resetEmailInput.value = identifierInput.value.trim();
  }
  showView("reset");
  resetEmailInput.focus();
});

backToLoginBtn.addEventListener("click", () => {
  showView("login");
  identifierInput.focus();
});

/* Supabase setup check */
const isConfigured =
  Boolean(APP_CONFIG.supabaseUrl) &&
  Boolean(APP_CONFIG.supabaseAnonKey) &&
  !APP_CONFIG.supabaseUrl.includes("YOUR_PROJECT_REF") &&
  !APP_CONFIG.supabaseAnonKey.includes("YOUR_SUPABASE_ANON_KEY");

let supabase = null;

if (!isConfigured) {
  setupBanner.textContent =
    "Supabase Auth is not configured yet. Add your project URL and anon key in login/config.js (see supabase/SETUP.md).";
  setupBanner.hidden = false;
  loginSubmit.disabled = true;
  resetSubmit.disabled = true;
} else {
  supabase = createClient(APP_CONFIG.supabaseUrl, APP_CONFIG.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

const normalizeEmail = (rawIdentifier) => {
  const value = rawIdentifier.trim().toLowerCase();
  if (!value) return "";
  if (value.includes("@")) return value;
  const safeUsername = value.replace(/[^a-z0-9._-]/g, "");
  return `${safeUsername}@${APP_CONFIG.usernameEmailDomain}`;
};

const redirectByRole = async (user) => {
  // Require temporary password rotation before entering any workspace.
  if (user.app_metadata?.must_change_password === true) {
    showView("new-password");
    newPasswordInput.focus();
    return;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    await supabase.auth.signOut();
    showStatus("Unable to load your account profile. Please contact support.");
    return;
  }

  if (profile.status && profile.status !== "active") {
    await supabase.auth.signOut();
    showStatus("This account is not active. Please contact support.");
    return;
  }

  const destination = APP_CONFIG.roleRoutes[profile.role];
  if (!destination) {
    await supabase.auth.signOut();
    showStatus("Your account does not have an assigned workspace.");
    return;
  }

  window.location.replace(destination);
};

/* Handle existing session or password-recovery link */
const initSession = async () => {
  if (!supabase) return;

  const hash = window.location.hash || "";
  if (hash.includes("type=recovery")) {
    showView("new-password");
    return;
  }

  const { data } = await supabase.auth.getSession();
  if (data?.session?.user) {
    await redirectByRole(data.session.user);
  }
};

initSession();

/* Sign-in submit */
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  clearStatus();

  const email = normalizeEmail(identifierInput.value);
  const password = passwordInput.value;

  if (!email || !password) {
    showStatus("Enter your username or email and password.");
    return;
  }

  setLoading(loginSubmit, true);
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data?.user) {
      // Generic message prevents account enumeration.
      showStatus("Invalid username/email or password.");
      return;
    }
    await redirectByRole(data.user);
  } catch {
    showStatus("Unable to sign in right now. Please try again.");
  } finally {
    setLoading(loginSubmit, false);
  }
});

/* Forgot password submit */
resetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  clearStatus();

  const email = resetEmailInput.value.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    showStatus("Enter a valid email address.");
    return;
  }

  setLoading(resetSubmit, true);
  try {
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${window.location.pathname}`,
    });
    // Always show neutral success message to avoid revealing whether an account exists.
    showStatus("If an account matches that email, a reset link has been sent.", "ok");
  } catch {
    showStatus("Could not send the reset link right now. Please try again.");
  } finally {
    setLoading(resetSubmit, false);
  }
});

/* Set new password submit (temporary password rotation or recovery) */
newPasswordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  clearStatus();

  const nextPassword = newPasswordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (nextPassword.length < 8) {
    showStatus("Password must be at least 8 characters long.");
    return;
  }
  if (nextPassword !== confirmPassword) {
    showStatus("Passwords do not match.");
    return;
  }

  setLoading(newPasswordSubmit, true);
  try {
    const { data, error } = await supabase.auth.updateUser({
      password: nextPassword,
      data: { password_updated_at: new Date().toISOString() },
    });
    if (error || !data?.user) {
      showStatus(error?.message || "Could not update your password. Please try again.");
      return;
    }

    // Clear must_change_password server-side flag via Edge Function if configured.
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;
    if (accessToken && data.user.app_metadata?.must_change_password === true) {
      await fetch(`${APP_CONFIG.supabaseUrl}/functions/v1/complete-password-setup`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }).catch(() => {});
      await supabase.auth.refreshSession();
    }

    const refreshed = await supabase.auth.getUser();
    if (refreshed.data?.user) {
      await redirectByRole(refreshed.data.user);
    }
  } catch {
    showStatus("Could not update your password. Please try again.");
  } finally {
    setLoading(newPasswordSubmit, false);
  }
});
