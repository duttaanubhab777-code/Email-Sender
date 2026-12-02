import { useEffect, useMemo, useRef, useState } from "react";
import Avatar from "../Avatar";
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
// 1. MiniSparkline — lightweight inline SVG sparkline for KPI Bento cards
// =========================================================================
export function MiniSparkline({ values = [], color = "#1d8bff", height = 34 }) {
    const uid = useRef(`sp${Math.random().toString(36).slice(2, 7)}`).current;
    const w = 112;
    const pad = 3;
    const data = values.length >= 2 ? values : [0, 0];
    const max = Math.max(1, ...data);
    const step = (w - pad * 2) / Math.max(1, data.length - 1);

    const pts = data.map((v, i) => ({
        x: pad + i * step,
        y: height - pad - (v / max) * (height - pad * 2)
    }));
    const line = smoothPath(pts);
    const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${height} L${pts[0].x.toFixed(1)},${height} Z`;

    return (
        <svg
            className="adm-spark"
            viewBox={`0 0 ${w} ${height}`}
            width={w}
            height={height}
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.32" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <path d={area} fill={`url(#${uid})`} />
            <path
                d={line}
                fill="none"
                stroke={color}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength="1"
                className="adm-draw"
            />
        </svg>
    );
}

// =========================================================================
// 2. MultiSeriesAreaChart — Sent vs Failed vs Total Email Traffic
// =========================================================================
export function MultiSeriesAreaChart({ series = [] }) {
    const wrap = useRef(null);
    const [w, setW] = useState(540);
    const [hover, setHover] = useState(null);
    const [showFailed, setShowFailed] = useState(true);
    const [showSent, setShowSent] = useState(true);
    const uid = useRef(`ms${Math.random().toString(36).slice(2, 7)}`).current;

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

    const H = 236;
    const PAD = { t: 18, r: 14, b: 28, l: 38 };
    const iw = Math.max(80, w - PAD.l - PAD.r);
    const ih = H - PAD.t - PAD.b;
    const base = PAD.t + ih;

    const maxVal = useMemo(() => {
        const vals = series.map(d =>
            Math.max(d.total || 0, showSent ? d.sent || 0 : 0, showFailed ? d.failed || 0 : 0)
        );
        const m = Math.max(1, ...vals);
        return m <= 4 ? m : Math.ceil(m / 4) * 4;
    }, [series, showSent, showFailed]);

    const step = series.length > 1 ? iw / (series.length - 1) : 0;

    const totalPts = useMemo(
        () =>
            series.map((d, i) => ({
                x: PAD.l + i * step,
                y: PAD.t + ih - ((d.total || 0) / maxVal) * ih,
                d
            })),
        [series, step, ih, maxVal]
    );
    const sentPts = useMemo(
        () =>
            series.map((d, i) => ({
                x: PAD.l + i * step,
                y: PAD.t + ih - ((d.sent || 0) / maxVal) * ih,
                d
            })),
        [series, step, ih, maxVal]
    );
    const failedPts = useMemo(
        () =>
            series.map((d, i) => ({
                x: PAD.l + i * step,
                y: PAD.t + ih - ((d.failed || 0) / maxVal) * ih,
                d
            })),
        [series, step, ih, maxVal]
    );

    const totalLine = smoothPath(totalPts);
    const totalArea = totalPts.length
        ? `${totalLine} L${totalPts[totalPts.length - 1].x.toFixed(1)},${base} L${totalPts[0].x.toFixed(1)},${base} Z`
        : "";
    const sentLine = smoothPath(sentPts);
    const failedLine = smoothPath(failedPts);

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
    const tipLeft = hp ? Math.min(Math.max(hp.x, 76), w - 76) : 0;

    return (
        <div className="adm-chart-box">
            <div className="adm-chart-legend">
                <span className="adm-leg-item on">
                    <i style={{ background: "#1d8bff" }} /> Total
                </span>
                <button
                    type="button"
                    className={`adm-leg-item ${showSent ? "on" : ""}`}
                    onClick={() => setShowSent(v => !v)}
                >
                    <i style={{ background: "#10b981" }} /> Sent
                </button>
                <button
                    type="button"
                    className={`adm-leg-item ${showFailed ? "on" : ""}`}
                    onClick={() => setShowFailed(v => !v)}
                >
                    <i style={{ background: "#ef4444" }} /> Failed
                </button>
            </div>

            <div className="adm-svg-wrap" ref={wrap}>
                <svg
                    width={w}
                    height={H}
                    viewBox={`0 0 ${w} ${H}`}
                    role="img"
                    aria-label="Email traffic over time"
                    onPointerMove={handleMove}
                    onPointerDown={handleMove}
                    onPointerLeave={() => setHover(null)}
                >
                    <defs>
                        <linearGradient id={`${uid}-grad`} x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#1a6dff" />
                            <stop offset="50%" stopColor="#19c3ff" />
                            <stop offset="100%" stopColor="#ff7a1a" />
                        </linearGradient>
                        <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#1d8bff" stopOpacity="0.28" />
                            <stop offset="65%" stopColor="#19c3ff" stopOpacity="0.06" />
                            <stop offset="100%" stopColor="#19c3ff" stopOpacity="0" />
                        </linearGradient>
                    </defs>

                    {yTicks.map(t => {
                        const y = PAD.t + ih - (t / maxVal) * ih;
                        return (
                            <g key={t}>
                                <line
                                    x1={PAD.l}
                                    x2={w - PAD.r}
                                    y1={y}
                                    y2={y}
                                    className="adm-grid-line"
                                />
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

                    {totalArea && <path d={totalArea} fill={`url(#${uid}-area)`} className="adm-area-fade" />}

                    {totalLine && (
                        <path
                            d={totalLine}
                            fill="none"
                            stroke={`url(#${uid}-grad)`}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            pathLength="1"
                            className="adm-draw"
                        />
                    )}

                    {showSent && sentLine && (
                        <path
                            d={sentLine}
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="2"
                            strokeDasharray="5 4"
                            strokeLinecap="round"
                            opacity="0.9"
                        />
                    )}

                    {showFailed && failedLine && (
                        <path
                            d={failedLine}
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="2"
                            strokeLinecap="round"
                            opacity="0.88"
                        />
                    )}

                    {hp && (
                        <g pointerEvents="none">
                            <line
                                x1={hp.x}
                                x2={hp.x}
                                y1={PAD.t}
                                y2={base}
                                className="adm-crosshair"
                            />
                            <circle cx={hp.x} cy={hp.y} r="7" fill="#1d8bff" opacity="0.2" />
                            <circle cx={hp.x} cy={hp.y} r="4.5" fill="#1d8bff" stroke="var(--panel)" strokeWidth="2" />
                            {showSent && sentPts[hover] && (
                                <circle
                                    cx={sentPts[hover].x}
                                    cy={sentPts[hover].y}
                                    r="3.5"
                                    fill="#10b981"
                                    stroke="var(--panel)"
                                    strokeWidth="1.5"
                                />
                            )}
                            {showFailed && failedPts[hover] && (
                                <circle
                                    cx={failedPts[hover].x}
                                    cy={failedPts[hover].y}
                                    r="3.5"
                                    fill="#ef4444"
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
                            top: Math.max(4, Math.min(hp.y - 68, H - 96))
                        }}
                    >
                        <div className="adm-tt-date">{shortDate(hp.d.date)}</div>
                        <div className="adm-tt-row">
                            <span>Total</span>
                            <b>{fmtNum(hp.d.total)}</b>
                        </div>
                        <div className="adm-tt-row ok">
                            <span>Sent</span>
                            <b>{fmtNum(hp.d.sent)}</b>
                        </div>
                        <div className="adm-tt-row bad">
                            <span>Failed</span>
                            <b>{fmtNum(hp.d.failed)}</b>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// =========================================================================
// 3. DeliveryDonutChart — Interactive Delivery Health Ring
// =========================================================================
export function DeliveryDonutChart({ breakdown = {}, deliveryRate = 100 }) {
    const [active, setActive] = useState(null);
    const sent = breakdown.sent || 0;
    const pending = breakdown.pending || 0;
    const failed = breakdown.failed || 0;
    const total = sent + pending + failed;

    const segments = [
        { id: "sent", label: "Delivered", value: sent, color: "#10b981" },
        { id: "pending", label: "Queued", value: pending, color: "#f59e0b" },
        { id: "failed", label: "Failed", value: failed, color: "#ef4444" }
    ];

    const size = 168;
    const r = 62;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const focusSeg = segments.find(s => s.id === active);

    return (
        <div className="adm-donut-wrap">
            <div className="adm-donut-ring">
                <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Delivery health breakdown">
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={r}
                        fill="none"
                        stroke="var(--line)"
                        strokeWidth="15"
                        opacity="0.55"
                    />
                    {total > 0 &&
                        segments.map(seg => {
                            if (!seg.value) return null;
                            const frac = seg.value / total;
                            const dash = Math.max(0, frac * circ - 2);
                            const currOffset = offset;
                            offset += frac * circ;
                            const isHot = active === seg.id;
                            return (
                                <circle
                                    key={seg.id}
                                    cx={size / 2}
                                    cy={size / 2}
                                    r={r}
                                    fill="none"
                                    stroke={seg.color}
                                    strokeWidth={isHot ? 18 : 15}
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
                    <b>{focusSeg ? fmtNum(focusSeg.value) : `${deliveryRate}%`}</b>
                    <span>{focusSeg ? focusSeg.label : "Success rate"}</span>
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
// 4. UserGrowthBarChart — New Signups Bars + Cumulative Growth Line
// =========================================================================
export function UserGrowthBarChart({ series = [] }) {
    const wrap = useRef(null);
    const [w, setW] = useState(440);
    const [hover, setHover] = useState(null);
    const uid = useRef(`ug${Math.random().toString(36).slice(2, 7)}`).current;

    useEffect(() => {
        const el = wrap.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.floor(e.contentRect.width))));
        ro.observe(el);
        setW(Math.max(240, Math.floor(el.clientWidth)));
        return () => ro.disconnect();
    }, []);

    const H = 200;
    const PAD = { t: 16, r: 12, b: 26, l: 32 };
    const iw = Math.max(60, w - PAD.l - PAD.r);
    const ih = H - PAD.t - PAD.b;
    const base = PAD.t + ih;

    const maxNew = Math.max(1, ...series.map(d => d.newUsers || 0));
    const maxCum = Math.max(1, ...series.map(d => d.cumulativeUsers || 0));
    const minCum = Math.min(...series.map(d => d.cumulativeUsers || 0), 0);
    const cumSpan = Math.max(1, maxCum - minCum);

    const slot = series.length ? iw / series.length : iw;
    const barW = Math.max(3, Math.min(18, slot * 0.62));

    const cumPts = useMemo(
        () =>
            series.map((d, i) => ({
                x: PAD.l + i * slot + slot / 2,
                y: PAD.t + ih - (((d.cumulativeUsers || 0) - minCum) / cumSpan) * ih * 0.88 - ih * 0.06,
                d
            })),
        [series, slot, ih, minCum, cumSpan]
    );
    const cumLine = smoothPath(cumPts);

    const xLabels = useMemo(() => {
        if (!series.length) return [];
        const idxs = new Set([0, Math.floor((series.length - 1) / 2), series.length - 1]);
        return [...idxs].sort((a, b) => a - b);
    }, [series.length]);

    const hp = hover != null && cumPts[hover] ? cumPts[hover] : null;
    const tipLeft = hp ? Math.min(Math.max(hp.x, 72), w - 72) : 0;

    return (
        <div className="adm-svg-wrap" ref={wrap}>
            <svg
                width={w}
                height={H}
                viewBox={`0 0 ${w} ${H}`}
                role="img"
                aria-label="User growth over time"
                onPointerLeave={() => setHover(null)}
            >
                <defs>
                    <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#19c3ff" />
                        <stop offset="100%" stopColor="#1a6dff" />
                    </linearGradient>
                </defs>

                {[0, 0.5, 1].map((frac, idx) => {
                    const y = PAD.t + ih - frac * ih;
                    return (
                        <g key={idx}>
                            <line x1={PAD.l} x2={w - PAD.r} y1={y} y2={y} className="adm-grid-line" />
                            <text x={PAD.l - 7} y={y + 4} className="adm-axis-txt" textAnchor="end">
                                {Math.round(maxNew * frac)}
                            </text>
                        </g>
                    );
                })}

                {series.map((d, i) => {
                    const bh = d.newUsers > 0 ? Math.max(5, (d.newUsers / maxNew) * ih) : 2;
                    const x = PAD.l + i * slot + (slot - barW) / 2;
                    const y = base - bh;
                    return (
                        <g
                            key={d.date}
                            onPointerEnter={() => setHover(i)}
                            onPointerDown={() => setHover(i)}
                            style={{ cursor: "pointer" }}
                        >
                            <rect
                                x={PAD.l + i * slot}
                                y={PAD.t}
                                width={slot}
                                height={ih}
                                fill="transparent"
                            />
                            <rect
                                x={x}
                                y={y}
                                width={barW}
                                height={bh}
                                rx={Math.min(4, barW / 2)}
                                fill={d.newUsers > 0 ? `url(#${uid}-bar)` : "var(--line)"}
                                opacity={hover === null || hover === i ? 0.92 : 0.4}
                                className="adm-bar-rect"
                            />
                        </g>
                    );
                })}

                {cumLine && (
                    <path
                        d={cumLine}
                        fill="none"
                        stroke="#ff7a1a"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        pathLength="1"
                        className="adm-draw"
                        pointerEvents="none"
                    />
                )}

                {hp && (
                    <circle
                        cx={hp.x}
                        cy={hp.y}
                        r="4.5"
                        fill="#ff7a1a"
                        stroke="var(--panel)"
                        strokeWidth="2"
                        pointerEvents="none"
                    />
                )}

                {xLabels.map(idx => (
                    <text
                        key={idx}
                        x={PAD.l + idx * slot + slot / 2}
                        y={H - 6}
                        className="adm-axis-txt"
                        textAnchor={idx === 0 ? "start" : idx === series.length - 1 ? "end" : "middle"}
                    >
                        {shortDate(series[idx]?.date)}
                    </text>
                ))}
            </svg>

            {hp && (
                <div className="adm-tooltip" style={{ left: tipLeft, top: 8 }}>
                    <div className="adm-tt-date">{shortDate(hp.d.date)}</div>
                    <div className="adm-tt-row">
                        <span>New signups</span>
                        <b>+{fmtNum(hp.d.newUsers)}</b>
                    </div>
                    <div className="adm-tt-row warn">
                        <span>Total users</span>
                        <b>{fmtNum(hp.d.cumulativeUsers)}</b>
                    </div>
                </div>
            )}
        </div>
    );
}

// =========================================================================
// 5. HourlyHeatmapChart — 24-Hour Traffic Pulse Spectrum
// =========================================================================
export function HourlyHeatmapChart({ hours = [], peakHour }) {
    const [active, setActive] = useState(null);
    const max = Math.max(1, ...hours.map(h => h.count || 0));
    const focused = active != null ? hours[active] : null;

    return (
        <div className="adm-hourly">
            <div className="adm-hourly-meta">
                <span>
                    {focused ? (
                        <>
                            <b>{focused.label} UTC</b> — {fmtNum(focused.count)}{" "}
                            {focused.count === 1 ? "email" : "emails"}
                        </>
                    ) : peakHour && peakHour.count > 0 ? (
                        <>
                            Peak traffic at{" "}
                            <b>{String(peakHour.hour).padStart(2, "0")}:00 UTC</b> (
                            {fmtNum(peakHour.count)} emails)
                        </>
                    ) : (
                        "Tap or hover any hour to inspect traffic"
                    )}
                </span>
            </div>

            <div className="adm-hourly-bars" role="img" aria-label="Hourly email activity over 24 hours">
                {hours.map((h, i) => {
                    const ratio = h.count / max;
                    const pct = h.count > 0 ? Math.max(14, Math.round(ratio * 100)) : 6;
                    const isPeak = peakHour && peakHour.count > 0 && peakHour.hour === h.hour;
                    return (
                        <button
                            type="button"
                            key={h.hour}
                            className={`adm-hbar ${h.count > 0 ? "has" : ""} ${isPeak ? "peak" : ""} ${active === i ? "on" : ""}`}
                            onPointerEnter={() => setActive(i)}
                            onPointerLeave={() => setActive(null)}
                            onClick={() => setActive(a => (a === i ? null : i))}
                            aria-label={`${h.label} UTC: ${h.count} emails`}
                        >
                            <span className="adm-hbar-fill" style={{ height: `${pct}%` }} />
                        </button>
                    );
                })}
            </div>

            <div className="adm-hourly-axis">
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:00</span>
            </div>
        </div>
    );
}

// =========================================================================
// 6. HorizontalRankBars — Top Senders & Top API Keys Leaderboards
// =========================================================================
export function TopSendersChart({ items = [] }) {
    if (!items.length) {
        return (
            <div className="adm-mini-empty">
                <Icon name="users" size={20} />
                <span>No sender activity in this time range.</span>
            </div>
        );
    }
    const max = Math.max(1, ...items.map(x => x.total || 0));

    return (
        <ul className="adm-rank-list">
            {items.map((u, i) => {
                const pct = Math.max(6, Math.round(((u.total || 0) / max) * 100));
                const okRate = u.total > 0 ? Math.round(((u.sent || 0) / u.total) * 100) : 100;
                return (
                    <li key={u._id || i} className="adm-rank-item">
                        <div className="adm-rank-top">
                            <div className="adm-rank-who">
                                <span className={`adm-rank-num r${i + 1}`}>{i + 1}</span>
                                <Avatar src={u.avatar} name={u.fullName} size={30} />
                                <div className="adm-rank-txt">
                                    <b className="truncate">{u.fullName}</b>
                                    <small className="truncate">@{u.username}</small>
                                </div>
                            </div>
                            <div className="adm-rank-nums">
                                <b>{fmtNum(u.total)}</b>
                                <small>{okRate}% ok</small>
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

export function TopApiKeysChart({ items = [] }) {
    if (!items.length) {
        return (
            <div className="adm-mini-empty">
                <Icon name="key" size={20} />
                <span>No API keys created yet.</span>
            </div>
        );
    }
    const max = Math.max(1, ...items.map(x => x.usageCount || 0));

    return (
        <ul className="adm-rank-list">
            {items.map((k, i) => {
                const pct = k.usageCount > 0 ? Math.max(8, Math.round((k.usageCount / max) * 100)) : 3;
                return (
                    <li key={k._id || i} className="adm-rank-item">
                        <div className="adm-rank-top">
                            <div className="adm-rank-who">
                                <span className={`adm-key-dot ${k.isActive ? "on" : "off"}`} />
                                <div className="adm-rank-txt">
                                    <b className="truncate">{k.name}</b>
                                    <small className="truncate">{k.ownerName}</small>
                                </div>
                            </div>
                            <div className="adm-rank-nums">
                                <b>{fmtNum(k.usageCount)}</b>
                                <small>{k.isActive ? "Active" : "Paused"}</small>
                            </div>
                        </div>
                        <div className="adm-rank-track">
                            <span
                                className="adm-rank-bar orange"
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
