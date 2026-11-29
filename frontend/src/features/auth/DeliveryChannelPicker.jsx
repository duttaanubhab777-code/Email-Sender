import { useEffect, useState } from "react";
import { checkSyncAvailability } from "../../services/api";
import { EMAIL_RE } from "../../lib/format";

// ইমেইল লিখলেই অটো-চেক করে Sync-এ অ্যাকাউন্ট আছে কিনা।
// থাকলে দুটো অপশন দেখায়: Sync DM (ইনস্ট্যান্ট) এবং Gmail। না থাকলে নরমাল Gmail চলে।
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
                <span>Checking if this email is on Sync…</span>
            </div>
        );
    }

    if (status !== "available") return null;

    return (
        <div className="es-channel-box" role="radiogroup" aria-label="Where to receive your code">
            <div className="es-channel-head">
                <strong>Sync account detected</strong>
                <span>Choose where to receive your 6-digit code</span>
            </div>
            <div className="es-channel-grid">
                <button
                    type="button"
                    role="radio"
                    aria-checked={value === "sync"}
                    className={`es-channel-opt is-sync${value === "sync" ? " is-active" : ""}`}
                    onClick={() => onChange("sync")}
                >
                    <span className="es-channel-title">
                        <strong>Sync DM</strong>
                        <em>Instant</em>
                    </span>
                    <small>Get code inside your Sync app</small>
                </button>
                <button
                    type="button"
                    role="radio"
                    aria-checked={value === "email"}
                    className={`es-channel-opt${value === "email" ? " is-active" : ""}`}
                    onClick={() => onChange("email")}
                >
                    <span className="es-channel-title">
                        <strong>Gmail</strong>
                    </span>
                    <small>Send to your email inbox</small>
                </button>
            </div>
        </div>
    );
}
