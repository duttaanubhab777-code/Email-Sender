# Email Sender × Sync — Production Runbook & Rollback Drill

## 1. Architecture Summary (Zero Cronjobs, Free-Tier Friendly)

| Deployment | Host | Role | Current Vercel Functions |
|---|---|---|---|
| **Sync `vercel-api`** | Vercel Hobby | Fast serverless delivery (`/messages`, `/check-recipient`, `/themes`, `/app-links`, `/health`) | **5 / 12** |
| **Sync `node-backend` + `frontend`** | Render Free | Chat UI, Socket.IO, Admin queues (`/admin/app-links`, `/admin/card-themes`, `/admin/business-audit-logs`) | N/A |
| **ES `vercel-otp`** | Vercel Hobby | Fast OTP API (`/send`, `/verify`, `/session/*`, `/ping`) with shared MongoDB central limiter | **9 / 12** |
| **ES `vercel-receiver`** | Vercel Hobby | Contact-form intake (`/mail/send`, `/ping`) forwarding themed Sync lead alerts | **2 / 12** |
| **ES `backend` + `frontend`** | Render Free | OTP Studio UI, Admin OTP limits API, Provisioning client, Mail queue | N/A |

- **Database:** Single MongoDB Atlas M0 cluster (`Cluster0`) with separate DB names for Sync and Email Sender. All rate counters expire automatically via TTL indexes (`expireAfterSeconds: 0`) — **no cronjobs required**.

## 2. Health & Verification Endpoints

1. `GET https://sync-vercel-api.vercel.app/api/v1/health` — verify `dbConnected: true` and all expected `features` booleans (`brandLogo` MUST remain `false`).
2. `GET https://sync-vercel-api.vercel.app/api/v1/themes` — verify 25 themes + `ETag` header (`304` on `If-None-Match`).
3. `GET https://email-sender-vercel-otp.vercel.app/api/v1/otp/ping` — verify `syncConfigured: true` and `centralOtpLimiter: true`.
4. `GET <SYNC_RENDER_URL>/api/v1/admin/business-audit-logs` — inspect recent privileged actions (`set_first_party`, `approve_app_link`, `revoke_app_link`, theme updates).

## 3. Incident Playbooks

### A. OTPs failing on Sync DM
- **Built-in safety:** Email Sender automatically falls back to Email on Sync failure so **no OTP is lost**.
- Check `GET /api/v1/otp/ping` (`syncConfigured: true`) and Render/Vercel logs for `[sync-config]`.
- Check Sync `vercel-api` logs; if an own-sender route fails, flip `SYNC_PHASE5_OWN_SENDER_ENABLED=false` to route all traffic cleanly through the platform Email Sender chat.

### B. OTP Bombing / Rate Limit Spike
- Admin receives an automatic alert when any single recipient crosses `alertPerHour` (default `30/hour`).
- Tighten limits immediately **without redeploying** via `PUT /api/v1/admin/otp-limits` (e.g. lower `perAppPerMin` to `2` or `globalPerHour` to `50`).

### C. Rogue or Impersonating App
- Revoke immediately via `POST <SYNC_RENDER_URL>/api/v1/admin/app-links/<LINK_ID>/revoke`.
- Both the `AppLink` and its linked `BusinessSender` are immediately marked `revoked` (existing chat stays read-only; no new messages can be sent from it) and recorded in `BusinessAuditLog`.

## 4. 5-Minute Rollback Drill

### Level 1 — Instant Feature-Flag Rollback (Zero Code Changes)
- **Sync `vercel-api`:** Set any affected flag to `"false"` and redeploy:
  - `SYNC_PHASE5_OWN_SENDER_ENABLED=false` (stops dedicated own-sender routing)
  - `SYNC_PHASE4_APP_LINKS_ENABLED=false` (pauses provisioning/verification API)
  - `SYNC_PHASE3_THEMES_ENABLED=false` (reverts to legacy unthemed cards)
  - `SYNC_PHASE2_PLATFORM_LIMITS_ENABLED=false` (reverts to legacy sender limits)
  - `SYNC_ENABLE_PER_MESSAGE_BRAND=false` (reverts to plain Email Sender branding)
- **Email Sender (Render + `vercel-otp`):** Set `OTP_CENTRAL_LIMITER_ENABLED=false` (or `PUT /api/v1/admin/otp-limits` with `{"enabled": false}`).

### Level 2 — Full Git Revert Order
- **Always revert Email Sender FIRST, then Sync** (reverse of deploy order: Sync first, then Email Sender).
- New MongoDB collections (`otpratecounters`, `otplimitsettings`, `cardthemes`, `applinks`, `businessauditlogs`) are strictly additive and safe to leave untouched during rollback.
