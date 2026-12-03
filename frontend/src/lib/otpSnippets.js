// Production-ready Dual-Mode OTP Code Snippets (NO raw API keys in comments or code!)
// Always reads the secret safely from environment variables (EMAIL_SENDER_OTP_KEY).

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

export function buildOtpSnippets({
    endpoint = "https://email-sender-vercel-otp.vercel.app/api/v1/otp",
    companyName = "MyApp",
    mode = "managed" // "managed" | "send_only"
}) {
    const base = String(endpoint || "").replace(/\/+$/, "");

    if (mode === "send_only") {
        return {
            node: `// Express — Send-Only Mode (pass your own OTP, keep your existing verify logic)
// Set EMAIL_SENDER_OTP_KEY in your .env file

export async function sendAppOtp(email, myOtp, channel = "auto") {
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({
      email,
      otp: String(myOtp),
      channel, // "auto" (Sync -> Email) | "sync" | "email"
      expiresInMinutes: 5
    })
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Failed to send OTP");
  return json.data; // { sent: true, channel: "sync" | "email" }
}`,

            next: `// Next.js App Router — app/api/otp/send/route.js (Send-Only Mode)
import { NextResponse } from "next/server";

export async function POST(req) {
  const { email, otp, channel = "auto" } = await req.json();

  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(otp), channel, expiresInMinutes: 5 })
  });

  const json = await res.json();
  return NextResponse.json(json, { status: res.status });
}`,

            nuxt: `// Nuxt 3 (Nitro) — server/api/otp/send.post.ts (Send-Only Mode)
export default defineEventHandler(async event => {
  const { email, otp, channel = "auto" } = await readBody(event);
  const config = useRuntimeConfig();

  const json = await $fetch("${base}/send", {
    method: "POST",
    headers: { "x-api-key": config.emailSenderOtpKey },
    body: { email, otp: String(otp), channel, expiresInMinutes: 5 }
  });

  return json.data;
});`,

            fastify: `// Fastify — Send-Only OTP Route
fastify.post("/api/otp/send", async (request, reply) => {
  const { email, otp, channel = "auto" } = request.body;

  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(otp), channel, expiresInMinutes: 5 })
  });

  const json = await res.json();
  return reply.code(res.status).send(json);
});`,

            bun: `// Bun.serve — Send-Only OTP Helper
export async function sendOtpWithBun(email, myOtp, channel = "auto") {
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(myOtp), channel, expiresInMinutes: 5 })
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "OTP dispatch failed");
  return json.data;
}`,

            react: `// React — Optional Sync vs Gmail Channel Picker (calls your backend proxy)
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
      <button onClick={() => onSend(email, channel)}>Send OTP</button>
    </div>
  );
}`,

            fastapi: `# Python FastAPI — Send-Only Mode
import os
import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr

app = FastAPI()

class SendOtpBody(BaseModel):
    email: EmailStr
    otp: str
    channel: str = "auto"

@app.post("/api/otp/send")
async def send_otp(body: SendOtpBody):
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.post(
            "${base}/send",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={
                "email": body.email,
                "otp": body.otp,
                "channel": body.channel,
                "expiresInMinutes": 5
            },
        )
    if res.status_code >= 400:
        raise HTTPException(status_code=res.status_code, detail=res.json().get("message"))
    return res.json()["data"]`,

            flask: `# Python Flask — Send-Only Mode
import os
import requests
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.post("/api/otp/send")
def send_otp():
    data = request.get_json(force=True)
    res = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": data["email"],
            "otp": str(data["otp"]),
            "channel": data.get("channel", "auto"),
            "expiresInMinutes": 5
        },
        timeout=15,
    )
    return jsonify(res.json()), res.status_code`,

            django: `# Python Django — Send-Only View (views.py)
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
            "channel": body.get("channel", "auto"),
            "expiresInMinutes": 5
        },
        timeout=15,
    )
    return JsonResponse(res.json(), status=res.status_code)`,

            php: `<?php
// PHP (cURL) — Send-Only Mode
// Keep EMAIL_SENDER_OTP_KEY in your server environment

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
// WordPress (wp_remote_post) — Send-Only Mode
// Add define('EMAIL_SENDER_OTP_KEY', 'your_key'); inside wp-config.php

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
            'channel'          => $channel,
            'expiresInMinutes' => 5,
        ]),
    ]);

    if (is_wp_error($response)) {
        return ['ok' => false, 'error' => $response->get_error_message()];
    }
    return json_decode(wp_remote_retrieve_body($response), true);
}`,

            go: `// Go (net/http) — Send-Only Mode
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
		"channel":          channel,
		"expiresInMinutes": 5,
	})
	req, err := http.NewRequest("POST", "${base}/send", bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", os.Getenv("EMAIL_SENDER_OTP_KEY"))

	client := &http.Client{Timeout: 15 * time.Second}
	return client.Do(req)
}`,

            curl: `# Send-Only Mode — Export your key first in terminal:
# export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "otp": "482910",
    "channel": "auto",
    "expiresInMinutes": 5
  }'`
        };
    }

    // =========================================================================
    // Mode 2: Managed OTP (Email Sender generates, hashes, sends & verifies)
    // =========================================================================
    return {
        node: `// Express — Managed OTP Mode for ${companyName} (Generate + Send + Verify)
// Set EMAIL_SENDER_OTP_KEY in your .env file
const OTP_BASE = "${base}";
const headers = () => ({
  "Content-Type": "application/json",
  "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
});

// 1) Start registration — Email Sender generates & sends OTP
export async function startRegister(req, res) {
  const { email, channel = "auto" } = req.body;
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, purpose: "register", channel })
  });
  const json = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: json.message });
  res.json({ ok: true, channel: json.data.channel, message: json.message });
}

// 2) Complete registration — verify OTP via Email Sender
export async function completeRegister(req, res) {
  const { email, otp } = req.body;
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, otp, purpose: "register" })
  });
  const json = await r.json();
  if (!r.ok || !json.data?.verified) {
    return res.status(400).json({ error: json.message || "Invalid OTP" });
  }
  // Verified! Create the user in your database here
  res.json({ ok: true, verified: true });
}`,

        next: `// Next.js App Router — app/api/otp/route.js (Managed Mode)
import { NextResponse } from "next/server";

const OTP_BASE = "${base}";

export async function POST(req) {
  const { action, email, otp, channel = "auto" } = await req.json();
  const path = action === "verify" ? "/verify" : "/send";
  const payload =
    action === "verify"
      ? { email, otp, purpose: "register" }
      : { email, purpose: "register", channel };

  const res = await fetch(\`\${OTP_BASE}\${path}\`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify(payload)
  });

  const json = await res.json();
  return NextResponse.json(json, { status: res.status });
}`,

        nuxt: `// Nuxt 3 (Nitro) — server/api/otp.post.ts (Managed Mode)
export default defineEventHandler(async event => {
  const { action, email, otp, channel = "auto" } = await readBody(event);
  const config = useRuntimeConfig();
  const path = action === "verify" ? "/verify" : "/send";

  return await $fetch(\`${base}\${path}\`, {
    method: "POST",
    headers: { "x-api-key": config.emailSenderOtpKey },
    body:
      action === "verify"
        ? { email, otp, purpose: "register" }
        : { email, purpose: "register", channel }
  });
});`,

        fastify: `// Fastify — Managed OTP Send & Verify Routes
const OTP_BASE = "${base}";
const otpHeaders = () => ({
  "Content-Type": "application/json",
  "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
});

fastify.post("/api/otp/send", async (req, reply) => {
  const { email, channel = "auto" } = req.body;
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: otpHeaders(),
    body: JSON.stringify({ email, purpose: "register", channel })
  });
  return reply.code(r.status).send(await r.json());
});

fastify.post("/api/otp/verify", async (req, reply) => {
  const { email, otp } = req.body;
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: otpHeaders(),
    body: JSON.stringify({ email, otp, purpose: "register" })
  });
  return reply.code(r.status).send(await r.json());
});`,

        bun: `// Bun — Managed OTP Send & Verify Helpers
const OTP_BASE = "${base}";
const headers = () => ({
  "Content-Type": "application/json",
  "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY
});

export async function sendOtp(email, channel = "auto") {
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, purpose: "register", channel })
  });
  return r.json();
}

export async function verifyOtp(email, otp) {
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, otp, purpose: "register" })
  });
  const json = await r.json();
  return r.ok && Boolean(json.data?.verified);
}`,

        react: `// React + Backend Channel Proxy — Managed OTP Flow
import { useState } from "react";

export function ManagedOtpForm() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("send");
  const [msg, setMsg] = useState("");

  async function requestCode() {
    const r = await fetch("/api/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, channel: "auto" })
    });
    const d = await r.json();
    if (r.ok) {
      setStep("verify");
      setMsg(d.channel === "sync" ? "Sent to your Sync DM!" : "Sent to your Email!");
    }
  }

  async function verifyCode() {
    const r = await fetch("/api/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp })
    });
    const d = await r.json();
    if (d.verified) setMsg("Verified! Account ready.");
  }

  return (
    <div>
      {step === "send" ? (
        <>
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          <button onClick={requestCode}>Send OTP</button>
        </>
      ) : (
        <>
          <input value={otp} onChange={e => setOtp(e.target.value)} placeholder="6-digit code" />
          <button onClick={verifyCode}>Verify OTP</button>
        </>
      )}
      {msg && <p>{msg}</p>}
    </div>
  );
}`,

        fastapi: `# Python FastAPI — Managed OTP Mode (Send + Verify)
import os
import httpx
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

@app.post("/api/otp/send")
async def send_otp(body: SendReq):
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            f"{OTP_BASE}/send",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={"email": body.email, "purpose": "register", "channel": body.channel},
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.json().get("message"))
    return r.json()["data"]

@app.post("/api/otp/verify")
async def verify_otp(body: VerifyReq):
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            f"{OTP_BASE}/verify",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={"email": body.email, "otp": body.otp, "purpose": "register"},
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.json().get("message"))
    return r.json()["data"]`,

        flask: `# Python Flask — Managed OTP Mode (Send + Verify)
import os
import requests
from flask import Flask, request, jsonify

app = Flask(__name__)
OTP_BASE = "${base}"
HEADERS = lambda: {"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]}

@app.post("/api/otp/send")
def send_otp():
    data = request.get_json(force=True)
    r = requests.post(
        f"{OTP_BASE}/send",
        headers=HEADERS(),
        json={"email": data["email"], "purpose": "register", "channel": data.get("channel", "auto")},
        timeout=15,
    )
    return jsonify(r.json()), r.status_code

@app.post("/api/otp/verify")
def verify_otp():
    data = request.get_json(force=True)
    r = requests.post(
        f"{OTP_BASE}/verify",
        headers=HEADERS(),
        json={"email": data["email"], "otp": str(data["otp"]), "purpose": "register"},
        timeout=15,
    )
    return jsonify(r.json()), r.status_code`,

        django: `# Python Django — Managed OTP Views (views.py)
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
        json={"email": body["email"], "purpose": "register", "channel": body.get("channel", "auto")},
        timeout=15,
    )
    return JsonResponse(r.json(), status=r.status_code)

@require_POST
def verify_otp(request):
    body = json.loads(request.body)
    r = requests.post(
        f"{OTP_BASE}/verify",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={"email": body["email"], "otp": str(body["otp"]), "purpose": "register"},
        timeout=15,
    )
    return JsonResponse(r.json(), status=r.status_code)`,

        php: `<?php
// PHP (cURL) — Managed OTP Mode (Send + Verify)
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
$sent = callOtpApi("/send", ["email" => $email, "purpose" => "register", "channel" => "auto"]);

// 2) Verify OTP
$check = callOtpApi("/verify", ["email" => $email, "otp" => $code, "purpose" => "register"]);
$isVerified = !empty($check["body"]["data"]["verified"]);`,

        wordpress: `<?php
// WordPress — Managed OTP Helpers (define EMAIL_SENDER_OTP_KEY in wp-config.php)
function es_wp_otp_request($path, $payload) {
    $res = wp_remote_post('${base}' . $path, [
        'timeout' => 15,
        'headers' => [
            'Content-Type' => 'application/json',
            'x-api-key'    => EMAIL_SENDER_OTP_KEY,
        ],
        'body' => wp_json_encode($payload),
    ]);
    if (is_wp_error($res)) return ['success' => false, 'message' => $res->get_error_message()];
    return json_decode(wp_remote_retrieve_body($res), true);
}

// Send:   es_wp_otp_request('/send', ['email' => $email, 'purpose' => 'register', 'channel' => 'auto']);
// Verify: es_wp_otp_request('/verify', ['email' => $email, 'otp' => $otp, 'purpose' => 'register']);`,

        go: `// Go (net/http) — Managed OTP Mode (Send + Verify)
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

func SendManagedOTP(email string) (*http.Response, error) {
	return callOTP("/send", map[string]any{"email": email, "purpose": "register", "channel": "auto"})
}

func VerifyManagedOTP(email, code string) (*http.Response, error) {
	return callOTP("/verify", map[string]any{"email": email, "otp": code, "purpose": "register"})
}`,

        curl: `# Managed OTP Mode — Export your key safely in terminal first:
# export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

# 1) Generate & Send OTP (omit "otp" field)
curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "purpose": "register",
    "channel": "auto"
  }'

# 2) Verify the OTP entered by your user
curl -X POST "${base}/verify" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "otp": "482910",
    "purpose": "register"
  }'`
    };
}
