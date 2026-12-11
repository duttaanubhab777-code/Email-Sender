import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getDashboard } from "../../services/api";
import useAsync from "../../hooks/useAsync";
import Icon from "../../components/Icons";
import EmailDetailDrawer from "../../components/ui/EmailDetail";
import ActivityChart from "../../components/ActivityChart";
import QuotaRing from "../../components/QuotaRing";
import SmartActions from "../../components/SmartActions";
import {
    Badge,
    Empty,
    ErrorState,
    PageHead,
    Skeleton
} from "../../components/ui/Bits";
import { fmtDate, fmtDateTime, fmtNum, timeAgo } from "../../lib/format";
import PopSelect from "../../components/ui/PopSelect";
import { MAIL_STATUS_OPTIONS } from "../../lib/popOptions";

const PAGE = 8;

function monthWindow() {
    const now = new Date();
    const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
    const next = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
    );
    return { start, resetOn: next };
}

// Daily email count for the last N days
function buildDays(subs, n) {
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = n - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        days.push({ key: d.toDateString(), date: d, count: 0 });
    }
    const idx = new Map(days.map((d, i) => [d.key, i]));
    subs.forEach(s => {
        const k = new Date(s.createdAt).toDateString();
        if (idx.has(k)) days[idx.get(k)].count++;
    });
    return days;
}

function DashSkeleton() {
    return (
        <div className="stack">
            <Skeleton h={34} w={260} />
            <div className="stats">
                {[0, 1, 2, 3].map(i => (
                    <Skeleton key={i} h={96} />
                ))}
            </div>
            <Skeleton h={260} />
        </div>
    );
}

export default function Dashboard() {
    const { user } = useAuth();
    const { data, loading, error, reload } = useAsync(
        signal => getDashboard(signal),
        []
    );
    const [range, setRange] = useState(14);
    const [chartFilter, setChartFilter] = useState("all"); // all | contact | otp | sync | otp_email
    const [q, setQ] = useState("");
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(0);
    const [open, setOpen] = useState(null);

    const subs = useMemo(
        () =>
            [...(data?.allSubmissions || [])].sort(
                (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            ),
        [data]
    );
    const keys = data?.apiKeysList || [];
    const keyName = id => keys.find(k => k._id === id)?.name || "Deleted key";

    const { start, resetOn } = monthWindow();
    const usedMonth = useMemo(
        () => subs.filter(s => new Date(s.createdAt).getTime() >= start).length,
        [subs, start]
    );
    const otp = data?.otpSummary || {
        totalApps: 0,
        activeApps: 0,
        verifiedOnSync: 0,
        totalSent: 0,
        syncSent: 0,
        emailSent: 0,
        totalVerified: 0,
        totalFailed: 0,
        verifyRatePct: 0,
        syncSharePct: 0,
        usedToday: 0,
        dailyLimit: 400,
        usedMonth: 0,
        monthlyLimit: 12000,
        apps: [],
        recentLogs: []
    };
    const chartEvents = useMemo(() => {
        const otpLogs = otp.recentLogs || [];
        if (chartFilter === "contact") return subs;
        if (chartFilter === "otp") return otpLogs;
        if (chartFilter === "sync") return otpLogs.filter(l => l.channel === "sync");
        if (chartFilter === "otp_email") return otpLogs.filter(l => l.channel !== "sync");
        return [...subs, ...otpLogs];
    }, [subs, otp.recentLogs, chartFilter]);
    const days = useMemo(() => buildDays(chartEvents, range), [chartEvents, range]);
    const rangeTotal = days.reduce((a, d) => a + d.count, 0);
    const otpDailyPct = otp.dailyLimit ? Math.min(100, Math.round((otp.usedToday / otp.dailyLimit) * 100)) : 0;
    const otpMonthPct = otp.monthlyLimit ? Math.min(100, Math.round((otp.usedMonth / otp.monthlyLimit) * 100)) : 0;

    const filtered = useMemo(() => {
        const term = q.trim().toLowerCase();
        return subs.filter(s => {
            if (status === "pending") {
                if (s.status !== "pending" && s.status !== "sending") return false;
            } else if (status !== "all" && s.status !== status) return false;
            if (!term) return true;
            return [s.senderName, s.senderEmail, s.subject, s.message].some(v =>
                String(v || "")
                    .toLowerCase()
                    .includes(term)
            );
        });
    }, [subs, q, status]);
    const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
    const safePage = Math.min(page, pages - 1);
    const rows = filtered.slice(safePage * PAGE, safePage * PAGE + PAGE);

    // For smart card: failed emails in the last 7 days, emails still sending
    const weekAgo = Date.now() - 7 * 86400000;
    const failedWeek = subs.filter(
        s => s.status === "failed" && new Date(s.createdAt).getTime() >= weekAgo
    ).length;
    const deliveringNow = subs.filter(
        s => s.status === "pending" || s.status === "sending"
    ).length;
    function showStatus(next) {
        setStatus(next);
        setPage(0);
        setTimeout(
            () =>
                document
                    .querySelector(".toolbar")
                    ?.scrollIntoView({ behavior: "smooth", block: "center" }),
            60
        );
    }

    if (loading && !data) return <DashSkeleton />;
    if (error && !data) return <ErrorState message={error} onRetry={reload} />;

    const limit = data.monthlyEmailLimit || 0;
    const pct = limit
        ? Math.min(100, Math.round((usedMonth / limit) * 100))
        : 0;
    const first = (data.fullName || user?.fullName || "").split(" ")[0];

    return (
        <>
            <PageHead
                title={`Welcome back, ${first}`}
                sub="Your email activity, quota and the latest messages sent through your API keys."
            >
                <button
                    className="btn btn-secondary"
                    onClick={reload}
                    disabled={loading}
                >
                    <Icon name="refresh" size={15} /> Refresh
                </button>
                <Link to="/otp-studio" className="btn btn-secondary">
                    <Icon name="sparkles" size={15} /> OTP Studio
                </Link>
                <Link to="/apiKeys/all" className="btn btn-primary">
                    <Icon name="plus" size={16} /> New API key
                </Link>
            </PageHead>

            <SmartActions
                keyCount={keys.length}
                activeKeys={keys.filter(k => k.isActive).length}
                totalEmails={subs.length}
                failed={failedWeek}
                delivering={deliveringNow}
                pct={pct}
                onShow={showStatus}
            />

            <section className="stats">
                <div className="card stat">
                    <span className="lab">
                        <Icon name="mail" size={16} /> Contact forms
                    </span>
                    <span className="val">
                        {fmtNum(usedMonth)} <small>/ {fmtNum(limit)}</small>
                    </span>
                    <span className="sub">
                        {fmtNum(data.totalEmailsSent)} all time · {keys.filter(k => k.isActive).length} active keys
                    </span>
                </div>
                <div className="card stat">
                    <span className="lab">
                        <Icon name="sparkles" size={16} /> OTP Studio total
                    </span>
                    <span className="val">{fmtNum(otp.totalSent)}</span>
                    <span className="sub">
                        {fmtNum(otp.syncSent)} Sync DM · {fmtNum(otp.emailSent)} Email
                    </span>
                </div>
                <div className="card stat">
                    <span className="lab">
                        <Icon name="send" size={16} /> Sync DM share
                    </span>
                    <span className="val">{otp.syncSharePct}%</span>
                    <span className="sub">
                        {fmtNum(otp.syncSent)} instant Sync · {otp.verifiedOnSync}/{otp.totalApps} verified apps
                    </span>
                </div>
                <div className="card stat">
                    <span className="lab">
                        <Icon name="checkCircle" size={16} /> OTP verify rate
                    </span>
                    <span className="val">{otp.verifyRatePct}%</span>
                    <span className="sub">
                        {fmtNum(otp.totalVerified)} verified · {fmtNum(otp.usedToday)} sent today
                    </span>
                </div>
            </section>

            {keys.length === 0 && (
                <div className="card" style={{ marginBottom: 16 }}>
                    <Empty
                        icon="key"
                        title="Create your first API key"
                        text="An API key connects your website form to your inbox. It takes about a minute."
                    >
                        <Link to="/apiKeys/all" className="btn btn-primary">
                            <Icon name="plus" size={16} /> Create API key
                        </Link>
                    </Empty>
                </div>
            )}

            <div className="grid-2" style={{ marginBottom: 16 }}>
                <section className="card">
                    <div className="card-head">
                        <div>
                            <h2>Unified delivery activity</h2>
                            <p>
                                {fmtNum(rangeTotal)} deliveries in the last {range} days
                            </p>
                        </div>
                        <div className="seg" role="group" aria-label="Range">
                            {[7, 14, 30].map(n => (
                                <button
                                    key={n}
                                    className={range === n ? "active" : ""}
                                    onClick={() => setRange(n)}
                                >
                                    {n}d
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="card-body">
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                            {[
                                { id: "all", label: "All combined" },
                                { id: "contact", label: "Contact forms" },
                                { id: "otp", label: "OTP total" },
                                { id: "sync", label: "Sync DM" },
                                { id: "otp_email", label: "OTP Email" }
                            ].map(f => (
                                <button
                                    key={f.id}
                                    type="button"
                                    className={`btn btn-sm ${chartFilter === f.id ? "btn-primary" : "btn-secondary"}`}
                                    style={{ padding: "4px 10px", fontSize: 12 }}
                                    onClick={() => setChartFilter(f.id)}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                        <ActivityChart days={days} />
                        <div className="chart-x">
                            <span>
                                {fmtDate(days[0].date).replace(/ \d{4}$/, "")}
                            </span>
                            <span>Today</span>
                        </div>
                    </div>
                </section>

                <section className="card">
                    <div className="card-head">
                        <div>
                            <h2>Monthly quota</h2>
                            <p>Resets on {fmtDate(resetOn)}</p>
                        </div>
                    </div>
                    <div className="card-body">
                        <QuotaRing
                            percent={pct}
                            used={usedMonth}
                            limit={limit}
                        />
                        {pct >= 90 && (
                            <p className="help err" style={{ marginTop: 10 }}>
                                You're close to your limit. New emails are
                                rejected once it's reached.
                            </p>
                        )}
                    </div>
                    <div
                        className="link-list"
                        style={{ borderTop: "1px solid var(--line)" }}
                    >
                        <Link to="/mail/send">
                            <Icon name="send" size={17} /> Send a test email{" "}
                            <Icon
                                name="chevronRight"
                                size={16}
                                className="chev"
                            />
                        </Link>
                        <Link to="/apiKeys/all">
                            <Icon name="key" size={17} /> Manage API keys{" "}
                            <Icon
                                name="chevronRight"
                                size={16}
                                className="chev"
                            />
                        </Link>
                    </div>
                </section>
            </div>

            <div className="grid-2" style={{ marginBottom: 16 }}>
                <section className="card">
                    <div className="card-head">
                        <div>
                            <h2>OTP daily limit</h2>
                            <p>{fmtNum(otp.usedToday)} / {fmtNum(otp.dailyLimit)} used today (UTC)</p>
                        </div>
                    </div>
                    <div className="card-body">
                        <QuotaRing
                            percent={otpDailyPct}
                            used={otp.usedToday}
                            limit={otp.dailyLimit}
                            size={170}
                        />
                    </div>
                </section>

                <section className="card">
                    <div className="card-head">
                        <div>
                            <h2>OTP monthly limit</h2>
                            <p>{fmtNum(otp.usedMonth)} / {fmtNum(otp.monthlyLimit)} this month · Resets {fmtDate(resetOn)}</p>
                        </div>
                    </div>
                    <div className="card-body">
                        <QuotaRing
                            percent={otpMonthPct}
                            used={otp.usedMonth}
                            limit={otp.monthlyLimit}
                            size={170}
                        />
                    </div>
                </section>
            </div>

            <section className="card" style={{ marginBottom: 16 }}>
                <div className="card-head">
                    <div>
                        <h2>OTP Apps monitor</h2>
                        <p>
                            {otp.totalApps} {otp.totalApps === 1 ? "app" : "apps"} ·{" "}
                            {fmtNum(otp.syncSent)} Sync DM + {fmtNum(otp.emailSent)} Email OTPs
                        </p>
                    </div>
                    <Link to="/otp-studio" className="btn btn-secondary btn-sm">
                        <Icon name="sparkles" size={14} /> Open OTP Studio
                    </Link>
                </div>
                <div className="card-body">
                    {otp.apps.length === 0 ? (
                        <Empty
                            icon="sparkles"
                            title="No OTP apps yet"
                            text="Create an OTP app in OTP Studio to send Sync DM & branded Email verification codes."
                        >
                            <Link to="/otp-studio" className="btn btn-primary">
                                <Icon name="plus" size={15} /> Create OTP app
                            </Link>
                        </Empty>
                    ) : (
                        <div style={{ display: "grid", gap: 10 }}>
                            {otp.apps.map(a => (
                                <div
                                    key={a._id}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        gap: 12,
                                        flexWrap: "wrap",
                                        padding: "12px 14px",
                                        borderRadius: 14,
                                        border: "1px solid var(--line)",
                                        background: "var(--surface-2, rgba(148,163,184,0.06))"
                                    }}
                                >
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 180 }}>
                                        {a.logoUrl && (
                                            <img
                                                src={a.logoUrl}
                                                alt={a.companyName}
                                                style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", border: "1px solid var(--line)" }}
                                            />
                                        )}
                                        <div>
                                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                                <strong>{a.companyName}</strong>
                                                <Badge tone={a.verification === "approved" ? "ok" : a.verification === "pending" ? "warn" : "neutral"}>
                                                    {a.verification === "approved" ? "Sync Verified" : a.verification === "pending" ? "Pending Sync" : "Auto"}
                                                </Badge>
                                            </div>
                                            <small style={{ color: "var(--muted)" }}>{a.domain}</small>
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
                                        <span><b>{fmtNum(a.totalSent)}</b> total</span>
                                        <span style={{ color: "#10b981" }}><b>{fmtNum(a.syncSent)}</b> Sync</span>
                                        <span style={{ color: "#3b82f6" }}><b>{fmtNum(a.emailSent)}</b> Email</span>
                                        <span><b>{a.verifyRatePct}%</b> verified</span>
                                        <span style={{ color: "var(--muted)", fontSize: 12 }}>
                                            {a.lastUsedAt ? timeAgo(a.lastUsedAt) : "Idle"}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="card">
                <div className="card-head">
                    <div>
                        <h2>Recent emails</h2>
                        <p>
                            {fmtNum(filtered.length)}{" "}
                            {filtered.length === 1 ? "message" : "messages"}
                        </p>
                    </div>
                </div>
                {subs.length > 0 && (
                    <div className="toolbar">
                        <div className="search">
                            <Icon name="search" size={16} />
                            <input
                                className="input"
                                placeholder="Search sender, subject or message"
                                value={q}
                                onChange={e => {
                                    setQ(e.target.value);
                                    setPage(0);
                                }}
                                aria-label="Search emails"
                            />
                        </div>
                        <PopSelect
                            size="sm"
                            block={false}
                            value={status}
                            onChange={v => {
                                setStatus(v);
                                setPage(0);
                            }}
                            options={MAIL_STATUS_OPTIONS}
                            title="Filter by status"
                            subtitle="Show only emails with this status"
                            feedback={o => `Showing: ${o.label}`}
                            ariaLabel="Filter by status"
                        />
                    </div>
                )}
                {subs.length === 0 ? (
                    <Empty
                        icon="inbox"
                        title="No emails yet"
                        text="Messages sent through your forms will show up here with their sender, subject and status."
                    >
                        <Link to="/mail/send" className="btn btn-secondary">
                            Get the form snippet
                        </Link>
                    </Empty>
                ) : filtered.length === 0 ? (
                    <Empty
                        icon="search"
                        title="No matching emails"
                        text="Try a different search term or status."
                    />
                ) : (
                    <>
                        <div className="table-wrap">
                            <table className="table stack">
                                <thead>
                                    <tr>
                                        <th>Sender</th>
                                        <th>Subject</th>
                                        <th>API key</th>
                                        <th>Status</th>
                                        <th>Received</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map(s => (
                                        <tr
                                            key={s._id}
                                            className="clickable"
                                            onClick={() => setOpen(s)}
                                        >
                                            <td className="cell-main">
                                                <div className="cell-user">
                                                    <div
                                                        style={{ minWidth: 0 }}
                                                    >
                                                        <b className="truncate">
                                                            {s.senderName}
                                                        </b>
                                                        <small className="truncate">
                                                            {s.senderEmail}
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td data-label="Subject">
                                                <span
                                                    className="truncate"
                                                    style={{
                                                        display: "block",
                                                        maxWidth: 260
                                                    }}
                                                >
                                                    {s.subject || "—"}
                                                </span>
                                            </td>
                                            <td data-label="API key">
                                                {keyName(s.apiKey)}
                                            </td>
                                            <td data-label="Status">
                                                <Badge
                                                    tone={
                                                        s.status === "sent"
                                                            ? "green"
                                                            : s.status === "failed"
                                                              ? "red"
                                                              : "amber"
                                                    }
                                                    dot
                                                >
                                                    {s.status === "sent"
                                                        ? "Sent"
                                                        : s.status === "failed"
                                                          ? "Failed"
                                                          : "Delivering"}
                                                </Badge>
                                            </td>
                                            <td
                                                data-label="Received"
                                                className="nowrap muted"
                                            >
                                                {timeAgo(s.createdAt)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="pager">
                            <span>
                                Page {safePage + 1} of {pages}
                            </span>
                            <div className="row">
                                <button
                                    className="btn btn-secondary btn-sm"
                                    disabled={safePage === 0}
                                    onClick={() => setPage(safePage - 1)}
                                >
                                    <Icon name="chevronLeft" size={14} /> Prev
                                </button>
                                <button
                                    className="btn btn-secondary btn-sm"
                                    disabled={safePage >= pages - 1}
                                    onClick={() => setPage(safePage + 1)}
                                >
                                    Next <Icon name="chevronRight" size={14} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </section>

            <EmailDetailDrawer
                onClose={() => setOpen(null)}
                m={
                    open && {
                        id: open._id,
                        subject: open.subject,
                        status: open.status,
                        createdAt: open.createdAt,
                        senderName: open.senderName,
                        senderEmail: open.senderEmail,
                        receiverEmail: open.receiverEmail,
                        message: open.message || "",
                        ipAddress: open.ipAddress,
                        sourceUrl: open.sourceUrl,
                        apiKeyName: keyName(open.apiKey)
                    }
                }
            />
        </>
    );
}
