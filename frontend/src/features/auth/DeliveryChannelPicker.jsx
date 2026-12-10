import { useEffect, useState } from "react";
import { checkSyncAvailability } from "../../services/api";
import { EMAIL_RE } from "../../lib/format";

const SYNC_LOGO_DATA = "data:image/png;base64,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";

function SyncLogoSvg() {
    return (
        <svg className="es-ch-logo" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <defs>
                <clipPath id="esSyncLogoClip">
                    <rect width="32" height="32" rx="8" />
                </clipPath>
            </defs>
            <image
                href={SYNC_LOGO_DATA}
                width="32"
                height="32"
                clipPath="url(#esSyncLogoClip)"
                preserveAspectRatio="xMidYMid slice"
            />
        </svg>
    );
}

function GmailLogoSvg() {
    return (
        <svg className="es-ch-logo" viewBox="0 0 48 48" width="30" height="30" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill="#ffffff" />
            <path
                fill="#4285F4"
                d="M10.5 36h4.5V23.2l-6.5-4.9V34c0 1.1.9 2 2 2z"
            />
            <path
                fill="#34A853"
                d="M33 36h4.5c1.1 0 2-.9 2-2V18.3L33 23.2V36z"
            />
            <path
                fill="#FBBC04"
                d="M33 14.2v9l6.5-4.9v-2.6c0-2.5-2.8-3.9-4.8-2.4L33 14.2z"
            />
            <path
                fill="#EA4335"
                d="M15 23.2v-9l9 6.75 9-6.75v9l-9 6.75-9-6.75z"
            />
            <path
                fill="#C5221F"
                d="M8.5 15.7v2.6l6.5 4.9v-9l-1.7-1.3c-2-1.5-4.8-.1-4.8 2.8z"
            />
        </svg>
    );
}

// Automatically checks whether a Sync account exists as soon as an email address is entered.
// If one exists, show two option cards with Sync and Gmail logos; otherwise, continue with Gmail directly.
export default function DeliveryChannelPicker({ email, value, onChange, onStatusChange }) {
    const [status, setStatus] = useState("idle"); // idle | checking | available | none

    const updateStatus = next => {
        setStatus(next);
        onStatusChange?.(next);
    };

    useEffect(() => {
        const clean = String(email || "").trim().toLowerCase();
        if (!EMAIL_RE.test(clean)) {
            updateStatus("idle");
            onChange("email");
            return undefined;
        }

        const ctrl = new AbortController();
        updateStatus("checking");
        const timer = setTimeout(() => {
            checkSyncAvailability(clean, ctrl.signal)
                .then(data => {
                    if (data?.available) {
                        updateStatus("available");
                        onChange("sync");
                    } else {
                        updateStatus("none");
                        onChange("email");
                    }
                })
                .catch(err => {
                    if (err?.name !== "AbortError") {
                        updateStatus("none");
                        onChange("email");
                    }
                });
        }, 450);

        return () => {
            clearTimeout(timer);
            ctrl.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [email]);

    if (status === "checking") {
        return (
            <div className="es-sync-checking" aria-live="polite">
                <span className="es-sync-dot" />
                <span>Checking Sync account…</span>
            </div>
        );
    }

    if (status !== "available") return null;

    return (
        <div className="es-channel-box" role="radiogroup" aria-label="Choose OTP delivery app">
            <div className="es-channel-head">
                <span className="es-channel-badge">Sync account found</span>
                <span className="es-channel-sub">Choose where to receive your 6-digit code</span>
            </div>
            <div className="es-channel-grid">
                <button
                    type="button"
                    role="radio"
                    aria-checked={value === "sync"}
                    className={`es-channel-opt is-sync${value === "sync" ? " is-active" : ""}`}
                    onClick={() => onChange("sync")}
                >
                    <SyncLogoSvg />
                    <div className="es-channel-copy">
                        <div className="es-channel-title">
                            <strong>Sync</strong>
                            <span className="es-ch-pill">Instant</span>
                        </div>
                        <small>DM in Sync app</small>
                    </div>
                    <span className="es-ch-radio" aria-hidden="true" />
                </button>

                <button
                    type="button"
                    role="radio"
                    aria-checked={value === "email"}
                    className={`es-channel-opt is-gmail${value === "email" ? " is-active" : ""}`}
                    onClick={() => onChange("email")}
                >
                    <GmailLogoSvg />
                    <div className="es-channel-copy">
                        <div className="es-channel-title">
                            <strong>Gmail</strong>
                        </div>
                        <small>Email inbox</small>
                    </div>
                    <span className="es-ch-radio" aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}
