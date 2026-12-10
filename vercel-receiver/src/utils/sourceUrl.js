// Determine the full page URL from which the form was submitted.
// Priority: 1) The full URL supplied by the form (body.pageUrl / page_url / sourceUrl or the X-Page-Url header, including port and path)
//           2) The Referer header  3) The Origin header (site and port only)
// Requests sent from a backend (Node, PHP, Python, Go, etc.) do not include Origin or Referer. In that case, the caller must
// provide the user's page URL through pageUrl (or the X-Page-Url header); otherwise, the source is shown as "Not recorded".
// Since pageUrl comes from the browser and can be fabricated, the header is trusted even when it does not match Origin.

const MAX_LEN = 500;

const parse = value => {
    if (typeof value !== "string") return null;
    const raw = value.trim();
    if (!raw || raw.length > 2000) return null;
    try {
        const u = new URL(raw);
        if (u.protocol !== "http:" && u.protocol !== "https:") return null;
        u.username = "";
        u.password = "";
        return u;
    } catch {
        return null;
    }
};

const clip = u => {
    const href = u.href;
    return href.length > MAX_LEN ? href.slice(0, MAX_LEN) : href;
};

export const pickSourceUrl = req => {
    const body = req.body || {};
    const claimed = parse(
        body.pageUrl ||
            body.pageURL ||
            body.page_url ||
            body.sourceUrl ||
            body.source_url ||
            req.get("x-page-url")
    );
    const origin = parse(req.get("origin"));
    const referer = parse(req.get("referer"));
    const trusted = origin || referer;

    if (claimed && (!trusted || claimed.origin === trusted.origin)) return clip(claimed);
    // The Referer usually includes the path while Origin does not, so check Referer first.
    const fallback = referer || origin;
    return fallback ? clip(fallback) : null;
};
