import { ok, setCors } from "../../../src/auth.js";

export default function handler(req, res) {
    setCors(req, res, "GET, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    return ok(res, { service: "email-sender-otp", status: "ok", time: new Date().toISOString() }, "Pong");
}
