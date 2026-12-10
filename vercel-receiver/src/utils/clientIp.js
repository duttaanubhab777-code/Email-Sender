import net from "node:net";

// =====================================================================
// Resolve the visitor's actual IP address.
//
// Problem: Cloudflare and Render proxies sit in front of the application. Therefore:
//   • Without trust proxy, req.ip is Render's internal IP (for example, 10.27.35.36), shared by visitors.
//   • With trust proxy = 1, req.ip may still resolve to the proxy's IP rather than the visitor's.
//   • X-Forwarded-For can be spoofed by supplying a custom value (Render appends its own value at the end).
// Solution: Use Cloudflare's `CF-Connecting-IP` header, which visitors cannot modify themselves.
//
// কোন header বিশ্বাস করা হবে:
//   CLIENT_IP_HEADER=cf-connecting-ip   (Render এ এটা নিজে নিজেই ধরে নেওয়া হয়, কিছু সেট করতে হয় না)
//   CLIENT_IP_HEADER=x-real-ip          (অন্য কোনো host এ চাইলে)
//   CLIENT_IP_HEADER=none               (কোনো header বিশ্বাস নয়; শুধু req.ip / TRUST_PROXY)
// local এ কিছুই সেট না থাকলে সরাসরি connection এর IP-ই নেওয়া হয়।
// =====================================================================

const trustedHeader = () => {
    const v = (process.env.CLIENT_IP_HEADER || "").trim().toLowerCase();
    if (v === "none") return "";
    if (v) return v;
    return process.env.RENDER ? "cf-connecting-ip" : ""; // Render নিজে RENDER=true সেট করে
};

// "::ffff:1.2.3.4" → "1.2.3.4", "::1" → "127.0.0.1", ভুল লেখা হলে null
export const cleanIp = raw => {
    if (typeof raw !== "string") return null;
    let ip = raw.split(",")[0].trim();
    if (/^\[.*\]$/.test(ip)) ip = ip.slice(1, -1);
    if (/^::ffff:/i.test(ip) && net.isIPv4(ip.slice(7))) ip = ip.slice(7);
    if (ip === "::1") ip = "127.0.0.1";
    return net.isIP(ip) ? ip : null;
};

export const getClientIp = req => {
    const header = trustedHeader();
    const fromHeader = header ? cleanIp(req.headers?.[header]) : null;
    return fromHeader || cleanIp(req.ip) || cleanIp(req.socket?.remoteAddress) || "N/A";
};
