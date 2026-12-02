# Email Sender — Standalone Vercel OTP Server (`vercel-otp`)

Deploy this folder as a separate Vercel project (Root Directory: `vercel-otp`).

## Environment Variables (same as main backend)
- `MONGODB_URI` — MongoDB Atlas connection string
- `DB_NAME` — Database name (optional if already inside `MONGODB_URI`)
- `OTP_HASH_SECRET` — Secret for HMAC-SHA256 OTP hashing (or `ACCESS_TOKEN_SECRET`)
- `MAIL_PROVIDER` — `auto` | `relay` | `brevo` | `smtp`
- `MAIL_RELAY_URL` & `MAIL_RELAY_SECRET` (if using PythonAnywhere relay)
- `BREVO_API_KEY` & `MAIL_FROM` (if using Brevo)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (if using SMTP)
- `SYNC_API_KEY` & `SYNC_API_URL` (optional, for Sync DM OTP delivery)
- `EMAIL_SENDER_LOGO_URL` (optional, defaults to Email Sender icon)

## Endpoints
- `GET /api/v1/otp/ping` — Health check
- `POST /api/v1/otp/send` — Send OTP (include `otp` for Send-Only mode; omit `otp` for Managed Generate + Verify mode)
- `POST /api/v1/otp/verify` — Verify Managed OTP
- `POST /api/v1/otp/check-channel` — Check if an email has a Sync account

