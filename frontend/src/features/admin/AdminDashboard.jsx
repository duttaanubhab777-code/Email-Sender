import { useState } from "react";
import { Link } from "react-router-dom";
import { getAdminAnalytics, getAdminStats } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useAsync from "../../hooks/useAsync";
import Avatar from "../../components/Avatar";
import CountUp from "../../components/CountUp";
import DocsStatsCard from "../../components/DocsStatsCard";
import Icon from "../../components/Icons";
import {
    DeliveryDonutChart,
    HourlyHeatmapChart,
    MiniSparkline,
    MultiSeriesAreaChart,
    TopApiKeysChart,
    TopSendersChart,
    UserGrowthBarChart
} from "../../components/admin/AdminCharts";
import { Badge, ErrorState, Skeleton } from "../../components/ui/Bits";
import { fmtNum, timeAgo } from "../../lib/format";

const RANGES = [
    { days: 7, label: "7D" },
    { days: 14, label: "14D" },
    { days: 30, label: "30D" },
    { days: 90, label: "90D" }
];

// Graceful fallback if older backend doesn't have /admin/analytics yet
async function fetchAnalyticsWithFallback(days, signal) {
    try {
        return await getAdminAnalytics(days, signal);
    } catch (err) {
        if (err?.name === "AbortError") throw err;
        const s = await getAdminStats(signal);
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
    }
}

export default function AdminDashboard() {
    const { user } = useAuth();
    const isSuper = !!user?.isSuperAdmin;
    const [days, setDays] = useState(30);

    const { data, loading, error, reload } = useAsync(
        signal => fetchAnalyticsWithFallback(days, signal),
        [days]
    );

    if (loading && !data) {
        return (
            <div className="adm-page">
                <Skeleton h={132} />
                <div className="adm-kpi-grid">
                    {[0, 1, 2, 3, 4, 5].map(i => (
                        <Skeleton key={i} h={124} />
                    ))}
                </div>
                <div className="adm-bento-row">
                    <Skeleton h={280} />
                    <Skeleton h={280} />
                </div>
            </div>
        );
    }

    if (error && !data) return <ErrorState message={error} onRetry={reload} />;

    const s = data.summary || {};
    const emailSeries = data.emailSeries || [];
    const userSeries = data.userSeries || [];
    const emailSpark = emailSeries.slice(-14).map(d => d.total || 0);
    const userSpark = userSeries.slice(-14).map(d => d.newUsers || 0);
    const sentSpark = emailSeries.slice(-14).map(d => d.sent || 0);
    const keyActivePct =
        s.totalApiKeys > 0 ? Math.round((s.activeApiKeys / s.totalApiKeys) * 100) : 0;

    const kpis = [
        {
            id: "emails",
            label: "Total emails",
            val: s.totalEmails ?? 0,
            sub: `${fmtNum(s.emailsInRange ?? 0)} in last ${days}d`,
            delta: s.emailGrowthPct,
            icon: "mail",
            tone: "blue",
            spark: emailSpark,
            sparkColor: "#1d8bff"
        },
        {
            id: "users",
            label: "Total users",
            val: s.totalUsers ?? 0,
            sub: `+${fmtNum(s.newUsersInRange ?? 0)} joined (${days}d)`,
            delta: s.userGrowthPct,
            icon: "users",
            tone: "cyan",
            spark: userSpark,
            sparkColor: "#06b6d4"
        },
        {
            id: "delivery",
            label: "Delivery health",
            val: s.deliveryRate ?? 100,
            suffix: "%",
            sub: `${fmtNum(data.statusBreakdown?.failed ?? 0)} failed all-time`,
            icon: "gauge",
            tone: (s.deliveryRate ?? 100) >= 95 ? "green" : "amber",
            spark: sentSpark,
            sparkColor: "#10b981"
        },
        {
            id: "keys",
            label: "API keys",
            val: s.totalApiKeys ?? 0,
            sub: `${fmtNum(s.activeApiKeys ?? 0)} active (${keyActivePct}%)`,
            icon: "key",
            tone: "orange",
            barPct: keyActivePct
        },
        {
            id: "security",
            label: "Admins & access",
            val: s.totalAdmins ?? 0,
            sub: `${fmtNum(s.blockedUsers ?? 0)} blocked accounts`,
            icon: "shield",
            tone: "violet"
        },
        isSuper
            ? {
                  id: "approvals",
                  label: "Pending approvals",
                  val: s.pendingApprovals ?? 0,
                  sub: s.pendingApprovals > 0 ? "Action required" : "Queue is clear",
                  icon: "shieldCheck",
                  tone: s.pendingApprovals > 0 ? "red" : "green",
                  to: "/approvals"
              }
            : {
                  id: "avg",
                  label: "Avg emails / user",
                  val: s.avgEmailsPerUser ?? 0,
                  sub: "Platform engagement",
                  icon: "barChart",
                  tone: "blue"
              }
    ];

    const quickActions = [
        {
            to: "/admin/users",
            icon: "users",
            tone: "blue",
            title: "Manage users",
            text: "Search, block, unblock or manage roles."
        },
        {
            to: "/admin/email-analytics",
            icon: "barChart",
            tone: "green",
            title: "Email send analytics",
            text: "All-time sends, OTP Studio daily avg & graphs."
        },
        {
            to: "/admin/directory",
            icon: "database",
            tone: "cyan",
            title: "Key inventory & logins",
            text: "View user key counts, names, email logs & IPs."
        },
        {
            to: "/admin/broadcast",
            icon: "megaphone",
            tone: "orange",
            title: "Broadcast notice",
            text: "Push alerts & 5-second popups to users."
        },
        {
            to: "/admin/create-admin",
            icon: "userPlus",
            tone: "violet",
            title: "Create admin",
            text: "Add a new admin or promote an account."
        },
        {
            to: "/approvals",
            icon: "shieldCheck",
            tone: "green",
            title: isSuper ? "Review approvals" : "My requests",
            text: isSuper
                ? "Approve or deny pending admin actions."
                : "Track permission requests you sent.",
            badge: isSuper && s.pendingApprovals > 0 ? s.pendingApprovals : 0
        },
        {
            to: "/kill-switch",
            icon: "power",
            tone: "red",
            title: "Kill switch",
            text: "Emergency system stop & data wipe.",
            kill: true
        }
    ];

    return (
        <div className="adm-page">
            {/* Hero Command Banner */}
            <section className="adm-hero">
                <div className="adm-hero-bg" aria-hidden="true">
                    <svg viewBox="0 0 600 180" preserveAspectRatio="none">
                        <defs>
                            <linearGradient id="admHeroMesh" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#1a6dff" stopOpacity="0.18" />
                                <stop offset="50%" stopColor="#19c3ff" stopOpacity="0.1" />
                                <stop offset="100%" stopColor="#ff7a1a" stopOpacity="0.16" />
                            </linearGradient>
                        </defs>
                        <path
                            d="M0,120 C120,60 220,170 360,95 C470,40 540,120 600,75 L600,180 L0,180 Z"
                            fill="url(#admHeroMesh)"
                        />
                    </svg>
                </div>

                <div className="adm-hero-main">
                    <div className="adm-hero-top">
                        <span className="adm-live-pill">
                            <span className="adm-pulse-dot" />
                            Live Platform Telemetry
                        </span>
                        <span className={`adm-role-chip ${isSuper ? "super" : ""}`}>
                            <Icon name={isSuper ? "crown" : "shield"} size={13} />
                            {isSuper ? "Super Admin" : "Admin"}
                        </span>
                    </div>
                    <h1 className="adm-hero-title">Admin Command & Analytics</h1>
                    <p className="adm-hero-sub">
                        Real-time delivery intelligence, user growth, API utilization, and security controls.
                    </p>
                </div>

                <div className="adm-hero-controls">
                    <div className="adm-range-seg" role="group" aria-label="Analytics timeframe">
                        {RANGES.map(r => (
                            <button
                                key={r.days}
                                type="button"
                                className={days === r.days ? "active" : ""}
                                onClick={() => setDays(r.days)}
                            >
                                {r.label}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        className={`btn btn-secondary adm-refresh-btn ${loading ? "is-busy" : ""}`}
                        onClick={reload}
                        disabled={loading}
                    >
                        <Icon name="refresh" size={15} className={loading ? "adm-spin-ic" : ""} />
                        <span>Refresh</span>
                    </button>
                </div>
            </section>

            {/* Smart Intelligence Strip */}
            {data.insights?.length > 0 && (
                <section className="adm-insights" aria-label="Smart platform insights">
                    <div className="adm-insights-head">
                        <Icon name="sparkles" size={15} />
                        <span>Intelligent Insights</span>
                    </div>
                    <div className="adm-insights-grid">
                        {data.insights.slice(0, 4).map((ins, i) => (
                            <div key={i} className={`adm-insight-card tone-${ins.tone}`}>
                                <span className="adm-insight-ic">
                                    <Icon name={ins.icon || "info"} size={16} />
                                </span>
                                <div className="adm-insight-body">
                                    <b>{ins.title}</b>
                                    <p>{ins.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* 6 Bento KPI Cards */}
            <section className="adm-kpi-grid" aria-label="Key metrics">
                {kpis.map((k, idx) => {
                    const Inner = (
                        <>
                            <div className="adm-kpi-top">
                                <span className={`adm-kpi-ic tone-${k.tone}`}>
                                    <Icon name={k.icon} size={18} />
                                </span>
                                {typeof k.delta === "number" && (
                                    <span
                                        className={`adm-delta ${k.delta > 0 ? "up" : k.delta < 0 ? "down" : "flat"}`}
                                    >
                                        <Icon
                                            name={k.delta < 0 ? "trendingDown" : "trendingUp"}
                                            size={12}
                                        />
                                        {k.delta > 0 ? `+${k.delta}%` : `${k.delta}%`}
                                    </span>
                                )}
                                {k.to && (
                                    <span className="adm-kpi-go">
                                        <Icon name="arrowUpRight" size={15} />
                                    </span>
                                )}
                            </div>

                            <div className="adm-kpi-mid">
                                <div>
                                    <span className="adm-kpi-label">{k.label}</span>
                                    <div className="adm-kpi-val">
                                        {typeof k.val === "number" && Number.isInteger(k.val) ? (
                                            <CountUp value={k.val} />
                                        ) : (
                                            k.val
                                        )}
                                        {k.suffix && <small>{k.suffix}</small>}
                                    </div>
                                </div>
                                {k.spark && (
                                    <MiniSparkline values={k.spark} color={k.sparkColor} />
                                )}
                            </div>

                            {typeof k.barPct === "number" && (
                                <div className="adm-kpi-bar">
                                    <span style={{ width: `${k.barPct}%` }} />
                                </div>
                            )}

                            <span className="adm-kpi-sub">{k.sub}</span>
                        </>
                    );

                    return k.to ? (
                        <Link
                            key={k.id}
                            to={k.to}
                            className="adm-kpi-card linkable"
                            style={{ "--i": idx }}
                        >
                            {Inner}
                        </Link>
                    ) : (
                        <div key={k.id} className="adm-kpi-card" style={{ "--i": idx }}>
                            {Inner}
                        </div>
                    );
                })}
            </section>

            {/* Primary Analytics Row: Email Traffic + Delivery Donut */}
            <section className="adm-bento-row main-split">
                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic blue">
                                <Icon name="activity" size={16} />
                            </span>
                            <div>
                                <h2>Email traffic & delivery trend</h2>
                                <p>
                                    {fmtNum(s.emailsInRange ?? 0)} emails across the last {days} days
                                    {s.peakDay?.count > 0 && ` · Peak ${fmtNum(s.peakDay.count)} on ${s.peakDay.date}`}
                                </p>
                            </div>
                        </div>
                        <Link to="/admin/directory?tab=emails" className="adm-panel-link">
                            All logs <Icon name="arrowUpRight" size={14} />
                        </Link>
                    </header>
                    <MultiSeriesAreaChart series={emailSeries} />
                </article>

                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic green">
                                <Icon name="pieChart" size={16} />
                            </span>
                            <div>
                                <h2>Delivery health</h2>
                                <p>All-time status breakdown</p>
                            </div>
                        </div>
                    </header>
                    <DeliveryDonutChart
                        breakdown={data.statusBreakdown}
                        deliveryRate={s.deliveryRate ?? 100}
                    />
                </article>
            </section>

            {/* Secondary Analytics Row: User Growth + 24-Hour Pulse */}
            <section className="adm-bento-row two-col">
                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic cyan">
                                <Icon name="barChart" size={16} />
                            </span>
                            <div>
                                <h2>User registrations & growth</h2>
                                <p>Daily signups (bars) vs cumulative total (line)</p>
                            </div>
                        </div>
                        <Link to="/admin/users" className="adm-panel-link">
                            Users <Icon name="arrowUpRight" size={14} />
                        </Link>
                    </header>
                    <UserGrowthBarChart series={userSeries} />
                </article>

                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic orange">
                                <Icon name="flame" size={16} />
                            </span>
                            <div>
                                <h2>24-hour traffic pulse</h2>
                                <p>Hourly email volume distribution (UTC)</p>
                            </div>
                        </div>
                    </header>
                    <HourlyHeatmapChart
                        hours={data.hourlyActivity || []}
                        peakHour={s.peakHour}
                    />
                </article>
            </section>

            {/* Leaderboards Row: Top Senders + Top API Keys */}
            <section className="adm-bento-row two-col">
                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic violet">
                                <Icon name="award" size={16} />
                            </span>
                            <div>
                                <h2>Top active senders</h2>
                                <p>Highest volume users in the last {days} days</p>
                            </div>
                        </div>
                    </header>
                    <TopSendersChart items={data.topSenders || []} />
                </article>

                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic orange">
                                <Icon name="key" size={16} />
                            </span>
                            <div>
                                <h2>Top API keys</h2>
                                <p>Most utilized keys by lifetime request volume</p>
                            </div>
                        </div>
                        <Link to="/admin/directory?tab=keys" className="adm-panel-link">
                            Directory <Icon name="arrowUpRight" size={14} />
                        </Link>
                    </header>
                    <TopApiKeysChart items={data.topApiKeys || []} />
                </article>
            </section>

            {/* Live Activity Row: Recent Emails + Recent Sign-ins */}
            <section className="adm-bento-row two-col">
                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic blue">
                                <Icon name="inbox" size={16} />
                            </span>
                            <div>
                                <h2>Recent emails</h2>
                                <p>Latest dispatches across all API keys</p>
                            </div>
                        </div>
                        <Link to="/admin/directory?tab=emails" className="adm-panel-link">
                            Inspect <Icon name="arrowUpRight" size={14} />
                        </Link>
                    </header>
                    {data.recentEmails?.length ? (
                        <ul className="adm-feed">
                            {data.recentEmails.map(m => (
                                <li key={m._id} className="adm-feed-item">
                                    <span className={`adm-feed-dot ${m.status}`} />
                                    <div className="adm-feed-body">
                                        <b className="truncate">{m.subject}</b>
                                        <small className="truncate">
                                            {m.senderName} → {m.ownerName}
                                        </small>
                                    </div>
                                    <div className="adm-feed-right">
                                        <Badge
                                            tone={
                                                m.status === "sent"
                                                    ? "green"
                                                    : m.status === "failed"
                                                      ? "red"
                                                      : "amber"
                                            }
                                        >
                                            {m.status}
                                        </Badge>
                                        <small>{timeAgo(m.createdAt)}</small>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="adm-mini-empty">
                            <Icon name="inbox" size={20} />
                            <span>No emails dispatched yet.</span>
                        </div>
                    )}
                </article>

                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic cyan">
                                <Icon name="radar" size={16} />
                            </span>
                            <div>
                                <h2>Recent sign-ins</h2>
                                <p>Latest authenticated sessions & IP addresses</p>
                            </div>
                        </div>
                        <Link to="/admin/directory?tab=logins" className="adm-panel-link">
                            Full log <Icon name="arrowUpRight" size={14} />
                        </Link>
                    </header>
                    {data.recentLogins?.length ? (
                        <ul className="adm-feed">
                            {data.recentLogins.map((l, i) => (
                                <li key={`${l.userId}-${i}`} className="adm-feed-item">
                                    <Avatar src={l.avatar} name={l.fullName} size={32} />
                                    <div className="adm-feed-body">
                                        <b className="truncate">{l.fullName}</b>
                                        <small className="truncate">@{l.username}</small>
                                    </div>
                                    <div className="adm-feed-right">
                                        <span className="adm-ip-pill">{l.ipAddress || "unknown"}</span>
                                        <small>{timeAgo(l.loginTime)}</small>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="adm-mini-empty">
                            <Icon name="clock" size={20} />
                            <span>No recent sign-in logs recorded yet.</span>
                        </div>
                    )}
                </article>
            </section>

            {/* Documentation Book Downloads Card */}
            <DocsStatsCard />

            {/* Quick Command Actions */}
            <section className="adm-actions-sec">
                <div className="adm-sec-label">
                    <Icon name="command" size={15} />
                    <span>Quick Admin Actions</span>
                </div>
                <div className="adm-actions-grid">
                    {quickActions.map(q => (
                        <Link
                            key={q.to}
                            to={q.to}
                            className={`adm-action-card ${q.kill ? "kill" : ""}`}
                        >
                            <span className={`adm-action-ic tone-${q.tone}`}>
                                <Icon name={q.icon} size={19} />
                            </span>
                            <div className="adm-action-body">
                                <div className="adm-action-row">
                                    <b>{q.title}</b>
                                    {q.badge > 0 && <span className="badge red">{q.badge}</span>}
                                </div>
                                <small>{q.text}</small>
                            </div>
                            <span className="adm-action-arrow">
                                <Icon name="arrowRight" size={15} />
                            </span>
                        </Link>
                    ))}
                </div>
            </section>
        </div>
    );
}
