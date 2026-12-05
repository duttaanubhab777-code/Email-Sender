# Email Sender × Sync — Shared Developer Documentation (Cloudflare Pages)

Static, zero-build developer documentation portal covering **Email Sender**, **Sync Business API**, **Contact Form / Lead Mailer**, **OTP Studio**, **Domain Verification**, and the **Dedicated Theme Server (`vercel-themes`)**.

## Deploy to Cloudflare Pages (1 minute)

### Option A: Direct Upload (Fastest)
1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
2. Name your project (e.g. `emailsender-sync-docs`).
3. Upload this entire `shared-docs/` folder → **Deploy site**.

### Option B: GitHub Repo Auto-Deploy
1. Put this folder in a GitHub repo (or inside `Email-Sender` as `shared-docs/`).
2. In Cloudflare Pages → **Connect to Git** → select the repo.
3. Build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/` (or `shared-docs` if inside a monorepo)
4. Click **Save and Deploy**.

## Enable the Built-in Contact Form
Open `app.js` and set `CONTACT_FORM_API_KEY` to your Email Sender API key (created in `https://email-sender-wy5o.onrender.com`). The form posts directly to `https://email-sender-vercel-receiver.vercel.app/api/v1/mail/send`.
