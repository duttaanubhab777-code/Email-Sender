import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../Icons";
import { fmtNum } from "../../lib/format";

const shortDate = iso => {
    if (!iso) return "";
    const d = new Date(`${iso}T00:00:00Z`);
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC"
    });
};

// Monotone cubic spline — smooth curves with zero overshoot below baseline
function smoothPath(pts) {
    if (!pts || pts.length < 2) return "";
    const n = pts.length;
    const dx = [];
    const dy = [];
    const m = [];
    for (let i = 0; i < n - 1; i++) {
        dx.push(pts[i + 1].x - pts[i].x || 1);
        dy.push(pts[i + 1].y - pts[i].y);
        m.push(dy[i] / dx[i]);
    }
    const t = [m[0]];
    for (let i = 1; i < n - 1; i++) {
        t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
    }
    t.push(m[n - 2]);
    for (let i = 0; i < n - 1; i++) {
        if (m[i] === 0) {
            t[i] = 0;
            t[i + 1] = 0;
            continue;
        }
        const a = t[i] / m[i];
        const b = t[i + 1] / m[i];
        const s = a * a + b * b;
        if (s > 9) {
            const k = 3 / Math.sqrt(s);
            t[i] = k * a * m[i];
            t[i + 1] = k * b * m[i];
        }
    }
    let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
        const h = dx[i] / 3;
        d += ` C${(pts[i].x + h).toFixed(1)},${(pts[i].y + t[i] * h).toFixed(1)} ${(pts[i + 1].x - h).toFixed(1)},${(pts[i + 1].y - t[i + 1] * h).toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
    }
    return d;
}

// =========================================================================
// 1. EmailVolumeTrendChart — Total vs OTP Studio vs Standard API daily trend
// =========================================================================
export function EmailVolumeTrendChart({ series = [] }) {
    const wrap = useRef(null);
    const [w, setW] = useState(560);
    const [hover, setHover] = useState(null);
    const [showOtp, setShowOtp] = useState(true);
    const [showStd, setShowStd] = useState(true);
    const uid = useRef(`ev${Math.random().toString(36).slice(2, 7)}`).current;

    useEffect(() => {
        const el = wrap.current;
        if (!el) return;
        const ro = new ResizeObserver(([entry]) => {
            setW(Math.max(260, Math.floor(entry.contentRect.width)));
        });
        ro.observe(el);
        setW(Math.max(260, Math.floor(el.clientWidth)));
        return () => ro.disconnect();
    }, []);

    const H = 250;
    const PAD = { t: 18, r: 14, b: 28, l: 40 };
    const iw = Math.max(80, w - PAD.l - PAD.r);
    const ih = H - PAD.t - PAD.b;
    const base = PAD.t + ih;

    const maxVal = useMemo(() => {
        const vals = series.map(d =>
            Math.max(d.total || 0, showOtp ? d.otpEmail || 0 : 0, showStd ? d.standard || 0 : 0)
        );
        const m = Math.max(1, ...vals);
        return m <= 4 ? m : Math.ceil(m / 4) * 4;
    }, [series, showOtp, showStd]);

    const step = series.length > 1 ? iw / (series.length - 1) : 0;

    const mkPts = key =>
        series.map((d, i) => ({
            x: PAD.l + i * step,
            y: PAD.t + ih - ((d[key] || 0) / maxVal) * ih,
            d
        }));

    const totalPts = useMemo(() => mkPts("total"), [series, step, ih, maxVal]);
    const otpPts = useMemo(() => mkPts("otpEmail"), [series, step, ih, maxVal]);
    const stdPts = useMemo(() => mkPts("standard"), [series, step, ih, maxVal]);

    const totalLine = smoothPath(totalPts);
    const totalArea = totalPts.length
        ? `${totalLine} L${totalPts[totalPts.length - 1].x.toFixed(1)},${base} L${totalPts[0].x.toFixed(1)},${base} Z`
        : "";
    const otpLine = smoothPath(otpPts);
    const otpArea = otpPts.length
        ? `${otpLine} L${otpPts[otpPts.length - 1].x.toFixed(1)},${base} L${otpPts[0].x.toFixed(1)},${base} Z`
        : "";
    const stdLine = smoothPath(stdPts);

    const yTicks = useMemo(() => {
        const n = maxVal <= 4 ? maxVal : 4;
        const arr = [];
        for (let i = 0; i <= n; i++) arr.push(Math.round((maxVal / n) * i));
        return [...new Set(arr)];
    }, [maxVal]);

    const xLabels = useMemo(() => {
        if (!series.length) return [];
        const count = w < 420 ? 4 : 6;
        const idxs = new Set([0, series.length - 1]);
        for (let i = 1; i < count - 1; i++) {
            idxs.add(Math.round((i * (series.length - 1)) / (count - 1)));
        }
        return [...idxs].sort((a, b) => a - b);
    }, [series.length, w]);

    function handleMove(e) {
        if (!series.length) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const idx = Math.round((x - PAD.l) / (step || 1));
        setHover(Math.max(0, Math.min(series.length - 1, idx)));
    }

    const hp = hover != null && totalPts[hover] ? totalPts[hover] : null;
    const tipLeft = hp ? Math.min(Math.max(hp.x, 86), w - 86) : 0;

    return (
        <div className="adm-chart-box">
            <div className="adm-chart-legend">
                <span className="adm-leg-item on">
                    <i style={{ background: "#1d8bff" }} /> Total Emails
                </span>
                <button
                    type="button"
                    className={`adm-leg-item ${showOtp ? "on" : ""}`}
                    onClick={() => setShowOtp(v => !v)}
                >
                    <i style={{ background: "#10b981" }} /> OTP Studio
                </button>
                <button
                    type="button"
                    className={`adm-leg-item ${showStd ? "on" : ""}`}
                    onClick={() => setShowStd(v => !v)}
                >
                    <i style={{ background: "#ff7a1a" }} /> Standard API
                </button>
            </div>

            <div className="adm-svg-wrap" ref={wrap}>
                <svg
                    width={w}
                    height={H}
                    viewBox={`0 0 ${w} ${H}`}
                    role="img"
                    aria-label="Daily email volume trend"
                    onPointerMove={handleMove}
                    onPointerDown={handleMove}
                    onPointerLeave={() => setHover(null)}
                >
                    <defs>
                        <linearGradient id={`${uid}-tot`} x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#1a6dff" />
                            <stop offset="55%" stopColor="#19c3ff" />
                            <stop offset="100%" stopColor="#6366f1" />
                        </linearGradient>
                        <linearGradient id={`${uid}-tot-a`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#1d8bff" stopOpacity="0.24" />
                            <stop offset="100%" stopColor="#1d8bff" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id={`${uid}-otp-a`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                        </linearGradient>
                    </defs>

                    {yTicks.map(t => {
                        const y = PAD.t + ih - (t / maxVal) * ih;
                        return (
                            <g key={t}>
                                <line x1={PAD.l} x2={w - PAD.r} y1={y} y2={y} className="adm-grid-line" />
                                <text x={PAD.l - 8} y={y + 4} className="adm-axis-txt" textAnchor="end">
                                    {t}
                                </text>
                            </g>
                        );
                    })}

                    {xLabels.map(idx => (
                        <text
                            key={idx}
                            x={totalPts[idx]?.x || 0}
                            y={H - 6}
                            className="adm-axis-txt"
                            textAnchor={idx === 0 ? "start" : idx === series.length - 1 ? "end" : "middle"}
                        >
                            {shortDate(series[idx]?.date)}
                        </text>
                    ))}

                    {totalArea && <path d={totalArea} fill={`url(#${uid}-tot-a)`} className="adm-area-fade" />}
                    {showOtp && otpArea && <path d={otpArea} fill={`url(#${uid}-otp-a)`} />}

                    {totalLine && (
                        <path
                            d={totalLine}
                            fill="none"
                            stroke={`url(#${uid}-tot)`}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            pathLength="1"
                            className="adm-draw"
                        />
                    )}
                    {showOtp && otpLine && (
                        <path
                            d={otpLine}
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                        />
                    )}
                    {showStd && stdLine && (
                        <path
                            d={stdLine}
                            fill="none"
                            stroke="#ff7a1a"
                            strokeWidth="2"
                            strokeDasharray="5 4"
                            strokeLinecap="round"
                            opacity="0.9"
                        />
                    )}

                    {hp && (
                        <g pointerEvents="none">
                            <line x1={hp.x} x2={hp.x} y1={PAD.t} y2={base} className="adm-crosshair" />
                            <circle cx={hp.x} cy={hp.y} r="7" fill="#1d8bff" opacity="0.2" />
                            <circle cx={hp.x} cy={hp.y} r="4.5" fill="#1d8bff" stroke="var(--panel)" strokeWidth="2" />
                            {showOtp && otpPts[hover] && (
                                <circle
                                    cx={otpPts[hover].x}
                                    cy={otpPts[hover].y}
                                    r="3.8"
                                    fill="#10b981"
                                    stroke="var(--panel)"
                                    strokeWidth="1.5"
                                />
                            )}
                            {showStd && stdPts[hover] && (
                                <circle
                                    cx={stdPts[hover].x}
                                    cy={stdPts[hover].y}
                                    r="3.5"
                                    fill="#ff7a1a"
                                    stroke="var(--panel)"
                                    strokeWidth="1.5"
                                />
                            )}
                        </g>
                    )}
                </svg>

                {hp && (
                    <div
                        className="adm-tooltip"
                        style={{
                            left: tipLeft,
                            top: Math.max(4, Math.min(hp.y - 78, H - 108))
                        }}
                    >
                        <div className="adm-tt-date">{shortDate(hp.d.date)}</div>
                        <div className="adm-tt-row">
                            <span>Total</span>
                            <b>{fmtNum(hp.d.total)}</b>
                        </div>
                        <div className="adm-tt-row ok">
                            <span>OTP Studio</span>
                            <b>{fmtNum(hp.d.otpEmail)}</b>
                        </div>
                        <div className="adm-tt-row warn">
                            <span>Standard API</span>
                            <b>{fmtNum(hp.d.standard)}</b>
                        </div>
                        {hp.d.failed > 0 && (
                            <div className="adm-tt-row bad">
                                <span>Failed</span>
                                <b>{fmtNum(hp.d.failed)}</b>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

// =========================================================================
// 2. MonthlyVolumeBarChart — All-Time Month-by-Month Stacked Volume
// =========================================================================
export function MonthlyVolumeBarChart({ series = [] }) {
    const wrap = useRef(null);
    const [w, setW] = useState(500);
    const [hover, setHover] = useState(null);

    useEffect(() => {
        const el = wrap.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.floor(e.contentRect.width))));
        ro.observe(el);
        setW(Math.max(240, Math.floor(el.clientWidth)));
        return () => ro.disconnect();
    }, []);

    if (!series.length) {
        return (
            <div className="adm-mini-empty">
                <Icon name="barChart" size={20} />
                <span>No monthly email history recorded yet.</span>
            </div>
        );
    }

    const H = 216;
    const PAD = { t: 16, r: 12, b: 28, l: 38 };
    const iw = Math.max(60, w - PAD.l - PAD.r);
    const ih = H - PAD.t - PAD.b;
    const base = PAD.t + ih;

    const maxTot = Math.max(1, ...series.map(d => d.total || 0));
    const slot = iw / series.length;
    const barW = Math.max(8, Math.min(34, slot * 0.62));
    const labelEvery = series.length > 10 ? Math.ceil(series.length / 6) : 1;

    const hp = hover != null && series[hover] ? series[hover] : null;
    const hpX = hover != null ? PAD.l + hover * slot + slot / 2 : 0;
    const tipLeft = hp ? Math.min(Math.max(hpX, 82), w - 82) : 0;

    return (
        <div className="adm-chart-box">
            <div className="adm-chart-legend">
                <span className="adm-leg-item on">
                    <i style={{ background: "#10b981" }} /> OTP Studio Email
                </span>
                <span className="adm-leg-item on">
                    <i style={{ background: "#1d8bff" }} /> Standard Mail API
                </span>
            </div>

            <div className="adm-svg-wrap" ref={wrap}>
                <svg
                    width={w}
                    height={H}
                    viewBox={`0 0 ${w} ${H}`}
                    role="img"
                    aria-label="Lifetime monthly email sends"
                    onPointerLeave={() => setHover(null)}
                >
                    {[0, 0.5, 1].map((frac, idx) => {
                        const y = PAD.t + ih - frac * ih;
                        return (
                            <g key={idx}>
                                <line x1={PAD.l} x2={w - PAD.r} y1={y} y2={y} className="adm-grid-line" />
                                <text x={PAD.l - 7} y={y + 4} className="adm-axis-txt" textAnchor="end">
                                    {Math.round(maxTot * frac)}
                                </text>
                            </g>
                        );
                    })}

                    {series.map((d, i) => {
                        const x = PAD.l + i * slot + (slot - barW) / 2;
                        const stdH = d.standard > 0 ? Math.max(3, (d.standard / maxTot) * ih) : 0;
                        const otpH = d.otpEmail > 0 ? Math.max(3, (d.otpEmail / maxTot) * ih) : 0;
                        const totalH = Math.min(ih, stdH + otpH);
                        const yStd = base - stdH;
                        const yOtp = base - totalH;
                        const op = hover === null || hover === i ? 0.95 : 0.42;

                        return (
                            <g
                                key={d.month}
                                onPointerEnter={() => setHover(i)}
                                onPointerDown={() => setHover(i)}
                                style={{ cursor: "pointer" }}
                            >
                                <rect x={PAD.l + i * slot} y={PAD.t} width={slot} height={ih} fill="transparent" />
                                {d.total === 0 && (
                                    <rect x={x} y={base - 2} width={barW} height={2} rx={1} fill="var(--line)" />
                                )}
                                {stdH > 0 && (
                                    <rect
                                        x={x}
                                        y={yStd}
                                        width={barW}
                                        height={stdH}
                                        rx={otpH > 0 ? 0 : 4}
                                        fill="#1d8bff"
                                        opacity={op}
                                    />
                                )}
                                {otpH > 0 && (
                                    <rect
                                        x={x}
                                        y={yOtp}
                                        width={barW}
                                        height={Math.max(2, yStd - yOtp)}
                                        rx={4}
                                        fill="#10b981"
                                        opacity={op}
                                    />
                                )}
                                {(i % labelEvery === 0 || i === series.length - 1) && (
                                    <text
                                        x={PAD.l + i * slot + slot / 2}
                                        y={H - 6}
                                        className="adm-axis-txt"
                                        textAnchor="middle"
                                    >
                                        {d.label}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </svg>

                {hp && (
                    <div className="adm-tooltip" style={{ left: tipLeft, top: 8 }}>
                        <div className="adm-tt-date">{hp.label}</div>
                        <div className="adm-tt-row">
                            <span>Total</span>
                            <b>{fmtNum(hp.total)}</b>
                        </div>
                        <div className="adm-tt-row ok">
                            <span>OTP Studio</span>
                            <b>{fmtNum(hp.otpEmail)}</b>
                        </div>
                        <div className="adm-tt-row">
                            <span>Standard API</span>
                            <b>{fmtNum(hp.standard)}</b>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// =========================================================================
// 3. ChannelMixDonut — OTP Studio Email vs Standard Mail vs Sync DM
// =========================================================================
export function ChannelMixDonut({ standard = 0, otpEmail = 0, otpSync = 0 }) {
    const [active, setActive] = useState(null);
    const segments = [
        { id: "otp", label: "OTP Studio Email", value: otpEmail, color: "#10b981" },
        { id: "std", label: "Standard Mail API", value: standard, color: "#1d8bff" },
        { id: "sync", label: "OTP Sync DM", value: otpSync, color: "#ff7a1a" }
    ];
    const total = standard + otpEmail + otpSync;
    const size = 168;
    const r = 62;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    const focus = segments.find(s => s.id === active);

    return (
        <div className="adm-donut-wrap">
            <div className="adm-donut-ring">
                <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Channel mix">
                    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="15" opacity="0.55" />
                    {total > 0 &&
                        segments.map(seg => {
                            if (!seg.value) return null;
                            const frac = seg.value / total;
                            const dash = Math.max(0, frac * circ - 2);
                            const currOffset = offset;
                            offset += frac * circ;
                            const hot = active === seg.id;
                            return (
                                <circle
                                    key={seg.id}
                                    cx={size / 2}
                                    cy={size / 2}
                                    r={r}
                                    fill="none"
                                    stroke={seg.color}
                                    strokeWidth={hot ? 18 : 15}
                                    strokeDasharray={`${dash} ${circ - dash}`}
                                    strokeDashoffset={-currOffset}
                                    strokeLinecap="round"
                                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                                    className="adm-donut-seg"
                                    onPointerEnter={() => setActive(seg.id)}
                                    onPointerLeave={() => setActive(null)}
                                />
                            );
                        })}
                </svg>
                <div className="adm-donut-center">
                    <b>{fmtNum(focus ? focus.value : total)}</b>
                    <span>{focus ? focus.label : "All dispatches"}</span>
                </div>
            </div>

            <div className="adm-donut-list">
                {segments.map(seg => {
                    const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
                    return (
                        <button
                            type="button"
                            key={seg.id}
                            className={`adm-donut-row ${active === seg.id ? "hot" : ""}`}
                            onPointerEnter={() => setActive(seg.id)}
                            onPointerLeave={() => setActive(null)}
                            onClick={() => setActive(a => (a === seg.id ? null : seg.id))}
                        >
                            <span className="adm-dot" style={{ background: seg.color }} />
                            <span className="adm-dl-name">{seg.label}</span>
                            <b className="adm-dl-val">{fmtNum(seg.value)}</b>
                            <small className="adm-dl-pct">{pct}%</small>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// =========================================================================
// 4. PurposeBreakdownBars — OTP Studio Emails by Flow Purpose
// =========================================================================
const PURPOSE_LABEL = {
    register: "Sign-up / Register",
    login: "Sign-in / Login",
    forgot_password: "Password Reset",
    reset: "Password Reset",
    verify: "Security Verify"
};

export function PurposeBreakdownBars({ items = [] }) {
    if (!items.length) {
        return (
            <div className="adm-mini-empty">
                <Icon name="sparkles" size={20} />
                <span>No OTP Studio emails sent yet.</span>
            </div>
        );
    }
    const max = Math.max(1, ...items.map(x => x.count || 0));
    const total = items.reduce((a, b) => a + (b.count || 0), 0);

    return (
        <ul className="adm-rank-list">
            {items.map((p, i) => {
                const pct = Math.max(6, Math.round(((p.count || 0) / max) * 100));
                const share = total > 0 ? Math.round(((p.count || 0) / total) * 100) : 0;
                const label = PURPOSE_LABEL[p.purpose] || p.purpose || "Custom";
                return (
                    <li key={`${p.purpose}-${i}`} className="adm-rank-item">
                        <div className="adm-rank-top">
                            <div className="adm-rank-who">
                                <span className={`adm-rank-num r${Math.min(i + 1, 3)}`}>{i + 1}</span>
                                <div className="adm-rank-txt">
                                    <b className="truncate">{label}</b>
                                    <small className="truncate">{share}% of OTP emails</small>
                                </div>
                            </div>
                            <div className="adm-rank-nums">
                                <b>{fmtNum(p.count)}</b>
                                <small>emails</small>
                            </div>
                        </div>
                        <div className="adm-rank-track">
                            <span className="adm-rank-bar" style={{ width: `${pct}%` }} />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

// =========================================================================
// 5. TopOtpAppsList — Highest-volume OTP Studio apps (no API keys exposed)
// =========================================================================
export function TopOtpAppsList({ items = [] }) {
    if (!items.length) {
        return (
            <div className="adm-mini-empty">
                <Icon name="sparkles" size={20} />
                <span>No OTP Studio apps created yet.</span>
            </div>
        );
    }
    const max = Math.max(1, ...items.map(x => x.emailSent || x.totalSent || 0));

    return (
        <ul className="adm-rank-list">
            {items.map((a, i) => {
                const val = a.emailSent || 0;
                const pct = val > 0 ? Math.max(8, Math.round((val / max) * 100)) : 4;
                return (
                    <li key={a._id || i} className="adm-rank-item">
                        <div className="adm-rank-top">
                            <div className="adm-rank-who">
                                <span className={`adm-key-dot ${a.isActive ? "on" : "off"}`} />
                                <div className="adm-rank-txt">
                                    <b className="truncate">{a.companyName}</b>
                                    <small className="truncate">
                                        {a.domain} · {a.ownerName}
                                    </small>
                                </div>
                            </div>
                            <div className="adm-rank-nums">
                                <b>{fmtNum(val)}</b>
                                <small>
                                    email{val === 1 ? "" : "s"}
                                    {a.syncSent > 0 ? ` · ${fmtNum(a.syncSent)} sync` : ""}
                                </small>
                            </div>
                        </div>
                        <div className="adm-rank-track">
                            <span className="adm-rank-bar green" style={{ width: `${pct}%` }} />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
