// Production-ready Dual-Mode OTP Code Snippets (NO raw API keys in comments or code!)
// Supports all flows: Register, Forgot Password, Login / 2FA, Resend OTP (cooldown), and Action Verify.

export const OTP_SNIPPET_TABS = [
    { id: "node", label: "Node / Express", lang: "js", file: "otp.express.js" },
    { id: "next", label: "Next.js", lang: "js", file: "app/api/otp/route.js" },
    { id: "nuxt", label: "Nuxt.js", lang: "js", file: "server/api/otp.post.ts" },
    { id: "fastify", label: "Fastify", lang: "js", file: "otp.fastify.js" },
    { id: "bun", label: "Bun", lang: "js", file: "otp.bun.ts" },
    { id: "react", label: "React + Sync UI", lang: "jsx", file: "OtpForm.jsx" },
    { id: "fastapi", label: "Python FastAPI", lang: "python", file: "otp_fastapi.py" },
    { id: "flask", label: "Python Flask", lang: "python", file: "otp_flask.py" },
    { id: "django", label: "Python Django", lang: "python", file: "views.py" },
    { id: "php", label: "PHP", lang: "php", file: "otp.php" },
    { id: "wordpress", label: "WordPress", lang: "php", file: "functions-otp.php" },
    { id: "go", label: "Go", lang: "go", file: "otp.go" },
    { id: "curl", label: "cURL", lang: "bash", file: "terminal.sh" }
];

export const OTP_FLOW_OPTIONS = [
    { id: "register", label: "Register", apiPurpose: "register", title: "Sign-up / Register" },
    { id: "forgot_password", label: "Forgot Password", apiPurpose: "forgot_password", title: "Password Reset" },
    { id: "login", label: "Login / 2FA", apiPurpose: "login", title: "Optional Login / 2FA Verification", optional: true },
    { id: "resend", label: "Resend OTP", apiPurpose: "register", title: "Resend OTP (with 30s cooldown)" },
    { id: "verify", label: "Security Verify", apiPurpose: "verify", title: "Sensitive Action Verify" }
];

export function buildOtpSnippets({
    endpoint = "https://email-sender-vercel-otp.vercel.app/api/v1/otp",
    companyName = "MyApp",
    mode = "managed", // "managed" | "send_only"
    flow = "register" // "register" | "forgot_password" | "login" | "resend" | "verify"
}) {
    const base = String(endpoint || "").replace(/\/+$/, "");
    const meta = OTP_FLOW_OPTIONS.find(f => f.id === flow) || OTP_FLOW_OPTIONS[0];
    const p = meta.apiPurpose;
    const isResend = flow === "resend";

    const routeSlug =
        flow === "forgot_password"
            ? "forgot-password"
            : flow === "login"
              ? "login"
              : flow === "resend"
                ? "resend"
                : flow === "verify"
                  ? "verify-action"
                  : "register";

    const afterVerifyComment =
        flow === "forgot_password"
            ? "Verified! Hash & update the user's new password in your DB"
            : flow === "login"
              ? "Verified! Issue JWT / session cookie to log the user in"
              : flow === "verify"
                ? "Verified! Proceed with the sensitive action"
                : "Verified! Create the user account in your database";

    // =========================================================================
    // Special Resend OTP Flow (handles 429 + retryAfter cooldown cleanly)
    // =========================================================================
    if (isResend) {
        return {
            node: `// Express — Resend OTP with 30s Cooldown Handling (works for register / forgot_password / login)
export async function resendOtp(req, res) {
  const { email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", otp" : ""} } = req.body;

  const r = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, purpose, channel${mode === "send_only" ? ", otp: String(otp)" : ""} })
  });

  const json = await r.json();
  if (r.status === 429) {
    // Cooldown active — show countdown timer on frontend
    return res.status(429).json({
      error: json.message,
      retryAfter: json.retryAfter || 30
    });
  }
  if (!r.ok) return res.status(r.status).json({ error: json.message });

  res.json({
    ok: true,
    channel: json.data.channel,
    resendAfterSeconds: json.data.resendAfterSeconds || 30
  });
}`,

            next: `// Next.js App Router — app/api/otp/resend/route.js
import { NextResponse } from "next/server";

export async function POST(req) {
  const { email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", otp" : ""} } = await req.json();

  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, purpose, channel${mode === "send_only" ? ", otp: String(otp)" : ""} })
  });

  const json = await res.json();
  return NextResponse.json(json, { status: res.status });
}`,

            nuxt: `// Nuxt 3 (Nitro) — server/api/otp/resend.post.ts
export default defineEventHandler(async event => {
  const { email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", otp" : ""} } = await readBody(event);
  const config = useRuntimeConfig();

  return await $fetch("${base}/send", {
    method: "POST",
    headers: { "x-api-key": config.emailSenderOtpKey },
    body: { email, purpose, channel${mode === "send_only" ? ", otp: String(otp)" : ""} }
  });
});`,

            fastify: `// Fastify — Resend OTP Route (with 429 cooldown forwarding)
fastify.post("/api/otp/resend", async (req, reply) => {
  const { email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", otp" : ""} } = req.body;
  const r = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, purpose, channel${mode === "send_only" ? ", otp: String(otp)" : ""} })
  });
  return reply.code(r.status).send(await r.json());
});`,

            bun: `// Bun — Resend OTP Helper with Cooldown Check
export async function resendOtp(email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", myOtp" : ""}) {
  const r = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, purpose, channel${mode === "send_only" ? ", otp: String(myOtp)" : ""} })
  });
  const json = await r.json();
  if (r.status === 429) return { ok: false, retryAfter: json.retryAfter || 30, message: json.message };
  return { ok: r.ok, data: json.data };
}`,

            react: `// React — Resend OTP Button with Live Countdown Timer
import { useEffect, useState } from "react";

export function ResendOtpButton({ email, purpose = "${p}", channel = "auto" }) {
  const [left, setLeft] = useState(30);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft(s => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  async function handleResend() {
    setBusy(true);
    const r = await fetch("/api/otp/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, purpose, channel })
    });
    const d = await r.json();
    setLeft(d.retryAfter || d.resendAfterSeconds || 30);
    setBusy(false);
  }

  return (
    <button type="button" disabled={busy || left > 0} onClick={handleResend}>
      {left > 0 ? \`Resend OTP in \${left}s\` : busy ? "Sending..." : "Resend OTP"}
    </button>
  );
}`,

            fastapi: `# Python FastAPI — Resend OTP (handles 429 cooldown)
import os, httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr

app = FastAPI()

class ResendReq(BaseModel):
    email: EmailStr
    purpose: str = "${p}"
    channel: str = "auto"

@app.post("/api/otp/resend")
async def resend_otp(body: ResendReq):
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            "${base}/send",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json=body.model_dump(),
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.json())
    return r.json()["data"]`,

            flask: `# Python Flask — Resend OTP Route
import os, requests
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.post("/api/otp/resend")
def resend_otp():
    data = request.get_json(force=True)
    r = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": data["email"],
            "purpose": data.get("purpose", "${p}"),
            "channel": data.get("channel", "auto"),
        },
        timeout=15,
    )
    return jsonify(r.json()), r.status_code`,

            django: `# Python Django — Resend OTP View
import json, os, requests
from django.http import JsonResponse
from django.views.decorators.http import require_POST

@require_POST
def resend_otp(request):
    body = json.loads(request.body)
    r = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": body["email"],
            "purpose": body.get("purpose", "${p}"),
            "channel": body.get("channel", "auto"),
        },
        timeout=15,
    )
    return JsonResponse(r.json(), status=r.status_code)`,

            php: `<?php
// PHP — Resend OTP (replaces previous OTP & enforces 30s cooldown)
function resendOtp(string $email, string $purpose = "${p}", string $channel = "auto"): array {
    $ch = curl_init("${base}/send");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json",
            "x-api-key: " . getenv("EMAIL_SENDER_OTP_KEY")
        ],
        CURLOPT_POSTFIELDS => json_encode([
            "email" => $email,
            "purpose" => $purpose,
            "channel" => $channel
        ])
    ]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return ["status" => $status, "body" => json_decode($raw, true)];
}`,

            wordpress: `<?php
// WordPress — Resend OTP Helper
function es_wp_resend_otp($email, $purpose = '${p}', $channel = 'auto') {
    $res = wp_remote_post('${base}/send', [
        'timeout' => 15,
        'headers' => [
            'Content-Type' => 'application/json',
            'x-api-key'    => EMAIL_SENDER_OTP_KEY,
        ],
        'body' => wp_json_encode([
            'email'   => sanitize_email($email),
            'purpose' => $purpose,
            'channel' => $channel,
        ]),
    ]);
    return is_wp_error($res) ? ['success' => false] : json_decode(wp_remote_retrieve_body($res), true);
}`,

            go: `// Go — Resend OTP (calling /send again issues a fresh code after 30s cooldown)
package otp

import (
	"bytes"
	"encoding/json"
	"net/http"
	"os"
	"time"
)

func ResendOTP(email, purpose, channel string) (*http.Response, error) {
	b, _ := json.Marshal(map[string]any{"email": email, "purpose": purpose, "channel": channel})
	req, err := http.NewRequest("POST", "${base}/send", bytes.NewReader(b))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", os.Getenv("EMAIL_SENDER_OTP_KEY"))
	return (&http.Client{Timeout: 15 * time.Second}).Do(req)
}`,

            curl: `# Resend OTP — Call /send again with the same purpose (30s cooldown enforced)
# export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "purpose": "${p}",
    "channel": "auto"
  }'`
        };
    }

    // =========================================================================
    // Mode 1: Send-Only (Use My Own OTP) for Register / Forgot Password / Login / Verify
    // =========================================================================
    if (mode === "send_only") {
        return {
            node: `// Express — ${meta.title} (Send-Only Mode: pass your own OTP)
export async function send${flow === "forgot_password" ? "Reset" : flow === "login" ? "Login" : ""}Otp(email, myOtp, channel = "auto") {
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({
      email,
      otp: String(myOtp),
      purpose: "${p}",
      channel, // "auto" (Sync -> Email) | "sync" | "email"
      expiresInMinutes: 5
    })
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Failed to send OTP");
  return json.data; // { sent: true, channel: "sync" | "email" }
}`,

            next: `// Next.js App Router — app/api/auth/${routeSlug}/route.js (Send-Only)
import { NextResponse } from "next/server";

export async function POST(req) {
  const { email, otp, channel = "auto" } = await req.json();

  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(otp), purpose: "${p}", channel, expiresInMinutes: 5 })
  });

  return NextResponse.json(await res.json(), { status: res.status });
}`,

            nuxt: `// Nuxt 3 (Nitro) — server/api/auth/${routeSlug}.post.ts (Send-Only)
export default defineEventHandler(async event => {
  const { email, otp, channel = "auto" } = await readBody(event);
  const config = useRuntimeConfig();

  return await $fetch("${base}/send", {
    method: "POST",
    headers: { "x-api-key": config.emailSenderOtpKey },
    body: { email, otp: String(otp), purpose: "${p}", channel, expiresInMinutes: 5 }
  });
});`,

            fastify: `// Fastify — ${meta.title} (Send-Only Mode)
fastify.post("/api/auth/${routeSlug}", async (request, reply) => {
  const { email, otp, channel = "auto" } = request.body;
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(otp), purpose: "${p}", channel, expiresInMinutes: 5 })
  });
  return reply.code(res.status).send(await res.json());
});`,

            bun: `// Bun — ${meta.title} (Send-Only Mode)
export async function sendOtpWithBun(email, myOtp, channel = "auto") {
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(myOtp), purpose: "${p}", channel, expiresInMinutes: 5 })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "OTP dispatch failed");
  return json.data;
}`,

            react: `// React — ${meta.title} Channel Picker (Sync vs Gmail)
import { useState } from "react";

export function OtpChannelStep({ onSend }) {
  const [email, setEmail] = useState("");
  const [channel, setChannel] = useState("auto");
  const [syncAvailable, setSyncAvailable] = useState(false);

  async function handleEmailChange(val) {
    setEmail(val);
    if (!val.includes("@")) return setSyncAvailable(false);
    const r = await fetch("/api/otp/check-channel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: val })
    });
    const d = await r.json();
    setSyncAvailable(Boolean(d.syncAvailable));
    setChannel(d.syncAvailable ? "sync" : "email");
  }

  return (
    <div>
      <input value={email} onChange={e => handleEmailChange(e.target.value)} placeholder="you@example.com" />
      {syncAvailable && (
        <div>
          <button type="button" onClick={() => setChannel("sync")}>Sync DM (Instant)</button>
          <button type="button" onClick={() => setChannel("email")}>Gmail</button>
        </div>
      )}
      <button onClick={() => onSend(email, channel, "${p}")}>Send Code</button>
    </div>
  );
}`,

            fastapi: `# Python FastAPI — ${meta.title} (Send-Only Mode)
import os, httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr

app = FastAPI()

class SendOtpBody(BaseModel):
    email: EmailStr
    otp: str
    channel: str = "auto"

@app.post("/api/auth/${routeSlug}")
async def send_otp(body: SendOtpBody):
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.post(
            "${base}/send",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={
                "email": body.email,
                "otp": body.otp,
                "purpose": "${p}",
                "channel": body.channel,
                "expiresInMinutes": 5
            },
        )
    if res.status_code >= 400:
        raise HTTPException(status_code=res.status_code, detail=res.json().get("message"))
    return res.json()["data"]`,

            flask: `# Python Flask — ${meta.title} (Send-Only Mode)
import os, requests
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.post("/api/auth/${routeSlug}")
def send_otp():
    data = request.get_json(force=True)
    res = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": data["email"],
            "otp": str(data["otp"]),
            "purpose": "${p}",
            "channel": data.get("channel", "auto"),
            "expiresInMinutes": 5
        },
        timeout=15,
    )
    return jsonify(res.json()), res.status_code`,

            django: `# Python Django — ${meta.title} (Send-Only View)
import json, os, requests
from django.http import JsonResponse
from django.views.decorators.http import require_POST

@require_POST
def send_otp_view(request):
    body = json.loads(request.body)
    res = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": body["email"],
            "otp": str(body["otp"]),
            "purpose": "${p}",
            "channel": body.get("channel", "auto"),
            "expiresInMinutes": 5
        },
        timeout=15,
    )
    return JsonResponse(res.json(), status=res.status_code)`,

            php: `<?php
// PHP — ${meta.title} (Send-Only Mode)
function sendAppOtp(string $email, string $otp, string $channel = "auto"): array {
    $ch = curl_init("${base}/send");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json",
            "x-api-key: " . getenv("EMAIL_SENDER_OTP_KEY")
        ],
        CURLOPT_POSTFIELDS => json_encode([
            "email" => $email,
            "otp" => $otp,
            "purpose" => "${p}",
            "channel" => $channel,
            "expiresInMinutes" => 5
        ])
    ]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return ["status" => $status, "body" => json_decode($raw, true)];
}`,

            wordpress: `<?php
// WordPress — ${meta.title} (Send-Only Mode)
function es_send_wp_otp($email, $otp, $channel = 'auto') {
    $response = wp_remote_post('${base}/send', [
        'timeout' => 15,
        'headers' => [
            'Content-Type' => 'application/json',
            'x-api-key'    => EMAIL_SENDER_OTP_KEY,
        ],
        'body' => wp_json_encode([
            'email'            => sanitize_email($email),
            'otp'              => (string) $otp,
            'purpose'          => '${p}',
            'channel'          => $channel,
            'expiresInMinutes' => 5,
        ]),
    ]);
    return is_wp_error($response) ? ['ok' => false] : json_decode(wp_remote_retrieve_body($response), true);
}`,

            go: `// Go (net/http) — ${meta.title} (Send-Only Mode)
package otp

import (
	"bytes"
	"encoding/json"
	"net/http"
	"os"
	"time"
)

func SendOTP(email, code, channel string) (*http.Response, error) {
	payload, _ := json.Marshal(map[string]any{
		"email":            email,
		"otp":              code,
		"purpose":          "${p}",
		"channel":          channel,
		"expiresInMinutes": 5,
	})
	req, err := http.NewRequest("POST", "${base}/send", bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", os.Getenv("EMAIL_SENDER_OTP_KEY"))
	return (&http.Client{Timeout: 15 * time.Second}).Do(req)
}`,

            curl: `# ${meta.title} (Send-Only Mode)
# export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "otp": "482910",
    "purpose": "${p}",
    "channel": "auto",
    "expiresInMinutes": 5
  }'`
        };
    }

    // =========================================================================
    // Mode 2: Managed OTP (Generate + Send + Verify) for Register / Forgot Password / Login / Verify
    // =========================================================================
    return {
        node: `// Express — ${meta.title} (Managed OTP for ${companyName})
const OTP_BASE = "${base}";
const headers = () => ({
  "Content-Type": "application/json",
  "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
});

// 1) Send ${meta.title} OTP
export async function startFlow(req, res) {
  const { email, channel = "auto" } = req.body;
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, purpose: "${p}", channel })
  });
  const json = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: json.message });
  res.json({ ok: true, channel: json.data.channel, resendAfterSeconds: json.data.resendAfterSeconds });
}

// 2) Verify OTP & complete ${meta.title}
export async function completeFlow(req, res) {
  const { email, otp${flow === "forgot_password" ? ", newPassword" : ""} } = req.body;
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, otp, purpose: "${p}" })
  });
  const json = await r.json();
  if (!r.ok || !json.data?.verified) {
    return res.status(400).json({ error: json.message || "Invalid OTP" });
  }
  // ${afterVerifyComment}
  res.json({ ok: true, verified: true });
}`,

        next: `// Next.js App Router — app/api/auth/${routeSlug}/route.js (Managed OTP)
import { NextResponse } from "next/server";

const OTP_BASE = "${base}";

export async function POST(req) {
  const { action, email, otp, channel = "auto" } = await req.json();
  const path = action === "verify" ? "/verify" : "/send";
  const payload =
    action === "verify"
      ? { email, otp, purpose: "${p}" }
      : { email, purpose: "${p}", channel };

  const res = await fetch(\`\${OTP_BASE}\${path}\`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify(payload)
  });

  return NextResponse.json(await res.json(), { status: res.status });
}`,

        nuxt: `// Nuxt 3 (Nitro) — server/api/auth/${routeSlug}.post.ts (Managed OTP)
export default defineEventHandler(async event => {
  const { action, email, otp, channel = "auto" } = await readBody(event);
  const config = useRuntimeConfig();
  const path = action === "verify" ? "/verify" : "/send";

  return await $fetch(\`${base}\${path}\`, {
    method: "POST",
    headers: { "x-api-key": config.emailSenderOtpKey },
    body:
      action === "verify"
        ? { email, otp, purpose: "${p}" }
        : { email, purpose: "${p}", channel }
  });
});`,

        fastify: `// Fastify — ${meta.title} (Managed OTP: Send + Verify)
const OTP_BASE = "${base}";
const otpHeaders = () => ({
  "Content-Type": "application/json",
  "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
});

fastify.post("/api/auth/${routeSlug}/send", async (req, reply) => {
  const { email, channel = "auto" } = req.body;
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: otpHeaders(),
    body: JSON.stringify({ email, purpose: "${p}", channel })
  });
  return reply.code(r.status).send(await r.json());
});

fastify.post("/api/auth/${routeSlug}/verify", async (req, reply) => {
  const { email, otp } = req.body;
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: otpHeaders(),
    body: JSON.stringify({ email, otp, purpose: "${p}" })
  });
  // ${afterVerifyComment}
  return reply.code(r.status).send(await r.json());
});`,

        bun: `// Bun — ${meta.title} (Managed OTP: Send + Verify)
const OTP_BASE = "${base}";
const headers = () => ({
  "Content-Type": "application/json",
  "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY
});

export async function sendOtp(email, channel = "auto") {
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, purpose: "${p}", channel })
  });
  return r.json();
}

export async function verifyOtp(email, otp) {
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, otp, purpose: "${p}" })
  });
  const json = await r.json();
  return r.ok && Boolean(json.data?.verified);
}`,

        react: `// React — ${meta.title} Flow (Send + Verify + Resend)
import { useState } from "react";

export function ManagedOtpForm() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("send");
  const [msg, setMsg] = useState("");

  async function requestCode() {
    const r = await fetch("/api/auth/${routeSlug}/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, purpose: "${p}", channel: "auto" })
    });
    const d = await r.json();
    if (r.ok) {
      setStep("verify");
      setMsg(d.channel === "sync" ? "Sent to your Sync DM!" : "Sent to your Email!");
    }
  }

  async function verifyCode() {
    const r = await fetch("/api/auth/${routeSlug}/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp, purpose: "${p}" })
    });
    const d = await r.json();
    if (d.verified) setMsg("${afterVerifyComment}");
  }

  return (
    <div>
      {step === "send" ? (
        <>
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          <button onClick={requestCode}>Send ${meta.label} Code</button>
        </>
      ) : (
        <>
          <input value={otp} onChange={e => setOtp(e.target.value)} placeholder="6-digit code" />
          <button onClick={verifyCode}>Verify OTP</button>
          <button type="button" onClick={requestCode}>Resend OTP</button>
        </>
      )}
      {msg && <p>{msg}</p>}
    </div>
  );
}`,

        fastapi: `# Python FastAPI — ${meta.title} (Managed OTP: Send + Verify)
import os, httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr

app = FastAPI()
OTP_BASE = "${base}"

class SendReq(BaseModel):
    email: EmailStr
    channel: str = "auto"

class VerifyReq(BaseModel):
    email: EmailStr
    otp: str

@app.post("/api/auth/${routeSlug}/send")
async def send_otp(body: SendReq):
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            f"{OTP_BASE}/send",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={"email": body.email, "purpose": "${p}", "channel": body.channel},
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.json().get("message"))
    return r.json()["data"]

@app.post("/api/auth/${routeSlug}/verify")
async def verify_otp(body: VerifyReq):
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            f"{OTP_BASE}/verify",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={"email": body.email, "otp": body.otp, "purpose": "${p}"},
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.json().get("message"))
    # ${afterVerifyComment}
    return r.json()["data"]`,

        flask: `# Python Flask — ${meta.title} (Managed OTP: Send + Verify)
import os, requests
from flask import Flask, request, jsonify

app = Flask(__name__)
OTP_BASE = "${base}"
HEADERS = lambda: {"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]}

@app.post("/api/auth/${routeSlug}/send")
def send_otp():
    data = request.get_json(force=True)
    r = requests.post(
        f"{OTP_BASE}/send",
        headers=HEADERS(),
        json={"email": data["email"], "purpose": "${p}", "channel": data.get("channel", "auto")},
        timeout=15,
    )
    return jsonify(r.json()), r.status_code

@app.post("/api/auth/${routeSlug}/verify")
def verify_otp():
    data = request.get_json(force=True)
    r = requests.post(
        f"{OTP_BASE}/verify",
        headers=HEADERS(),
        json={"email": data["email"], "otp": str(data["otp"]), "purpose": "${p}"},
        timeout=15,
    )
    # ${afterVerifyComment}
    return jsonify(r.json()), r.status_code`,

        django: `# Python Django — ${meta.title} Views (Managed OTP)
import json, os, requests
from django.http import JsonResponse
from django.views.decorators.http import require_POST

OTP_BASE = "${base}"

@require_POST
def send_otp(request):
    body = json.loads(request.body)
    r = requests.post(
        f"{OTP_BASE}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={"email": body["email"], "purpose": "${p}", "channel": body.get("channel", "auto")},
        timeout=15,
    )
    return JsonResponse(r.json(), status=r.status_code)

@require_POST
def verify_otp(request):
    body = json.loads(request.body)
    r = requests.post(
        f"{OTP_BASE}/verify",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={"email": body["email"], "otp": str(body["otp"]), "purpose": "${p}"},
        timeout=15,
    )
    # ${afterVerifyComment}
    return JsonResponse(r.json(), status=r.status_code)`,

        php: `<?php
// PHP — ${meta.title} (Managed OTP: Send + Verify)
function callOtpApi(string $path, array $payload): array {
    $ch = curl_init("${base}" . $path);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json",
            "x-api-key: " . getenv("EMAIL_SENDER_OTP_KEY")
        ],
        CURLOPT_POSTFIELDS => json_encode($payload)
    ]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return ["status" => $status, "body" => json_decode($raw, true)];
}

// 1) Send OTP
$sent = callOtpApi("/send", ["email" => $email, "purpose" => "${p}", "channel" => "auto"]);

// 2) Verify OTP (${afterVerifyComment})
$check = callOtpApi("/verify", ["email" => $email, "otp" => $code, "purpose" => "${p}"]);
$isVerified = !empty($check["body"]["data"]["verified"]);`,

        wordpress: `<?php
// WordPress — ${meta.title} (define EMAIL_SENDER_OTP_KEY in wp-config.php)
function es_wp_otp_request($path, $payload) {
    $res = wp_remote_post('${base}' . $path, [
        'timeout' => 15,
        'headers' => [
            'Content-Type' => 'application/json',
            'x-api-key'    => EMAIL_SENDER_OTP_KEY,
        ],
        'body' => wp_json_encode($payload),
    ]);
    return is_wp_error($res) ? ['success' => false] : json_decode(wp_remote_retrieve_body($res), true);
}

// Send:   es_wp_otp_request('/send', ['email' => $email, 'purpose' => '${p}', 'channel' => 'auto']);
// Verify: es_wp_otp_request('/verify', ['email' => $email, 'otp' => $otp, 'purpose' => '${p}']);`,

        go: `// Go (net/http) — ${meta.title} (Managed OTP: Send + Verify)
package otp

import (
	"bytes"
	"encoding/json"
	"net/http"
	"os"
	"time"
)

func callOTP(path string, payload map[string]any) (*http.Response, error) {
	b, _ := json.Marshal(payload)
	req, err := http.NewRequest("POST", "${base}"+path, bytes.NewReader(b))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", os.Getenv("EMAIL_SENDER_OTP_KEY"))
	return (&http.Client{Timeout: 15 * time.Second}).Do(req)
}

func SendFlowOTP(email string) (*http.Response, error) {
	return callOTP("/send", map[string]any{"email": email, "purpose": "${p}", "channel": "auto"})
}

func VerifyFlowOTP(email, code string) (*http.Response, error) {
	// ${afterVerifyComment}
	return callOTP("/verify", map[string]any{"email": email, "otp": code, "purpose": "${p}"})
}`,

        curl: `# ${meta.title} (Managed OTP) — Export key safely first:
# export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

# 1) Send OTP
curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "purpose": "${p}",
    "channel": "auto"
  }'

# 2) Verify OTP (${afterVerifyComment})
curl -X POST "${base}/verify" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "otp": "482910",
    "purpose": "${p}"
  }'`
    };
}
