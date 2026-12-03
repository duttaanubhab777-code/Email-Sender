// হোস্ট রেজিস্ট্রি — নতুন ফ্রি বা ক্লাউড হোস্ট যোগ করতে শুধু এই ফাইলটা এডিট করলেই হবে

export const HOST_PROFILES = [
    {
        id: "pythonanywhere_free",
        name: "PythonAnywhere (Free)",
        group: "free",
        status: "zero_proxy",
        reason: "Free accounts can only reach an allowlisted set of sites via a proxy; vercel.app gets 403 ProxyError.",
        defaultLang: "flask"
    },
    {
        id: "infinityfree",
        name: "InfinityFree",
        group: "free",
        status: "zero_proxy",
        reason: "Only ports 80/443/587; blocked-services list (Discord, Telegram, Google Apps Script, Cloudflare Workers) gives 'Could not resolve host'.",
        defaultLang: "php"
    },
    {
        id: "old_free_php",
        name: "Byethost / iFastNet-style free PHP",
        group: "free",
        status: "zero_proxy",
        reason: "Outbound cURL/sockets and allow_url_fopen are typically disabled on these free plans.",
        defaultLang: "php"
    },
    {
        id: "hf_spaces",
        name: "Hugging Face Spaces (Free)",
        group: "free",
        status: "test",
        reason: "Outbound only on ports 80/443/8080; some domains time out or fail DNS.",
        defaultLang: "fastapi"
    },
    {
        id: "render_free",
        name: "Render (Free)",
        group: "cloud",
        status: "standard_ok",
        reason: "Only SMTP ports 25/465/587 are blocked; HTTPS APIs work.",
        defaultLang: "node"
    },
    {
        id: "railway",
        name: "Railway (Free/Hobby)",
        group: "cloud",
        status: "standard_ok",
        reason: "SMTP is disabled below Pro; HTTPS APIs work.",
        defaultLang: "node"
    },
    {
        id: "vercel_netlify",
        name: "Vercel / Netlify / Cloudflare Pages",
        group: "cloud",
        status: "standard_ok",
        reason: "Outbound HTTPS is normally open.",
        defaultLang: "next"
    },
    {
        id: "vps",
        name: "VPS / Dedicated / Paid hosting",
        group: "vps",
        status: "standard_ok",
        reason: "Unrestricted outbound HTTPS (PythonAnywhere paid is unrestricted too).",
        defaultLang: "node"
    },
    {
        id: "other_free",
        name: "Other free host",
        group: "free",
        status: "zero_proxy",
        reason: "Unknown policy — Zero-Proxy is the safe default.",
        defaultLang: "php"
    }
];

export const HOST_REGISTRY_VERIFIED = "Dec 2026";

export const HOST_REPORT_URL =
    "https://github.com/duttaanubhab777-code/Email-Sender/issues/new?title=OTP+Studio+Host+Report";

export const HOST_STORAGE_KEY = "es_otp_host_v1";
export const LANG_STORAGE_KEY = "es_otp_lang_v1";
export const DISMISS_KEYS = {
    wrongTransport: "es_otp_dismiss_wrong_transport_v1",
    flowDisabled: "es_otp_dismiss_flow_disabled_v1",
    envCopied: "es_otp_dismiss_env_copied_v1"
};

export const HOST_STATUS_META = {
    zero_proxy: {
        label: "Needs Zero-Proxy",
        short: "Zero-Proxy",
        tone: "danger",
        icon: "shieldAlert"
    },
    test: {
        label: "Test first",
        short: "Test first",
        tone: "orange",
        icon: "alert"
    },
    standard_ok: {
        label: "Standard OK",
        short: "Standard OK",
        tone: "green",
        icon: "checkCircle"
    }
};

export function getHostProfile(id) {
    return HOST_PROFILES.find(h => h.id === id) || null;
}

export function getRecommendedTransport(profile) {
    if (!profile) return "zero_proxy";
    return profile.group === "free" || profile.status === "zero_proxy"
        ? "zero_proxy"
        : "standard";
}

// সব localStorage অ্যাক্সেস try/catch দিয়ে নিরাপদ রাখা হয়েছে
export function readStored(key, fallback = null) {
    try {
        const val = window.localStorage.getItem(key);
        return val === null ? fallback : val;
    } catch {
        return fallback;
    }
}

export function writeStored(key, value) {
    try {
        if (value === null || value === undefined) {
            window.localStorage.removeItem(key);
        } else {
            window.localStorage.setItem(key, String(value));
        }
    } catch {
        // private mode / storage full — চুপচাপ ইগনোর
    }
}

export const OTP_MODES = [
    {
        id: "hosted",
        label: "Hosted Verify Page",
        shortDesc: "Zero UI to build — easiest",
        icon: "globe",
        tone: "green",
        chips: [
            { text: "Zero UI", kind: "pro" },
            { text: "Fastest setup", kind: "pro" },
            { text: "Redirects user", kind: "con" }
        ],
        uiEffort: "None (ready-made page)",
        otpGen: "Email Sender",
        bestFor: "Fastest launch & free hosts"
    },
    {
        id: "managed",
        label: "Managed OTP API",
        shortDesc: "Custom UI — we generate & verify codes",
        icon: "shieldCheck",
        tone: "brand",
        chips: [
            { text: "Your own UI", kind: "pro" },
            { text: "Auto expiry & attempts", kind: "pro" },
            { text: "2 API calls", kind: "con" }
        ],
        uiEffort: "Custom OTP input",
        otpGen: "Email Sender",
        bestFor: "Custom branded apps"
    },
    {
        id: "send_only",
        label: "Send-Only API",
        shortDesc: "You generate the OTP — we only deliver",
        icon: "send",
        tone: "orange",
        chips: [
            { text: "Full OTP control", kind: "pro" },
            { text: "1 API call", kind: "pro" },
            { text: "You store & verify", kind: "con" }
        ],
        uiEffort: "Custom UI + DB",
        otpGen: "Your backend",
        bestFor: "Existing auth systems"
    }
];
