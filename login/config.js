// Public frontend configuration for Supabase Auth.
// Replace the empty strings with values from Supabase Dashboard -> Project Settings -> API.
// NEVER place your service_role key or WhatsApp Business token in this file.
export const APP_CONFIG = {
  supabaseUrl: "https://hjskrfhxjsuhcigrotwr.supabase.co",
  supabaseAnonKey: "sb_publishable_gYe0_SGY-dxK64pvciz-2Q_O7XyA24q",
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
