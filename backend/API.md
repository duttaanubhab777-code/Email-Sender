# Backend API: New and Changed Sections

All responses: `{ statusCode, success, message, data }`. Errors: `{ statusCode, success:false, message, errors }`.
OTP: 6 digits, valid for 10 minutes, invalidated after 5 wrong attempts, resend after 30 seconds (429 + `Retry-After`).

## Auth (`/api/v1/users`): OTP is used only for registration, forgot password and the kill switch
| Method | Path | Body | Purpose |
|---|---|---|---|
| POST | /register (multipart) | fullName, email, password, username?, avatar? | Sends an OTP. If username is omitted, the part before @ is used |
| POST | /register/verify | email, otp | Creates the account and logs in |
| POST | /login | identifier (email/username), password | Returns tokens directly (no OTP) |
| POST | /forgot-password | email | Sends an OTP (same response whether or not the email exists) |
| POST | /forgot-password/reset | email, otp, newPassword | Changes the password and ends all sessions |
| POST | /otp/resend | purpose (register/forgot_password), email | New OTP (after 30 seconds) |
| GET | /check-username?username=x / ?email=x@y.com | | Availability / suggested username |
| PATCH | /update-account | fullName?, username? | The username can be changed |

## Roles
- **Basic (Admin and Super Admin directly):** stats, users list, block/unblock user, delete user
- **Extra (Super Admin directly; Admin needs approval):** create-admin, make-admin, remove-admin, block/delete another admin, kill switch

## Admin (`/api/v1/admin`)
GET /stats · GET /users · PATCH /users/:id/block `{isBlocked?}` · DELETE /users/:id
POST /create-admin `{fullName,email,password,username?}` · PUT /make-admin `{targetEmail}` · PUT /remove-admin `{targetEmail}`
For extra actions, an Admin must send `approvalId` in the body (or the `x-approval-id` header).

## Approvals (`/api/v1/approvals`)
- POST / `{action, target, reason?}` (Admin). Actions: create_admin, make_admin (target = email); remove_admin, block_admin, delete_admin (target = user id); kill_switch (`targets: [...]`)
- GET /?status=: a Super Admin sees all requests, an Admin sees only their own
- PATCH /:id/approve `{password}` (Super Admin): valid for 30 minutes, single use
- PATCH /:id/deny `{note?}` (Super Admin)

## Kill switch (`/api/v1/kill-switch`)
1. POST /start `{password, targets:[...], approvalId? (Admin)}` → `sessionId`
2. POST /confirm `{sessionId, answer:"yes"}` → an OTP is sent (any answer other than yes cancels)
3. POST /verify-otp `{sessionId, otp}` (POST /resend-otp is available)
4. POST /execute `{sessionId, answer:"yes", killPassword}` → the countdown starts

GET /options. Targets: submissions, apiKeys, users, admins, media, database, code, everything.
Once the countdown starts, there is no route to cancel it. The whole site returns 503; only `GET /api/v1/system/status` (public) stays open:
`{active, status, endsAt, remainingSeconds}`. The frontend uses this to show the timer.
When the countdown ends, deletion runs, then the system restarts empty (deleting `code` stops the process).

## Admin: keys and login history (`/api/v1/admin`), for both Admin and Super Admin
- GET /directory?q=&role=&page=&limit=: every user's email and API keys (including the key values). `q` searches by name/email/username/API key
  → `{items:[{_id, fullName, username, email, role, isBlocked, apiKeys:[{name,key,isActive,usageCount}]}], total, page, limit, totalPages}`
- GET /login-history?q=&userId=&page=&limit=: logins of all users, newest first (last 20 per user)
  → `{items:[{userId, fullName, username, email, ipAddress, loginTime}], total, page, limit, totalPages}`. `q` searches by name/email/IP

## Admin: all users' emails (`/api/v1/admin`), for Admin and Super Admin
- GET /emails?q=&status=sent|failed&userId=&page=&limit=: emails received through any user's API key (sender, subject, message, IP, user/API key)
  → `{items:[{_id, senderName, senderEmail, receiverEmail, subject, message, ipAddress, sourceUrl, status, createdAt, owner:{...}, apiKeyName}], total, sent, failed, page, limit, totalPages}`

## Notifications (`/api/v1/notifications`), for any logged-in user (own notifications only)
- GET / ?filter=all|unread&page=&limit= → `{items, total, unreadCount, page, limit, totalPages}`
- GET /unread-count → `{unreadCount, pendingAlerts}` (bell badge and Admin notices still waiting to be shown as popups)
- PATCH /read-all: marks all as read
- PATCH /:id/read: marks one as read
- DELETE /:id: deletes one
Created when: an email arrives (key owner and all Admins), approval is requested (Super Admin), a request is approved/denied (the requester), a new user joins (Admins), a user is blocked/unblocked/deleted (other Admins), an Admin is added/removed, an API key is created/deleted, or a password is changed. They are removed automatically after 60 days.

### Admin notice popup (`alert: true` notification)
- GET /alerts/pending → `{items}`: notices whose popup the user has not yet acknowledged (oldest first, up to 10)
- PATCH /:id/ack: OK was clicked (marks the notice read and acknowledged; the popup does not reappear)

### Phone notification bar (Web Push, VAPID)
- GET /push/config → `{enabled, publicKey}`
- POST /push/subscribe. Body: the browser's `PushSubscription.toJSON()` (`{endpoint, keys:{p256dh, auth}}`). The endpoint must belong to a known push service (FCM, Mozilla, Apple, Windows)
- POST /push/unsubscribe. Body: `{endpoint}` (on logout or opt-out, so the next user on the same phone does not receive the previous user's notifications)
- POST /push/test: sends a test notification to all of your devices (5 per 10 minutes)
Every new notification (email, approval, etc.) is automatically pushed to all of that user's devices, with the logo, what happened and why. Without VAPID keys in `.env`, only push is disabled; everything else works.

## Admin: sending important notices (`/api/v1/admin/broadcast`), Admin and Super Admin directly (no approval needed)
- POST /broadcast. Body: `{audience: "users"|"everyone"|"admins"|"user", targetEmail?, title (3–80), message (3–500)}`
  → Recipients get a bell notification, a phone notification and a 5-second on-screen popup (which stays until OK is clicked). Blocked users and the sender are excluded. Limit: 20 per hour
  → `201 {_id, title, message, audience, recipientCount, pushSent, ...}`
- GET /broadcast?limit= → `{items:[{..., recipientCount, pushSent, acknowledged}]}`: past notices, with how many received and acknowledged each
This popup appears **only** for notices sent by an Admin, not for ordinary notifications.

## Automatic recovery after the kill switch
After `dropDatabase`, the server recreates all collections and indexes (`prepareDatabase`), resets rate limits and mail connections, and only then reopens the site. No manual restart is needed. The same happens at server startup, so deploying with a fresh database needs no extra steps.

## New .env variables (see `.env.example`)
KILL_SWITCH_PASSWORD_HASH, KILL_ALLOW_CODE_DELETE, KILL_DRY_RUN, KILL_COUNTDOWN_SECONDS, OTP_SECRET, TRUST_PROXY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT

## Other fixes
- cloudinary.js: `deleteFromCloudinary` was wrongly nested (causing an export error); fixed
- Blocked users can no longer get in through login, refresh or an old token
- All errors are returned as JSON; update-account no longer returns refreshToken
- `apiKey.middleware.js`: the monthly limit now works (emails sent this month are compared with `user.monthlyEmailLimit`), and keys of blocked owners are disabled

---

## Mail delivery — how `POST /api/v1/mail/send` behaves now

- The message is saved to the database first, then the API answers right away with **202 Accepted**
  (`data.status` is `"pending"`). Sending happens in the background.
- Failed sends are retried automatically (30s, 2m, 10m, 30m, 2h, 6h, 12h — 8 attempts). Status goes
  `pending → sending → sent`, or `failed` after the last attempt (the message always stays in the database).
- Send a unique `submissionId` (8–64 chars: letters, digits, `_`, `-`) to make retries safe: the same id
  never creates a second email.
- Optional `pageUrl` (full link of the page the form was filled on, e.g. `http://localhost:5173/contact?ref=x`).
  It is saved as `sourceUrl`, shown in the email (SOURCE PAGE row), the dashboard and the admin panel.
  If `pageUrl` is missing, the `Referer` / `Origin` header is used instead (browsers usually send only
  `http://host:port` cross-site, so add `pageUrl` to get the full path). Only `http(s)` links are accepted.
  Calling from a **server** (Node, PHP, Python, Go, Java, Rust, ...)? Your server sits between the visitor and
  Email Sender, so the visitor's page has to be passed on. The ready-made backend snippets in the dashboard do this
  automatically: they read the visitor's `pageUrl` (or the incoming `Referer` header) and forward it as the
  `X-Page-Url` header — nothing to edit. Without it the source page shows "Not recorded".
- `GET /api/v1/mail/ping` returns `204` — call it when a form opens to wake a sleeping host.

## Login session (token) behaviour
- Both accessToken (default 1d) and refreshToken (default 10d) are httpOnly + secure + SameSite=Lax cookies, with `maxAge` matching the token (previously missing, so closing the browser on a phone ended the login)
- Each device/browser has its own session (up to 10; only SHA-256 hashes are stored in the database), so logging in on one does not log out another
- `POST /users/refresh-token` issues only a new accessToken; the refreshToken is rotated only after half its lifetime, and the old one then remains valid for 1 more hour (so a response lost during a Render cold start does not cause a logout)
- `POST /users/logout` removes only this device's session; password reset and blocking remove all sessions
