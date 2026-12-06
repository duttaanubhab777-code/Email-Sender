import React from "react";
import logoMark from "../assets/logo-mark.png";

/**
 * Email Sender-এর ছোট অফিশিয়াল লোগো ব্যাজ (logo-mark.png)।
 * ১৪px থেকে ৩২px যেকোনো সাইজে গোল কোণসহ পরিষ্কার দেখায়।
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
            <img
                src={logoMark}
                alt=""
                width={size}
                height={size}
                draggable={false}
                style={{
                    display: "inline-block",
                    flexShrink: 0,
                    borderRadius: Math.max(3, Math.round(size * 0.28)),
                    objectFit: "cover"
                }}
            />
            {showLabel && (
                <span style={{ fontSize: "12px", fontWeight: 600, color: "#1a8f4e" }}>
                    {label}
                </span>
            )}
        </span>
    );
}
