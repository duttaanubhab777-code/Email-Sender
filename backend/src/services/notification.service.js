import { Notification } from "../models/notification.model.js";
import { User } from "../models/user.model.js";
import { pushNotifications } from "./push.service.js";
import { isSyncConfigured, sendSyncNotification, buildSyncCard } from "./sync.service.js";

const clip = (v, n) => String(v ?? "").trim().slice(0, n);

// Sync DM used to be silently skipped when SYNC_API_KEY was missing — now logs a clear warning (once per process)
let warnedNoSync = false;
const warnNoSync = () => {
    if (warnedNoSync) return;
    warnedNoSync = true;
    console.warn("[notify->Sync] SYNC_API_KEY is not set in this environment — Sync DMs are skipped");
};

/**
 * Creates notifications for recipients (database + bell) and sends them to their phone notification bar.
 *
 * Sending notifications never blocks the main task — errors are only logged.
 * Returns: { created: number of recipients created for, push: Promise<number of devices reached> }
 * (Legacy code ignores the return value, so nothing breaks.)
 *
 * alert: true means an important Admin notice — only these trigger an on-screen popup for the user.
 * sync: false skips Sync DM (in-app bell + phone push are still sent).
 *       Sync messages are sent only for events belonging to the user themselves — never copies of others' activity.
 */
const DEFAULT_NOTIFICATION_THEMES = {
    email_received: "classic",
    email_activity: "classic",
    welcome: "modern",
    password_changed: "banking",
    api_key_created: "tech",
    api_key_deleted: "tech",
    approval_approved: "chat",
    approval_denied: "dark",
    admin_alert: "dark",
    test: "modern"
};

export const notify = async (
    recipientIds,
    {
        type,
        title,
        body = "",
        link = "",
        alert = false,
        announcement = null,
        senderName = "",
        sync = true,
        themeId = "",
        brand = null,
        cardContent = null,
        cta = null,
        syncText = "",
        dedicatedChannel = ""
    }
) => {
    try {
        const ids = [...new Set((recipientIds || []).map(String))];
        if (!ids.length) return { created: 0, push: Promise.resolve(0) };

        const bodyMax = alert ? 600 : 280;
        const docs = [];
        for (let i = 0; i < ids.length; i += 500) {
            const made = await Notification.insertMany(
                ids.slice(i, i + 500).map(recipient => ({
                    recipient,
                    type,
                    title: clip(title, 140),
                    body: clip(body, bodyMax),
                    link: clip(link, 200),
                    alert: !!alert,
                    announcement: announcement || null,
                    senderName: clip(senderName, 120)
                })),
                { ordered: false }
            );
            docs.push(...made);
        }

        // Also send all Notifications / Alerts via Sync DM (awaited alongside push so Vercel waitUntil doesn't cut it short)
        if (sync && docs.length && !isSyncConfigured()) warnNoSync();
        const syncDm =
            sync && isSyncConfigured() && docs.length
                ? (async () => {
                      const users = await User.find({ _id: { $in: ids } })
                          .select("_id email")
                          .lean();
                      const emailById = new Map(
                          users.map(u => [String(u._id), u.email])
                      );
                      await Promise.allSettled(
                          docs.map(doc => {
                              const email = emailById.get(String(doc.recipient));
                              if (!email) return null;
                              const card = buildSyncCard(doc);
                              const resolvedThemeId =
                                  String(themeId || "").trim().toLowerCase() ||
                                  DEFAULT_NOTIFICATION_THEMES[doc.type] ||
                                  "modern";
                              const baseFrontend = String(process.env.FRONTEND_URL || process.env.PUBLIC_URL || "").trim().replace(/\/+$/, "");
                              const autoCta =
                                  !cta && doc.link && /^https:\/\//i.test(baseFrontend)
                                      ? { label: "Open in Email Sender", url: `${baseFrontend}${doc.link.startsWith("/") ? doc.link : `/${doc.link}`}` }
                                      : null;
                              return sendSyncNotification({
                                  email,
                                  title: card.title,
                                  text: syncText ? String(syncText).trim().slice(0, 1200) : card.text,
                                  tag: card.tag,
                                  themeId: resolvedThemeId,
                                  ...(brand ? { brand } : {}),
                                  ...(cardContent ? { cardContent } : {}),
                                  ...(cta || autoCta ? { cta: cta || autoCta } : {}),
                                  ...(dedicatedChannel ? { dedicatedChannel } : {}),
                                  idempotencyKey: `es-notif-${doc._id}`
                              });
                          })
                      );
                  })().catch(err =>
                      console.error("[notify->Sync]", err?.message || err)
                  )
                : Promise.resolve();

        // Both push and Sync DM run concurrently in the background; Vercel waitUntil waits for both to finish
        const push = Promise.allSettled([
            pushNotifications(docs).catch(() => 0),
            syncDm
        ]).then(([pushRes]) =>
            pushRes.status === "fulfilled" ? pushRes.value : 0
        );

        return { created: docs.length, push };
    } catch (error) {
        console.error("[notify] failed:", error.message);
        return { created: 0, push: Promise.resolve(0) };
    }
};

export const notifyUser = (userId, data) => notify([userId], data);

// Notify all Admins (or only Super Admins when superOnly is true). exclude omits the user who performed the action.
// Admins receive updates about other users' activity through the app bell and push notifications, not Sync DMs.
// The exception is syncSuperAdmins: true, which also sends Sync DMs to Super Admins, but not regular Admins.
export const notifyAdmins = async (
    data,
    { superOnly = false, exclude = [], syncSuperAdmins = false } = {}
) => {
    try {
        const filter = superOnly
            ? { isSuperAdmin: true }
            : { $or: [{ role: "admin" }, { isSuperAdmin: true }] };
        const admins = await User.find(filter).select("_id isSuperAdmin").lean();
        const skip = new Set(exclude.map(String));
        const list = admins.filter(a => !skip.has(String(a._id)));

        if (!syncSuperAdmins) {
            return await notify(
                list.map(a => a._id),
                { ...data, sync: false }
            );
        }
        const [others, supers] = await Promise.all([
            notify(
                list.filter(a => !a.isSuperAdmin).map(a => a._id),
                { ...data, sync: false }
            ),
            notify(
                list.filter(a => a.isSuperAdmin).map(a => a._id),
                { ...data, sync: true }
            )
        ]);
        return {
            created: others.created + supers.created,
            push: Promise.all([others.push, supers.push]).then(([a, b]) => (a || 0) + (b || 0))
        };
    } catch (error) {
        console.error("[notifyAdmins] failed:", error.message);
        return { created: 0, push: Promise.resolve(0) };
    }
};
