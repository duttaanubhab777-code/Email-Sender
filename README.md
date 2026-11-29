<!--
  Email Sender — project documentation
  Keep this file aligned with backend/, frontend/, vercel-receiver/, and render.yaml.
-->

<div align="center">
  <img src="frontend/src/assets/logo-full.png" alt="Email Sender" width="210" />
  <h1>Email Sender</h1>
  <p><strong>A reliable, developer-friendly email delivery platform with an embeddable contact form, API keys, a user console, and a resilient delivery queue.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white" alt="Node.js 20+" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Deploy-Render%20%2B%20Vercel-000000?logo=vercel&logoColor=white" alt="Render and Vercel" />
  </p>
  <p>
    <a href="#overview">Overview</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#features">Features</a> ·
    <a href="#getting-started">Getting started</a> ·
    <a href="#deployment">Deployment</a> ·
    <a href="backend/API.md">API reference</a>
  </p>
</div>

---

## Overview

Email Sender lets developers receive website contact-form submissions without building and maintaining their own mail infrastructure. Users create an account, generate an API key, and embed a ready-to-use form or send requests directly to the API. Submissions are stored before delivery, so a temporary mail-provider or hosting outage does not immediately discard a message.

The application is split by responsibility:

- **Render** hosts the main website, React application, Express API, authentication, user console, administration tools, and the persistent mail-queue worker.
- **Vercel** hosts a lightweight serverless receiver dedicated to public contact-form submissions. It validates API keys, stores submissions in MongoDB, and starts delivery work without hosting the main website.
- **PythonAnywhere** runs the small HTTPS-to-SMTP relay used to send through the configured Gmail account.
- **MongoDB Atlas** is the shared persistent database used by the Render API and Vercel receiver.
- **Cloudinary** stores user avatar images.
- **cron-job.org** can wake the Render service and request a retry sweep for queued mail.

> **Important:** Vercel is the public form-submission receiver, not the main Email Sender website. The dashboard and the rest of the application remain on Render.

## Architecture

### High-level deployment

<div align="center">
  <img src="docs/assets/email-journey.svg" alt="Email Sender email delivery journey" width="100%" />
</div>

```mermaid
flowchart TD
    Visitor["Visitor / embedded contact form"] -->|POST /api/v1/mail/send| Vercel["Vercel Receiver"]
    Vercel -->|Validate API key and limits| Mongo[("MongoDB Atlas")]
    Vercel -->|Save submission as pending| Mongo
    Vercel -->|202 Accepted| Visitor
    Vercel -.->|Background delivery via waitUntil| Relay["PythonAnywhere HTTPS Relay"]
    Relay -->|SMTP| Gmail["Gmail inbox"]
    Render["Render: React + Express API + queue worker"] --> Mongo
    Render -->|Retry pending / failed submissions| Relay
    User["Dashboard / Admin / Auth"] <-->|HTTPS| Render
    Render --> Cloudinary["Cloudinary: avatars"]
    Cron["cron-job.org"] -->|Protected retry endpoint| Render
```

### What each service does

| Service | Responsibility | What it does not host |
|---|---|---|
| Render Web Service | Main website, React build, Express REST API, auth, dashboard, admin, notifications, queue worker | The dedicated Vercel receiver |
| Vercel Receiver | Public form API, API-key validation, submission persistence, serverless delivery kickoff | The dashboard or main website |
| PythonAnywhere | Authenticated Flask relay that sends mail through Gmail SMTP | The React app or MongoDB application API |
| MongoDB Atlas | Shared users, API keys, submissions, mail jobs, notifications, and system state | Static website assets |
| Cloudinary | User avatar image storage | Email delivery |
| cron-job.org | Optional scheduled wake-up and retry trigger | Persistent queue storage |

### Contact-form delivery lifecycle

1. A visitor submits a form containing their name, email address, subject, and message.
2. The receiver validates the request, API key, account status, request limits, and monthly quota.
3. The submission is saved in MongoDB with a `pending` status before delivery is attempted.
4. The receiver responds with `202 Accepted` while delivery continues in the background.
5. The mail worker sends the message through the configured provider (normally the PythonAnywhere relay).
6. A successful delivery changes the submission status to `sent`. A temporary failure returns it to `pending` with a retry time and recorded error.
7. The Render worker periodically processes eligible records. A protected cron endpoint can request an additional retry sweep.

The queue is designed for retryable, at-least-once delivery. A sender should use a stable `submissionId` when retrying the same form submission; the receiver uses it to avoid creating duplicate records for a repeated request.

### Email paths

| Email type | Normal entry point | Persistent queue |
|---|---|---|
| Public website contact form | Vercel Receiver (when `VITE_MAIL_URL` is configured) | `Submission` collection |
| Dashboard/API test send | Render API | `Submission` collection |
| Registration and password-reset OTP | Render API | `MailJob` collection |
| Account and system notification email | Render API | `MailJob` collection |

Vercel and Render use the same MongoDB database and compatible mail-delivery modules. Keep the shared model/service files in `vercel-receiver/src/` synchronized with their counterparts in `backend/src/` when changing functionality used by the receiver.

## Features

### For users

- Email-based registration with OTP verification.
- Login, logout, refreshable sessions, forgot-password and password-reset flows.
- Username availability checks and account-profile editing.
- Avatar upload through Cloudinary.
- Personal dashboard with email activity and monthly usage information.
- Create, view, and revoke project-specific API keys.
- Send and inspect test requests from the dashboard.
- Embeddable contact-form generator with styled HTML, plain HTML, JavaScript, React, Next.js, Node.js, and PHP examples.
- Light/dark appearance support and installable Progressive Web App (PWA).
- In-app notifications, unread counts, important alerts, and optional browser push notifications.
- Account password changes and login/session-related information.

### Administration

- Admin dashboard, user directory, user activity, and email-submission views.
- Block/unblock and delete user accounts.
- Admin creation and role-management workflows.
- Super Admin approval flow for privileged actions when required.
- Broadcast announcements through in-app notifications and browser push.
- Notification delivery and push-subscription management.
- System status and protected kill-switch controls.

### Reliability and safety

- MongoDB persistence before attempting contact-form delivery.
- Separate submission and transactional-mail queues.
- Retry scheduling, attempt limits, stale-lock recovery, and queue statistics.
- Database-backed rate limiting on the Vercel receiver.
- API-key ownership, active-key, blocked-account, and monthly-quota checks.
- Duplicate-submission protection through `submissionId`.
- Request validation, safe email HTML generation, and Reply-To handling.
- Protected cron and operational endpoints.
- Optional push notifications; the application can still use in-app notifications when VAPID is not configured.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Vite 8, JavaScript, CSS |
| Main API | Node.js 20+, Express 5, ES modules |
| Database | MongoDB Atlas, Mongoose 9 |
| Authentication | JWT access/refresh tokens, HTTP-only cookies, bcrypt, OTP |
| Email | Nodemailer, Gmail SMTP through PythonAnywhere relay, optional Brevo API |
| Push | Web Push, VAPID |
| File storage | Cloudinary |
| Hosting | Render, Vercel, PythonAnywhere |
| Operations | cron-job.org, Render health checks |

## Repository structure

```text
Email-Sender/
├── backend/
│   ├── src/
│   │   ├── app.js                 # Express app, middleware, route mounting, SPA serving
│   │   ├── index.js               # Startup, MongoDB connection, queue worker, shutdown
│   │   ├── constants.js           # Shared application constants
│   │   ├── controllers/           # Request handlers
│   │   ├── db/                    # MongoDB connection and model/index preparation
│   │   ├── middlewares/           # Auth, API key, rate limit, kill gate, uploads
│   │   ├── models/                # Mongoose schemas and indexes
│   │   ├── routes/                # Versioned REST routes
│   │   ├── services/              # Mail queue, mailer, OTP, push, notifications
│   │   ├── utils/                 # Validation, IP, Cloudinary, response helpers
│   │   └── views/                 # Documentation page helpers
│   ├── public/
│   ├── API.md                    # Detailed API reference
│   ├── .env.example              # Backend environment template
│   ├── config.example.py         # PythonAnywhere relay configuration template
│   └── mail-relay-pythonanywhere.py
├── frontend/
│   ├── public/                   # PWA manifest, service worker, icons, offline page
│   └── src/
│       ├── components/           # Shared UI and route guards
│       ├── context/               # Auth, theme, notification state
│       ├── features/              # Auth, dashboard, mail, admin, profile, etc.
│       ├── hooks/                 # Reusable React hooks
│       ├── lib/                   # Form generator, push, PWA, formatting helpers
│       ├── services/api.js         # Frontend API client
│       └── styles/                 # Application styles
├── vercel-receiver/
│   ├── api/v1/mail/
│   │   ├── send.js                # Serverless contact-form receiver
│   │   └── ping.js                # Lightweight health endpoint
│   ├── src/                       # Receiver-compatible shared models/services
│   ├── vercel.json
│   └── package.json
├── docs/
│   └── assets/
│       └── email-journey.svg
├── package.json                   # Root deployment scripts
├── render.yaml                    # Render Blueprint
└── README.md
```

## Getting started

### Prerequisites

- Node.js 20 or newer (Node.js 22 is used by the Render Blueprint).
- npm.
- A MongoDB Atlas connection string, or a local MongoDB instance.
- Git.

Cloudinary, an email provider, and VAPID keys are only needed when testing their corresponding features.

### 1. Get the source

```bash
git clone https://github.com/duttaanubhab777-code/Email-Sender.git
cd Email-Sender
```

### 2. Configure the backend

Copy the environment template:

```bash
cp backend/.env.example backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

At minimum, configure:

- `MONGODB_URI`
- `ACCESS_TOKEN_SECRET`
- `REFRESH_TOKEN_SECRET`
- `OTP_SECRET` (recommended; otherwise the access-token secret is used)
- One email provider: relay, Brevo, or SMTP

Generate strong random secrets with Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Do not commit `backend/.env`, relay `config.py`, SMTP credentials, API keys, or private VAPID keys.

### 3. Install dependencies

```bash
cd backend
npm install
cd ../frontend
npm install
cd ..
```

### 4. Run the backend

```bash
cd backend
npm run dev
```

The local API listens on `http://localhost:3000` by default.

### 5. Run the frontend

Open a second terminal:

```bash
cd frontend
npm run dev
```

Vite serves the frontend (normally at `http://localhost:5173`). The backend CORS setting in `backend/.env.example` is configured for this local origin.

For local development, the frontend API client defaults to `http://localhost:3000/api/v1`. To test the Vercel receiver from locally generated embed forms, set `VITE_MAIL_URL` to the receiver API base URL, for example:

```env
VITE_MAIL_URL=https://YOUR-VERCEL-DEPLOYMENT.vercel.app/api/v1
```

### 6. Build and run the production app locally

From the repository root:

```bash
npm run build
npm start
```

The root build script builds the React frontend and installs backend production dependencies. The Express application serves `frontend/dist` when that build exists.

## Configuration reference

The complete backend template is maintained in [`backend/.env.example`](backend/.env.example). The table below explains the variables most commonly needed for deployment. Never paste real secret values into documentation or source control.

### Main Render service

| Variable | Required | Purpose |
|---|---:|---|
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `ACCESS_TOKEN_SECRET` | Yes | Signs access tokens |
| `REFRESH_TOKEN_SECRET` | Yes | Signs refresh tokens |
| `OTP_SECRET` | Recommended | HMAC secret for OTP hashes |
| `ACCESS_TOKEN_EXPIRY` | No | Access-token lifetime; default template: `1d` |
| `REFRESH_TOKEN_EXPIRY` | No | Refresh-token lifetime; default template: `10d` |
| `SUPER_ADMIN_EMAIL` | Yes for initial Super Admin | Email address that receives the initial Super Admin role during registration |
| `CLOUDINARY_CLOUD_NAME` | For avatar uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | For avatar uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For avatar uploads | Cloudinary API secret |
| `CRON_SECRET` | Recommended | Protects the scheduled queue-retry endpoint and queue diagnostics |
| `VAPID_PUBLIC_KEY` | Optional | Public Web Push key |
| `VAPID_PRIVATE_KEY` | Optional | Private Web Push key; keep secret |
| `VAPID_SUBJECT` | Optional | Contact URI, usually a `mailto:` value |
| `KILL_SWITCH_PASSWORD_HASH` | For kill switch | bcrypt hash of the separate kill-switch password |
| `KILL_COUNTDOWN_SECONDS` | No | Shutdown countdown; defaults to 600 seconds |
| `KILL_ALLOW_CODE_DELETE` | No | Keep `false` unless code deletion is explicitly intended |
| `KILL_DRY_RUN` | No | Set `true` only to test the flow without destructive deletion |
| `TRUST_PROXY` | Host-dependent | Express proxy trust setting; Blueprint sets `1` |
| `CORS_ORIGIN` | Local/separate-origin setup | Allowed origin for non-mail API routes; leave empty for same-origin production |
| `CLIENT_IP_HEADER` | Usually no | Override client-IP header for a custom hosting proxy |

### Email provider configuration

The mailer supports `relay`, `brevo`, `smtp`, and `auto`.

| Variable | Provider | Purpose |
|---|---|---|
| `MAIL_PROVIDER` | All | Selects `relay`, `brevo`, `smtp`, or `auto` |
| `MAIL_RELAY_URL` | relay | PythonAnywhere relay URL; normally ends in `/send` |
| `MAIL_RELAY_SECRET` | relay | Shared secret matching `RELAY_SECRET` in PythonAnywhere `config.py` |
| `BREVO_API_KEY` | brevo | Brevo API key |
| `MAIL_FROM` | brevo/smtp | Sender email address |
| `SMTP_HOST` | smtp | SMTP hostname |
| `SMTP_PORT` | smtp | SMTP port (465 or 587, depending on provider) |
| `SMTP_USER` | smtp | SMTP username |
| `SMTP_PASS` | smtp | SMTP password or app password |

In `auto` mode the mailer prefers Brevo when `BREVO_API_KEY` is present, then the relay when `MAIL_RELAY_URL` is present, otherwise SMTP. The Render Blueprint explicitly selects `relay`. Render's free service cannot use outbound SMTP directly, which is why the HTTPS relay is the normal configuration.

### Vercel receiver

Set the following variables in the Vercel project that deploys the `vercel-receiver/` directory:

| Variable | Required | Purpose |
|---|---:|---|
| `MONGODB_URI` | Yes | Same MongoDB Atlas database used by Render |
| `MAIL_PROVIDER` | Recommended | Set to `relay` |
| `MAIL_RELAY_URL` | Yes for relay | Same PythonAnywhere `/send` URL used by Render |
| `MAIL_RELAY_SECRET` | Yes for relay | Same relay secret used by Render |
| `VAPID_PUBLIC_KEY` | Optional | Enables push delivery from receiver-triggered notifications |
| `VAPID_PRIVATE_KEY` | Optional | Private VAPID key |
| `VAPID_SUBJECT` | Optional | VAPID contact URI |

The Vercel project must use **Root Directory = `vercel-receiver`**. It is an API-only deployment; its `vercel.json` skips a frontend build and exposes serverless functions under `api/`.

### Frontend build-time setting

| Variable | Where | Purpose |
|---|---|---|
| `VITE_MAIL_URL` | Render build environment / local frontend environment | API base URL used by generated external contact-form snippets |

Set `VITE_MAIL_URL` to the Vercel API base (ending in `/api/v1`), not to the complete `/mail/send` endpoint. For example:

```text
https://YOUR-VERCEL-DEPLOYMENT.vercel.app/api/v1
```

If it is unset, generated forms use the frontend's normal API base URL. Vite variables are embedded at build time, so changing this value requires a new frontend build/deploy.

## Deployment

The repository includes a Render Blueprint at [`render.yaml`](render.yaml). Configure each provider once, then deploy the appropriate project root on each platform.

### A. Deploy the main application on Render

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select this repository.
3. Confirm the service is created from `render.yaml`.
4. Add the secret values marked `sync: false` in the Render dashboard.
5. Set `VITE_MAIL_URL` to the Vercel receiver API base URL (ending in `/api/v1`) before the frontend build runs.
6. Deploy and wait for the health check to pass.

The Blueprint currently defines:

- Runtime: Node.js
- Node version: 22
- Build command: `npm run build`
- Start command: `npm start`
- Health check: `/api/v1/mail/ping`
- One Web Service for the built React app and Express API

Render supplies `PORT`; do not hardcode a production port. The main application is served from the Render service URL.

### B. Deploy the Vercel receiver

1. Import the same GitHub repository into Vercel.
2. Open Project Settings → General.
3. Set **Root Directory** to `vercel-receiver`.
4. Set the project preset to **Other** if Vercel asks for a framework.
5. Add the receiver environment variables from the [Vercel receiver table](#vercel-receiver).
6. Deploy.

The receiver endpoints are:

- `GET https://YOUR-VERCEL-DOMAIN/api/v1/mail/ping` — lightweight ping; responds with HTTP 204.
- `POST https://YOUR-VERCEL-DOMAIN/api/v1/mail/send` — accepts public contact-form submissions.

The serverless function is configured with a maximum duration of 60 seconds. The receiver responds after the submission is persisted and uses Vercel's `waitUntil()` to continue eligible background work after sending the response.

### C. Configure PythonAnywhere mail relay

The relay source is [`backend/mail-relay-pythonanywhere.py`](backend/mail-relay-pythonanywhere.py), and its safe template is [`backend/config.example.py`](backend/config.example.py).

1. Enable 2-Step Verification on the Gmail account that will send messages.
2. Create a Google App Password.
3. Create a PythonAnywhere Flask web app.
4. Upload the relay source as the Flask application file (commonly `flask_app.py`).
5. Copy `backend/config.example.py` to `config.py` on PythonAnywhere and fill in:
   - `GMAIL_USER`
   - `GMAIL_APP_PASSWORD`
   - `RELAY_SECRET`
6. Reload the PythonAnywhere web app.
7. Set Render and Vercel `MAIL_RELAY_URL` to `https://YOUR-USERNAME.pythonanywhere.com/send`.
8. Set both `MAIL_RELAY_SECRET` values to exactly the same value as PythonAnywhere's `RELAY_SECRET`.

Keep the real `config.py` outside Git. The relay's `/health` endpoint can be used to confirm that the service is configured. The optional `/diag` endpoint is intended for private troubleshooting; do not publish its secret-bearing URL.

### D. Configure scheduled retries

The Render process runs an in-process queue worker while it is awake. On a free hosting plan, the service may sleep while idle. An external scheduler can wake it and request a retry sweep.

Create a GET job in cron-job.org:

```text
https://YOUR-RENDER-DOMAIN/api/v1/system/cron?key=YOUR_CRON_SECRET
```

Recommended schedule: twice a day (for example, 08:00 and 20:00 in your chosen timezone). Use the exact `CRON_SECRET` configured on Render. Treat this URL as a secret because the key is included in the query string.

The endpoint returns HTTP 202 when the background sweep has been started. It does not mean every queued message has already been delivered.

### E. Verify the deployment

| Check | Expected result |
|---|---|
| Render `/api/v1/mail/ping` | HTTP 204 |
| Vercel `/api/v1/mail/ping` | HTTP 204 |
| Render main domain | React application loads |
| Register flow | OTP is queued and delivered |
| Dashboard | User can sign in and create an API key |
| Embedded contact form | Posts to the Vercel receiver when `VITE_MAIL_URL` is configured |
| Valid contact submission | HTTP 202 and a new pending/sent submission record |
| Mail queue diagnostics | Protected endpoint returns queue counts and provider details |

## API overview

All main application API routes are versioned under `/api/v1`.

| Base path | Access | Purpose |
|---|---|---|
| `/api/v1/users` | Public + authenticated | Registration, OTP verification, login, refresh, profile, password |
| `/api/v1/apiKeys` | Authenticated | Create, list, and delete API keys |
| `/api/v1/mail` | API key for send | Ping and contact-form submission |
| `/api/v1/admin` | Admin | User management, stats, directory, broadcasts |
| `/api/v1/approvals` | Admin / Super Admin | Privileged-action approval workflow |
| `/api/v1/notifications` | Authenticated | In-app notifications and Web Push subscriptions |
| `/api/v1/kill-switch` | Admin | Protected shutdown and destructive-action workflow |
| `/api/v1/system` | Public / protected | Public system status, queue diagnostics, cron retry |
| `/api/v1/docs` | Public / Admin | Documentation metadata, download tracking, admin stats |

### Send a contact-form submission

Endpoint:

```http
POST /api/v1/mail/send
Content-Type: application/json
x-api-key: YOUR_API_KEY
```

Example body:

```json
{
  "senderName": "Alex Morgan",
  "senderEmail": "alex@example.com",
  "subject": "Project enquiry",
  "message": "Hello, I would like to know more about your work.",
  "submissionId": "contact-form-unique-0001"
}
```

The receiver also accepts the legacy aliases `name` and `email` for the sender fields. The message is delivered to the email address associated with the API key.

A successful new submission normally returns HTTP 202:

```json
{
  "statusCode": 202,
  "success": true,
  "data": {
    "id": "DATABASE_SUBMISSION_ID",
    "status": "pending",
    "createdAt": "2026-01-01T00:00:00.000Z"
  },
  "message": "Message received. Delivery is in progress."
}
```

The exact status may already be `sent` if delivery completes quickly. A 202 response means the request was accepted for processing, not that the recipient's inbox has confirmed delivery.

### Request limits and validation

The Vercel receiver enforces:

- Required sender name, sender email, subject, and message.
- Sender name up to 100 characters.
- Sender email up to 254 characters and email-format validation.
- Subject up to 200 characters.
- Message up to 5,000 characters.
- Up to 20 requests per minute for each API-key/IP combination.
- The owner's configured monthly email limit.
- API key existence and active status.
- Owner account existence and non-blocked status.

For all routes, request/response details and the full endpoint list are documented in [`backend/API.md`](backend/API.md).

## Mail queue and delivery behavior

Two MongoDB-backed collections are used for different purposes:

- **Submissions** store visitor messages and their delivery state.
- **MailJobs** store transactional messages such as OTP and notification emails.

The queue uses a `pending → sending → sent/failed` lifecycle (transactional jobs are removed after successful delivery or expiry). A lock prevents two workers from claiming the same pending record at the same time. Old locks can be recovered after a process restart.

Operational behavior in the current implementation:

- Contact submissions: up to 8 attempts with increasing retry delays.
- OTP/notification mail jobs: up to 10 attempts with shorter initial retry delays.
- The active Render worker checks the queue every 30 seconds.
- A forced retry sweep can retry eligible pending records and recently failed submissions.
- OTP email requests wait for a short delivery window; the queued job remains available for retry if the relay is slow.
- Expired OTP mail jobs are discarded rather than delivered after their useful lifetime.
- Queue errors are stored in a shortened `lastError` field for diagnosis.

### Protected operational endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/system/status` | Public system / kill-switch status |
| `GET /api/v1/system/mail-queue?key=CRON_SECRET` | Queue counts, provider, and recent delivery errors |
| `GET /api/v1/system/cron?key=CRON_SECRET` | Start a forced retry sweep; responds with HTTP 202 |
| `GET /api/v1/mail/ping` | Main API health check |
| `GET /api/v1/docs/meta` | Documentation version and metadata |

Do not expose `CRON_SECRET` in frontend code, public issue reports, screenshots, or shared URLs.

## Authentication and security notes

- Access and refresh tokens are handled through cookies; frontend requests include credentials.
- Keep access-token, refresh-token, OTP, relay, cron, VAPID-private, Cloudinary, and SMTP secrets private.
- API keys are project credentials. Revoke a key immediately if it is exposed.
- The receiver validates the key and owner account before accepting a message.
- An embedded browser form must include its API key in client-visible code so the receiver can authenticate the request. Treat any key placed in a public HTML/JavaScript snippet as exposed: create a dedicated key for that website, monitor its usage and the account quota, and revoke/replace it if it is abused. Never reuse a privileged or otherwise sensitive credential in a public form.
- The application uses CORS rules that distinguish the public mail endpoint from credentialed application routes.
- User-provided message content is escaped before being included in HTML email templates.
- Push delivery is restricted to known browser push-service hosts.
- Keep `KILL_ALLOW_CODE_DELETE=false` unless code deletion is deliberately required. The kill-switch can permanently delete selected data and/or stop the application; use the dry-run mode for safe flow testing.
- The Vercel receiver accepts cross-origin form requests, so API-key security, rate limits, quotas, and validation remain important.

## Push notifications

Browser push is optional. Generate VAPID keys from the backend directory:

```bash
cd backend
npm run vapid
```

Add the generated public and private keys to Render. Add the same keys to Vercel if notifications triggered by the Vercel receiver should also reach subscribed devices. Keep the private key secret.

When VAPID is missing, in-app notifications remain available; only operating-system/browser push is disabled.

## Troubleshooting

| Symptom | What to check |
|---|---|
| Render deployment fails during build | Node version, root `package.json`, npm install/build logs |
| Main site loads but API fails | Render logs, `MONGODB_URI`, health-check path |
| Embedded form posts to Render instead of Vercel | Set `VITE_MAIL_URL` on Render to the Vercel API base URL and rebuild |
| Vercel returns 500 | Vercel function logs, `MONGODB_URI`, receiver environment variables |
| Vercel returns 401 | API key missing, invalid, or not sent in `x-api-key` |
| Vercel returns 403 | API key disabled or owner account blocked |
| Vercel returns 429 | Per-IP/key request limit or monthly account quota reached |
| Relay returns 403 | Render/Vercel `MAIL_RELAY_SECRET` does not match PythonAnywhere `RELAY_SECRET` |
| Relay returns 404 | Check the PythonAnywhere hostname and the `/send` path |
| Gmail authentication fails | Confirm 2-Step Verification and create a fresh Google App Password |
| Messages remain pending | Inspect `/api/v1/system/mail-queue`, relay health, and Render worker logs |
| OTP is delayed | Check the `MailJobs` queue, relay availability, and OTP expiry |
| Phone push does not arrive | Confirm VAPID keys, browser permission, HTTPS, and active push subscription |
| Avatar upload fails | Confirm Cloudinary cloud name, API key, and API secret |
| Cron endpoint returns 401 | Confirm the query key or `x-cron-key` header matches Render's `CRON_SECRET` |

## Development scripts

| Directory | Command | Description |
|---|---|---|
| Repository root | `npm run build` | Install frontend dependencies, build frontend, install backend dependencies |
| Repository root | `npm start` | Start the production backend |
| `backend/` | `npm run dev` | Start Express with Nodemon and dotenv |
| `backend/` | `npm start` | Start the Express server |
| `backend/` | `npm run vapid` | Generate Web Push VAPID keys |
| `frontend/` | `npm run dev` | Start Vite development server |
| `frontend/` | `npm run build` | Build the React app |
| `frontend/` | `npm run preview` | Preview the production frontend build |
| `frontend/` | `npm run lint` | Run ESLint |

There is currently no automated test suite configured in the backend package; its `test` script is a placeholder.

## Documentation inside the application

The main README is also used as the source for the public documentation book. After deployment, the Express app exposes it at:

```text
https://YOUR-RENDER-DOMAIN/docs
```

The documentation page is generated from the repository's `README.md`, so keeping this file current updates both the GitHub project documentation and the in-app documentation after the next Render deployment.

Additional references:

- [Backend API reference](backend/API.md)
- [Deployment notes](DEPLOY.md)
- [Vercel receiver notes](vercel-receiver/README.md)
- [Backend environment template](backend/.env.example)
- [Render Blueprint](render.yaml)

## Contributing

1. Create a focused branch for your change.
2. Keep frontend, backend, and Vercel receiver behavior consistent.
3. If you change a shared mail model, queue, notification, or helper, review the mirrored implementation under `vercel-receiver/src/`.
4. Update `backend/API.md`, `DEPLOY.md`, or this README when routes, environment variables, or deployment behavior change.
5. Run the frontend lint/build checks and verify the relevant API flow before opening a pull request.
6. Never include secrets, user data, production logs, or private relay configuration in a commit.

## License

This repository currently declares the **ISC** license in `backend/package.json`. If you intend to publish a repository-wide license, add a root-level `LICENSE` file and keep its terms consistent with your distribution plans.

---

<div align="center">
  <sub>Built with care by <strong>Anubhab Dutta</strong> · Email Sender</sub>
</div>
