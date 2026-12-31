// Copy this file to login/config.js and fill in your PUBLIC Supabase project values.
// IMPORTANT: Never put your Supabase service_role key or WhatsApp API token in frontend code.
export const APP_CONFIG = {
  supabaseUrl: "https://YOUR_PROJECT_REF.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_KEY",

  // Used when a user logs in with a plain username instead of an email address.
  // The payment webhook creates accounts using `${username}@${usernameEmailDomain}`.
  usernameEmailDomain: "auth.wayoffurqan.com",

  // Relative destinations after successful Supabase Auth + role check.
  roleRoutes: {
    student: "../apps/students/",
    parent: "../apps/students/",
    mentor: "../apps/mentors/",
    staff: "../apps/mentors/",
    admin: "../apps/admin/",
    super_admin: "../apps/admin/",
  },
};
