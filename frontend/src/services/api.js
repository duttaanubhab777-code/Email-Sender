// production এ frontend আর backend একই server — তাই "/api/v1" (একই origin)। local এ backend আলাদা পোর্টে চলে।
// অন্য জায়গায় backend থাকলে VITE_API_URL দিন।
export const BASE_URL =
    import.meta.env.VITE_API_URL ??
    (import.meta.env.PROD ? "/api/v1" : "http://localhost:3000/api/v1");

export class ApiError extends Error {
    constructor(message, status, data = null) {
        super(message);
        this.name = "ApiError";
        this.status = status; // 401, 404, 429 ...
        this.data = data; // ব্যাকএন্ডের পুরো JSON
        this.errors = data?.errors ?? [];
        this.retryAfter = data?.errors?.[0]?.retryAfter ?? null; // 429 হলে কত সেকেন্ড অপেক্ষা
    }
}

async function parseJson(res) {
    const type = res.headers.get("content-type") || "";
    if (!type.includes("application/json")) return null;
    try {
        return await res.json();
    } catch {
        return null;
    }
}

// A 401 on these paths means "incorrect password"; retrying after a token refresh would count the failed attempt twice.
const NO_REFRESH = [
    "/users/login",
    "/users/refresh-token",
    "/users/logout",
    "/kill-switch/",
    "/approvals/"
];
const canRefresh = path => !NO_REFRESH.some(p => path.startsWith(p));

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Render free plan এ server ঘুমালে প্রথম request এ network error / 502 / 503 / 504 আসতে পারে।
// এগুলো "logout" নয় — server জাগছে, তাই একটু অপেক্ষা করে আবার চেষ্টা করা হয়।
const WAKING_STATUS = [502, 503, 504];
const WAKE_RETRIES = 6; // মোট ~১ মিনিট পর্যন্ত চেষ্টা
const WAKE_DELAY = 4000;

async function fetchWithWake(url, options, { retryable, signal }) {
    for (let attempt = 0; ; attempt++) {
        let res = null;
        let failed = false;
        try {
            res = await fetch(url, options);
        } catch (err) {
            if (err.name === "AbortError") throw err;
            failed = true;
        }
        const waking = failed || WAKING_STATUS.includes(res.status);
        if (!waking) return res;
        // A 503 from the kill switch is the final response, not a signal to retry.
        if (res && res.status === 503) {
            const j = await parseJson(res.clone());
            if (j?.data?.killSwitch) return res;
        }
        if (!retryable || attempt >= WAKE_RETRIES || signal?.aborted) {
            if (failed) throw new TypeError("network");
            return res;
        }
        await sleep(WAKE_DELAY);
    }
}

let refreshing = null;
function refreshSession() {
    if (!refreshing) {
        refreshing = (async () => {
            let res;
            try {
                res = await fetchWithWake(
                    `${BASE_URL}/users/refresh-token`,
                    { method: "POST", credentials: "include" },
                    { retryable: true }
                );
            } catch {
                const e = new Error("server unreachable");
                e.definitive = false; // server এ পৌঁছানো যায়নি — session নষ্ট হয়নি
                throw e;
            }
            if (!res.ok) {
                const e = new Error("refresh failed");
                // শুধু 401/403 মানে সত্যিই session শেষ; 5xx মানে server সমস্যা
                e.definitive = res.status === 401 || res.status === 403;
                throw e;
            }
        })().finally(() => {
            refreshing = null;
        });
    }
    return refreshing;
}

export async function request(
    path,
    { method = "GET", body, headers = {}, signal, retry = true } = {}
) {
    const options = {
        method,
        credentials: "include",
        headers: { ...headers },
        signal
    };
    if (body !== undefined) {
        if (body instanceof FormData) {
            options.body = body; // Content-Type browser নিজে বসাবে
        } else {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(body);
        }
    }

    let res;
    try {
        // শুধু GET আবার পাঠানো নিরাপদ (POST দুইবার গেলে দুটো কাজ হয়ে যেতে পারে)
        res = await fetchWithWake(`${BASE_URL}${path}`, options, {
            retryable: method === "GET",
            signal
        });
    } catch (err) {
        if (err.name === "AbortError") throw err;
        throw new ApiError(
            "Unable to reach the server. Check your connection.",
            0
        );
    }

    if (res.status === 401 && retry && canRefresh(path)) {
        try {
            await refreshSession();
            return request(path, {
                method,
                body,
                headers,
                signal,
                retry: false
            });
        } catch (err) {
            // BUG FIX: server ঘুমিয়ে/অচল থাকলে refresh ব্যর্থ হওয়াকে "logout" ধরা যাবে না।
            // আগে সব ব্যর্থতায় আসল 401 দেখানো হত, আর AuthContext সঙ্গে সঙ্গে user কে logout করে দিত।
            if (err && err.definitive === false) {
                throw new ApiError(
                    "The server is waking up. Please try again in a moment.",
                    503
                );
            }
            /* refresh সত্যিই বাতিল (401) — নিচে আসল 401 ই দেখানো হবে */
        }
    }

    const json = await parseJson(res);

    // Kill switch চালু থাকলে সব route 503 দেয় — পুরো app কে status পেজে পাঠানো
    if (res.status === 503 && json?.data?.killSwitch) {
        window.dispatchEvent(
            new CustomEvent("es:kill", { detail: json.data.killSwitch })
        );
    }

    if (!res.ok) {
        throw new ApiError(
            json?.message || `Something went wrong (${res.status})`,
            res.status,
            json
        );
    }
    return json?.data;
}

const withApproval = approvalId =>
    approvalId ? { "x-approval-id": approvalId } : {};

// ---------- Auth (/users) ----------
export const registerStart = formData =>
    request("/users/register", { method: "POST", body: formData });
export const registerVerify = (email, otp) =>
    request("/users/register/verify", { method: "POST", body: { email, otp } });
export const loginUser = (identifier, password) =>
    request("/users/login", { method: "POST", body: { identifier, password } });
export const logoutUser = () => request("/users/logout", { method: "POST" });
export const forgotPassword = (email, channel = "email") =>
    request("/users/forgot-password", {
        method: "POST",
        body: { email, channel }
    });
export const resetPassword = ({ email, otp, newPassword }) =>
    request("/users/forgot-password/reset", {
        method: "POST",
        body: { email, otp, newPassword }
    });
export const resendOtp = (purpose, email) =>
    request("/users/otp/resend", { method: "POST", body: { purpose, email } });
export const checkUsername = (params, signal) =>
    request(`/users/check-username?${new URLSearchParams(params)}`, { signal });
export const checkSyncAvailability = (email, signal) =>
    request("/users/check-sync", { method: "POST", body: { email }, signal });

// ---------- Account ----------
export const getCurrentUser = () => request("/users/current-user");
export const updateAccount = body =>
    request("/users/update-account", { method: "PATCH", body });
export const updateAvatar = file => {
    const fd = new FormData();
    fd.append("avatar", file); // Must match the backend's upload.single("avatar") field name.
    return request("/users/avatar", { method: "PATCH", body: fd });
};
export const changePassword = (oldPassword, newPassword) =>
    request("/users/change-password", {
        method: "POST",
        body: { oldPassword, newPassword }
    });
export const getDashboard = signal => request("/users/dashboard", { signal });

// ---------- API keys ----------
export const getApiKeys = signal => request("/apiKeys/all", { signal });
export const createApiKey = name =>
    request("/apiKeys/create", { method: "POST", body: { name } });
export const deleteApiKey = keyId =>
    request(`/apiKeys/delete/${keyId}`, { method: "DELETE" });
export const updateApiKeyTheme = (keyId, emailTheme) =>
    request(`/apiKeys/${keyId}/theme`, { method: "PATCH", body: { emailTheme } });

// ---------- Mail: Postman-এর মতো — সময়, সাইজ, status সহ ফেরত দেয় ----------
export async function sendMailRaw(apiKey, payload) {
    const started = performance.now();
    let res;
    try {
        res = await fetch(`${BASE_URL}/mail/send`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": apiKey
            },
            body: JSON.stringify(payload)
        });
    } catch {
        return {
            ok: false,
            status: 0,
            statusText: "Network error",
            ms: Math.round(performance.now() - started),
            bytes: 0,
            body: null,
            raw: ""
        };
    }
    const raw = await res.text();
    const ms = Math.round(performance.now() - started);
    let body = null;
    try {
        body = JSON.parse(raw);
    } catch {
        /* HTML বা খালি */
    }
    return {
        ok: res.ok,
        status: res.status,
        statusText: res.statusText,
        ms,
        bytes: new Blob([raw]).size,
        body,
        raw
    };
}

// ---------- Admin ----------
export const getAdminStats = signal => request("/admin/stats", { signal });
export const getAdminAnalytics = (days = 30, signal) =>
    request(`/admin/analytics?days=${days}`, { signal });
export const getAdminEmailAnalytics = (days = 30, signal) =>
    request(`/admin/email-analytics?days=${encodeURIComponent(days)}`, { signal });
export const getAdminUsers = signal => request("/admin/users", { signal });
// সব ইউজারের email + API key (Admin + Super Admin)
export const getAdminDirectory = (params, signal) =>
    request(`/admin/directory?${new URLSearchParams(params)}`, { signal });
// সব ইউজারের login history — IP + সময় (Admin + Super Admin)
export const getAdminLoginHistory = (params, signal) =>
    request(`/admin/login-history?${new URLSearchParams(params)}`, { signal });
// সব ইউজারের email — sender, IP, message সহ (Admin + Super Admin)
export const getAdminEmails = (params, signal) =>
    request(`/admin/emails?${new URLSearchParams(params)}`, { signal });

// /docs বইয়ের PDF কতবার নামানো হলো — শুধু Admin + Super Admin দেখতে পায়
export const getDocsStats = signal => request("/docs/stats", { signal });
export const getDocsContent = (book = "main", signal) =>
    request(`/docs/content?book=${encodeURIComponent(book)}`, { signal });
export const recordDocsDownload = () =>
    request("/docs/download", { method: "POST" }).catch(() => null);
// বইয়ের পেজের ঠিকানা: production এ "/docs", local এ backend এর পোর্টে
export const DOCS_URL = (
    import.meta.env.VITE_DOCS_URL ||
    "https://email-sender-shared-docs.duttaanubhab777.workers.dev"
).replace(/\/+$/, "");
export const OTP_DOCS_URL = `${DOCS_URL}/#otp-studio`;

// Notifications (প্রতিটা ইউজারের নিজের)
export const getNotifications = (params, signal) =>
    request(`/notifications?${new URLSearchParams(params)}`, { signal });
export const getUnreadCount = signal =>
    request("/notifications/unread-count", { signal });
export const markNotificationRead = id =>
    request(`/notifications/${id}/read`, { method: "PATCH" });
export const markAllNotificationsRead = () =>
    request("/notifications/read-all", { method: "PATCH" });
export const deleteNotification = id =>
    request(`/notifications/${id}`, { method: "DELETE" });
// Admin এর গুরুত্বপূর্ণ নোটিশ (পপআপ): বাকি গুলো আনা + "OK" চাপা
export const getPendingAlerts = signal =>
    request("/notifications/alerts/pending", { signal });
export const ackNotification = id =>
    request(`/notifications/${id}/ack`, { method: "PATCH" });
// ফোনের notification bar (Web Push)
export const getPushConfig = () => request("/notifications/push/config");
export const subscribePush = subscription =>
    request("/notifications/push/subscribe", {
        method: "POST",
        body: subscription
    });
export const unsubscribePush = endpoint =>
    request("/notifications/push/unsubscribe", {
        method: "POST",
        body: { endpoint }
    });
export const sendTestPush = () =>
    request("/notifications/push/test", { method: "POST" });
// Admin: নোটিশ পাঠানো + আগের নোটিশের তালিকা
export const sendBroadcast = body =>
    request("/admin/broadcast", { method: "POST", body });
export const getBroadcasts = signal =>
    request("/admin/broadcast", { signal });
export const setUserBlocked = (id, isBlocked, approvalId) =>
    request(`/admin/users/${id}/block`, {
        method: "PATCH",
        body: { isBlocked },
        headers: withApproval(approvalId)
    });
export const deleteUserById = (id, approvalId) =>
    request(`/admin/users/${id}`, {
        method: "DELETE",
        headers: withApproval(approvalId)
    });
export const makeAdmin = (targetEmail, approvalId) =>
    request("/admin/make-admin", {
        method: "PUT",
        body: { targetEmail },
        headers: withApproval(approvalId)
    });
export const removeAdmin = (targetEmail, approvalId) =>
    request("/admin/remove-admin", {
        method: "PUT",
        body: { targetEmail },
        headers: withApproval(approvalId)
    });
export const createAdmin = (body, approvalId) =>
    request("/admin/create-admin", {
        method: "POST",
        body,
        headers: withApproval(approvalId)
    });

// ---------- Approvals ----------
export const requestApproval = body =>
    request("/approvals", { method: "POST", body });
export const listApprovals = (status, signal) =>
    request(`/approvals${status ? `?status=${status}` : ""}`, { signal });
export const approveApproval = (id, password) =>
    request(`/approvals/${id}/approve`, {
        method: "PATCH",
        body: { password }
    });
export const denyApproval = (id, note) =>
    request(`/approvals/${id}/deny`, { method: "PATCH", body: { note } });

// ---------- Kill switch ----------
export const getKillOptions = () => request("/kill-switch/options");
export const killStart = ({ password, targets }, approvalId) =>
    request("/kill-switch/start", {
        method: "POST",
        body: { password, targets },
        headers: withApproval(approvalId)
    });
export const killConfirm = (sessionId, answer) =>
    request("/kill-switch/confirm", {
        method: "POST",
        body: { sessionId, answer }
    });
export const killResendOtp = sessionId =>
    request("/kill-switch/resend-otp", { method: "POST", body: { sessionId } });
export const killVerifyOtp = (sessionId, otp) =>
    request("/kill-switch/verify-otp", {
        method: "POST",
        body: { sessionId, otp }
    });

// answer "yes" ছাড়া কিছু দিলে ব্যাকএন্ড session বাতিল করে দেয় (Cancel বাটনের জন্য)
export const killExecute = (sessionId, killPassword, answer = "yes") =>
    request("/kill-switch/execute", {
        method: "POST",
        body: { sessionId, answer, killPassword }
    });

// ---------- System (public) ----------
export const getSystemStatus = signal => request("/system/status", { signal });

// ---------- OTP Studio (/otp-apps) ----------
export const OTP_API_BASE = (
    import.meta.env.VITE_OTP_API_URL ||
    `${BASE_URL.replace(/\/+$/, "")}/otp`
).replace(/\/+$/, "");

export const getOtpApps = signal => request("/otp-apps", { signal });
export const getSyncCardThemes = signal => request("/otp-apps/sync-themes", { signal });
export const getSyncVerificationStatus = (id, signal) =>
    request(`/otp-apps/${id}/sync-verification`, { signal });
export const requestSyncVerification = id =>
    request(`/otp-apps/${id}/sync-verification/request`, { method: "POST" });
export const verifySyncAppDomain = (id, method = "well_known") =>
    request(`/otp-apps/${id}/sync-verification/verify-domain`, {
        method: "POST",
        body: { method }
    });
export const createOtpApp = formData =>
    request("/otp-apps", { method: "POST", body: formData });
export const updateOtpApp = (id, body) =>
    request(`/otp-apps/${id}`, { method: "PATCH", body });
export const updateOtpTemplate = (id, body) =>
    request(`/otp-apps/${id}/template`, { method: "PATCH", body });
export const autoGenerateOtpTemplate = (id, body) =>
    request(`/otp-apps/${id}/auto-template`, { method: "POST", body });
export const rotateOtpAppKey = id =>
    request(`/otp-apps/${id}/rotate-key`, { method: "POST" });
export const deleteOtpApp = id =>
    request(`/otp-apps/${id}`, { method: "DELETE" });
export const getOtpAppLogs = (id, signal) =>
    request(`/otp-apps/${id}/logs`, { signal });
export const testSendOtpApp = (id, body) =>
    request(`/otp-apps/${id}/test-send`, { method: "POST", body });
export const testVerifyOtpApp = (id, body) =>
    request(`/otp-apps/${id}/test-verify`, { method: "POST", body });
export const createTestOtpSession = (id, body) =>
    request(`/otp-apps/${id}/test-session`, { method: "POST", body });
