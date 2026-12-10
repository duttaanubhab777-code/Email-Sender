# Email Sender — Environment Variables Guide

This document explains the environment variables used by the Email Sender codebase and where each one belongs.

It is written for the current repository structure. It does not replace the deployment guides or the example configuration files.

> **Important:** Environment variables belong to individual deployments. Setting a variable on Render does not automatically set it on Vercel or PythonAnywhere. Add the required values separately to every service that needs them.

---

## 1. Quick deployment map

| Service / folder | What it does | Where its environment is configured |
|---|---|---|
| `backend/` | Main Node.js + Express API and dashboard server | Local: `backend/.env`; Production: Render → Environment |
| `frontend/` | React + Vite dashboard | Local: `frontend/.env` when needed; production values are supplied at build time |
| `backend/mail-relay-pythonanywhere.py` | Sends mail through your Gmail account | PythonAnywhere: `config.py` beside the Flask app, or PythonAnywhere environment variables |
| `vercel-otp/` | Standalone OTP API | Vercel project whose Root Directory is `vercel-otp` |
| `vercel-receiver/` | Receives public contact-form submissions | Vercel project whose Root Directory is `vercel-receiver` |
| `vercel-themes/` | Dedicated email / Sync theme-rendering service | Vercel project whose Root Directory is `vercel-themes` |
| `shared-docs/` | Public integration/demo documentation | No server secret should be placed in browser-visible code |

The main production arrangement is:

```text
Browser
  └── Render: main dashboard + backend
        ├── MongoDB Atlas
        ├── PythonAnywhere: Gmail mail relay
        ├── Cloudinary: uploaded avatars
        └── Sync Business API (optional)

External contact form
  └── Vercel: vercel-receiver
        ├── MongoDB Atlas
        ├── PythonAnywhere: Gmail mail relay
        └── Sync Business API (optional)

External OTP integration
  └── Vercel: vercel-otp
        ├── MongoDB Atlas
        ├── PythonAnywhere / Brevo / SMTP
        ├── Sync Business API (optional)
        └── Dedicated theme service (optional)
```

---

## 2. Main backend — local development

### Where to put the values

1. Open `backend/`.
2. Copy `backend/.env.example`.
3. Create a new file named `backend/.env`.
4. Paste the copied contents into it.
5. Replace the example values with your own values.
6. Never commit `backend/.env` to GitHub.

The backend loads environment variables at startup through `dotenv/config`.

### Server and network

| Variable | Required? | Example / default | Purpose |
|---|---|---|---|
| `PORT` | Optional locally | `3000` | Port used by the Node.js server. Render supplies its own `PORT`; do not hard-code a production port. |
| `CORS_ORIGIN` | Required when frontend uses a separate local origin | `http://localhost:5173` | Allowed browser origin for dashboard/API requests. Use the exact frontend origin. |
| `TRUST_PROXY` | Optional | `1` on Render | Enables Express proxy awareness when the app is behind a trusted reverse proxy. The current Render Blueprint sets this to `1`. |
| `CLIENT_IP_HEADER` | Optional | Empty | Overrides the request header used to identify a visitor's IP. On Render, the code automatically uses `CF-Connecting-IP` when this is not set. Use `none` to disable the custom header selection. |

Do not set `CORS_ORIGIN=*` for the authenticated dashboard. The mail and public OTP routes have their own CORS handling in the backend.

### MongoDB Atlas

| Variable | Required? | Example | Purpose |
|---|---|---|---|
| `MONGODB_URI` | **Yes** | `mongodb+srv://USER:PASSWORD@cluster.mongodb.net/` | MongoDB Atlas connection string used by the main backend. |

The main backend selects the database name `email-sender` in its code. You normally do not need a separate `DB_NAME` variable for this service.

If the MongoDB password contains special URL characters (for example `@`, `/`, `:` or `?`), URL-encode the password before placing it in the connection string. Keep the full URI private.

### Login tokens and OTP security

| Variable | Required? | Example / default | Purpose |
|---|---|---|---|
| `ACCESS_TOKEN_SECRET` | **Yes** | Long random secret | Signs access tokens. |
| `ACCESS_TOKEN_EXPIRY` | Optional | `1d` | Access-token lifetime. |
| `REFRESH_TOKEN_SECRET` | **Yes** | A different long random secret | Signs refresh tokens. Do not reuse the access-token secret. |
| `REFRESH_TOKEN_EXPIRY` | Optional | `10d` | Refresh-token lifetime. |
| `OTP_SECRET` | Optional | Long random secret | Dedicated OTP-related secret slot provided by the backend example configuration. |
| `OTP_HASH_SECRET` | Optional | Long random secret | Dedicated OTP hashing secret where supported. If it is not set, OTP hashing code can fall back to `ACCESS_TOKEN_SECRET`. |

Generate strong random secrets with Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Generate a different value for every secret. Do not use the example values such as `change-me` in production.

### Super Admin account

| Variable | Required? | Example | Purpose |
|---|---|---|---|
| `SUPER_ADMIN_EMAIL` | Recommended for initial setup | `admin@example.com` | The email address that receives Super Admin status when registering, according to the user model. Use the intended account's email. |

### Cloudinary — avatar uploads

| Variable | Required? | Purpose |
|---|---|---|
| `CLOUDINARY_CLOUD_NAME` | Required for Cloudinary uploads | Your Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | Required for Cloudinary uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Required for Cloudinary uploads | Private Cloudinary API secret. |

These values are available in the Cloudinary dashboard. Never expose `CLOUDINARY_API_SECRET` in frontend code.

### Email delivery provider

The backend supports `relay`, `brevo`, `smtp`, and `auto`.

| Variable | Required? | Example / default | Purpose |
|---|---|---|---|
| `MAIL_PROVIDER` | Recommended | `relay` | Selects the mail delivery method. |
| `MAIL_RELAY_URL` | Required for relay | `https://USERNAME.pythonanywhere.com/send` | HTTPS endpoint of the PythonAnywhere relay. |
| `MAIL_RELAY_SECRET` | Required for relay | Long random secret | Shared secret checked by the PythonAnywhere relay. It must exactly match `RELAY_SECRET` in PythonAnywhere's `config.py`. |
| `BREVO_API_KEY` | Required only for Brevo | Secret API key | API key for Brevo email delivery. |
| `MAIL_FROM` | Required for Brevo; optional for SMTP | `verified@example.com` | Verified sender email address. |
| `SMTP_HOST` | Required only for SMTP | `smtp.gmail.com` | SMTP server hostname. |
| `SMTP_PORT` | Required only for SMTP | `587` | SMTP port. Port 465 uses SSL; port 587 uses STARTTLS. |
| `SMTP_USER` | Required only for SMTP | Email address | SMTP login username. |
| `SMTP_PASS` | Required only for SMTP | App password / SMTP password | SMTP login password. |

**Provider selection behaviour:**

- `relay`: sends through the configured PythonAnywhere HTTPS relay.
- `brevo`: sends through the Brevo API.
- `smtp`: uses Nodemailer SMTP. This is intended mainly for local testing; Render's free plan blocks common outbound SMTP ports.
- `auto`: chooses Brevo when `BREVO_API_KEY` exists; otherwise relay when `MAIL_RELAY_URL` exists; otherwise SMTP.

For the current Render + PythonAnywhere arrangement, use `MAIL_PROVIDER=relay`, `MAIL_RELAY_URL`, and `MAIL_RELAY_SECRET`.

### Cron endpoint protection

| Variable | Required? | Purpose |
|---|---|---|
| `CRON_SECRET` | Optional, but required to use the protected cron endpoint | Secret used to authorize the backend's `/api/v1/system/cron` endpoint. Configure the same value in the external cron service's request URL/header as required by the endpoint. |

The cron endpoint can wake the service and trigger a mail-queue sweep. Without this secret, the backend logs a warning and the protected cron endpoint is unavailable.

### Browser push notifications

| Variable | Required? | Purpose |
|---|---|---|
| `VAPID_PUBLIC_KEY` | Optional | Public Web Push key sent to the browser. |
| `VAPID_PRIVATE_KEY` | Optional | Private Web Push key; keep it secret. |
| `VAPID_SUBJECT` | Optional | Contact identity for the VAPID application server, normally a `mailto:` address or HTTPS URL. |

Generate a matching key pair from the backend directory:

```bash
cd backend
npm run vapid
```

Copy the generated public and private keys into the environment of the service that sends push notifications. The private key must never be placed in the frontend. If the keys are absent, in-app notifications still work, but browser/device push notifications are disabled.

### Kill switch

| Variable | Required? | Example / default | Purpose |
|---|---|---|---|
| `KILL_SWITCH_PASSWORD_HASH` | Required to use the kill switch securely | bcrypt hash | Preferred password verification value. |
| `KILL_SWITCH_PASSWORD` | Fallback only; avoid in production | Plain password | Less secure fallback when no hash is configured. |
| `KILL_COUNTDOWN_SECONDS` | Optional | `600` | Countdown before the configured kill-switch action runs. |
| `KILL_ALLOW_CODE_DELETE` | Optional | `false` | Must be exactly `true` to permit the source-code deletion target. Keep `false` in normal production. |
| `KILL_DRY_RUN` | Optional | `false` | When `true`, runs the kill-switch flow without performing the selected destructive operations. |

Generate a bcrypt hash using the backend's installed bcrypt package:

```bash
cd backend
node -e "import('bcrypt').then(b=>b.default.hash('YOUR_PASSWORD',10).then(console.log))"
```

Use the generated hash as `KILL_SWITCH_PASSWORD_HASH`. Do not publish the original password or hash.

### Optional Sync integration

| Variable | Required? | Example / default | Purpose |
|---|---|---|---|
| `SYNC_API_URL` | Optional | `https://sync-vercel-api.vercel.app` | Base URL of the Sync Business API. The code has this default. |
| `SYNC_API_KEY` | Optional | Private Sync Business API key | Enables Email Sender to send supported OTP/notification/lead messages to Sync. Without it, Sync delivery is disabled. |
| `SYNC_PROVISIONING_KEY` | Optional; required for the provisioning integration | Shared private key | Must match the corresponding key configured on Sync's Business API when app-link provisioning is enabled. |
| `OTP_CENTRAL_LIMITER_ENABLED` | Optional | `false` | Feature flag for the central MongoDB-backed OTP rate limiter. Enable only when the matching integration/configuration is ready. |
| `THEME_SERVICE_URL` | Optional | Your deployed `vercel-themes` base URL | Base URL of the dedicated theme-rendering service. Do not add a trailing slash. |

These variables are for the **Email Sender backend on Render**. If another deployment also calls Sync or the theme service, configure the corresponding variables separately there.

---

## 3. Frontend — Vite environment variables

Frontend variables are different from backend variables. Vite replaces them during the frontend build.

Create `frontend/.env` only if you need to override the defaults. Do not put backend secrets in this file. Any variable beginning with `VITE_` can become visible to users in the browser bundle.

| Variable | Required? | Example | Purpose |
|---|---|---|---|
| `VITE_API_URL` | Optional | `http://localhost:3000/api/v1` | Overrides the API base URL. Without it, development uses `http://localhost:3000/api/v1` and production uses the same-origin `/api/v1`. |
| `VITE_MAIL_URL` | Optional | `https://your-receiver.vercel.app/api/v1` | Overrides the base used by generated contact-form embed snippets. Use the Vercel Receiver base when you intentionally want public form submissions to go through that service. |
| `VITE_THEME_SERVICE_URL` | Optional | `https://your-theme-service.vercel.app` | Direct frontend fallback/override for the theme service URL. In the normal production setup, the frontend can discover the configured theme service through the backend, so this usually does not need to be set. |

Example local file:

```dotenv
VITE_API_URL=http://localhost:3000/api/v1
# Optional: use the standalone Vercel receiver for generated form snippets
# VITE_MAIL_URL=https://your-receiver.vercel.app/api/v1
# Optional: direct theme-service override
# VITE_THEME_SERVICE_URL=https://your-theme-service.vercel.app
```

After changing a Vite environment variable, restart the Vite dev server or rebuild the frontend. A change in Render's build-time frontend variables also requires a new build/deploy.

---

## 4. PythonAnywhere — Gmail mail relay

The relay is the Flask application in `backend/mail-relay-pythonanywhere.py`.

### Where to configure it

On PythonAnywhere, create a private file named `config.py` beside the deployed Flask application file. Use `backend/config.example.py` as the reference, then fill in your own values.

The relay reads values in this order:

1. `config.py`
2. PythonAnywhere environment variables
3. Built-in defaults, where available

| Setting | Required? | Example / default | Purpose |
|---|---|---|---|
| `GMAIL_USER` | **Yes** | Your Gmail address | Gmail account used as the sender. |
| `GMAIL_APP_PASSWORD` | **Yes** | Google App Password | Gmail App Password, not the normal Google account password. |
| `RELAY_SECRET` | **Yes** | Long random secret | Authenticates requests from Render/Vercel. Must match their `MAIL_RELAY_SECRET`. |
| `SMTP_HOST` | Optional | `smtp.gmail.com` | Gmail SMTP host. |
| `SMTP_MODE` | Optional | `auto` | `auto` tries SSL port 465 and STARTTLS port 587; `465` or `587` restricts the relay to one mode. |
| `FROM_NAME` | Optional | `Email Sender` | Default sender display name. |

Example `config.py`:

```python
GMAIL_USER = "your-address@gmail.com"
GMAIL_APP_PASSWORD = "your-google-app-password"
RELAY_SECRET = "a-long-random-shared-secret"

# Optional
SMTP_HOST = "smtp.gmail.com"
SMTP_MODE = "auto"
FROM_NAME = "Email Sender"
```

Keep this real `config.py` private. Do not upload it to GitHub.

### Matching values on the Node/Vercel services

For every service using this relay, set:

```dotenv
MAIL_PROVIDER=relay
MAIL_RELAY_URL=https://USERNAME.pythonanywhere.com/send
MAIL_RELAY_SECRET=the-exact-same-value-as-RELAY_SECRET
```

The URL must point to the deployed relay's `/send` endpoint. The shared secret must match exactly, including letter case and punctuation.

Useful checks:

- `https://USERNAME.pythonanywhere.com/health` — reports whether the relay is configured without revealing the secrets.
- The protected `/diag` endpoint can help diagnose SMTP connectivity. Do not share its secret-bearing URL or diagnostic output publicly.

---

## 5. Vercel OTP — `vercel-otp/`

Create a separate Vercel project with **Root Directory = `vercel-otp`**. Configure these variables in that Vercel project's Settings → Environment Variables.

### Core database and OTP variables

| Variable | Required? | Example / default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | **Yes** | MongoDB Atlas URI | Connects the OTP service to the shared Email Sender database. |
| `DB_NAME` | Optional | `email-sender` | Database name. The code defaults to `email-sender`; keep it identical to the main backend database. |
| `OTP_HASH_SECRET` | Strongly recommended | Long random secret | HMAC-SHA256 OTP hashing secret. If absent, the service can fall back to `ACCESS_TOKEN_SECRET`; configure a strong dedicated value instead. |
| `ACCESS_TOKEN_SECRET` | Optional fallback | Long random secret | Fallback for OTP hashing if `OTP_HASH_SECRET` is not set. |
| `OTP_CENTRAL_LIMITER_ENABLED` | Optional | `false` | Enables the shared MongoDB OTP rate limiter when the feature is intended to be active. |

**Database warning:** `vercel-otp` and the main backend must point to the intended same database if they are expected to share OTP app records, logs, and rate-limit data. A different `DB_NAME` can make the OTP service appear disconnected from the dashboard.

### Email delivery variables

The OTP service supports the same provider choices:

| Variable | Required? | When it is needed |
|---|---|---|
| `MAIL_PROVIDER` | Recommended | Selects `relay`, `brevo`, `smtp`, or `auto`. |
| `MAIL_RELAY_URL` | For relay | PythonAnywhere relay URL ending in `/send`. |
| `MAIL_RELAY_SECRET` | For relay | Same value as PythonAnywhere `RELAY_SECRET`. |
| `BREVO_API_KEY` | For Brevo | Brevo API key. |
| `MAIL_FROM` | For Brevo; optional for SMTP | Verified sender email address. |
| `SMTP_HOST` | For SMTP | SMTP host. |
| `SMTP_PORT` | For SMTP | SMTP port, commonly 465 or 587. |
| `SMTP_USER` | For SMTP | SMTP username. |
| `SMTP_PASS` | For SMTP | SMTP password or provider app password. |

### Sync and theme integration variables

| Variable | Required? | Purpose |
|---|---|---|
| `SYNC_API_KEY` | Optional; required for Sync OTP delivery | Sync Business API key. This must be configured separately from the Render backend's key setting. |
| `SYNC_API_URL` | Optional | Sync Business API base URL. Defaults to `https://sync-vercel-api.vercel.app`. |
| `SYNC_PROVISIONING_KEY` | Not normally needed by the OTP sender | Only configure if a specific deployed OTP integration code path requires it; the documented app-link provisioning key is shared between the main Email Sender backend and Sync API. |
| `THEME_SERVICE_URL` | Optional | Base URL of the dedicated `vercel-themes` service. |
| `EMAIL_SENDER_LOGO_URL` | Optional | Overrides the default Email Sender logo URL used in OTP-related email/session pages. Use a stable public HTTPS image URL. |
| `VAPID_PUBLIC_KEY` | Optional | Public push key, if this deployment is responsible for browser push subscriptions or delivery. |
| `VAPID_PRIVATE_KEY` | Optional | Private push key; keep secret. |
| `VAPID_SUBJECT` | Optional | VAPID contact identity. |

Vercel has a separate environment for this project. Adding a variable to Render does not add it to `vercel-otp`.

---

## 6. Vercel Receiver — `vercel-receiver/`

Create another Vercel project with **Root Directory = `vercel-receiver`**. It receives external contact-form submissions and stores them for the mail queue/relay flow.

Configure these variables in the Receiver project's own Vercel settings:

| Variable | Required? | Purpose |
|---|---|---|
| `MONGODB_URI` | **Yes** | MongoDB Atlas connection string. It must point to the intended Email Sender database. |
| `MAIL_PROVIDER` | Recommended | Set to `relay` for the current PythonAnywhere delivery arrangement. |
| `MAIL_RELAY_URL` | Required for relay | PythonAnywhere relay URL ending in `/send`. |
| `MAIL_RELAY_SECRET` | Required for relay | Must match PythonAnywhere's `RELAY_SECRET`. |
| `SYNC_API_KEY` | Optional; required for Sync lead alerts | Sync Business API key. Configure it separately from Render. |
| `SYNC_API_URL` | Optional | Sync Business API base URL; defaults to `https://sync-vercel-api.vercel.app`. |
| `THEME_SERVICE_URL` | Optional | Dedicated theme service URL if this deployment's theme-related code path needs it. |
| `VAPID_PUBLIC_KEY` | Optional | Public push key if push delivery is enabled in this deployment. |
| `VAPID_PRIVATE_KEY` | Optional | Private push key; keep secret. |
| `VAPID_SUBJECT` | Optional | VAPID contact identity. |

The Receiver does not use the Render dashboard's environment automatically. Add each required value in the Receiver Vercel project.

---

## 7. Dedicated Theme Service — `vercel-themes/`

The repository's integration runbook describes this as a separate Vercel deployment. Its documented setup currently requires **zero environment variables**.

After deployment, copy its public base URL (without a trailing slash) into `THEME_SERVICE_URL` on the services that consume it:

1. Sync Business API deployment.
2. Email Sender main backend on Render.
3. Email Sender `vercel-otp`.
4. Email Sender `vercel-receiver`, if its deployed code path uses the theme service.

The frontend normally discovers the theme service URL through the main backend's OTP-app theme endpoint. Therefore, `VITE_THEME_SERVICE_URL` is generally only a frontend override.

---

## 8. Which values go where? — deployment checklist

| Variable group | Local backend | Render backend | PythonAnywhere | Vercel OTP | Vercel Receiver |
|---|---:|---:|---:|---:|---:|
| MongoDB URI | Yes | Yes | No | Yes | Yes |
| Access/refresh token secrets | Yes | Yes | No | Only if needed as OTP fallback | No |
| Cloudinary credentials | Yes, for uploads | Yes, for uploads | No | No | No |
| Mail provider + relay credentials | If testing mail | Yes | No; it stores the matching relay secret in `config.py` | Yes, if sending OTP email | Yes, if sending form email |
| Gmail account + App Password | No | No | Yes | No | No |
| Sync API key + URL | Optional | Optional | No | Optional | Optional |
| VAPID keys | Optional | Yes, for main app push | No | Only if push is used there | Only if push is used there |
| Theme service URL | Optional | Optional | No | Optional | Optional |
| Frontend `VITE_*` values | Frontend build only | Render build settings, only when overriding defaults | No | No | No |

This table is a deployment guide, not a command to copy every variable into every service. Only configure variables for features that the service actually uses.

---

## 9. Local development — minimum setup

For the usual local dashboard + backend workflow:

1. Create `backend/.env` from `backend/.env.example`.
2. Set at least `MONGODB_URI`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET`.
3. Set `CORS_ORIGIN=http://localhost:5173`.
4. If testing email, configure one provider. For relay, set `MAIL_PROVIDER=relay`, `MAIL_RELAY_URL`, and `MAIL_RELAY_SECRET`.
5. Start the backend from the `backend/` directory using its development script.
6. Start the Vite frontend from `frontend/` using its development script.

If no separate frontend environment override is needed, the frontend already defaults to the local backend URL during development.

---

## 10. Secret-handling rules

- Never commit real `.env`, `config.py`, API keys, passwords, private keys, or database credentials.
- Keep backend secrets out of all `VITE_*` variables. Vite variables are public to browser users.
- Use different random values for access-token, refresh-token, OTP, relay, cron, and other independent secrets.
- The Render/Vercel `MAIL_RELAY_SECRET` must match PythonAnywhere's `RELAY_SECRET`; do not reuse it as an unrelated application secret.
- When rotating a secret, update every service that shares it and redeploy/reload the affected service.
- Use separate development and production credentials.
- If a secret is accidentally pushed to GitHub, changing the file is not enough: rotate the exposed credential at its provider.
- Do not paste real secrets into issues, pull requests, screenshots, public documentation, or chat messages.

---

## 11. Existing reference files

Use these files as the source of truth for their respective setup details:

- `backend/.env.example` — main backend environment template.
- `backend/config.example.py` — PythonAnywhere relay configuration template.
- `render.yaml` — Render Blueprint environment declarations and generated values.
- `backend/mail-relay-pythonanywhere.py` — relay configuration and Gmail delivery behaviour.
- `vercel-otp/README.md` — standalone OTP deployment notes.
- `vercel-receiver/README.md` — standalone form receiver deployment notes.
- `docs/SYNC_INTEGRATION_ENV.md` — Sync integration variables and phase-specific feature flags.
- `DEPLOY.md` — deployment walkthrough.

If an environment variable is added, removed, or renamed in code, update this guide and the relevant example/deployment documentation so they stay in sync.
