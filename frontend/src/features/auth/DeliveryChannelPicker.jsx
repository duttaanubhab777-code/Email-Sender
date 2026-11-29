import { useEffect, useState } from "react";
import { checkSyncAvailability } from "../../services/api";
import { EMAIL_RE } from "../../lib/format";

function SyncLogoSvg() {
    return (
        <svg className="es-ch-logo" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
            <defs>
                <linearGradient id="esSyncGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#00ed64" />
                    <stop offset="100%" stopColor="#00b4d8" />
                </linearGradient>
            </defs>
            <rect width="32" height="32" rx="9" fill="url(#esSyncGrad)" />
            <path
                d="M10.5 12.2c0-1.5 1.3-2.7 3-2.7h5c1.7 0 3 1.2 3 2.7 0 1.4-1 2.4-2.5 2.6l-6 .9c-1.5.2-2.5 1.2-2.5 2.6 0 1.5 1.3 2.7 3 2.7h5c1.7 0 3-1.2 3-2.7"
                fill="none"
                stroke="#062819"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
        </svg>
    );
}

function GmailLogoSvg() {
    return (
        <svg className="es-ch-logo" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="#ffffff" />
            <path d="M7 11.5v11.2c0 .7.6 1.3 1.3 1.3H11V15.3L7 11.5z" fill="#4285F4" />
            <path d="M25 11.5v11.2c0 .7-.6 1.3-1.3 1.3H21V15.3l4-3.8z" fill="#34A853" />
            <path d="M21 15.3V9.6l3.3-2.4c.9-.7 2.2 0 2.2 1.1v3.2L21 15.3z" fill="#FBBC04" />
            <path d="M11 15.3V9.6l5 3.7 5-3.7v5.7l-5 3.8-5-3.8z" fill="#EA4335" />
            <path d="M5.5 8.3c0-1.1 1.3-1.8 2.2-1.1L11 9.6v5.7l-5.5-4.1V8.3z" fill="#C5221F" />
        </svg>
    );
}

// ইমেইল লিখলেই অটো-চেক করে Sync-এ অ্যাকাউন্ট আছে কিনা।
// থাকলে Sync ও Gmail লোগোসহ দুটো অপশন দেখায়; না থাকলে সরাসরি Gmail-এ চলে।
export default function DeliveryChannelPicker({ email, value, onChange }) {
    const [status, setStatus] = useState("idle"); // idle | checking | available | none

    useEffect(() => {
        const clean = String(email || "").trim().toLowerCase();
        if (!EMAIL_RE.test(clean)) {
            setStatus("idle");
            onChange("email");
            return undefined;
        }

        const ctrl = new AbortController();
        setStatus("checking");
        const timer = setTimeout(() => {
            checkSyncAvailability(clean, ctrl.signal)
                .then(data => {
                    if (data?.available) {
                        setStatus("available");
                        onChange("sync");
                    } else {
                        setStatus("none");
                        onChange("email");
                    }
                })
                .catch(err => {
                    if (err?.name !== "AbortError") {
                        setStatus("none");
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
                <span>Checking if this Gmail has a Sync account…</span>
            </div>
        );
    }

    if (status !== "available") return null;

    return (
        <div className="es-channel-box" role="radiogroup" aria-label="Choose OTP delivery app">
            <div className="es-channel-head">
                <strong>Sync account found!</strong>
                <span>Choose where you want to receive your 6-digit code</span>
            </div>
            <div className="es-channel-grid">
                <button
                    type="button"
                    role="radio"
                    aria-checked={value === "sync"}
                    className={`es-channel-opt is-sync${value === "sync" ? " is-active" : ""}`}
                    onClick={() => onChange("sync")}
                >
                    <div className="es-channel-row">
                        <SyncLogoSvg />
                        <div className="es-channel-copy">
                            <span className="es-channel-title">
                                <strong>Sync</strong>
                                <em>Instant</em>
                            </span>
                            <small>Instant DM inside Sync app</small>
                        </div>
                    </div>
                </button>

                <button
                    type="button"
                    role="radio"
                    aria-checked={value === "email"}
                    className={`es-channel-opt is-gmail${value === "email" ? " is-active" : ""}`}
                    onClick={() => onChange("email")}
                >
                    <div className="es-channel-row">
                        <GmailLogoSvg />
                        <div className="es-channel-copy">
                            <span className="es-channel-title">
                                <strong>Gmail</strong>
                            </span>
                            <small>Send to your Gmail inbox</small>
                        </div>
                    </div>
                </button>
            </div>
        </div>
    );
}
