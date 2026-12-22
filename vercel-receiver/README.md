# Vercel receiver: handles only "receiving messages from forms"

```
Form on the user's site ──► Vercel (this folder) ──► MongoDB (pending) ──► 202
                              └─ after the response ──► PythonAnywhere ──► Gmail
OTP / notification / other email: Render ──► PythonAnywhere ──► Gmail (unchanged)
```

## Vercel settings
- **Root Directory = `vercel-receiver`**
- Application Preset = **Other** (the `echo skip` build command is set in vercel.json)
- Environment Variables (use exactly the same values as on Render):
  `MONGODB_URI`, `MAIL_PROVIDER=relay`, `MAIL_RELAY_URL`, `MAIL_RELAY_SECRET`,
  **`SYNC_API_KEY`** (+ optional `SYNC_API_URL`): without it, no Sync DM is sent when a form email arrives.
  Vercel and Render have separate environments, so it must be set here as well.
  (For phone notifications, also add `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`)

## Testing
`https://YOUR.vercel.app/api/v1/mail/ping` → blank page (204)

## Keep in mind
- The files in `src/` are copied from `backend/src/` (models, mail service). If you change them in the backend, make the same change here.
- Rate limiting is database-backed (20 per minute per IP+key); returns 503 while the kill switch is active.
- The Vercel Hobby plan is for non-commercial use only.
- Endpoint for the user's form: `https://YOUR.vercel.app/api/v1/mail/send`
