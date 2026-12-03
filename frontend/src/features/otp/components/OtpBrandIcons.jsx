// প্রফেশনাল ভেক্টর SVG আইকন — কোনো ইমোজি/কীবোর্ড সিম্বল নেই

export function LangBrandIcon({ id, size = 20 }) {
    switch (id) {
        case "node":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                        d="M12 2.2 20.4 7v10L12 21.8 3.6 17V7L12 2.2Z"
                        fill="#5FA04E"
                        fillOpacity="0.18"
                        stroke="#5FA04E"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M9.5 14.8c0 .9.7 1.5 1.7 1.5 1.1 0 1.8-.6 1.8-1.7V9h-1.4v5.5c0 .4-.2.6-.5.6-.3 0-.5-.2-.5-.5H9.5Zm4.8-.1c.2.9 1 1.6 2.3 1.6 1.3 0 2.2-.7 2.2-1.8 0-.9-.5-1.4-1.7-1.7l-.7-.2c-.5-.1-.7-.3-.7-.6 0-.4.4-.6.9-.6.5 0 .9.2 1 .6h1.2c-.1-1-.9-1.7-2.2-1.7-1.2 0-2.1.7-2.1 1.7 0 .9.6 1.4 1.6 1.7l.8.2c.5.1.7.3.7.6 0 .4-.4.7-1 .7-.6 0-1-.3-1.1-.7h-1.1Z"
                        fill="#5FA04E"
                    />
                </svg>
            );
        case "next":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.7" />
                    <path d="M8.5 16V8.5l8 10.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M15.5 8.5v4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
            );
        case "nuxt":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                        d="M3 18.5 9.8 6.5a1 1 0 0 1 1.74 0l3.7 6.5"
                        stroke="#00DC82"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M10.5 18.5 15.1 10.4a1 1 0 0 1 1.74 0L21 18.5H3Z"
                        fill="#00DC82"
                        fillOpacity="0.18"
                        stroke="#00DC82"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                    />
                </svg>
            );
        case "fastify":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                        d="M13.5 2.5 5.5 13h5.8L10 21.5 18.5 11h-5.8l.8-8.5Z"
                        fill="#F59E0B"
                        fillOpacity="0.2"
                        stroke="#F59E0B"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                    />
                </svg>
            );
        case "bun":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <ellipse cx="12" cy="13" rx="9" ry="7.2" fill="#F97316" fillOpacity="0.18" stroke="#F97316" strokeWidth="1.8" />
                    <circle cx="9.2" cy="12.5" r="1.2" fill="#F97316" />
                    <circle cx="14.8" cy="12.5" r="1.2" fill="#F97316" />
                    <path d="M10.4 15.3c.5.6 2.7.6 3.2 0" stroke="#F97316" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
            );
        case "react":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="2" fill="#06B6D4" />
                    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#06B6D4" strokeWidth="1.6" />
                    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" stroke="#06B6D4" strokeWidth="1.6" />
                    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" stroke="#06B6D4" strokeWidth="1.6" />
                </svg>
            );
        case "fastapi":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9.5" fill="#009688" fillOpacity="0.18" stroke="#009688" strokeWidth="1.8" />
                    <path d="M13 6.5 8.5 12.8h3.4L11 17.5l4.8-6.3h-3.4L13 6.5Z" fill="#009688" />
                </svg>
            );
        case "flask":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                        d="M9 3h6M10 3v5.2L5.3 17a2.2 2.2 0 0 0 1.9 3.3h9.6a2.2 2.2 0 0 0 1.9-3.3L14 8.2V3"
                        stroke="#0EA5E9"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <path d="M7.5 15h9" stroke="#0EA5E9" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
            );
        case "django":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="2.5" y="3.5" width="19" height="17" rx="4" fill="#10B981" fillOpacity="0.16" stroke="#10B981" strokeWidth="1.8" />
                    <text
                        x="12"
                        y="15.5"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="800"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        fill="#10B981"
                    >
                        dj
                    </text>
                </svg>
            );
        case "php":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <ellipse cx="12" cy="12" rx="10" ry="6.8" fill="#777BB4" fillOpacity="0.2" stroke="#777BB4" strokeWidth="1.8" />
                    <text
                        x="12"
                        y="14.7"
                        textAnchor="middle"
                        fontSize="7.6"
                        fontWeight="800"
                        fontFamily="ui-sans-serif, system-ui, sans-serif"
                        fill="#777BB4"
                    >
                        PHP
                    </text>
                </svg>
            );
        case "wordpress":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9.5" fill="#21759B" fillOpacity="0.18" stroke="#21759B" strokeWidth="1.8" />
                    <path
                        d="M6.6 8.5 9.6 16.5l2.4-6.2 2.4 6.2 3-8"
                        stroke="#21759B"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            );
        case "go":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="2.5" y="5" width="19" height="14" rx="7" fill="#00ADD8" fillOpacity="0.18" stroke="#00ADD8" strokeWidth="1.8" />
                    <text
                        x="12"
                        y="15"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="800"
                        fontFamily="ui-sans-serif, system-ui, sans-serif"
                        fill="#00ADD8"
                    >
                        GO
                    </text>
                </svg>
            );
        case "curl":
        default:
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="2.5" y="4" width="19" height="16" rx="3" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.8" />
                    <path d="m7 9.5 3.2 2.5L7 14.5M12.5 14.5h4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
    }
}

export function HostTierIcon({ tier, size = 20 }) {
    if (tier === "free") {
        return (
            <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
            </svg>
        );
    }
    if (tier === "cloud") {
        return (
            <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
            </svg>
        );
    }
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="3" width="20" height="7" rx="2" />
            <rect x="2" y="14" width="20" height="7" rx="2" />
            <path d="M6 6.5h.01M6 17.5h.01" />
        </svg>
    );
}
