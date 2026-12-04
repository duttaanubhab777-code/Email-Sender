import { useState } from "react";
import { Link } from "react-router-dom";
import { getAdminEmailAnalytics } from "../../services/api";
import useAsync from "../../hooks/useAsync";
import CountUp from "../../components/CountUp";
import Icon from "../../components/Icons";
import { HourlyHeatmapChart, MiniSparkline } from "../../components/admin/AdminCharts";
import {
    ChannelMixDonut,
    EmailVolumeTrendChart,
    MonthlyVolumeBarChart,
    PurposeBreakdownBars,
    TopOtpAppsList
} from "../../components/admin/EmailAnalyticsCharts";
import { ErrorState, Skeleton } from "../../components/ui/Bits";
import { fmtDate, fmtNum } from "../../lib/format";

const RANGES = [
    { value: 7, label: "7D" },
    { value: 14, label: "14D" },
    { value: 30, label: "30D" },
    { value: 90, label: "90D" },
    { value: "all", label: "All Time" }
];

// Dedicated Admin-Only Email Send Analytics — Lifetime totals, OTP Studio daily average & graphs
export default function AdminEmailAnalytics() {
    const [range, setRange] = useState(30);

    const { data, loading, error, reload } = useAsync(
        signal => getAdminEmailAnalytics(range, signal),
        [range]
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
                    <Skeleton h={290} />
                    <Skeleton h={290} />
                </div>
            </div>
        );
    }

    if (error && !data) return <ErrorState message={error} onRetry={reload} />;

    const s = data?.summary || {};
    const dailySeries = data?.dailySeries || [];
    const monthlySeries = data?.monthlySeries || [];
    const hourlySeries = data?.hourlySeries || [];
    const totalSpark = dailySeries.slice(-14).map(d => d.total || 0);
    const otpSpark = dailySeries.slice(-14).map(d => d.otpEmail || 0);
    const stdSpark = dailySeries.slice(-14).map(d => d.standard || 0);
    const rangeLabel = range === "all" ? "all time" : `last ${range}d`;

    const kpis = [
        {
            id: "grand-total",
            label: "All-time emails sent",
            val: s.grandTotalEmails ?? 0,
            sub: `${fmtNum(s.standardTotal ?? 0)} Standard · ${fmtNum(s.otpEmailTotal ?? 0)} OTP Studio`,
            delta: s.totalGrowthPct,
            icon: "mail",
            tone: "blue",
            spark: totalSpark,
            sparkColor: "#1d8bff"
        },
        {
            id: "otp-total",
            label: "OTP Studio emails",
            val: s.otpEmailTotal ?? 0,
            sub: `${fmtNum(s.rangeOtpEmail ?? 0)} in ${rangeLabel} · ${fmtNum(s.otpSyncTotal ?? 0)} Sync DM`,
            delta: s.otpGrowthPct,
            icon: "sparkles",
            tone: "green",
            spark: otpSpark,
            sparkColor: "#10b981"
        },
        {
            id: "otp-daily-avg",
            label: "OTP Studio daily avg",
            val: s.otpDailyAvgInRange ?? 0,
            suffix: "/day",
            sub: `All-time avg ${s.otpDailyAvgAllTime ?? 0}/day · ~${fmtNum(s.projectedMonthlyOtp ?? 0)}/mo`,
            icon: "trendingUp",
            tone: "cyan",
            spark: otpSpark,
            sparkColor: "#06b6d4"
        },
        {
            id: "overall-daily-avg",
            label: "Overall daily average",
            val: s.overallDailyAvgAllTime ?? 0,
            suffix: "/day",
            sub: `${s.overallDailyAvgInRange ?? 0}/day (${rangeLabel}) · ~${fmtNum(s.projectedMonthlyTotal ?? 0)}/mo`,
            icon: "barChart",
            tone: "violet",
            spark: stdSpark,
            sparkColor: "#8b5cf6"
        },
        {
            id: "today",
            label: "Sent today (UTC)",
            val: s.todayTotal ?? 0,
            sub: `${fmtNum(s.todayOtpEmail ?? 0)} OTP Studio · ${fmtNum(s.todayStandard ?? 0)} Standard`,
            icon: "clock",
            tone: "orange"
        },
        {
            id: "delivery",
            label: "Delivery success rate",
            val: s.deliveryRate ?? 100,
            suffix: "%",
            sub: `OTP Studio ${s.otpDeliveryRate ?? 100}% · ${fmtNum(s.grandFailed ?? 0)} failed`,
            icon: "gauge",
            tone: (s.deliveryRate ?? 100) >= 95 ? "green" : "amber"
        }
    ];

    return (
        <div className="adm-page">
            {/* Hero Banner */}
            <section className="adm-hero">
                <div className="adm-hero-bg" aria-hidden="true">
                    <svg viewBox="0 0 600 180" preserveAspectRatio="none">
                        <defs>
                            <linearGradient id="admEmailMesh" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
                                <stop offset="50%" stopColor="#1a6dff" stopOpacity="0.14" />
                                <stop offset="100%" stopColor="#ff7a1a" stopOpacity="0.14" />
                            </linearGradient>
                        </defs>
                        <path
                            d="M0,125 C140,65 250,165 380,88 C490,32 550,115 600,70 L600,180 L0,180 Z"
                            fill="url(#admEmailMesh)"
                        />
                    </svg>
                </div>

                <div className="adm-hero-main">
                    <div className="adm-hero-top">
                        <span className="adm-live-pill">
                            <span className="adm-pulse-dot" />
                            Admin-Only Email Intelligence
                        </span>
                        {s.firstEmailAt && (
                            <span className="adm-role-chip">
                                <Icon name="clock" size={13} />
                                Since {fmtDate(s.firstEmailAt)} ({fmtNum(s.daysSinceFirstEmail)}d)
                            </span>
                        )}
                    </div>
                    <h1 className="adm-hero-title">Email Send Analytics</h1>
                    <p className="adm-hero-sub">
                        Complete dispatch telemetry from day one to today — Standard API &amp; OTP Studio daily averages, trends, and delivery rates.
                    </p>
                </div>

                <div className="adm-hero-controls">
                    <div className="adm-range-seg" role="group" aria-label="Analytics timeframe">
                        {RANGES.map(r => (
                            <button
                                key={r.value}
                                type="button"
                                className={range === r.value ? "active" : ""}
                                onClick={() => setRange(r.value)}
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

            {/* 6 Executive KPI Cards */}
            <section className="adm-kpi-grid" aria-label="Email send key metrics">
                {kpis.map((k, idx) => (
                    <div key={k.id} className="adm-kpi-card" style={{ "--i": idx }}>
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

                        <span className="adm-kpi-sub">{k.sub}</span>
                    </div>
                ))}
            </section>

            {/* Primary Row: Daily Email Send Trend + Channel Mix */}
            <section className="adm-bento-row main-split">
                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic blue">
                                <Icon name="activity" size={16} />
                            </span>
                            <div>
                                <h2>Daily email send trend</h2>
                                <p>
                                    {fmtNum(s.rangeTotal ?? 0)} emails in {rangeLabel}
                                    {s.peakDay?.count > 0 || s.peakDay?.total > 0
                                        ? ` · Peak ${fmtNum(s.peakDay.total)} on ${s.peakDay.date}`
                                        : ""}
                                </p>
                            </div>
                        </div>
                        <Link to="/admin/directory?tab=emails" className="adm-panel-link">
                            Email logs <Icon name="arrowUpRight" size={14} />
                        </Link>
                    </header>
                    <EmailVolumeTrendChart series={dailySeries} />
                </article>

                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic green">
                                <Icon name="pieChart" size={16} />
                            </span>
                            <div>
                                <h2>All-time channel mix</h2>
                                <p>OTP Studio Email vs Standard API vs Sync DM</p>
                            </div>
                        </div>
                    </header>
                    <ChannelMixDonut
                        standard={s.standardTotal ?? 0}
                        otpEmail={s.otpEmailTotal ?? 0}
                        otpSync={s.otpSyncTotal ?? 0}
                    />
                </article>
            </section>

            {/* Lifetime Monthly History + 24-Hour Traffic Pulse */}
            <section className="adm-bento-row two-col">
                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic cyan">
                                <Icon name="barChart" size={16} />
                            </span>
                            <div>
                                <h2>Lifetime monthly email volume</h2>
                                <p>Every month from first dispatch to present</p>
                            </div>
                        </div>
                    </header>
                    <MonthlyVolumeBarChart series={monthlySeries} />
                </article>

                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic orange">
                                <Icon name="flame" size={16} />
                            </span>
                            <div>
                                <h2>24-hour send rhythm (UTC)</h2>
                                <p>Combined Standard + OTP Studio hourly distribution</p>
                            </div>
                        </div>
                    </header>
                    <HourlyHeatmapChart
                        hours={hourlySeries.map(h => ({
                            hour: h.hour,
                            label: h.label,
                            count: h.total
                        }))}
                        peakHour={s.peakHour}
                    />
                </article>
            </section>

            {/* OTP Studio Deep Dive: Purpose Breakdown + Top OTP Studio Apps */}
            <section className="adm-bento-row two-col">
                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic violet">
                                <Icon name="sparkles" size={16} />
                            </span>
                            <div>
                                <h2>OTP Studio by flow purpose</h2>
                                <p>
                                    All-time OTP Studio email breakdown
                                    {s.peakOtpDay?.count > 0
                                        ? ` · Peak OTP day ${fmtNum(s.peakOtpDay.count)} (${s.peakOtpDay.date})`
                                        : ""}
                                </p>
                            </div>
                        </div>
                    </header>
                    <PurposeBreakdownBars items={data?.purposeBreakdown || []} />
                </article>

                <article className="adm-panel">
                    <header className="adm-panel-head">
                        <div className="adm-panel-title">
                            <span className="adm-panel-ic green">
                                <Icon name="award" size={16} />
                            </span>
                            <div>
                                <h2>Top OTP Studio apps</h2>
                                <p>Highest OTP email volume (keys hidden for privacy)</p>
                            </div>
                        </div>
                        <Link to="/admin/directory?tab=keys" className="adm-panel-link">
                            Key inventory <Icon name="arrowUpRight" size={14} />
                        </Link>
                    </header>
                    <TopOtpAppsList items={data?.topOtpApps || []} />
                </article>
            </section>
        </div>
    );
}
