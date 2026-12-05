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
