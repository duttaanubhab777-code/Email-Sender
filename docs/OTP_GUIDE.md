# Email Sender OTP Studio — The Beginner & Vibe Coder's Guide

> **Simple English · Visual Diagrams · Copy-Paste AI Prompts · Works on Free Hosting (PythonAnywhere, Vercel, Render, Shared PHP)**

Welcome! If you are building a website or app and want **secure 6-digit OTP verification** for Sign-up, Forgot Password, or 2FA — **without fighting SMTP servers, spam folders, or free-hosting proxy blocks** — you are in the right place.


> **Looking for the Contact-Form & Main Platform Guide?** Read the [Main Email Sender Documentation](/docs).

---

## What Is Email Sender OTP? (In 30 Seconds)

<p align="center">
  <img src="docs/assets/otp-architecture-flow.svg" width="100%" alt="Animated End-to-End Email Sender OTP Architecture"/>
</p>

Normally, adding OTP verification to a website is painful: you have to buy an email service, configure SMTP passwords, design HTML email templates, store hashed codes in a database, build resend timers, and stop spam bots.

**Email Sender OTP Studio** does all of that for you in one place:

1. **You create an OTP App** inside Email Sender → upload your logo, enter your company name and domain, and pick your colors.
2. **You get one secret key** (`EMAIL_SENDER_OTP_KEY`) that lives safely inside your server's `.env` file.
3. **Your users get co-branded OTPs** showing **[Your Logo] × [Email Sender]** — delivered **instantly via Sync DM** (if they use Sync) or automatically via **Co-Branded Gmail**.

> **Simple analogy:** Think of Email Sender OTP like **Stripe Checkout, but for verification codes**. Either let us host the entire verify screen for you (**Hosted Verify Page**), or call our clean JSON API from your own custom UI (**Managed** / **Send-Only**).

---

## Quick Start in 3 Minutes

You only need **4 small steps** to go live (plus an optional 5th to get your own verified Sync chat):

| Step | Where | What you do |
| :--- | :--- | :--- |
| **1. Create OTP App** | Email Sender → **OTP** tab | Click **New OTP App**, upload your logo, enter your **Company Name** and **Domain** (for example `myapp.pythonanywhere.com` or `myapp.com`). |
| **2. Pick Your Flows** | **Brand & API Key** tab | **Register**, **Forgot Password**, and **Security Verify** are ON by default. **Login / 2FA** is **OFF by default** so normal password login stays fast (turn it ON anytime if you want 2FA). |
| **3. Copy `.env` Key** | **Code & Playground** tab | Click **Copy `.env`** and paste `EMAIL_SENDER_OTP_KEY=es_otp_...` into your backend `.env` file. **Never paste this key into frontend HTML/JS or GitHub.** |
| **4. Paste Code or AI Prompt** | **Code & Playground** tab | Pick **Hosted Verify (Zero-Proxy)** (works everywhere!) and copy the snippet for your framework — or paste one of the Vibe Coder AI Prompts below. |
| **5. Verify Domain** *(optional)* | **Sync Identity & Verification** card | Get your own verified Sync chat with your logo. Pick your language, copy the code, paste it in one place and click **Verify Domain Now**. See **Verify Your Domain** below. |

---

## The 3 Integration Modes (Which One Should I Pick?)

Not every app is built the same way. Look at the diagram below to pick your mode in 5 seconds:

<p align="center">
  <img src="docs/assets/otp-modes-comparison.svg" width="100%" alt="Animated comparison of Hosted Verify, Managed OTP, and Send-Only modes"/>
</p>

### Side-by-Side Comparison

| Feature | 1. Hosted Verify Page *(Recommended)* | 2. Managed OTP API | 3. Send-Only API |
| :--- | :--- | :--- | :--- |
| **Do I need to build an OTP UI?** | **No!** Ready-made Dark/Light page on Vercel CDN | Yes (your own input box) | Yes (your own input box) |
| **Do I store OTPs in my DB?** | **No** — Email Sender handles everything | **No** — Email Sender hashes & verifies | Yes (you generate & verify) |
| **Works on PythonAnywhere Free?** | **YES** (Zero-Proxy Signed Redirect) | **YES** (Zero-Proxy Signed Browser API) | **YES** (Zero-Proxy Masked OTP) |
| **Works on Vercel / Render / VPS?** | **YES** (Zero-Proxy OR Standard API) | **YES** | **YES** |
| **Sync DM + Gmail Auto-Fallback?** | **YES** (user can even choose Sync vs Gmail!) | **YES** (`channel: "auto"`) | **YES** (`channel: "auto"`) |
| **Built-in 30s Resend Cooldown?** | **YES** | **YES** | **YES** |

> **Golden Rule for Beginners:** If you are unsure, always start with **Mode 1: Hosted Verify Page (Zero-Proxy Signed Redirect)**. It takes the least code, looks professional out of the box, and works on **100% of free and paid hosting providers**.

---

## Free Hosting & PythonAnywhere Guide (Zero-Proxy Magic)

Many beginners host Python Flask/Django apps on **PythonAnywhere Free** or PHP apps on **InfinityFree / shared hosts**.

On these free plans, the hosting provider blocks your server from making outbound `POST` requests to `*.vercel.app`, throwing an error like:

```text
ProxyError: Unable to connect to proxy — Tunnel connection failed: 403 Forbidden
```

We built **Zero-Proxy Signed Redirect** specifically so free-tier developers never get stuck on that error!

<p align="center">
  <img src="docs/assets/otp-zero-proxy-flow.svg" width="100%" alt="Animated diagram showing why free hosts throw 403 ProxyError and how Zero-Proxy Signed Redirect solves it"/>
</p>

### How Zero-Proxy Works (Step by Step)

1. **Your server signs a URL locally** using `HMAC-SHA256` with your `EMAIL_SENDER_OTP_KEY`. **Zero internet calls** are made by your server!
   - Message signed: `start:{email}:{purpose}:{redirectUrl}:{exp}` (expires in 5 minutes).
2. **Your server redirects the user's browser** (`302 Redirect`) to:
   `https://email-sender-vercel-otp.vercel.app/api/v1/otp/session/start?domain=...&email=...&purpose=...&redirectUrl=...&exp=...&sig=...`
3. **Vercel OTP verifies your signature**, opens the co-branded **Hosted Verify Page** (`[Your Logo] × [Email Sender]`), lets the user pick **Sync DM** or **Gmail**, sends the 6-digit code, and checks their input.
4. **Vercel OTP redirects the browser back** to your `redirectUrl` (e.g. `https://yoursite.com/auth/callback`) with query parameters:
   `?token=es_tok_...&email=...&purpose=...&exp=...&sig=...`
5. **Your server verifies `sig` locally** using `HMAC-SHA256` on `verified:{token}:{email}:{purpose}:{exp}` and checks `exp >= now`. Again, **zero outbound requests**!

> **Is Zero-Proxy really secure?** Yes! Because nobody except your server and Email Sender knows `EMAIL_SENDER_OTP_KEY`, an attacker cannot fake a valid `sig` or tamper with `email`, `purpose`, or `exp`. Always use constant-time comparison (`hmac.compare_digest` in Python, `crypto.timingSafeEqual` in Node.js, `hash_equals` in PHP).

---

## Vibe Coder AI Prompts (Copy & Paste)

Using **Cursor, Windsurf, Bolt, Lovable, Replit, Gemini, or ChatGPT**? Copy one of these ready-made prompts, fill in your domain, and paste it straight into your AI coding assistant!

### Prompt 1 — Python Flask (PythonAnywhere Free Safe · Zero-Proxy)

```text
Add Email Sender Hosted OTP verification (Zero-Proxy Signed Redirect mode) to my Flask app for Sign-up (/register) and Forgot Password (/forgot-password). Keep normal Login (/login) password-only without OTP.

Rules:
1. Read EMAIL_SENDER_OTP_KEY and EMAIL_SENDER_OTP_BASE (default "https://email-sender-vercel-otp.vercel.app/api/v1/otp") from .env using python-dotenv. Never hardcode the key.
2. Do NOT use requests.post to call Vercel (PythonAnywhere Free blocks outbound requests).
3. To start verification, sign "start:{email}:{purpose}:{redirect_url}:{exp}" with HMAC-SHA256 using EMAIL_SENDER_OTP_KEY (exp = now + 300s) and 302-redirect to:
   {EMAIL_SENDER_OTP_BASE}/session/start?domain=YOUR_DOMAIN&email=...&purpose=...&redirectUrl=...&exp=...&sig=...
4. Store pending registration/reset data temporarily in SQLite with a hashed password until verified.
5. On GET /auth/callback, verify exp >= now and verify HMAC-SHA256 of "verified:{token}:{email}:{purpose}:{exp}" using hmac.compare_digest. If valid, create the user (or update password) and log them in.
```

### Prompt 2 — Node.js / Express (Zero-Proxy Hosted Verify)

```text
Integrate Email Sender Hosted Verify (Zero-Proxy Signed Redirect) into my Express app for /register and /forgot-password.

Rules:
1. Load EMAIL_SENDER_OTP_KEY from process.env (never expose it to the frontend).
2. Build a helper that signs `start:${email}:${purpose}:${redirectUrl}:${exp}` with crypto.createHmac("sha256", key).digest("hex") and redirects to:
   https://email-sender-vercel-otp.vercel.app/api/v1/otp/session/start?domain=YOUR_DOMAIN&email=...&purpose=...&redirectUrl=...&exp=...&sig=...
3. Add GET /auth/callback that checks Number(exp) >= Math.floor(Date.now()/1000) and compares `verified:${token}:${email}:${purpose}:${exp}` with crypto.timingSafeEqual before finalizing the user account.
```

### Prompt 3 — Next.js App Router (Managed OTP API with Custom UI)

```text
Build a custom OTP verification flow in my Next.js App Router app using Email Sender Managed OTP API.
Base URL: https://email-sender-vercel-otp.vercel.app/api/v1/otp
Secret Header (server route only): x-api-key: process.env.EMAIL_SENDER_OTP_KEY

Create two server routes:
1. POST /api/otp/send -> forwards { email, purpose: "register", channel: "auto" } to {BASE}/send and returns { channel, expiresInMinutes, resendAfterSeconds }.
2. POST /api/otp/verify -> forwards { email, otp, purpose: "register" } to {BASE}/verify. If data.verified is true, create the user.
On the frontend, show a 6-digit OTP input, display whether the code went to Sync DM or Gmail, and add a 30-second Resend cooldown button.
```

---

## Hosted Verify Page — Complete Flow Reference

### Option A: Zero-Proxy Signed Start (Recommended for All Hosts)

**Endpoint:** `GET https://email-sender-vercel-otp.vercel.app/api/v1/otp/session/start`

| Query Parameter | Required | Example | Notes |
| :--- | :--- | :--- | :--- |
| `domain` | Yes | `myapp.pythonanywhere.com` | Must match your OTP App domain (no `https://`) |
| `email` | Yes | `alex@gmail.com` | Lowercase trimmed recipient email |
| `purpose` | Yes | `register` | `register`, `forgot_password`, `login`, or `verify` |
| `redirectUrl` | Yes | `https://myapp.pythonanywhere.com/auth/callback` | Must belong to your verified domain or `localhost` |
| `exp` | Yes | `1760000300` | Unix timestamp in seconds (e.g. `now + 300`) |
| `sig` | Yes | `a4f9...` | Hex `HMAC-SHA256(EMAIL_SENDER_OTP_KEY, "start:{email}:{purpose}:{redirectUrl}:{exp}")` |

**Callback parameters sent back to your `redirectUrl`:**

| Query Parameter | Meaning |
| :--- | :--- |
| `token` | One-time verification token (`es_tok_...`) |
| `email` | Verified email address (lowercase) |
| `purpose` | Verified purpose (`register`, `forgot_password`, etc.) |
| `exp` | Callback signature expiry (Unix seconds, valid 10 min) |
| `sig` | Hex `HMAC-SHA256(EMAIL_SENDER_OTP_KEY, "verified:{token}:{email}:{purpose}:{exp}")` |

### Option B: Standard Server-to-Server Hosted Session (Vercel / Render / VPS)

```bash
# 1. Create a Hosted Session from your backend
curl -X POST "https://email-sender-vercel-otp.vercel.app/api/v1/otp/session/create" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \
  -d '{
    "email": "user@gmail.com",
    "purpose": "register",
    "redirectUrl": "https://yourdomain.com/auth/callback"
  }'
# -> Redirect user to response.data.verifyUrl

# 2. Confirm the token on your /auth/callback route
curl -X POST "https://email-sender-vercel-otp.vercel.app/api/v1/otp/session/confirm" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \
  -d '{ "token": "es_tok_..." }'
```

---

## Managed OTP & Send-Only API Reference

Every API request requires your secret header from the backend:

```http
Content-Type: application/json
x-api-key: <YOUR_EMAIL_SENDER_OTP_KEY>
```

### 1. Send OTP (`POST /api/v1/otp/send`)

- **Managed Mode:** omit `otp` — Email Sender generates, hashes, stores, and delivers a 6-digit code.
- **Send-Only Mode:** include `"otp": "482910"` — Email Sender only delivers your code.

```json
{
  "email": "user@gmail.com",
  "purpose": "register",
  "channel": "auto"
}
```

**Success Response (`200 OK`):**

```json
{
  "statusCode": 200,
  "success": true,
  "data": {
    "sent": true,
    "mode": "managed",
    "channel": "sync",
    "purpose": "register",
    "expiresInMinutes": 5,
    "resendAfterSeconds": 30
  },
  "message": "OTP sent via Sync"
}
```

### 2. Verify OTP (`POST /api/v1/otp/verify`) *(Managed Mode Only)*

```json
{
  "email": "user@gmail.com",
  "otp": "482910",
  "purpose": "register"
}
```

**Success Response (`200 OK`):**

```json
{
  "statusCode": 200,
  "success": true,
  "data": {
    "verified": true,
    "email": "user@gmail.com",
    "purpose": "register"
  },
  "message": "OTP verified successfully"
}
```

---


### Zero-Proxy Mode for Managed OTP & Send-Only (Free-Host Safe · 0 Outbound Calls)

Both **Managed OTP** and **Send-Only** now support **Dual-Auth**:
- **Standard Server API (`x-api-key` header):** Continues working identically for all existing integrations on Vercel, Render, or VPS.
- **Zero-Proxy Browser API (`domain` + `exp` + `sig`):** Your server signs a short-lived HMAC-SHA256 ticket locally (**0 outbound HTTP calls**) and your frontend browser sends it directly to `POST /api/v1/otp/send` via CORS `fetch()`.

1. **Managed OTP (Zero-Proxy):**
   - **Send:** Sign `send:{email}:{purpose}:{channel}:{exp}` with `EMAIL_SENDER_OTP_KEY` (valid 3 min). Browser POSTs `{ domain, email, purpose, channel, exp, sig }` to `/api/v1/otp/send`.
   - **Verify:** Browser POSTs `{ domain, email, purpose, otp }` to `/api/v1/otp/verify`. On success, Email Sender returns a signed proof `{ verified: true, token, email, purpose, exp, sig }` signed on `verified:{token}:{email}:{purpose}:{exp}`. Your backend verifies `sig` locally with `hmac.compare_digest` / `crypto.timingSafeEqual`!
2. **Send-Only (Zero-Proxy Masked OTP — Hidden from DevTools):**
   - Generate a random 16-byte hex `nonce` and compute `keystream = HMAC-SHA256(EMAIL_SENDER_OTP_KEY, "mask:{nonce}:{email}:{exp}")`.
   - XOR your OTP bytes with `keystream` → `maskedOtp` (hex), then sign `sendonly:{email}:{purpose}:{channel}:{maskedOtp}:{nonce}:{exp}`.
   - Browser POSTs `{ domain, email, purpose, channel, maskedOtp, nonce, exp, sig }` to `/api/v1/otp/send`. Even in Browser DevTools, the user only sees encrypted hex — never the real OTP. Each `nonce` is one-time-use (atomic replay protection).

## Co-Branding, Sync DM & Optional Login OTP

- **Locked Trust Header:** Every co-branded email automatically displays **[Your Cloudinary Logo] × [Email Sender]** plus a verified domain badge, security warning, and footer. You can customize colors, theme (`Modern`, `Minimal`, `Corporate`, `Dark`), greeting, and expiry time in **Template Studio**.
- **Smart Sync → Gmail Delivery:** When `channel: "auto"` is used, Email Sender checks if the user has a **Sync** account. If yes, the code lands in their Sync DM in under 1 second. If not, it automatically sends a co-branded Gmail message.
- **Optional Login / 2FA:** In **Brand & API Key → Enabled OTP Flows**, `login` is **OFF by default**. That means you can use OTP for **Sign-up** and **Forgot Password**, while letting returning users log in smoothly with just email + password! If an API call requests a disabled flow, the server safely returns `403 Forbidden`.

---

## Verify Your Domain (Get Your Own Verified Sync Chat)

**What is it?** Domain verification proves that the website in your OTP App really belongs to you. Once verified (and approved by a Sync admin), your OTPs stop landing in the shared *Email Sender* chat and arrive in **your own Sync chat** with **your logo** and the green verified badge.

**Do I have to do it?** No. OTPs work without it. Verification only upgrades how your brand looks inside Sync.

> **Good news:** you do **not** need to create a separate verify file in most cases. OTP Studio gives you a ready-made code snippet for your language. You paste it in **one place** in your project and you are done.

### The 3 Steps (inside OTP Studio → Sync Identity & Verification)

| Step | What you do |
| :--- | :--- |
| **0. Request** | Click **Request Sync Verification**. A unique token is created for your app (it looks like `sync-verify=abc123...`). |
| **1. Pick your stack** | Choose what your website is built with: Node, Next.js, Flask, Django, PHP, WordPress, Laravel, Go and more. The snippet changes automatically and **your token is already filled in**. OTP Studio also preselects the language you chose in the **Code & Playground** tab. |
| **2. Copy and paste** | Click **Copy code**. The yellow **Where to paste** box tells you the exact file (for example `app.py` for Flask or `functions.php` for WordPress). Paste the code there and save. |
| **3. Redeploy and check** | Restart or redeploy your site (on PythonAnywhere press the green **Reload** button). Open `https://YOUR-DOMAIN/.well-known/sync-verify.txt` in a new tab. You should see **only your token**. Then click **Verify Domain Now**. |

When it works you will see a green **Domain verified** badge. A Sync Super Admin then approves your app, usually shortly after.

### Where Does the Code Go? (Cheat Sheet)

| Your website | Paste the code in | New file needed? |
| :--- | :--- | :---: |
| **Node / Express** | Your main server file, above other routes | No |
| **Fastify** | Your main server file, next to other routes | No |
| **Next.js (App Router)** | `app/.well-known/sync-verify.txt/route.js` | One route file |
| **Nuxt.js** | `server/middleware/sync-verify.ts` | One middleware file |
| **Flask** *(PythonAnywhere too)* | Your main `app.py` | No |
| **FastAPI** | Your main `main.py` | No |
| **Django** | `views.py` + one line in `urls.py` | No |
| **PHP** | Very top of `index.php` | No |
| **WordPress** | Appearance → Theme File Editor → `functions.php` | No |
| **Laravel** | `routes/web.php` | No |
| **Go / Spring Boot / ASP.NET / Rails** | Main file, controller, `Program.cs` or `routes.rb` | No |
| **Nginx (VPS)** | Your HTTPS `server { }` block | No |
| **Static site, cPanel, Vercel, Netlify, GitHub Pages** | A plain text file at `.well-known/sync-verify.txt` in your public folder, containing **only** the token | Yes |

### Example: Flask (PythonAnywhere)

```python
from flask import Response

@app.route("/.well-known/sync-verify.txt")
def sync_verify():
    return Response("sync-verify=YOUR_TOKEN_HERE", mimetype="text/plain")
```

Use your real token from OTP Studio. After saving, press **Reload** on the PythonAnywhere **Web** tab.

### Prefer DNS?

Instead of the URL you can add a **TXT** record at `_sync-verify.YOUR-DOMAIN` with the same token as its value.

### Domain Verification Troubleshooting

| Problem | Fix |
| :--- | :--- |
| The link shows a 404 page | The code is not live yet. Restart or redeploy, or press **Reload** on PythonAnywhere. Check that the path is exactly `/.well-known/sync-verify.txt`. |
| The link shows extra text, HTML or quotes | The response must be **only** the token as plain text. Remove any extra lines, quotes or HTML. |
| The link redirects or asks for login | Make sure the URL opens directly over `https` with no redirect. |
| It works in the browser but verification fails | You may be behind Cloudflare or a CDN. Purge the cache for that URL and try again. |
| It worked, then stopped | Changing your OTP App **domain, name or logo** triggers a new review. Verify again with the new domain. |

> **Vibe Coder shortcut:** paste this into Cursor, ChatGPT, Gemini or Bolt: *"Add a GET route at /.well-known/sync-verify.txt to my app that returns exactly this text with Content-Type text/plain and nothing else: `sync-verify=YOUR_TOKEN_HERE`. Use my framework's normal routing."*

---

## Security Checklist for Beginners

1. **Always use `.env`:** Store `EMAIL_SENDER_OTP_KEY` in `.env` and add `.env` to `.gitignore`. Never commit keys to GitHub or put them in frontend JavaScript.
2. **Always check `exp`:** In Zero-Proxy callbacks, reject any request where `exp < current_unix_time` so old links cannot be replayed.
3. **Use timing-safe compare:** Always verify `sig` with `hmac.compare_digest` (Python), `crypto.timingSafeEqual` (Node.js), or `hash_equals` (PHP) — never plain `==`.
4. **Never store plain passwords:** Hash user passwords (e.g. `bcrypt`, `argon2`, or `werkzeug.security.generate_password_hash`) even in your temporary `pending_auth` table.
5. **Rotate compromised keys in 1 click:** If you accidentally leak a key, open **OTP Studio → Brand & API Key → Rotate Key** and update your `.env`.

---

## Troubleshooting & Error Codes Cheat Sheet

| Status / Error | What happened | Exact Fix |
| :--- | :--- | :--- |
| **`403 ProxyError`** *(PythonAnywhere Free)* | Free host blocked server-side `POST` to `*.vercel.app`. | Switch to **Hosted Verify (Zero-Proxy Signed Redirect)** — uses zero outbound requests! |
| **`401 Invalid verification signature`** | `EMAIL_SENDER_OTP_KEY` in `.env` does not match the active key, or `vercel-otp` has wrong `DB_NAME`. | Re-copy `.env` from OTP Studio (no extra quotes/spaces) and verify `DB_NAME=email-sender` in Vercel env vars. |
| **`403 Flow disabled`** | You sent `purpose: "login"` while Login OTP is turned OFF. | Enable **Login / 2FA** in **Brand & API Key → Enabled OTP Flows** (or use password login). |
| **Domain not verified yet** | Sync cannot find your token at `/.well-known/sync-verify.txt`. | Open that URL in a browser. It must show only your token. Redeploy, then click **Verify Domain Now**. See **Verify Your Domain** above. |
| **`400 redirectUrl must belong to your verified domain`** | Callback URL domain does not match your OTP App domain. | Update your OTP App **Domain** in OTP Studio (e.g. `yoursite.pythonanywhere.com`) or test on `localhost`. |
| **`410 Verification link expired`** | User waited more than 5 minutes before opening `/session/start` or 10 minutes on the verify page. | Go back and click **Continue to Verify OTP** again to generate a fresh link. |
| **`429 Please wait Xs`** | Resend button clicked inside the 30-second cooldown window. | Wait for the countdown timer to finish (read `retryAfter` from the JSON response). |
| **`502 Could not deliver code`** | Mail relay unreachable or wrong `MAIL_RELAY_SECRET`. | Check `MAIL_RELAY_URL` and `MAIL_RELAY_SECRET` in Vercel OTP environment variables. |

---

## Self-Hosting `vercel-otp/` on Vercel

If you are deploying your own instance of Email Sender's OTP microservice:

1. Import your `Email-Sender` GitHub repo on Vercel as a **new project**.
2. Set **Root Directory** to `vercel-otp`.
3. Set **Node.js Version** to **`22.x`**, **Build Command** to `echo skip`, **Output Directory** to `public`, and **Install Command** to `npm install`.
4. Add these **Environment Variables** on Vercel:

| Variable | Value |
| :--- | :--- |
| `MONGODB_URI` | Your MongoDB Atlas connection string (same DB as Email Sender) |
| `DB_NAME` | `email-sender` *(must use a hyphen, matching main backend)* |
| `MAIL_RELAY_URL` | Your PythonAnywhere Mail Relay URL (e.g. `https://you.pythonanywhere.com/send`) |
| `MAIL_RELAY_SECRET` | Same secret configured on your Mail Relay |
| `SYNC_API_URL` | `https://sync-vercel-api.vercel.app` *(optional, for Sync DM)* |
| `SYNC_API_KEY` | Your Sync Business API key *(optional)* |
| `OTP_HASH_SECRET` | Any strong random 32+ character string |

Deploy — and your ultra-fast, zero-cold-start OTP microservice is live!
