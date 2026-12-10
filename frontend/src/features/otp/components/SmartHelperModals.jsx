import { useState } from "react";
import { DISMISS_KEYS, writeStored } from "../../../lib/hostProfiles";
import { OTP_FLOW_OPTIONS } from "../../../lib/otpSnippets";
import OtpSheetModal from "./OtpSheetModal";

// ৩টি স্মার্ট হেল্পার পপআপ (সবগুলোতে "Don't show again" আছে)
export default function SmartHelperModals({
    appName,
    hostProfile,
    wrongTransportOpen,
    onCloseWrongTransport,
    onApplyTransport,
    flowWarnKey,
    onCloseFlowWarn,
    togglingFlow,
    onEnableFlow,
    envWarnOpen,
    onCloseEnvWarn
}) {
    const [dontShowTransport, setDontShowTransport] = useState(false);
    const [dontShowFlow, setDontShowFlow] = useState(false);
    const [dontShowEnv, setDontShowEnv] = useState(false);

    const flowWarnOpt = OTP_FLOW_OPTIONS.find(x => x.id === flowWarnKey);

    return (
        <>
            {/* 1) Warning when Standard API is selected for the host. */}
            <OtpSheetModal
                open={wrongTransportOpen}
                onClose={() => {
                    setDontShowTransport(false);
                    onCloseWrongTransport?.();
                }}
                title="Outbound calls are blocked on this host"
                icon="shieldAlert"
                tone="danger"
                footer={
                    <div className="otp-sheet-actions">
                        <button
                            type="button"
                            className="btn btn-primary otp-tap-target"
                            onClick={() => {
                                if (dontShowTransport) {
                                    writeStored(DISMISS_KEYS.wrongTransport, "1");
                                }
                                setDontShowTransport(false);
                                onApplyTransport?.("zero_proxy");
                                onCloseWrongTransport?.();
                            }}
                        >
                            Switch to Zero-Proxy
                        </button>
                        <button
                            type="button"
                            className="btn btn-ghost otp-tap-target"
                            onClick={() => {
                                if (dontShowTransport) {
                                    writeStored(DISMISS_KEYS.wrongTransport, "1");
                                }
                                setDontShowTransport(false);
                                onApplyTransport?.("standard");
                                onCloseWrongTransport?.();
                            }}
                        >
                            Keep Standard
                        </button>
                    </div>
                }
            >
                <p className="otp-sheet-copy">
                    <b>{hostProfile?.name || "This host"}</b> blocks outbound calls — Standard API
                    will fail with <code>403</code> / <code>ProxyError</code> /{" "}
                    <code>Could not resolve host</code>. Use Zero-Proxy?
                </p>
                <label className="otp-dont-show">
                    <input
                        type="checkbox"
                        checked={dontShowTransport}
                        onChange={e => setDontShowTransport(e.target.checked)}
                    />
                    <span>Don&apos;t show again</span>
                </label>
            </OtpSheetModal>

            {/* 2) Option to enable a flow that is currently disabled. */}
            <OtpSheetModal
                open={Boolean(flowWarnKey)}
                onClose={() => {
                    if (dontShowFlow) writeStored(DISMISS_KEYS.flowDisabled, "1");
                    setDontShowFlow(false);
                    onCloseFlowWarn?.();
                }}
                title={`${flowWarnOpt?.label || "This flow"} is currently OFF`}
                icon="alert"
                tone="orange"
                busy={togglingFlow}
                footer={
                    <div className="otp-sheet-actions">
                        <button
                            type="button"
                            className="btn btn-primary otp-tap-target"
                            disabled={togglingFlow}
                            onClick={async () => {
                                if (dontShowFlow) {
                                    writeStored(DISMISS_KEYS.flowDisabled, "1");
                                }
                                setDontShowFlow(false);
                                await onEnableFlow?.(flowWarnKey, flowWarnOpt?.apiPurpose);
                            }}
                        >
                            {togglingFlow ? <span className="spin" /> : "Enable this flow"}
                        </button>
                        <button
                            type="button"
                            className="btn btn-ghost otp-tap-target"
                            disabled={togglingFlow}
                            onClick={() => {
                                if (dontShowFlow) {
                                    writeStored(DISMISS_KEYS.flowDisabled, "1");
                                }
                                setDontShowFlow(false);
                                onCloseFlowWarn?.();
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                }
            >
                <p className="otp-sheet-copy">
                    Requests with <code>purpose: &quot;{flowWarnKey}&quot;</code> will return{" "}
                    <b>403</b> for <b>{appName}</b> until you turn this flow on.
                </p>
                <label className="otp-dont-show">
                    <input
                        type="checkbox"
                        checked={dontShowFlow}
                        onChange={e => setDontShowFlow(e.target.checked)}
                    />
                    <span>Don&apos;t show again</span>
                </label>
            </OtpSheetModal>

            {/* ৩) .env কপি করার পর নিরাপত্তা রিমাইন্ডার */}
            <OtpSheetModal
                open={envWarnOpen}
                onClose={() => {
                    if (dontShowEnv) writeStored(DISMISS_KEYS.envCopied, "1");
                    setDontShowEnv(false);
                    onCloseEnvWarn?.();
                }}
                title=".env line copied"
                icon="lock"
                tone="green"
                footer={
                    <div className="otp-sheet-actions">
                        <button
                            type="button"
                            className="btn btn-primary otp-tap-target"
                            onClick={() => {
                                if (dontShowEnv) writeStored(DISMISS_KEYS.envCopied, "1");
                                setDontShowEnv(false);
                                onCloseEnvWarn?.();
                            }}
                        >
                            Got it
                        </button>
                    </div>
                }
            >
                <p className="otp-sheet-copy">
                    Never commit this key. Keep <code>EMAIL_SENDER_OTP_KEY</code> strictly
                    server-side in your <code>.env</code> file.
                </p>
                <label className="otp-dont-show">
                    <input
                        type="checkbox"
                        checked={dontShowEnv}
                        onChange={e => setDontShowEnv(e.target.checked)}
                    />
                    <span>Don&apos;t show again</span>
                </label>
            </OtpSheetModal>
        </>
    );
}
