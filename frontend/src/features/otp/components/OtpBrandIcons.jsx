// Professional vector SVG icons — no emojis/keyboard symbols

export function LangBrandIcon({ id, size = 20 }) {
    switch (id) {
        case "styled":
        case "plain":
        case "html":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M4 3h16l-1.5 16.2L12 21l-6.5-1.8L4 3Z" fill="#E34F26" fillOpacity="0.16" stroke="#E34F26" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M8 8h8l-.3 3H9.5l.2 2.5h5.8l-.5 4-3 .8-3-.8-.2-2" stroke="#E34F26" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "tailwind":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M6.5 11.2c1-3 2.8-4.2 5.4-3.6 1.5.4 2.4 1.4 3.4 2.3 1 .9 2 1.7 3.7 1.3-1 3-2.8 4.2-5.4 3.6-1.5-.4-2.4-1.4-3.4-2.3-1-.9-2-1.7-3.7-1.3Zm-3 5.2c1-3 2.8-4.2 5.4-3.6 1.5.4 2.4 1.4 3.4 2.3 1 .9 2 1.7 3.7 1.3-1 3-2.8 4.2-5.4 3.6-1.5-.4-2.4-1.4-3.4-2.3-1-.9-2-1.7-3.7-1.3Z" fill="#38BDF8" fillOpacity="0.2" stroke="#0EA5E9" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
            );
        case "js":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="3.5" fill="#F7DF1E" fillOpacity="0.25" stroke="#D97706" strokeWidth="1.7" />
                    <text x="12.5" y="16.5" textAnchor="middle" fontSize="10" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#B45309">JS</text>
                </svg>
            );
        case "node":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 2.2 20.4 7v10L12 21.8 3.6 17V7L12 2.2Z" fill="#5FA04E" fillOpacity="0.18" stroke="#5FA04E" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M9.5 14.8c0 .9.7 1.5 1.7 1.5 1.1 0 1.8-.6 1.8-1.7V9h-1.4v5.5c0 .4-.2.6-.5.6-.3 0-.5-.2-.5-.5H9.5Zm4.8-.1c.2.9 1 1.6 2.3 1.6 1.3 0 2.2-.7 2.2-1.8 0-.9-.5-1.4-1.7-1.7l-.7-.2c-.5-.1-.7-.3-.7-.6 0-.4.4-.6.9-.6.5 0 .9.2 1 .6h1.2c-.1-1-.9-1.7-2.2-1.7-1.2 0-2.1.7-2.1 1.7 0 .9.6 1.4 1.6 1.7l.8.2c.5.1.7.3.7.6 0 .4-.4.7-1 .7-.6 0-1-.3-1.1-.7h-1.1Z" fill="#5FA04E" />
                </svg>
            );
        case "next":
        case "next-actions":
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
                    <path d="M3 18.5 9.8 6.5a1 1 0 0 1 1.74 0l3.7 6.5" stroke="#00DC82" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M10.5 18.5 15.1 10.4a1 1 0 0 1 1.74 0L21 18.5H3Z" fill="#00DC82" fillOpacity="0.18" stroke="#00DC82" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
            );
        case "vue":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M2.5 5h4.2L12 14.2 17.3 5h4.2L12 20.5 2.5 5Z" fill="#42B883" fillOpacity="0.2" stroke="#42B883" strokeWidth="1.7" strokeLinejoin="round" />
                    <path d="M7 5h3.2L12 8.5 13.8 5H17l-5 8.5L7 5Z" fill="#35495E" fillOpacity="0.65" />
                </svg>
            );
        case "svelte":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M16.5 4.2c-1.8-1.2-4.3-.9-5.8.7L6.3 9.2c-1.2 1.3-1.4 3.2-.6 4.7-.5 1.3-.3 2.9.6 4.1 1.3 1.7 3.8 2.2 5.7 1l4.4-2.8c1.5-1 2.2-2.8 1.6-4.5.6-1.4.4-3.1-.6-4.3l-.9-3.2Z" fill="#FF3E00" fillOpacity="0.16" stroke="#FF3E00" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M14.2 8.2 9.8 11l4.4 2.8-4.4 2.8" stroke="#FF3E00" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "angular":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 2.5 20.5 5.5l-1.4 11.4L12 21.5l-7.1-4.6L3.5 5.5 12 2.5Z" fill="#DD0031" fillOpacity="0.16" stroke="#DD0031" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M12 6.8 7.8 16.2h1.8l.9-2.2h3l.9 2.2h1.8L12 6.8Zm0 3.3 1 2.4h-2l1-2.4Z" fill="#DD0031" />
                </svg>
            );
        case "astro":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 3 5.5 17.5h3.8l1.2-3.2h3l1.2 3.2h3.8L12 3Z" fill="#FF5D01" fillOpacity="0.16" stroke="#FF5D01" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M9.6 18.8c1 1.4 3.8 1.8 4.8.2" stroke="#8B5CF6" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
            );
        case "fastify":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M13.5 2.5 5.5 13h5.8L10 21.5 18.5 11h-5.8l.8-8.5Z" fill="#F59E0B" fillOpacity="0.2" stroke="#F59E0B" strokeWidth="1.8" strokeLinejoin="round" />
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
        case "react-native":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="2" fill={id === "react-native" ? "#3B82F6" : "#06B6D4"} />
                    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke={id === "react-native" ? "#3B82F6" : "#06B6D4"} strokeWidth="1.6" />
                    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" stroke={id === "react-native" ? "#3B82F6" : "#06B6D4"} strokeWidth="1.6" />
                    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" stroke={id === "react-native" ? "#3B82F6" : "#06B6D4"} strokeWidth="1.6" />
                </svg>
            );
        case "dart":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M13.5 3 5 11.5l3 3L19.5 3h-6Z" fill="#02569B" fillOpacity="0.22" stroke="#02569B" strokeWidth="1.7" strokeLinejoin="round" />
                    <path d="M13.5 11.5 9.2 15.8 13.5 20h6l-4.2-4.2 4.2-4.3h-6Z" fill="#45D1FD" fillOpacity="0.25" stroke="#0284C7" strokeWidth="1.7" strokeLinejoin="round" />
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
        case "flask-jinja":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M9 3h6M10 3v5.2L5.3 17a2.2 2.2 0 0 0 1.9 3.3h9.6a2.2 2.2 0 0 0 1.9-3.3L14 8.2V3" stroke="#0EA5E9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M7.5 15h9" stroke="#0EA5E9" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
            );
        case "django":
        case "django-jinja":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="2.5" y="3.5" width="19" height="17" rx="4" fill="#10B981" fillOpacity="0.16" stroke="#10B981" strokeWidth="1.8" />
                    <text x="12" y="15.5" textAnchor="middle" fontSize="10" fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#10B981">dj</text>
                </svg>
            );
        case "python":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 3c-3.2 0-3 1.4-3 1.4V7h6v1H7.2S4 7.7 4 11.5s2.6 3.5 2.6 3.5H8v-2.2s-.1-2.5 2.5-2.5h4.2s2.3 0 2.3-2.2V5.2S17.3 3 12 3Z" fill="#3776AB" fillOpacity="0.24" stroke="#3776AB" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M12 21c3.2 0 3-1.4 3-1.4V17H9v-1h7.8s3.2.3 3.2-3.5-2.6-3.5-2.6-3.5H16v2.2s.1 2.5-2.5 2.5H9.3S7 13.7 7 15.9v2.9S6.7 21 12 21Z" fill="#FFD43B" fillOpacity="0.28" stroke="#D97706" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
            );
        case "php":
        case "php-form":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <ellipse cx="12" cy="12" rx="10" ry="6.8" fill="#777BB4" fillOpacity="0.2" stroke="#777BB4" strokeWidth="1.8" />
                    <text x="12" y="14.7" textAnchor="middle" fontSize="7.6" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#777BB4">PHP</text>
                </svg>
            );
        case "wordpress":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="9.5" fill="#21759B" fillOpacity="0.18" stroke="#21759B" strokeWidth="1.8" />
                    <path d="M6.6 8.5 9.6 16.5l2.4-6.2 2.4 6.2 3-8" stroke="#21759B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case "java":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M6 11h10v4a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4v-4Z" fill="#EA580C" fillOpacity="0.18" stroke="#EA580C" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M16 12h1.5a2 2 0 0 1 0 4H16M9 7.5c0-1 .8-1.5.8-2.5M12.5 7.5c0-1 .8-1.5.8-2.5" stroke="#EA580C" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
            );
        case "csharp":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" fill="#7C3AED" fillOpacity="0.18" stroke="#7C3AED" strokeWidth="1.8" strokeLinejoin="round" />
                    <text x="12" y="15.2" textAnchor="middle" fontSize="8.8" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#7C3AED">C#</text>
                </svg>
            );
        case "go":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="2.5" y="5" width="19" height="14" rx="7" fill="#00ADD8" fillOpacity="0.18" stroke="#00ADD8" strokeWidth="1.8" />
                    <text x="12" y="15" textAnchor="middle" fontSize="8.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#00ADD8">GO</text>
                </svg>
            );
        case "ruby":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M6.5 4h11l3.5 5-9 11L3 9l3.5-5Z" fill="#CC342D" fillOpacity="0.18" stroke="#CC342D" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M3 9h18M8.5 9l3.5 11 3.5-11" stroke="#CC342D" strokeWidth="1.4" strokeLinejoin="round" />
                </svg>
            );
        case "rust":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.5" fill="#CE422B" fillOpacity="0.16" stroke="#CE422B" strokeWidth="1.8" strokeDasharray="3 2" />
                    <text x="12" y="15.5" textAnchor="middle" fontSize="10" fontWeight="900" fontFamily="Georgia, serif" fill="#CE422B">R</text>
                </svg>
            );
        case "kotlin":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M4 4h16l-8 8 8 8H4V4Z" fill="#7F52FF" fillOpacity="0.2" stroke="#7F52FF" strokeWidth="1.8" strokeLinejoin="round" />
                    <path d="M4 12 12 4h8" stroke="#F97316" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
            );
        case "elixir":
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 2.8C9 7.8 5.8 11.4 5.8 15a6.2 6.2 0 0 0 12.4 0c0-3.6-3.2-7.2-6.2-12.2Z" fill="#6E4A7E" fillOpacity="0.22" stroke="#8B5CF6" strokeWidth="1.8" strokeLinejoin="round" />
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
