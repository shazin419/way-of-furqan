# Security Policy

## Supported Version

Only the latest commit on the `main` branch is actively maintained.

## Reporting a Vulnerability

If you discover a security issue in Way of Furqan, please do **not** open a public GitHub issue with sensitive details.

Report it privately via WhatsApp: **+91 97477 58156** (mention *"Security Report"* in your message) with:
- A brief description of the issue
- Steps to reproduce (without affecting real user accounts or data)
- Any suggested fix, if available

We aim to acknowledge reports within **48 hours** and address confirmed issues promptly.

## Security Guidelines for Contributors

- Never commit secrets, API tokens, `service_role` keys, or webhook secrets to the repository.
- Keep `login/config.js` limited to public Supabase client values (`supabaseUrl` and `supabaseAnonKey`).
- All role authorization and payment verification must be enforced server-side (Supabase Row Level Security and verified HMAC-SHA256 Edge Function webhooks), never only in frontend code.
