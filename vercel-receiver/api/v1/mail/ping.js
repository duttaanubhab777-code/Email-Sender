// Lightweight ping endpoint, matching Render's /api/v1/mail/ping; it performs no additional work.
export default function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(204).end();
}
