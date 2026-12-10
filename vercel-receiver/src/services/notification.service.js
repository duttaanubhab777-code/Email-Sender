import { Notification } from "../models/notification.model.js";
import { User } from "../models/user.model.js";
import { pushNotifications } from "./push.service.js";
import { isSyncConfigured, sendSyncNotification, buildSyncCard } from "./sync.service.js";

const clip = (v, n) => String(v ?? "").trim().slice(0, n);

// SYNC_API_KEY না থাকলে Sync DM চুপচাপ বাদ পড়ত — এখন log এ স্পষ্ট দেখা যাবে (প্রতি process এ একবার)
let warnedNoSync = false;
const warnNoSync = () => {
    if (warnedNoSync) return;
    warnedNoSync = true;
    console.warn("[notify->Sync] SYNC_API_KEY is not set in this environment — Sync DMs are skipped");
};

/**
 * recipient দের notification বানায় (database + bell) এবং তাদের ফোনের notification bar এও পাঠায়।
 *
 * notification পাঠানো কখনো মূল কাজ আটকাবে না — error হলে শুধু log হবে।
 * ফেরত দেয়: { created: কতজনের জন্য বানাল, push: Promise<কতগুলো ডিভাইসে পৌঁছাল> }
 * (পুরনো কোড ফেরত মান ব্যবহার করে না, তাই কিছু ভাঙবে না)
 *
 * alert: true মানে Admin এর গুরুত্বপূর্ণ নোটিশ — শুধু এতেই ইউজারের screen এ পপআপ আসে
 * sync: false হলে Sync DM যাবে না (অ্যাপের ভেতরের bell + phone push তখনও যাবে)।
 *       Sync এ মেসেজ যায় শুধু ঘটনাটা যে ইউজারের নিজের — অন্য কারো কার্যকলাপের কপি নয়।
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

        // সব Notification / Alert Sync DM-এও পাঠানো (push-এর সাথে একসাথে await হয় যাতে Vercel waitUntil না কেটে দেয়)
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

        // push ও Sync DM দুটোই একসাথে background-এ চলে; Vercel waitUntil দুটো শেষ হওয়া পর্যন্ত অপেক্ষা করবে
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
