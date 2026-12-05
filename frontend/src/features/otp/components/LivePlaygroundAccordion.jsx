import EmailSenderBadge from "../../../components/EmailSenderBadge.jsx";
import { useState } from "react";
import Icon from "../../../components/Icons";
import PopSelect from "../../../components/ui/PopSelect";
import { Callout } from "../../../components/ui/Bits";
import { OTP_CHANNEL_OPTIONS } from "../../../lib/popOptions";

// Live Test Playground — ডিফল্টভাবে collapsed অ্যাকর্ডিয়ন, সব send/verify/resend ফিচার অক্ষুণ্ণ
export default function LivePlaygroundAccordion({
    mode,
    flows,
    testEmail,
    onChangeTestEmail,
    testPurpose,
    onChangeTestPurpose,
    testChannel,
    onChangeTestChannel,
    customOtp,
    onChangeCustomOtp,
    verifyCode,
    onChangeVerifyCode,
    sending,
    verifying,
    resendLeft,
    lastSendRes,
    verifyRes,
    onSend,
    onVerify
}) {
    const [open, setOpen] = useState(false);

    return (
        <section className={`adm-panel otp-accordion ${open ? "is-open" : ""}`}>
            <button
                type="button"
                className="otp-acc-head"
                aria-expanded={open}
                aria-controls="otp-playground-acc-body"
                onClick={() => setOpen(o => !o)}
            >
                <div className="adm-panel-title">
                    <span className="adm-panel-ic green">
                        <Icon name="terminal" size={16} />
                    </span>
                    <div>
                        <h2>Live Test Playground</h2>
                        <p>Send &amp; verify a real test OTP in your inbox or Sync DM</p>
                    </div>
                </div>
                <Icon name="chevronDown" size={18} className="otp-acc-chev" />
            </button>

            {open && (
                <div id="otp-playground-acc-body" className="otp-acc-body">
                    <form className="form" onSubmit={onSend}>
                        <div className="two">
                            <div className="field">
                                <label className="label" htmlFor="pg-email">
                                    Recipient Email
                                </label>
                                <input
                                    id="pg-email"
                                    type="email"
                                    className="input"
                                    value={testEmail}
                                    onChange={e => onChangeTestEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="field">
                                <label className="label" htmlFor="pg-purpose">
                                    Flow / Purpose
                                </label>
                                <PopSelect
                                    id="pg-purpose"
                                    value={testPurpose}
                                    onChange={onChangeTestPurpose}
                                    title="Flow / purpose"
                                    subtitle="Which kind of OTP email to test"
                                    feedback={o => `Testing: ${o.label}`}
                                    options={[
                                        { value: "register", label: "Register / Sign-up", desc: "New account verification", icon: "userPlus", tone: "green", disabled: !flows.register, note: "Turned off — enable it in Brand & API Key" },
                                        { value: "forgot_password", label: "Forgot Password", desc: "Verify before a password reset", icon: "key", tone: "orange", disabled: !flows.forgot_password, note: "Turned off — enable it in Brand & API Key" },
                                        { value: "login", label: "Login / 2FA", desc: "Optional second step at sign-in", icon: "lock", tone: "brand", disabled: !flows.login, note: "Turned off — optional, enable it in Brand & API Key" },
                                        { value: "verify", label: "Security Verify", desc: "Confirm sensitive actions", icon: "shieldCheck", tone: "danger", disabled: !flows.verify, note: "Turned off — enable it in Brand & API Key" }
                                    ]}
                                />
                            </div>
                        </div>

                        <div className="field">
                            <label className="label" htmlFor="pg-ch">
                                Delivery Channel
                            </label>
                            <PopSelect
                                id="pg-ch"
                                value={testChannel}
                                onChange={onChangeTestChannel}
                                options={OTP_CHANNEL_OPTIONS}
                                title="Delivery channel"
                                subtitle="Where the test code should be sent"
                                feedback={o => `Channel: ${o.label}`}
                            />
                        </div>

                        {mode === "send_only" && (
                            <div className="field">
                                <label className="label" htmlFor="pg-custom">
                                    Custom OTP (Send-Only Mode)
                                </label>
                                <input
                                    id="pg-custom"
                                    className="input mono"
                                    value={customOtp}
                                    onChange={e => onChangeCustomOtp(e.target.value)}
                                    placeholder="482910"
                                    maxLength={12}
                                />
                            </div>
                        )}

                        <div className="row" style={{ justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
                            {lastSendRes && (
                                <button
                                    type="button"
                                    className="btn btn-secondary otp-tap-target"
                                    disabled={sending || resendLeft > 0}
                                    onClick={onSend}
                                >
                                    <Icon name="refresh" size={14} />{" "}
                                    {resendLeft > 0 ? `Resend in ${resendLeft}s` : "Resend OTP"}
                                </button>
                            )}
                            <button
                                type="submit"
                                className="btn btn-primary otp-tap-target"
                                disabled={sending || (mode === "managed" && resendLeft > 0)}
                            >
                                {sending ? (
                                    <span className="spin" />
                                ) : (
                                    <>
                                        <Icon name="send" size={15} /> Send Test OTP
                                    </>
                                )}
                            </button>
                        </div>
                    </form>

                    {lastSendRes && (
                        <div className="otp-pg-result">
                            <Callout tone="ok" icon="checkCircle">
                                <p>
                                    Delivered via <b>{lastSendRes.channel.toUpperCase()}</b>{lastSendRes.channel === "sync" && (<>{" "}<EmailSenderBadge size={15} /></>)} (mode:{" "}
                                    <b>{lastSendRes.mode}</b>) · Expires in{" "}
                                    {lastSendRes.expiresInMinutes} min.
                                </p>
                            </Callout>

                            {lastSendRes.mode === "managed" && (
                                <form className="otp-pg-verify" onSubmit={onVerify}>
                                    <input
                                        className="input mono"
                                        value={verifyCode}
                                        onChange={e => onChangeVerifyCode(e.target.value)}
                                        placeholder="Enter received OTP to test /verify"
                                    />
                                    <button
                                        type="submit"
                                        className="btn btn-secondary otp-tap-target"
                                        disabled={verifying || !verifyCode.trim()}
                                    >
                                        {verifying ? <span className="spin" /> : "Verify OTP"}
                                    </button>
                                </form>
                            )}

                            {verifyRes?.verified && (
                                <Callout tone="ok" icon="shieldCheck">
                                    <p>
                                        <b>Verified!</b> <code>{`{ verified: true }`}</code> returned
                                        and OTP consumed.
                                    </p>
                                </Callout>
                            )}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
