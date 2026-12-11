import { useMemo, useState } from "react";
import Icon from "../../../components/Icons";
import {
    HOST_PROFILES,
    HOST_REGISTRY_VERIFIED,
    HOST_REPORT_URL,
    HOST_STATUS_META
} from "../../../lib/hostProfiles";
import { HostTierIcon } from "./OtpBrandIcons";
import OtpSheetModal from "./OtpSheetModal";

// Opens on first visit or when clicking the host chip — 2 steps:
// (1) 3 big choices (Free / Cloud / VPS)  (2) Searchable list of free hosts
export default function HostPickerSheet({
    open,
    onClose,
    selectedHostId,
    onSelectHost,
    onOpenTestSheet
}) {
    const [step, setStep] = useState("tier"); // tier | list
    const [showAll, setShowAll] = useState(false);
    const [query, setQuery] = useState("");

    const filteredHosts = useMemo(() => {
        const q = query.trim().toLowerCase();
        const base =
            q || showAll
                ? HOST_PROFILES
                : HOST_PROFILES.filter(h => h.group === "free");
        if (!q) return base;
        return base.filter(h =>
            `${h.name} ${h.reason} ${h.group}`.toLowerCase().includes(q)
        );
    }, [query, showAll]);

    function handleClose() {
        setStep("tier");
        setShowAll(false);
        setQuery("");
        onClose?.();
    }

    function pickHost(profile) {
        onSelectHost?.(profile);
        handleClose();
    }

    const isList = step === "list";

    return (
        <OtpSheetModal
            open={open}
            onClose={handleClose}
            title={isList ? "Pick your hosting provider" : "Where will your backend run?"}
            subtitle={
                isList
                    ? "We'll automatically set the safest connection mode for your host"
                    : "We'll pick Zero-Proxy or Standard API so your code works on the first try"
            }
            icon={isList ? "server" : "globe"}
            tone="brand"
            footer={
                isList ? (
                    <div className="otp-host-foot">
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm otp-tap-target"
                            onClick={() => {
                                setStep("tier");
                                setQuery("");
                            }}
                        >
                            <Icon name="chevronLeft" size={14} /> Back
                        </button>
                        <div className="otp-host-meta">
                            <span>Last verified: {HOST_REGISTRY_VERIFIED}</span>
                            <a
                                href={HOST_REPORT_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Report a host
                            </a>
                        </div>
                    </div>
                ) : (
                    <div className="otp-host-foot">
                        <button
                            type="button"
                            className="otp-link-btn otp-tap-target"
                            onClick={() => {
                                handleClose();
                                onOpenTestSheet?.();
                            }}
                        >
                            <Icon name="radar" size={14} /> Not sure? Test my host
                        </button>
                        <button
                            type="button"
                            className="otp-link-btn otp-tap-target"
                            onClick={() => {
                                setShowAll(true);
                                setStep("list");
                            }}
                        >
                            Browse all hosts
                        </button>
                    </div>
                )
            }
        >
            {!isList ? (
                <div className="otp-host-tiers">
                    <button
                        type="button"
                        className="otp-tier-card t-orange"
                        onClick={() => {
                            setShowAll(false);
                            setStep("list");
                        }}
                    >
                        <span className="otp-tier-ic" aria-hidden="true">
                            <HostTierIcon tier="free" size={20} />
                        </span>
                        <span className="otp-tier-txt">
                            <span className="otp-tier-head">
                                <b>Free hosting</b>
                                <span className="otp-status-chip t-orange">
                                    <Icon name="shieldCheck" size={12} /> Recommended: Zero-Proxy
                                </span>
                            </span>
                            <small>
                                PythonAnywhere Free, InfinityFree, free PHP hosts, HF Spaces...
                            </small>
                        </span>
                        <Icon name="chevronRight" size={16} className="otp-tier-arrow" />
                    </button>

                    <button
                        type="button"
                        className="otp-tier-card t-green"
                        onClick={() => {
                            const cloud = HOST_PROFILES.find(h => h.id === "render_free");
                            if (cloud) pickHost(cloud);
                        }}
                    >
                        <span className="otp-tier-ic" aria-hidden="true">
                            <HostTierIcon tier="cloud" size={20} />
                        </span>
                        <span className="otp-tier-txt">
                            <span className="otp-tier-head">
                                <b>Render / Railway / Vercel / Netlify</b>
                                <span className="otp-status-chip t-green">
                                    <Icon name="checkCircle" size={12} /> Standard API works
                                </span>
                            </span>
                            <small>
                                Outbound HTTPS is open - even if SMTP ports are blocked.
                            </small>
                        </span>
                        <Icon name="chevronRight" size={16} className="otp-tier-arrow" />
                    </button>

                    <button
                        type="button"
                        className="otp-tier-card t-brand"
                        onClick={() => {
                            const vps = HOST_PROFILES.find(h => h.id === "vps");
                            if (vps) pickHost(vps);
                        }}
                    >
                        <span className="otp-tier-ic" aria-hidden="true">
                            <HostTierIcon tier="vps" size={20} />
                        </span>
                        <span className="otp-tier-txt">
                            <span className="otp-tier-head">
                                <b>VPS / Dedicated / Paid hosting</b>
                                <span className="otp-status-chip t-green">
                                    <Icon name="checkCircle" size={12} /> Standard API works
                                </span>
                            </span>
                            <small>
                                Unrestricted outbound HTTPS (including PythonAnywhere Paid).
                            </small>
                        </span>
                        <Icon name="chevronRight" size={16} className="otp-tier-arrow" />
                    </button>
                </div>
            ) : (
                <div className="otp-host-list-wrap">
                    <div className="pop-search otp-host-search">
                        <Icon name="search" size={16} />
                        <input
                            data-autofocus="true"
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder="Search host (e.g. PythonAnywhere, InfinityFree, Render)..."
                            aria-label="Search hosting providers"
                        />
                        {query && (
                            <button
                                type="button"
                                className="btn-icon"
                                onClick={() => setQuery("")}
                                aria-label="Clear search"
                            >
                                <Icon name="x" size={14} />
                            </button>
                        )}
                    </div>

                    {!query && (
                        <div className="otp-host-filter-bar">
                            <span>
                                {showAll ? "Showing all hosts" : "Showing free hosts"}
                            </span>
                            <button
                                type="button"
                                className="otp-link-btn"
                                onClick={() => setShowAll(s => !s)}
                            >
                                {showAll ? "Free hosts only" : "Show cloud & VPS too"}
                            </button>
                        </div>
                    )}

                    <div className="otp-host-list" role="listbox" aria-label="Hosting providers">
                        {filteredHosts.length === 0 && (
                            <p className="pop-none">
                                No host matches &ldquo;{query}&rdquo;. Pick <b>Other free host</b>{" "}
                                for safe Zero-Proxy mode.
                            </p>
                        )}
                        {filteredHosts.map(h => {
                            const meta = HOST_STATUS_META[h.status] || HOST_STATUS_META.zero_proxy;
                            const active = selectedHostId === h.id;
                            return (
                                <button
                                    key={h.id}
                                    type="button"
                                    role="option"
                                    aria-selected={active}
                                    className={`pop-opt t-${meta.tone} ${active ? "on" : ""}`}
                                    onClick={() => pickHost(h)}
                                >
                                    <span className="pop-opt-text">
                                        <span className="otp-host-row-head">
                                            <b>{h.name}</b>
                                            <span className={`otp-status-chip t-${meta.tone}`}>
                                                <Icon name={meta.icon} size={12} /> {meta.label}
                                            </span>
                                        </span>
                                        <small>{h.reason}</small>
                                    </span>
                                    <span className="pop-tick" aria-hidden="true">
                                        {active && <Icon name="check" size={15} strokeWidth={3} />}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </OtpSheetModal>
    );
}
