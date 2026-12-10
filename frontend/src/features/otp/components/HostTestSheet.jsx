import { useMemo, useState } from "react";
import Icon from "../../../components/Icons";
import { CopyButton } from "../../../components/ui/Bits";
import OtpSheetModal from "./OtpSheetModal";

const TEST_TABS = [
    { id: "php", label: "PHP" },
    { id: "python", label: "Python" },
    { id: "node", label: "Node" },
    { id: "curl", label: "cURL" }
];

function buildTestSnippet(lang, url) {
    switch (lang) {
        case "php":
            return `<?php
// Run on your hosting — no API key needed
$ch = curl_init("${url}");
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 8);
$res = curl_exec($ch);
echo $res !== false ? "OK (" . curl_getinfo($ch, CURLINFO_HTTP_CODE) . "): " . $res
                    : "ERROR: " . curl_error($ch);`;
        case "python":
            return `# Run on your hosting — no API key needed
import urllib.request
try:
    with urllib.request.urlopen("${url}", timeout=8) as r:
        print("OK", r.status, r.read().decode())
except Exception as e:
    print("ERROR:", e)`;
        case "node":
            return `// Run on your hosting — no API key needed
fetch("${url}", { signal: AbortSignal.timeout(8000) })
  .then(async r => console.log("OK", r.status, await r.text()))
  .catch(err => console.error("ERROR:", err.message));`;
        default:
            return `# Run in your host terminal — no API key needed
curl -i --max-time 8 "${url}"`;
    }
}

// Self-test sheet for checking whether outbound HTTPS requests work from the user's hosting environment.
export default function HostTestSheet({ open, onClose, endpoint, onSwitchZeroProxy }) {
    const [tab, setTab] = useState("php");
    const pingUrl = useMemo(() => `${endpoint.replace(/\/+$/, "")}/ping`, [endpoint]);
    const code = useMemo(() => buildTestSnippet(tab, pingUrl), [tab, pingUrl]);

    return (
        <OtpSheetModal
            open={open}
            onClose={onClose}
            title="Test my host"
            subtitle="Run this quick GET check on your server (no API key included)"
            icon="radar"
            tone="brand"
            wide
            footer={
                <div className="otp-sheet-actions">
                    <button
                        type="button"
                        className="btn btn-primary otp-tap-target"
                        onClick={() => {
                            onSwitchZeroProxy?.();
                            onClose?.();
                        }}
                    >
                        <Icon name="shieldCheck" size={15} /> I got an error <Icon name="arrowRight" size={14} /> Switch to Zero-Proxy
                    </button>
                    <button
                        type="button"
                        className="btn btn-ghost otp-tap-target"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            }
        >
            <div className="otp-test-tabs" role="tablist" aria-label="Test snippet language">
                {TEST_TABS.map(t => (
                    <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === t.id}
                        className={`otp-test-tab ${tab === t.id ? "active" : ""}`}
                        onClick={() => setTab(t.id)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="otp-test-code-wrap">
                <div className="otp-test-code-head">
                    <span className="mono">{`GET ${pingUrl}`}</span>
                    <CopyButton text={code} label="Copy test" successMsg="Test snippet copied!" />
                </div>
                <pre className="otp-test-pre">
                    <code>{code}</code>
                </pre>
            </div>

            <div className="otp-test-results">
                <b>What your output means</b>
                <ul>
                    <li>
                        <span className="otp-res-dot ok" aria-hidden="true" />
                        <span>
                            <b>HTTP 200 or any JSON</b> → Standard Server API is OK.
                        </span>
                    </li>
                    <li>
                        <span className="otp-res-dot danger" aria-hidden="true" />
                        <span>
                            <code>403 ProxyError</code> / <code>Tunnel connection failed: 403</code> →
                            PythonAnywhere-style allowlist. Use <b>Zero-Proxy</b>.
                        </span>
                    </li>
                    <li>
                        <span className="otp-res-dot danger" aria-hidden="true" />
                        <span>
                            <code>Could not resolve host</code> → Host blocks this domain. Use{" "}
                            <b>Zero-Proxy</b>.
                        </span>
                    </li>
                    <li>
                        <span className="otp-res-dot warn" aria-hidden="true" />
                        <span>
                            <b>Timeout</b> → Outbound port/firewall blocked. Use <b>Zero-Proxy</b>.
                        </span>
                    </li>
                </ul>
            </div>
        </OtpSheetModal>
    );
}
