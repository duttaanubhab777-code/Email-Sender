import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import * as http from "../services/api";

const TAGS = ["Me", "Dashboard", "ApiKeys", "OtpApps", "Admin", "Approvals", "Notifications", "Docs", "Kill"];

// Which cached data a write to `path` makes stale.
const RULES = [
    ["/users/check-sync", []], // POST, but read-only
    ["/users", ["Me", "Dashboard"]],
    ["/apiKeys", ["ApiKeys", "Dashboard", "Admin", "Notifications"]],
    ["/mail", ["ApiKeys", "Dashboard", "Admin"]],
    ["/otp-apps", ["OtpApps", "Dashboard", "Notifications"]],
    ["/admin", ["Admin", "Approvals", "Notifications"]],
    ["/approvals", ["Admin", "Approvals", "Notifications"]],
    ["/notifications", ["Notifications"]],
    ["/docs", ["Docs"]],
    ["/kill-switch", TAGS]
];
export const tagsForPath = path => RULES.find(([p]) => path.startsWith(p))?.[1] ?? [];

// Reuses services/api.js, so token refresh and server wake-up retries still apply.
const run = fn => async (arg, { signal }) => {
    try {
        return { data: (await fn(arg, signal)) ?? null };
    } catch (err) {
        return { error: { message: err.message, status: err.status ?? 0 } };
    }
};

const FALLBACK = (days, s) => {
        return {
            rangeDays: days,
            fallback: true,
            summary: {
                totalUsers: s.totalUsers ?? 0,
                totalAdmins: s.totalAdmins ?? 0,
                blockedUsers: s.blockedUsers ?? 0,
                activeUsers: Math.max(0, (s.totalUsers ?? 0) - (s.blockedUsers ?? 0)),
                totalApiKeys: s.totalApiKeys ?? 0,
                activeApiKeys: s.totalApiKeys ?? 0,
                totalEmails: s.totalEmails ?? 0,
                pendingApprovals: s.pendingApprovals ?? 0,
                emailsInRange: s.totalEmails ?? 0,
                emailGrowthPct: 0,
                newUsersInRange: 0,
                userGrowthPct: 0,
                deliveryRate: 100,
                failureRate: 0,
                avgEmailsPerUser:
                    s.totalUsers > 0 ? Math.round((s.totalEmails / s.totalUsers) * 10) / 10 : 0,
                peakDay: { date: null, count: 0 },
                peakHour: { hour: 0, count: 0 }
            },
            statusBreakdown: { sent: s.totalEmails ?? 0, failed: 0, pending: 0 },
            emailSeries: [],
            userSeries: [],
            hourlyActivity: Array.from({ length: 24 }, (_, h) => ({
                hour: h,
                label: `${String(h).padStart(2, "0")}:00`,
                count: 0
            })),
            topSenders: [],
            topApiKeys: [],
            recentEmails: [],
            recentLogins: [],
            insights: []
        };
};

// Older backends have no /admin/analytics, so fall back to /admin/stats.
async function analytics(days, signal) {
    try {
        return await http.getAdminAnalytics(days, signal);
    } catch (err) {
        if (err?.name === "AbortError") throw err;
        const s = await http.getAdminStats(signal);
        return FALLBACK(days, s);
    }
}

async function directory({ tab, search, page, status, limit }, signal) {
    const params = { page, limit };
    if (search) params.q = search;
    if (tab === "emails") {
        if (status !== "all") params.status = status;
        return http.getAdminEmails(params, signal);
    }
    return tab === "keys"
        ? http.getAdminDirectory(params, signal)
        : http.getAdminLoginHistory(params, signal);
}

async function approvals(status, signal) {
    const [list, users] = await Promise.all([
        http.listApprovals(status, signal),
        http.getAdminUsers(signal).catch(() => [])
    ]);
    return { list, users: Array.isArray(users) ? users : [] };
}

export const api = createApi({
    reducerPath: "api",
    baseQuery: fakeBaseQuery(),
    tagTypes: TAGS,
    keepUnusedDataFor: 300, // revisiting a page within 5 minutes renders instantly
    refetchOnMountOrArgChange: 15, // ...and revalidates if older than 15 seconds
    refetchOnFocus: true,
    refetchOnReconnect: true,
    endpoints: build => {
        const query = (tag, fn, extra) =>
            build.query({ queryFn: run(fn), providesTags: [tag], ...extra });
        return {
            me: query("Me", () => http.getCurrentUser()),
            dashboard: query("Dashboard", (_, s) => http.getDashboard(s)),
            apiKeys: query("ApiKeys", (_, s) => http.getApiKeys(s)),
            otpApps: query("OtpApps", (_, s) => http.getOtpApps(s)),
            otpLogs: query("OtpApps", (id, s) => http.getOtpAppLogs(id, s)),
            adminUsers: query("Admin", (_, s) => http.getAdminUsers(s)),
            analytics: query("Admin", analytics),
            emailAnalytics: query("Admin", (range, s) => http.getAdminEmailAnalytics(range, s)),
            directory: query("Admin", directory),
            broadcasts: query("Admin", (_, s) => http.getBroadcasts(s)),
            approvals: query("Approvals", approvals),
            notifications: query("Notifications", (params, s) => http.getNotifications(params, s)),
            pushConfig: query("Notifications", () => http.getPushConfig()),
            docsStats: query("Docs", (_, s) => http.getDocsStats(s)),
            killOptions: query("Kill", () => http.getKillOptions(), { keepUnusedDataFor: 0 })
        };
    }
});
