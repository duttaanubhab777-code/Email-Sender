import { useState } from "react";
import useAsync from "../../hooks/useAsync";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import Icon from "../../components/Icons";
import AlertPopup from "../../components/AlertPopup";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { Badge, Callout, Empty, ErrorState, Skeleton } from "../../components/ui/Bits";
import { getBroadcasts, getPushConfig, sendBroadcast } from "../../services/api";
import { EMAIL_RE, fmtDateTime, fmtNum, timeAgo } from "../../lib/format";
import "../../styles/Notify.css";

const AUDIENCES = [
    { id: "users", label: "All users", sub: "Every active user (not admins)", icon: "users", tone: "blue" },
    { id: "everyone", label: "Everyone", sub: "All users and all admins", icon: "globe", tone: "cyan" },
    { id: "admins", label: "Admins only", sub: "Admins and Super Admin", icon: "shield", tone: "violet" },
    { id: "user", label: "One person", sub: "Target a single email", icon: "user", tone: "orange" }
];
const labelOf = id => AUDIENCES.find(a => a.id === id)?.label || id;

const TITLE_MAX = 80;
const MSG_MAX = 500;

// POST /admin/broadcast · GET /admin/broadcast
export default function Broadcast() {
    const { user } = useAuth();
    const toast = useToast();
    const [audience, setAudience] = useState("users");
    const [targetEmail, setTargetEmail] = useState("");
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [confirm, setConfirm] = useState(false);
    const [preview, setPreview] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const history = useAsync(signal => getBroadcasts(signal), []);
    const push = useAsync(() => getPushConfig().catch(() => null), []);

    const emailOk = audience !== "user" || EMAIL_RE.test(targetEmail.trim());
    const ready = title.trim().length >= 3 && message.trim().length >= 3 && emailOk;
    const current = AUDIENCES.find(a => a.id === audience);

    async function send() {
        setBusy(true);
        setError("");
        try {
            const res = await sendBroadcast({
                audience,
                targetEmail: audience === "user" ? targetEmail.trim() : undefined,
                title: title.trim(),
                message: message.trim()
            });
            setConfirm(false);
            toast.success(
                `Notice sent to ${fmtNum(res.recipientCount)} ${res.recipientCount === 1 ? "person" : "people"}.`
            );
            setTitle("");
            setMessage("");
            setTargetEmail("");
            history.reload();
        } catch (e) {
            setConfirm(false);
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    const items = history.data?.items ?? [];

    return (
        <div className="adm-page">
            <header className="adm-subhead">
                <div>
                    <span className="adm-eyebrow">
                        <Icon name="megaphone" size={13} /> Platform Messaging
                    </span>
                    <h1>Broadcast</h1>
                    <p>
                        Deliver high-priority notices to phone notifications, the alert bell, and an
                        in-app confirmation pop-up.
                    </p>
                </div>
            </header>

            {push.data && !push.data.enabled && (
                <Callout tone="warn" icon="alert">
                    <p>
                        Phone push isn't set up on the server yet (VAPID keys are missing). The bell
                        and the pop-up still work, but nothing reaches the phone's notification bar
                        until the keys are added.
                    </p>
                </Callout>
            )}

            <section className="adm-panel">
                <header className="adm-panel-head">
                    <div className="adm-panel-title">
                        <span className="adm-panel-ic orange">
                            <Icon name="megaphone" size={16} />
                        </span>
                        <div>
                            <h2>Compose notice</h2>
                            <p>Recipients must wait 5 seconds before pressing OK so important notices aren't missed.</p>
                        </div>
                    </div>
                </header>

                <form
                    className="form"
                    onSubmit={e => {
                        e.preventDefault();
                        if (ready) setConfirm(true);
                    }}
                >
                    {error && (
                        <Callout tone="danger" icon="alert">
                            {error}
                        </Callout>
                    )}

                    <div className="field">
                        <label className="label">Target audience</label>
                        <div className="adm-choice-grid" role="radiogroup" aria-label="Target audience">
                            {AUDIENCES.map(a => (
                                <button
                                    key={a.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={audience === a.id}
                                    className={`adm-choice-card ${audience === a.id ? "active" : ""}`}
                                    onClick={() => setAudience(a.id)}
                                >
                                    <span className={`adm-kpi-ic tone-${a.tone}`}>
                                        <Icon name={a.icon} size={17} />
                                    </span>
                                    <div className="adm-choice-txt">
                                        <b>{a.label}</b>
                                        <small>{a.sub}</small>
                                    </div>
                                    <span className="adm-choice-check">
                                        {audience === a.id && <Icon name="check" size={13} strokeWidth={3} />}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {audience === "user" && (
                        <div className="field">
                            <label className="label" htmlFor="bc-email">
                                Recipient email
                            </label>
                            <input
                                id="bc-email"
                                type="email"
                                className={`input ${targetEmail && !emailOk ? "is-error" : ""}`}
                                value={targetEmail}
                                onChange={e => setTargetEmail(e.target.value)}
                                autoComplete="off"
                                placeholder="name@example.com"
                            />
                        </div>
                    )}

                    <div className="field">
                        <label className="label" htmlFor="bc-title">
                            Title
                            <small className={`bc-counter ${title.length >= TITLE_MAX ? "max" : ""}`}>
                                {title.length}/{TITLE_MAX}
                            </small>
                        </label>
                        <input
                            id="bc-title"
                            className="input"
                            value={title}
                            maxLength={TITLE_MAX}
                            onChange={e => setTitle(e.target.value)}
                            autoComplete="off"
                            placeholder="e.g. Scheduled maintenance tonight"
                        />
                    </div>

                    <div className="field">
                        <label className="label" htmlFor="bc-msg">
                            Message
                            <small className={`bc-counter ${message.length >= MSG_MAX ? "max" : ""}`}>
                                {message.length}/{MSG_MAX}
                            </small>
                        </label>
                        <textarea
                            id="bc-msg"
                            className="textarea"
                            value={message}
                            maxLength={MSG_MAX}
                            onChange={e => setMessage(e.target.value)}
                            placeholder="What happened, and what do people need to do?"
                        />
                    </div>

                    <div className="bc-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={title.trim().length < 1 || message.trim().length < 1}
                            onClick={() => setPreview(true)}
                        >
                            <Icon name="eye" size={15} /> Preview pop-up
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={!ready || busy}>
                            <Icon name="megaphone" size={15} /> Send notice
                        </button>
                    </div>
                </form>
            </section>

            <section className="adm-panel">
                <header className="adm-panel-head">
                    <div className="adm-panel-title">
                        <span className="adm-panel-ic blue">
                            <Icon name="clock" size={16} />
                        </span>
                        <div>
                            <h2>Sent notices</h2>
                            <p>Delivery reach and live acknowledgment rate for each broadcast.</p>
                        </div>
                    </div>
                    <button
                        className="btn btn-secondary btn-sm"
                        onClick={history.reload}
                        disabled={history.loading}
                    >
                        <Icon
                            name="refresh"
                            size={14}
                            className={history.loading ? "adm-spin-ic" : ""}
                        />{" "}
                        Refresh
                    </button>
                </header>

                {history.loading && !history.data ? (
                    <div className="col" style={{ gap: 10 }}>
                        {[0, 1, 2].map(i => (
                            <Skeleton key={i} h={72} />
                        ))}
                    </div>
                ) : history.error && !history.data ? (
                    <ErrorState message={history.error} onRetry={history.reload} />
                ) : items.length === 0 ? (
                    <Empty
                        icon="megaphone"
                        title="No notices yet"
                        text="Notices you send will be listed here."
                    />
                ) : (
                    <div className="adm-bc-list">
                        {items.map(a => {
                            const ackPct =
                                a.recipientCount > 0
                                    ? Math.round((a.acknowledged / a.recipientCount) * 100)
                                    : 0;
                            return (
                                <article key={a._id} className="adm-bc-card">
                                    <div className="row between" style={{ alignItems: "flex-start" }}>
                                        <h3>{a.title}</h3>
                                        <Badge tone="blue">{labelOf(a.audience)}</Badge>
                                    </div>
                                    <p>{a.message}</p>
                                    <div className="adm-bc-prog">
                                        <div className="adm-bc-prog-top">
                                            <span>Acknowledged</span>
                                            <b>
                                                {fmtNum(a.acknowledged)}/{fmtNum(a.recipientCount)} ({ackPct}%)
                                            </b>
                                        </div>
                                        <div className="adm-rank-track">
                                            <span className="adm-rank-bar" style={{ width: `${ackPct}%` }} />
                                        </div>
                                    </div>
                                    <div className="bc-meta">
                                        <span>
                                            By <b>{a.senderName || "Admin"}</b>
                                        </span>
                                        <span title={fmtDateTime(a.createdAt)}>
                                            {timeAgo(a.createdAt)}
                                        </span>
                                        {a.targetEmail && <span>{a.targetEmail}</span>}
                                        <span>
                                            Delivered <b>{fmtNum(a.recipientCount)}</b>
                                        </span>
                                        <span>
                                            Phone push <b>{fmtNum(a.pushSent)}</b>
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            <ConfirmModal
                open={confirm}
                title="Send this notice?"
                confirmLabel="Send now"
                busy={busy}
                onConfirm={send}
                onCancel={() => setConfirm(false)}
                text={`This goes out right away to: ${
                    audience === "user" ? targetEmail.trim() || "one person" : current?.label
                }. Their phone gets a notification and a pop-up opens in the app that they must acknowledge. It can't be unsent.`}
            />

            {preview && (
                <AlertPopup
                    preview
                    alert={{
                        title: title.trim(),
                        body: message.trim(),
                        senderName: user?.fullName,
                        createdAt: new Date().toISOString()
                    }}
                    onAck={async () => setPreview(false)}
                />
            )}
        </div>
    );
}
