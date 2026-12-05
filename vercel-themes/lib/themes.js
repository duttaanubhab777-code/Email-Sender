// Dedicated Theme Server — একক থিম ক্যাটালগ (Sync ও Email Sender দুজনেই এখান থেকে থিম নেবে)
// ভবিষ্যতে নতুন থিম যোগ বা রঙ পরিবর্তন করলে শুধু এই এক জায়গায় করলেই দুদিকেই আপডেট হয়ে যাবে।
// নিরাপত্তা: শুধু whitelisted #RRGGBB রঙ ও enum টোকেন — কখনো কোনো raw HTML বা CSS নয়।

export const DEFAULT_THEME_ID = "modern";

// ফন্ট টোকেন (Email HTML টেমপ্লেটের আসল ফন্ট থেকে নেওয়া) — শুধু enum, কখনো raw CSS নয়।
// body = চিঠির মূল লেখা, head = হেডলাইন, code = OTP কোড
export const FONT_STACKS = Object.freeze({
    sans: "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
    serif: "Georgia,'Times New Roman',Times,serif",
    mono: "ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace"
});
const THEME_FONTS = Object.freeze({
    "modern": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "minimal": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "corporate": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "dark": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "tech": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "chat": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "banking": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "ecommerce": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "education": {
        "body": "sans",
        "head": "serif",
        "code": "mono"
    },
    "research": {
        "body": "serif",
        "head": "serif",
        "code": "mono"
    },
    "healthcare": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "gaming": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "crypto": {
        "body": "mono",
        "head": "sans",
        "code": "mono"
    },
    "food": {
        "body": "sans",
        "head": "serif",
        "code": "sans"
    },
    "realestate": {
        "body": "serif",
        "head": "serif",
        "code": "serif"
    },
    "legal": {
        "body": "serif",
        "head": "serif",
        "code": "mono"
    },
    "terminal": {
        "body": "mono",
        "head": "mono",
        "code": "mono"
    },
    "editorial": {
        "body": "serif",
        "head": "serif",
        "code": "serif"
    },
    "aurora": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "sunset": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "neon": {
        "body": "mono",
        "head": "sans",
        "code": "mono"
    },
    "ticket": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "soft": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "brutal": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "classic": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    }
});

const makeTheme = (id, label, tag, desc, icon, layoutVariant, palette) => ({
    id,
    version: 3,
    status: "active",
    label,
    tag,
    desc,
    accentColor: palette.accentColor,
    icon,
    layoutVariant,
    fonts: THEME_FONTS[id] || THEME_FONTS.modern,
    scopes: ["otp", "notification", "email_lead"],
    palette
});

export const THEMES = Object.freeze([
    makeTheme("classic", "Email Sender Classic", "Default Signature", "Signature deep-navy card with blue-to-orange gradient header", "mail", "standard", {
        cardBg: "#0f172a", cardText: "#f8fafc", mutedText: "#94a3b8",
        headerBg: "#2563eb", headerBg2: "#f97316", headerText: "#ffffff",
        codeBoxBg: "#1e293b", codeBoxBorder: "#3b82f6", codeText: "#ffffff",
        accentColor: "#f97316", accentText: "#ffffff",
        noticeBg: "#1e293b", noticeBorder: "#334155", noticeText: "#cbd5e1",
        borderColor: "#3b82f6"
    }),
    makeTheme("modern", "Modern SaaS", "SaaS & Startups", "Vibrant blue-cyan-orange gradient hero & crisp white card", "sparkles", "standard", {
        cardBg: "#ffffff", cardText: "#0b1a33", mutedText: "#526480",
        headerBg: "#1a6dff", headerBg2: "#19c3ff", headerText: "#ffffff",
        codeBoxBg: "#eef4ff", codeBoxBorder: "#93c5fd", codeText: "#0b1a33",
        accentColor: "#1a6dff", accentText: "#ffffff",
        noticeBg: "#fff8f1", noticeBorder: "#fed7aa", noticeText: "#9a3412",
        borderColor: "#dbe4f3"
    }),
    makeTheme("minimal", "Minimal Clean", "Productivity & Docs", "Crisp Swiss paper layout, hairline rules & calm typography", "layers", "compact", {
        cardBg: "#ffffff", cardText: "#111827", mutedText: "#4b5563",
        headerBg: "#ffffff", headerBg2: "#f9fafb", headerText: "#111827",
        codeBoxBg: "#f9fafb", codeBoxBorder: "#10b981", codeText: "#111827",
        accentColor: "#10b981", accentText: "#ffffff",
        noticeBg: "#fafafa", noticeBorder: "#e5e7eb", noticeText: "#374151",
        borderColor: "#e5e7eb"
    }),
    makeTheme("corporate", "Corporate Executive", "Enterprise & B2B", "Executive navy crest, gold trim & ruled vault box", "shield", "vault", {
        cardBg: "#ffffff", cardText: "#091b34", mutedText: "#47566e",
        headerBg: "#071426", headerBg2: "#0f294d", headerText: "#ffffff",
        codeBoxBg: "#f8fafd", codeBoxBorder: "#c9d5e6", codeText: "#091b34",
        accentColor: "#091b34", accentText: "#ffffff",
        noticeBg: "#f4f7fc", noticeBorder: "#dce5f2", noticeText: "#3d4e66",
        borderColor: "#c9d5e6"
    }),
    makeTheme("dark", "Dark Obsidian", "Developer & Night", "Deep obsidian slate, luminous accent & warm amber notice", "moon", "standard", {
        cardBg: "#0b1222", cardText: "#ffffff", mutedText: "#9bb0d1",
        headerBg: "#0f182d", headerBg2: "#1b2a47", headerText: "#f1f6ff",
        codeBoxBg: "#060b16", codeBoxBorder: "#283c63", codeText: "#19c3ff",
        accentColor: "#19c3ff", accentText: "#04070e",
        noticeBg: "#271809", noticeBorder: "#6b3d12", noticeText: "#fdba74",
        borderColor: "#1e2d4d"
    }),
    makeTheme("tech", "Tech & Software", "Software & Cloud", "IDE tab header, 200 OK strip & cyan code matrix", "cpu", "terminal", {
        cardBg: "#0f172a", cardText: "#f8fafc", mutedText: "#94a3b8",
        headerBg: "#0b1120", headerBg2: "#1e293b", headerText: "#38bdf8",
        codeBoxBg: "#081022", codeBoxBorder: "#1e3a5f", codeText: "#38bdf8",
        accentColor: "#38bdf8", accentText: "#070b14",
        noticeBg: "#0b1120", noticeBorder: "#1e293b", noticeText: "#94a3b8",
        borderColor: "#1e293b"
    }),
    makeTheme("chat", "Real-Time Chat", "Chat & Messaging", "Live chat bubbles, online dot & emerald accent", "send", "compact", {
        cardBg: "#f2f6fb", cardText: "#0f172a", mutedText: "#475569",
        headerBg: "#ffffff", headerBg2: "#f8fafc", headerText: "#0f172a",
        codeBoxBg: "#10b981", codeBoxBorder: "#059669", codeText: "#ffffff",
        accentColor: "#10b981", accentText: "#ffffff",
        noticeBg: "#ffffff", noticeBorder: "#dbe4f0", noticeText: "#334155",
        borderColor: "#d7e2ee"
    }),
    makeTheme("banking", "Banking & FinTech", "Finance & Wallets", "Navy-gold security vault, anti-phishing shield & audit bar", "lock", "vault", {
        cardBg: "#ffffff", cardText: "#06192e", mutedText: "#475569",
        headerBg: "#06192e", headerBg2: "#0b2545", headerText: "#c89b3c",
        codeBoxBg: "#f4f7fb", codeBoxBorder: "#06192e", codeText: "#06192e",
        accentColor: "#06192e", accentText: "#ffffff",
        noticeBg: "#fef9ec", noticeBorder: "#edd99e", noticeText: "#744f0d",
        borderColor: "#c6d3e1"
    }),
    makeTheme("ecommerce", "E-Commerce Store", "Shops & Retail", "Thermal store receipt layout & jet-black code box", "award", "ticket", {
        cardBg: "#ffffff", cardText: "#18181b", mutedText: "#52525b",
        headerBg: "#18181b", headerBg2: "#27272a", headerText: "#ffffff",
        codeBoxBg: "#18181b", codeBoxBorder: "#52525b", codeText: "#ffffff",
        accentColor: "#18181b", accentText: "#ffffff",
        noticeBg: "#faf8f5", noticeBorder: "#e5ddd3", noticeText: "#52525b",
        borderColor: "#e5ddd3"
    }),
    makeTheme("education", "Education & Campus", "EdTech & Schools", "Cream notebook paper, dark green chalkboard with wood frame & sticky-note notice", "fileText", "notebook", {
        cardBg: "#fffef8", cardText: "#1c1917", mutedText: "#44403c",
        headerBg: "#14532d", headerBg2: "#166534", headerText: "#fef9c3",
        codeBoxBg: "#14532d", codeBoxBorder: "#92400e", codeText: "#fef9c3",
        accentColor: "#14532d", accentText: "#ffffff",
        noticeBg: "#fefce8", noticeBorder: "#fde047", noticeText: "#854d0e",
        borderColor: "#d9d6c7"
    }),
    makeTheme("research", "Research & Science", "Labs & Journals", "Academic monograph rules, TABLE 1 box & serif typography", "database", "editorial", {
        cardBg: "#ffffff", cardText: "#0f172a", mutedText: "#475569",
        headerBg: "#0f172a", headerBg2: "#1e293b", headerText: "#f8fafc",
        codeBoxBg: "#f8fafc", codeBoxBorder: "#cbd5e1", codeText: "#0f172a",
        accentColor: "#0f172a", accentText: "#ffffff",
        noticeBg: "#f8fafc", noticeBorder: "#e2e8f0", noticeText: "#334155",
        borderColor: "#cbd5e1"
    }),
    makeTheme("healthcare", "Healthcare & Clinic", "Medical & Wellness", "Calm clinical teal header, patient-trust badge & crisp code", "activity", "compact", {
        cardBg: "#ffffff", cardText: "#134e4a", mutedText: "#475569",
        headerBg: "#0d9488", headerBg2: "#0f766e", headerText: "#ffffff",
        codeBoxBg: "#f0fdfa", codeBoxBorder: "#5eead4", codeText: "#0f766e",
        accentColor: "#0d9488", accentText: "#ffffff",
        noticeBg: "#f8fafc", noticeBorder: "#cbd5e1", noticeText: "#334155",
        borderColor: "#cde9e5"
    }),
    makeTheme("gaming", "Gaming & Esports", "Games & Streams", "HUD energy frame, hot-pink trim & yellow cyber digits", "flame", "neon", {
        cardBg: "#110b22", cardText: "#ffffff", mutedText: "#c4b5fd",
        headerBg: "#1e1038", headerBg2: "#4c1d95", headerText: "#fde047",
        codeBoxBg: "#1f123d", codeBoxBorder: "#f43f5e", codeText: "#fde047",
        accentColor: "#f43f5e", accentText: "#ffffff",
        noticeBg: "#260f1c", noticeBorder: "#881337", noticeText: "#fb7185",
        borderColor: "#4c1d95"
    }),
    makeTheme("crypto", "Crypto & Web3", "Web3 & Exchanges", "Emerald-noir ledger bar & mint hex verification cells", "key", "vault", {
        cardBg: "#06120f", cardText: "#ecfdf5", mutedText: "#86b8a8",
        headerBg: "#091d18", headerBg2: "#0e3a2e", headerText: "#34d399",
        codeBoxBg: "#031712", codeBoxBorder: "#134e3e", codeText: "#6ee7b7",
        accentColor: "#10b981", accentText: "#022c22",
        noticeBg: "#171406", noticeBorder: "#854d0e", noticeText: "#fde047",
        borderColor: "#134e3e"
    }),
    makeTheme("food", "Food & Delivery", "Restaurants & Food", "Warm artisan cream menu card & orange kitchen-ticket frame", "sun", "ticket", {
        cardBg: "#fffdf9", cardText: "#431407", mutedText: "#7c2d12",
        headerBg: "#c2410c", headerBg2: "#ea580c", headerText: "#ffffff",
        codeBoxBg: "#fff7ed", codeBoxBorder: "#fb923c", codeText: "#431407",
        accentColor: "#ea580c", accentText: "#ffffff",
        noticeBg: "#fef2f2", noticeBorder: "#fecaca", noticeText: "#991b1b",
        borderColor: "#ea580c"
    }),
    makeTheme("realestate", "Real Estate & Luxury", "Property & Hotels", "Obsidian charcoal & champagne-gold concierge frame", "home", "editorial", {
        cardBg: "#171513", cardText: "#ffffff", mutedText: "#b8b0a4",
        headerBg: "#110f0d", headerBg2: "#221e1a", headerText: "#c5a059",
        codeBoxBg: "#110f0d", codeBoxBorder: "#c5a059", codeText: "#f5ebd6",
        accentColor: "#c5a059", accentText: "#110f0d",
        noticeBg: "#221e1a", noticeBorder: "#c5a059", noticeText: "#d6cec0",
        borderColor: "#c5a059"
    }),
    makeTheme("legal", "Legal & Gov Portal", "Law & Compliance", "Official dossier frame, slate header & mandatory notice", "shieldCheck", "editorial", {
        cardBg: "#ffffff", cardText: "#1e293b", mutedText: "#334155",
        headerBg: "#1e293b", headerBg2: "#334155", headerText: "#f8fafc",
        codeBoxBg: "#f8fafc", codeBoxBorder: "#1e293b", codeText: "#1e293b",
        accentColor: "#1e293b", accentText: "#ffffff",
        noticeBg: "#f1f5f9", noticeBorder: "#94a3b8", noticeText: "#1e293b",
        borderColor: "#1e293b"
    }),
    makeTheme("terminal", "Terminal Hacker", "CLI & DevTools", "macOS console window, $ verify.sh prompt & phosphor green", "terminal", "terminal", {
        cardBg: "#0d1117", cardText: "#f0f6fc", mutedText: "#8b949e",
        headerBg: "#161b22", headerBg2: "#0d1117", headerText: "#3fb950",
        codeBoxBg: "#0b2d16", codeBoxBorder: "#238636", codeText: "#56d364",
        accentColor: "#238636", accentText: "#ffffff",
        noticeBg: "#1c1708", noticeBorder: "#6e5a1a", noticeText: "#ffbd2e",
        borderColor: "#30363d"
    }),
    makeTheme("editorial", "Editorial News", "News, Media & Blogs", "Classic cream broadsheet letter, double rule & warm ink", "fileText", "editorial", {
        cardBg: "#fffdf8", cardText: "#2a2118", mutedText: "#4a3f32",
        headerBg: "#2a2118", headerBg2: "#4a3f32", headerText: "#fffdf8",
        codeBoxBg: "#f8f1e0", codeBoxBorder: "#cbbd9f", codeText: "#2a2118",
        accentColor: "#2a2118", accentText: "#fffdf8",
        noticeBg: "#f8f1e0", noticeBorder: "#e3d6b8", noticeText: "#6b5a3a",
        borderColor: "#d8ccb4"
    }),
    makeTheme("aurora", "Aurora AI", "AI & Creative Apps", "Violet-to-cyan gradient sky, lavender digit box & crisp white card", "globe", "neon", {
        cardBg: "#ffffff", cardText: "#1e1b4b", mutedText: "#4b5563",
        headerBg: "#7c3aed", headerBg2: "#22d3ee", headerText: "#ffffff",
        codeBoxBg: "#f5f3ff", codeBoxBorder: "#c4b5fd", codeText: "#4c1d95",
        accentColor: "#7c3aed", accentText: "#ffffff",
        noticeBg: "#faf5ff", noticeBorder: "#e9d5ff", noticeText: "#6b21a8",
        borderColor: "#c4b5fd"
    }),
    makeTheme("sunset", "Sunset Social", "Creators & Lifestyle", "Warm orange-coral-violet gradient & crisp white card", "sun", "standard", {
        cardBg: "#ffffff", cardText: "#2b1b17", mutedText: "#6b5a55",
        headerBg: "#ff7a1a", headerBg2: "#ff3d71", headerText: "#ffffff",
        codeBoxBg: "#fff6ef", codeBoxBorder: "#ffd9bf", codeText: "#e8590c",
        accentColor: "#ff3d71", accentText: "#ffffff",
        noticeBg: "#fff6ef", noticeBorder: "#ffd9bf", noticeText: "#9a3d12",
        borderColor: "#ffd9bf"
    }),
    makeTheme("neon", "Neon Cyber", "Cyber & Nightlife", "Pitch-black card, glowing border & luminous digits", "bolt", "neon", {
        cardBg: "#07070d", cardText: "#ffffff", mutedText: "#a3a3bd",
        headerBg: "#0d0d18", headerBg2: "#1c1c2e", headerText: "#22d3ee",
        codeBoxBg: "#0d0d18", codeBoxBorder: "#22d3ee", codeText: "#22d3ee",
        accentColor: "#22d3ee", accentText: "#07070d",
        noticeBg: "#14100a", noticeBorder: "#6b4a10", noticeText: "#fbbf24",
        borderColor: "#22d3ee"
    }),
    makeTheme("ticket", "Ticket Pass", "Events & Travel", "Access-pass stub with dashed perforation & crisp white body", "award", "ticket", {
        cardBg: "#ffffff", cardText: "#111827", mutedText: "#4b5563",
        headerBg: "#f97316", headerBg2: "#ea580c", headerText: "#ffffff",
        codeBoxBg: "#fff7ed", codeBoxBorder: "#f97316", codeText: "#9a3412",
        accentColor: "#f97316", accentText: "#ffffff",
        noticeBg: "#fff7ed", noticeBorder: "#fed7aa", noticeText: "#9a3412",
        borderColor: "#d3d8e0"
    }),
    makeTheme("soft", "Soft Pastel", "Community & Calm", "Dreamy lavender-pink pastel header & warm yellow notice", "mail", "compact", {
        cardBg: "#ffffff", cardText: "#1e1b4b", mutedText: "#5b6176",
        headerBg: "#e0e7ff", headerBg2: "#fce7f3", headerText: "#1e1b4b",
        codeBoxBg: "#eef2ff", codeBoxBorder: "#6366f1", codeText: "#1e1b4b",
        accentColor: "#6366f1", accentText: "#ffffff",
        noticeBg: "#fffbeb", noticeBorder: "#fde68a", noticeText: "#92400e",
        borderColor: "#e0e7ff"
    }),
    makeTheme("brutal", "Brutal Bold", "Design & Indie", "Neo-brutalist thick black borders, hard offset shadow, #ffe66d yellow box & #ff90e8 pink notice", "grid", "brutal", {
        cardBg: "#ffffff", cardText: "#111111", mutedText: "#222222",
        headerBg: "#c026d3", headerBg2: "#a21caf", headerText: "#ffffff",
        codeBoxBg: "#ffe66d", codeBoxBorder: "#111111", codeText: "#111111",
        accentColor: "#111111", accentText: "#ffffff",
        noticeBg: "#ff90e8", noticeBorder: "#111111", noticeText: "#111111",
        borderColor: "#111111"
    })
]);
