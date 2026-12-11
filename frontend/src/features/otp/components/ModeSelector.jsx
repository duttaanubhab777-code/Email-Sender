import { useState } from "react";
import Icon from "../../../components/Icons";
import { OTP_MODES } from "../../../lib/hostProfiles";
import OtpSheetModal from "./OtpSheetModal";

// Step 1 (compact mode-picker card) + Step 2 (connection-type badge and Switch popup).
export default function ModeSelector({
    mode,
    onChangeMode,
    hostedTransport,
    onRequestTransportChange,
    externalOpen,
    onExternalOpenHandled
}) {
    const [modeSheetOpen, setModeSheetOpen] = useState(false);
    const [infoOpen, setInfoOpen] = useState(false);
    const [switchOpen, setSwitchOpen] = useState(false);

    const isModeSheetOpen = modeSheetOpen || externalOpen;
    const current = OTP_MODES.find(m => m.id === mode) || OTP_MODES[0];
    const isZeroProxy = hostedTransport === "zero_proxy";
    const nextTransport = isZeroProxy ? "standard" : "zero_proxy";

    function closeModeSheet() {
        setModeSheetOpen(false);
        onExternalOpenHandled?.();
    }

    function confirmSwitchTransport() {
        setSwitchOpen(false);
        onRequestTransportChange?.(nextTransport);
    }

    return (
        <div className="otp-selector-block">
            {/* Step 1: What do you want? */}
            <div className="otp-step-head">
                <span className="otp-step-label">What do you want?</span>
                <button
                    type="button"
                    className="otp-help-btn"
                    onClick={() => setInfoOpen(true)}
                    aria-label="Compare the 3 OTP modes"
                    title="Compare the 3 OTP modes"
                >
                    ?
                </button>
            </div>

            <div className={`otp-mode-summary t-${current.tone}`}>
                <span className="otp-mode-summary-ic">
                    <Icon name={current.icon} size={18} />
                </span>
                <div className="otp-mode-summary-txt">
                    <b>{current.label}</b>
                    <small>{current.shortDesc}</small>
                    <div className="otp-chip-row">
                        {current.chips.map(c => (
                            <span
                                key={c.text}
                                className={`otp-mini-chip ${c.kind === "con" ? "is-con" : "is-pro"}`}
                            >
                                {c.text}
                            </span>
                        ))}
                    </div>
                </div>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm otp-tap-target"
                    onClick={() => setModeSheetOpen(true)}
                >
                    Change
                </button>
            </div>

            {/* Step 2: Connection Type is detected automatically from the host; show a read-only badge and Switch action. */}
            <div className="otp-transport-summary">
                <div className="otp-transport-info">
                    <span
                        className={`otp-transport-badge ${isZeroProxy ? "is-zp" : "is-std"}`}
                    >
                        <Icon
                            name={isZeroProxy ? "shieldCheck" : "terminal"}
                            size={13}
                        />
                        {isZeroProxy
                            ? "Zero-Proxy · works on all hosts"
                            : "Standard Server API"}
                    </span>
                </div>
                <button
                    type="button"
                    className="btn btn-ghost btn-sm otp-tap-target"
                    onClick={() => setSwitchOpen(true)}
                >
                    Switch
                </button>
            </div>

            {/* Mode selection bottom sheet */}
            <OtpSheetModal
                open={isModeSheetOpen}
                onClose={closeModeSheet}
                title="What do you want?"
                subtitle="Pick how Email Sender fits into your app"
                icon="layers"
                tone="brand"
            >
                <div className="otp-mode-sheet-list" role="listbox" aria-label="OTP Mode">
                    {OTP_MODES.map(m => {
                        const active = m.id === mode;
                        return (
                            <button
                                key={m.id}
                                type="button"
                                role="option"
                                aria-selected={active}
                                className={`pop-opt t-${m.tone} ${active ? "on" : ""}`}
                                onClick={() => {
                                    onChangeMode?.(m.id);
                                    closeModeSheet();
                                }}
                            >
                                <span className="pop-opt-ic">
                                    <Icon name={m.icon} size={18} />
                                </span>
                                <span className="pop-opt-text">
                                    <b>{m.label}</b>
                                    <small>{m.shortDesc}</small>
                                    <span className="otp-chip-row">
                                        {m.chips.map(c => (
                                            <span
                                                key={c.text}
                                                className={`otp-mini-chip ${c.kind === "con" ? "is-con" : "is-pro"}`}
                                            >
                                                {c.text}
                                            </span>
                                        ))}
                                    </span>
                                </span>
                                <span className="pop-tick" aria-hidden="true">
                                    {active && <Icon name="check" size={15} strokeWidth={3} />}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </OtpSheetModal>

            {/* "?" mode comparison popup */}
            <OtpSheetModal
                open={infoOpen}
                onClose={() => setInfoOpen(false)}
                title="Compare the 3 OTP modes"
                subtitle="All 3 modes support both Zero-Proxy and Standard Server API"
                icon="info"
                tone="brand"
                wide
                footer={
                    <div className="otp-sheet-actions">
                        <button
                            type="button"
                            className="btn btn-primary otp-tap-target"
                            onClick={() => setInfoOpen(false)}
                        >
                            Got it
                        </button>
                    </div>
                }
            >
                <div className="otp-compare-wrap">
                    <table className="otp-compare-table">
                        <thead>
                            <tr>
                                <th>Mode</th>
                                <th>UI effort</th>
                                <th>Who generates OTP</th>
                                <th>Best for</th>
                            </tr>
                        </thead>
                        <tbody>
                            {OTP_MODES.map(m => (
                                <tr key={m.id} className={m.id === mode ? "is-current" : ""}>
                                    <td>
                                        <b>{m.label}</b>
                                    </td>
                                    <td>{m.uiEffort}</td>
                                    <td>{m.otpGen}</td>
                                    <td>{m.bestFor}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </OtpSheetModal>

            {/* Connection type change confirmation popup */}
            <OtpSheetModal
                open={switchOpen}
                onClose={() => setSwitchOpen(false)}
                title={
                    isZeroProxy
                        ? "Switch to Standard Server API?"
                        : "Switch to Zero-Proxy?"
                }
                icon={isZeroProxy ? "terminal" : "shieldCheck"}
                tone={isZeroProxy ? "brand" : "green"}
                footer={
                    <div className="otp-sheet-actions">
                        <button
                            type="button"
                            className="btn btn-primary otp-tap-target"
                            onClick={confirmSwitchTransport}
                        >
                            {isZeroProxy
                                ? "Switch to Standard API"
                                : "Switch to Zero-Proxy"}
                        </button>
                        <button
                            type="button"
                            className="btn btn-ghost otp-tap-target"
                            onClick={() => setSwitchOpen(false)}
                        >
                            Cancel
                        </button>
                    </div>
                }
            >
                <p className="otp-sheet-copy">
                    <b>Zero-Proxy</b> uses signed browser requests/redirects so your server
                    makes zero outbound calls — works on PythonAnywhere Free, InfinityFree &amp;
                    all hosts.
                </p>
                <p className="otp-sheet-copy">
                    <b>Standard Server API</b> sends direct HTTPS POST calls from your backend
                    — cleaner for Render, Railway, Vercel, Netlify, or VPS.
                </p>
            </OtpSheetModal>
        </div>
    );
}
