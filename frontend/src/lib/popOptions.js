// Shared option list for PopSelect (colors: brand blue · orange · green · danger red)
import { THEMES } from "./emailThemes";
import { LEAD_THEMES } from "./leadEmailThemes";

export const MAIL_STATUS_OPTIONS = [
    { value: "all", label: "All statuses", desc: "Show every email", icon: "filter", tone: "brand" },
    { value: "sent", label: "Sent", desc: "Delivered to your inbox", icon: "checkCircle", tone: "green" },
    { value: "pending", label: "Delivering", desc: "Still on its way", icon: "clock", tone: "orange" },
    { value: "failed", label: "Failed", desc: "Could not be delivered", icon: "xCircle", tone: "danger" }
];

export const APPROVAL_STATUS_OPTIONS = [
    { value: "", label: "All requests", desc: "Every approval request", icon: "filter", tone: "brand" },
    { value: "pending", label: "Pending", desc: "Waiting for a decision", icon: "clock", tone: "orange" },
    { value: "approved", label: "Approved", desc: "Allowed, can be used once", icon: "checkCircle", tone: "green" },
    { value: "denied", label: "Denied", desc: "Rejected by the Super Admin", icon: "xCircle", tone: "danger" },
    { value: "used", label: "Used", desc: "Already used or expired", icon: "check", tone: "brand" }
];

export const DELIVERY_POLICY_OPTIONS = [
    { value: "auto", label: "Auto", desc: "Sync DM first, then email as a fallback", icon: "bolt", tone: "green" },
    { value: "email_only", label: "Email only", desc: "Never use Sync DM", icon: "mail", tone: "brand" }
];

export const OTP_DIGIT_OPTIONS = [
    { value: 4, label: "4 digits", desc: "Quick to type, less secure", icon: "hash", tone: "orange" },
    { value: 6, label: "6 digits", desc: "Recommended for most apps", icon: "shieldCheck", tone: "green" },
    { value: 8, label: "8 digits", desc: "Extra secure, longer to type", icon: "lock", tone: "brand" }
];

export const EXPIRY_OPTIONS = [2, 3, 5, 10, 15].map(m => ({
    value: m,
    label: `${m} minutes`,
    desc: m <= 3 ? "Very strict" : m === 5 ? "Recommended" : m === 10 ? "Relaxed" : m === 15 ? "Longest allowed" : "Short",
    icon: "clock",
    tone: m <= 3 ? "danger" : m === 5 ? "green" : m === 10 ? "brand" : "orange"
}));

export const OTP_CHANNEL_OPTIONS = [
    { value: "auto", label: "Auto", desc: "Sync DM first, then email fallback", icon: "bolt", tone: "green" },
    { value: "email", label: "Email", desc: "Co-branded Gmail message", icon: "mail", tone: "brand" },
    { value: "sync", label: "Sync DM", desc: "Direct message inside Sync", icon: "send", tone: "orange" }
];

export const THEME_OPTIONS = THEMES.map(t => ({
    value: t.id,
    label: t.label,
    tag: t.tag,
    desc: t.desc,
    icon: t.icon,
    tone: t.tone,
    keywords: t.keywords || ""
}));

export const LEAD_THEME_OPTIONS = LEAD_THEMES.map(t => ({
    value: t.id,
    label: t.label,
    tag: t.tag,
    desc: t.desc,
    icon: t.icon,
    tone: t.tone,
    keywords: t.keywords || ""
}));
