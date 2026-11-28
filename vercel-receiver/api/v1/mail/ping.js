// হালকা ping (Render এর /api/v1/mail/ping এর মতো) — কিছু করে না
export default function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(204).end();
}
