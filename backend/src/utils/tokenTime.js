// Accepts formats such as "1d", "10d", "15m", and "3600" (seconds), like jsonwebtoken's expiresIn; returns milliseconds.
// Used for cookie maxAge so the cookie and token expire at the same time.
const UNIT = { s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 };

export const toMs = (value, fallbackMs) => {
    const v = String(value ?? "").trim().toLowerCase();
    if (/^\d+$/.test(v)) return Number(v) * 1000; // In jsonwebtoken, a numeric expiresIn value represents seconds.
    const m = v.match(/^(\d+(?:\.\d+)?)\s*([smhdw])/);
    if (!m) return fallbackMs;
    return Math.round(Number(m[1]) * UNIT[m[2]]);
};

const DAY = UNIT.d;
export const accessTtlMs = () => toMs(process.env.ACCESS_TOKEN_EXPIRY, DAY);
export const refreshTtlMs = () => toMs(process.env.REFRESH_TOKEN_EXPIRY, 10 * DAY);
