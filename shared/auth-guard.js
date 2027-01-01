// Optional client-side route guard for apps/students/, apps/mentors/, and apps/admin/.
// NOTE: Real security MUST always be enforced by Supabase Row Level Security (RLS)
// and server-side checks — never rely on frontend redirects alone.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { APP_CONFIG } from "../login/config.js";

export async function requireRole(allowedRoles, loginPath = "../../login/") {
  if (!APP_CONFIG.supabaseUrl || !APP_CONFIG.supabaseAnonKey) {
    return null;
  }

  const supabase = createClient(APP_CONFIG.supabaseUrl, APP_CONFIG.supabaseAnonKey);
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user;

  if (!user || user.app_metadata?.must_change_password === true) {
    window.location.replace(loginPath);
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, status, full_name, username")
    .eq("id", user.id)
    .single();

  if (
    error ||
    !profile ||
    profile.status !== "active" ||
    !allowedRoles.includes(profile.role)
  ) {
    window.location.replace(loginPath);
    return null;
  }

  return { supabase, user, profile };
}
