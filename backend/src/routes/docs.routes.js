import { Router } from "express";
import path from "node:path";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rateLimit.middleware.js";
import {
    getDocsBook,
    recordDownload,
    getDownloadStats,
    REPO_ROOT
} from "../services/docs.service.js";

/* =====================================================================
   /docs            → Book generated from README (HTML) — anyone can view and download as PDF
   /docs/asset/...  → Images inside README (e.g., docs/assets/*.svg)
   /api/v1/docs/... → meta (public), download count (public), stats (Admin only)
   ===================================================================== */

export const docsPageRouter = Router();
export const docsApiRouter = Router();

const IMAGE_EXT = /\.(?:svg|png|jpe?g|gif|webp|ico)$/i;

// ---- pages (/docs & /docs/otp) ----
const sendBook = bookKey => async (req, res, next) => {
    try {
        const book = await getDocsBook(bookKey);
        res.set({
            "Content-Type": "text/html; charset=utf-8",
            // Always revalidate (no payload sent on 304) — updates book immediately when Markdown changes
            "Cache-Control": "no-cache",
            ETag: book.etag,
            Vary: "Accept-Encoding"
        });
        if (req.fresh) return res.status(304).end();
        if (/\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
            res.set("Content-Encoding", "gzip");
            return res.send(book.gz);
        }
        res.send(book.html);
    } catch (error) {
        if (error?.code === "ENOENT") {
            return res
                .status(503)
                .type("html")
                .send("<h1>Docs unavailable</h1><p>Documentation source file was not found on the server.</p>");
        }
        next(error);
    }
};

docsPageRouter.get("/", sendBook("main"));
docsPageRouter.get("/otp", sendBook("otp"));

// Logo + favicon (served directly from the frontend folder)
const sendRepoFile = (rel, maxAge = 86400) => (req, res, next) =>
    res.sendFile(rel, { root: REPO_ROOT, maxAge: maxAge * 1000, dotfiles: "deny" }, err => {
        if (err) next(err.statusCode === 404 ? new ApiError(404, "Not found") : err);
    });
docsPageRouter.get("/logo.png", sendRepoFile("frontend/src/assets/logo-full.png"));
docsPageRouter.get("/favicon.png", sendRepoFile("frontend/public/icon-192.png"));

// Serve relative images referenced by the README. Only image files are allowed, and paths must remain inside the repository.
docsPageRouter.get(/^\/asset\/(.+)$/, (req, res, next) => {
    const rel = path.posix.normalize(String(req.params[0] || ""));
    if (!IMAGE_EXT.test(rel) || rel.startsWith("..") || path.isAbsolute(rel) || /(^|\/)\./.test(rel)) {
        return next(new ApiError(404, "Not found"));
    }
    if (/^(?:backend|node_modules)\//.test(rel)) return next(new ApiError(404, "Not found"));
    res.sendFile(rel, { root: REPO_ROOT, maxAge: 3_600_000, dotfiles: "deny" }, err => {
        if (err) next(new ApiError(404, "Not found"));
    });
});

// ---- API ----
// Shows "new version available" on open pages when version changes
// In-app fast SPA reader endpoint (returns cached chapters + meta JSON)
docsApiRouter.get("/content", async (req, res, next) => {
    try {
        const bookKey = req.query.book === "otp" ? "otp" : "main";
        const book = await getDocsBook(bookKey);
        res.set({
            "Cache-Control": "no-cache",
            ETag: `"json-${bookKey}-${book.version}"`
        });
        if (req.fresh) return res.status(304).end();
        res.status(200).json(
            new ApiResponse(
                200,
                {
                    book: bookKey,
                    version: book.version,
                    meta: book.meta,
                    frontHtml: book.frontHtml,
                    chapters: book.chapters
                },
                "Docs content"
            )
        );
    } catch (error) {
        next(error);
    }
});

docsApiRouter.get("/meta", async (req, res, next) => {
    try {
        const book = await getDocsBook(req.query.book === "otp" ? "otp" : "main");
        res.set("Cache-Control", "no-store");
        res.status(200).json(
            new ApiResponse(
                200,
                { version: book.version, title: book.title, updatedAt: book.updatedAt },
                "Docs meta"
            )
        );
    } catch (error) {
        next(error);
    }
});

// Called when the user clicks "PDF download". Count at most one download per IP every three minutes to prevent repeated clicks from inflating the total.
docsApiRouter.post(
    "/download",
    rateLimit({ name: "docs-dl-burst", windowMs: 3 * 60 * 1000, max: 1 }),
    rateLimit({ name: "docs-dl-hour", windowMs: 60 * 60 * 1000, max: 20 }),
    async (req, res, next) => {
        try {
            await recordDownload();
            res.status(202).json(new ApiResponse(202, { counted: true }, "Counted"));
        } catch (error) {
            next(error);
        }
    }
);

// Only Admin + Super Admin can see the download count
docsApiRouter.get("/stats", verifyJWT, verifyAdmin, async (req, res, next) => {
    try {
        res.set("Cache-Control", "no-store");
        res.status(200).json(
            new ApiResponse(200, await getDownloadStats(), "Docs download stats")
        );
    } catch (error) {
        next(error);
    }
});
