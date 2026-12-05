# Dedicated Theme Service (`vercel-themes`)

One lightweight Vercel deployment (2 serverless functions, zero DB, zero cronjobs) that acts as the single theme source for **both Sync and Email Sender**.

## Deploy on Vercel (1 minute)
1. In Vercel, click **Add New → Project** → select your `Email-Sender` GitHub repo.
2. Set **Root Directory** to `vercel-themes`.
3. Click **Deploy** (no env vars needed!).
4. Copy the deployed URL (e.g. `https://es-themes.vercel.app`) and set:
   - `THEME_SERVICE_URL=https://es-themes.vercel.app` on **Sync `vercel-api`** and **Email Sender Render**.

## How to add or edit a theme everywhere at once
Edit `vercel-themes/lib/themes.js` and push to `main`. Within 60 seconds, both Sync cards and Email Sender's OTP Studio & Mail Send pickers update automatically!
