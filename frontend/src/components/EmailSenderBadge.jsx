import React from "react";

/**
 * Email Sender-এর অফিশিয়াল ইনলাইন SVG ব্যাজ (Sync-এর VerifiedBadge variant="email_sender"-এর সাথে হুবহু মিল)।
 * কোনো ইমেজ বা ইমোজি নয় — ১৪px থেকে ৩২px যেকোনো সাইজে ঝকঝকে দেখায়।
 */
export default function EmailSenderBadge({
    size = 16,
    showLabel = false,
    label = "Delivered via Email Sender",
    className = ""
}) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 align-middle ${className}`.trim()}
            title={label}
            aria-label={label}
        >
            <svg
                viewBox="0 0 24 24"
                width={size}
                height={size}
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                style={{
                    display: "inline-block",
                    flexShrink: 0,
                    filter: "drop-shadow(0 1px 4px rgba(99, 102, 241, 0.35))"
                }}
            >
                <path
                    fill="#6366f1"
                    d="M12 1.75l2.37 1.78 2.95-.28 1.24 2.7 2.7 1.24-.28 2.95L22.25 12l-1.78 2.37.28 2.95-2.7 1.24-1.24 2.7-2.95-.28L12 22.25l-2.37-1.78-2.95.28-1.24-2.7-2.7-1.24.28-2.95L1.75 12l1.78-2.37-.28-2.95 2.7-1.24 1.24-2.7 2.95.28L12 1.75z"
                />
                <g
                    stroke="#ffffff"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <rect x="6.8" y="8.2" width="10.4" height="7.6" rx="1.6" />
                    <path d="M7.4 9.1l4.6 3.5 4.6-3.5" />
                </g>
            </svg>
            {showLabel && (
                <span style={{ fontSize: "12px", fontWeight: 600, color: "#4f46e5" }}>
                    {label}
                </span>
            )}
        </span>
    );
}
