# Email Sender × Sync — Environment Variables & Phase 1 Runbook

## 1. Environment Variable Matrix (All Deployments)

| Deployment | Env Variable | Phase 1 Status | Required / Optional | Default | Purpose |
|---|---|---|---|---|---|
| **Sync `vercel-api`** | `MONGODB_URI` | Existing | Required | — | Sync MongoDB connection |
| **Sync `vercel-api`** | `BUSINESS_MESSAGING_ENABLED` | Existing | Optional | `"true"` | Master kill switch for Business Messaging API |
| **Sync `vercel-api`** | `SYNC_FIRST_PARTY_KEY_PREFIXES` | **New (Phase 1)** | Optional (required to enable per-message brand) | `""` | Comma-separated `sk_live_xxxxxxxx` key prefixes allowed to pass per-message `brand` (never writable via API) |
| **Sync `vercel-api`** | `SYNC_ENABLE_PER_MESSAGE_BRAND` | **New (Phase 1)** | Optional (feature flag) | `"false"` | Honours `brand.name` on cards for first-party callers only |
| **Sync `vercel-api`** | `SYNC_ENABLE_BRAND_LOGO` | **New (Phase 1)** | Optional (feature flag) | `"false"` | Honours `brand.logoUrl` (HTTPS only). Keep `"false"` by default until Phase 4 approval is live |
| **Sync `vercel-api`** | `SYNC_TEMPLATE_FALLBACK_ENABLED` | **New (Phase 1)** | Optional (feature flag) | `"false"` | Unknown/unapproved template falls back to default template instead of returning 400 |
| **Sync `node-backend`** | *(no new env vars in Phase 1)* | Existing | — | — | No changes required in Phase 1 |
| **ES `backend` (Render)** | `SYNC_API_KEY` | Existing | Optional (required for Sync DMs) | `""` | Platform Business API key for Sync |
| **ES `backend` (Render)** | `SYNC_API_URL` | Existing | Optional | `https://sync-vercel-api.vercel.app` | Sync Vercel API base URL |
| **ES `backend` (Render)** | `OTP_CENTRAL_LIMITER_ENABLED` | **New (Phase 1)** | Optional (feature flag) | `"false"` | Enables central MongoDB OTP limiter across Email + Sync |
| **ES `vercel-otp`** | `SYNC_API_KEY` | Existing | Optional (required for Sync OTPs) | `""` | Must be set on `vercel-otp` separately from Render |
| **ES `vercel-otp`** | `SYNC_API_URL` | Existing | Optional | `https://sync-vercel-api.vercel.app` | Sync Vercel API base URL |
| **ES `vercel-otp`** | `OTP_CENTRAL_LIMITER_ENABLED` | **New (Phase 1)** | Optional (feature flag) | `"false"` | Enables central MongoDB OTP limiter on `vercel-otp` |
| **ES `vercel-receiver`** | `SYNC_API_KEY` | Existing | Optional (required for Sync lead alerts) | `""` | Must be set on `vercel-receiver` separately from Render |
| **ES `vercel-receiver`** | `SYNC_API_URL` | Existing | Optional | `https://sync-vercel-api.vercel.app` | Sync Vercel API base URL |

> **No cronjobs added:** All rate-limit counters expire automatically via MongoDB TTL index (`otpratecounters.expiresAt`).

## 2. Phase 1 Manual Test Script (`curl`)

Replace placeholders (`<SYNC_URL>`, `<SYNC_API_KEY>`, `<ES_OTP_URL>`, `<ES_OTP_API_KEY>`, `<ES_RENDER_URL>`, `<ADMIN_JWT>`) before running.

```bash
# 1. Verify Sync health & Phase 1 feature flags (no secrets exposed)
curl -s "<SYNC_URL>/api/v1/health"

# 2. Test Sync per-message brand + unknown template fallback (should return 202, never 400)
curl -s -X POST "<SYNC_URL>/api/v1/messages" \
  -H "Authorization: Bearer <SYNC_API_KEY>" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: phase1-test-001" \
  -d '{
    "to": { "email": "test@example.com" },
    "kind": "otp",
    "code": "482910",
    "ttlSeconds": 300,
    "template": "non_existent_template_key",
    "brand": { "name": "Qurix" },
    "esAppId": "test-app-1"
  }'

# 3. Verify Email Sender vercel-otp ping (syncConfigured + centralOtpLimiter booleans)
curl -s "<ES_OTP_URL>/api/v1/otp/ping"

# 4. Read/Update admin OTP rate-limit settings on ES backend (no redeploy needed)
curl -s "<ES_RENDER_URL>/api/v1/admin/otp-limits" \
  -H "Authorization: Bearer <ADMIN_JWT>"

curl -s -X PUT "<ES_RENDER_URL>/api/v1/admin/otp-limits" \
  -H "Authorization: Bearer <ADMIN_JWT>" \
  -H "Content-Type: application/json" \
  -d '{ "enabled": true, "perAppPerMin": 4, "perAppPerHour": 50, "globalPerHour": 100, "globalPerDay": 400, "alertPerHour": 30 }'

# 5. Test central OTP limiter (send 5 rapid send-only OTPs -> 5th returns 429 with Retry-After)
for i in 1 2 3 4 5; do
  echo "Request $i:"
  curl -s -i -X POST "<ES_OTP_URL>/api/v1/otp/send" \
    -H "x-api-key: <ES_OTP_API_KEY>" \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","otp":"123456","purpose":"verify"}' | head -n 15
done
```

## 3. Rollback

- **Instant (no code revert):**
  - On Sync `vercel-api`: set `SYNC_ENABLE_PER_MESSAGE_BRAND=false`, `SYNC_TEMPLATE_FALLBACK_ENABLED=false`.
  - On ES `backend` + `vercel-otp`: set `OTP_CENTRAL_LIMITER_ENABLED=false` (or call `PUT /api/v1/admin/otp-limits` with `{"enabled": false}`).
- **Full rollback:** Revert the Phase 1 commits (Email Sender first, then Sync). Existing collections (`otpratecounters`, `otplimitsettings`) are inert if unused.


## 4. Phase 2 — Platform Identity Additions

| Deployment | Env Variable | Status | Default | Purpose |
|---|---|---|---|---|
| **Sync `vercel-api`** | `SYNC_PHASE2_PLATFORM_LIMITS_ENABLED` | **New (Phase 2)** | `"false"` | Enables first-party quota exemption (with safety ceiling) & `esAppId`-scoped OTP counting |
| **Sync `vercel-api`** | `SYNC_FIRST_PARTY_DAILY_CEILING` | **New (Phase 2)** | `"50000"` | Fallback daily safety ceiling if not set on DB sender doc (alerts at 80%) |
| **Sync `vercel-api`** | `SYNC_FIRST_PARTY_PER_MIN_CEILING` | **New (Phase 2)** | `"600"` | Per-minute safety ceiling for first-party platform senders |
| **Sync `vercel-api`** | `SYNC_APP_OTP_PER_MIN` / `SYNC_APP_OTP_PER_HOUR` / `SYNC_GLOBAL_OTP_PER_HOUR` | **New (Phase 2)** | `5` / `50` / `100` | Second-layer per-`esAppId` OTP limits inside Sync |
| **Sync `node-backend`** | `SYNC_FIRST_PARTY_SENDER_CEILING` | **New (Phase 2)** | `"500"` | Safety ceiling for sender count when owner has an active `isFirstParty` sender |

### Phase 2 Manual Test (`curl`)

```bash
# Mark Email Sender as first-party in DB (Super Admin JWT required, audit-logged)
curl -s -X PATCH "<SYNC_RENDER_URL>/api/v1/admin/business-senders/<SENDER_ID>/first-party" \
  -H "Authorization: Bearer <SYNC_SUPER_ADMIN_JWT>" \
  -H "Content-Type: application/json" \
  -d '{"isFirstParty": true, "safetyDailyCeiling": 50000, "note": "Email Sender platform"}'

# Verify platformLimits flag on Sync vercel-api health
curl -s "<SYNC_URL>/api/v1/health"
```


## 5. Phase 3 — Theme Registry Additions

| Deployment | Env Variable | Status | Default | Purpose |
|---|---|---|---|---|
| **Sync `vercel-api`** | `SYNC_PHASE3_THEMES_ENABLED` | **New (Phase 3)** | `"false"` | Resolves optional `themeId` from Sync's central registry and pins the resolved theme snapshot/version onto each message card |

### Phase 3 Manual Test (`curl`)

```bash
# 1. Read versioned Sync theme catalogue (note the ETag header)
curl -i -s "<SYNC_URL>/api/v1/themes" | head -n 25

# 2. Verify ETag 304 Not Modified caching
curl -i -s "<SYNC_URL>/api/v1/themes" -H 'If-None-Match: <ETAG_FROM_STEP_1>' | head -n 10

# 3. Verify Sync health reports themes: true
curl -s "<SYNC_URL>/api/v1/health"

# 4. Verify Email Sender cached theme endpoint
curl -s "<ES_RENDER_URL>/api/v1/otp-apps/sync-themes" \
  -H "Authorization: Bearer <ES_USER_JWT>"
```


## 6. Phase 4 — App Link & Verification Additions

| Deployment | Env Variable | Status | Default | Purpose |
|---|---|---|---|---|
| **Sync `vercel-api`** | `SYNC_PHASE4_APP_LINKS_ENABLED` | **New (Phase 4)** | `"false"` | Enables `/api/v1/app-links` provisioning & domain verification endpoint |
| **Sync `vercel-api`** | `SYNC_PROVISIONING_KEY` | **New (Phase 4)** | `""` | Separate scoped secret (min 16 chars) shared ONLY between ES Render backend and Sync `vercel-api` |
| **Sync `vercel-api`** | `SYNC_REQUIRE_APPROVAL_MODE` | **New (Phase 4)** | `"false"` | Single switch: `"false"` = `auto_approved` mode, `"true"` = new apps start in `pending` admin queue |
| **ES `backend` (Render)** | `SYNC_PROVISIONING_KEY` | **New (Phase 4)** | `""` | Must match `SYNC_PROVISIONING_KEY` on Sync `vercel-api` |

### Phase 4 Manual Test (`curl`)

```bash
# 1. Verify Sync health shows appLinks: true and provisioningConfigured: true
curl -s "<SYNC_URL>/api/v1/health"

# 2. Request Sync verification for an ES OTP App (returns .well-known token)
curl -s -X POST "<ES_RENDER_URL>/api/v1/otp-apps/<APP_ID>/sync-verification/request" \
  -H "Authorization: Bearer <ES_USER_JWT>"

# 3. Verify .well-known/sync-verify.txt domain ownership
curl -s -X POST "<ES_RENDER_URL>/api/v1/otp-apps/<APP_ID>/sync-verification/verify-domain" \
  -H "Authorization: Bearer <ES_USER_JWT>" \
  -H "Content-Type: application/json" \
  -d '{"method":"well_known"}'

# 4. List pending ES apps in Sync shared admin queue & approve
curl -s "<SYNC_RENDER_URL>/api/v1/admin/app-links?status=pending" \
  -H "Authorization: Bearer <SYNC_ADMIN_JWT>"

curl -s -X POST "<SYNC_RENDER_URL>/api/v1/admin/app-links/<LINK_ID>/approve" \
  -H "Authorization: Bearer <SYNC_ADMIN_JWT>"
```


## 7. Phase 5 — Own Sender & Dedicated Chat Additions

| Deployment | Env Variable | Status | Default | Purpose |
|---|---|---|---|---|
| **Sync `vercel-api`** | `SYNC_PHASE5_OWN_SENDER_ENABLED` | **New (Phase 5)** | `"false"` | Routes approved, opt-in apps to their own dedicated verified Sync sender & chat (with one-time move notice in Email Sender chat) |
| **Sync `node-backend`** | `SYNC_PHASE5_OWN_SENDER_ENABLED` | **New (Phase 5)** | `"false"` | Auto-provisions (or adopts) a platform-owned `BusinessSender` when an admin approves an `AppLink` |
| **Sync `node-backend`** | `SYNC_PLATFORM_OWNER_ID` | **New (Phase 5)** | *(auto-detected from first-party sender)* | Optional explicit MongoDB User `_id` that owns platform-provisioned app senders |


---

## Dedicated Theme Server (`vercel-themes`) & Sync DM Customization (Updated)

### Production Domains Reference
- **Email Sender Dashboard (Render):** `https://email-sender-wy5o.onrender.com`
- **Email Sender OTP API (Vercel):** `https://email-sender-vercel-otp.vercel.app`
- **Email Sender Mail Receiver (Vercel):** `https://email-sender-vercel-receiver.vercel.app`
- **Sync App (Render):** `https://sync-5lfm.onrender.com`
- **Sync Business API (Vercel):** `https://sync-vercel-api.vercel.app`
- **Dedicated Theme Server (Vercel):** Deploy `vercel-themes/` (0 env vars, 4 functions: `/api/health`, `/api/themes`, `/api/render-otp`, `/api/render-lead`)

### `THEME_SERVICE_URL` Environment Variable
Set `THEME_SERVICE_URL=https://<your-vercel-themes-url>` (no trailing slash) in:
1. **Sync (`sync-vercel-api`)**
2. **Email Sender (Render backend)** — Frontend auto-discovers it via `/otp-apps/sync-themes` (no extra Vite env needed)
3. **Email Sender (`vercel-otp`)**
4. **Email Sender (`vercel-receiver`)**

### Sync DM Customization Fields (`template.syncDm`)
- `theme`: Optional Sync-only theme ID (blank = automatically inherits saved Email `template.theme`)
- `kicker`, `headline`, `intro`, `footerNote`: Optional Sync-only plain-text overrides (supports `{{companyName}}` & `{{expiry}}`)
- `showCta`: Boolean toggle (`true` by default) to show/hide the HTTPS CTA button in Sync DM
