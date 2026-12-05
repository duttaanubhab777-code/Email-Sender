# Dedicated Theme Server (`vercel-themes`)

Single source of truth for **both** JSON theme tokens (Sync DM cards) and full HTML email templates (OTP emails + Contact Form / Lead emails).

- **4 Serverless Functions** (well within Vercel Hobby 12-function limit)
- **Zero Database**, **Zero Cronjobs**, **Zero Env Vars required**

## Endpoints
- `GET /api/health` — Service status & theme count
- `GET /api/themes` — 25 unified JSON theme palettes (ETag + 304 caching)
- `POST /api/render-otp` — Renders full OTP HTML email (`{ theme, ctx }`)
- `POST /api/render-lead` — Renders full Contact Form / Lead HTML email (`{ theme, opts }`)

## Deploy on Vercel (1 minute)
1. **Add New Project** → select your `Email-Sender` repository
2. Set **Root Directory** to `vercel-themes`
3. Click **Deploy** (no environment variables needed)
4. Set `THEME_SERVICE_URL=https://<your-vercel-themes-url>` in:
   - Sync (`sync-vercel-api` Vercel Env)
   - Email Sender (Render backend Env)
   - Email Sender (`vercel-otp` Vercel Env)
   - Email Sender (`vercel-receiver` Vercel Env)
