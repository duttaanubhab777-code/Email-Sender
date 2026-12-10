import { Submission } from "../models/submission.model.js";
import { MailJob } from "../models/mailJob.model.js";
import { User } from "../models/user.model.js";
import { sendEmailService } from "./email.service.js";
import {
    sendMail,
    buildOtpMail,
    buildNotificationMail,
    mailProvider,
    mailConfigProblem
} from "./mailer.service.js";

// ---- How the queue works ----
// 1. When a form is submitted, save the message as "pending" in the database first, then respond to the visitor immediately.
//    OTP and notification emails are also saved to the database (mailjobs) first.
// 2. Delivery is attempted immediately. If it fails, the job returns to "pending" with a short backoff.
// 3. While the server is awake, a worker processes the remaining jobs every 30 seconds.
// 4. 🔑 Render does not run timers while the server is asleep. Whenever the server wakes (form opened, site visit,
//    deployment, or cron), a forced sweep starts after two seconds, bypassing the backoff and processing queued emails.
//    Without this sweep, older messages could remain stuck for hours even after the server woke up.
// 5. A "sending" lock is held during delivery and released later if the server stops unexpectedly.
// Together, these steps provide at-least-once delivery; messages are not silently lost.

const SUB_MAX_ATTEMPTS = 8;
// Retry delays: Render sleeps after 15 minutes, so the initial backoff intervals are kept short.
const SUB_BACKOFF_MS = [10e3, 30e3, 90e3, 300e3, 900e3, 3600e3, 10800e3];

const JOB_MAX_ATTEMPTS = 10;
const JOB_BACKOFF_MS = [5e3, 10e3, 20e3, 40e3, 60e3, 90e3]; // OTP delivery is time-sensitive.

const LOCK_TIMEOUT_MS = 2 * 60 * 1000;
const BOOT_LOCK_TIMEOUT_MS = 45 * 1000; // On startup, locks from the previous process are considered stale.
const SWEEP_EVERY_MS = 30 * 1000;
const WEEK_MS = 7 * 24 * 3600 * 1000;
// The PythonAnywhere free relay usually has one worker, so avoid excessive concurrency.
const MAX_PARALLEL = 2;

const backoff = (list, attempts) => list[Math.min(attempts - 1, list.length - 1)];
const errText = error => String(error.cause || error.message).slice(0, 300);

// Prevent two processes from claiming the same message.
const claim = (Model, id) =>
    Model.findOneAndUpdate(
        { _id: id, status: "pending", nextAttemptAt: { $lte: new Date() } },
        { $set: { status: "sending", lockedAt: new Date() }, $inc: { attempts: 1 } },
        { new: true }
    ).lean();

// ================= Contact form submissions =================

export const deliver = async id => {
    const sub = await claim(Submission, id);
    if (!sub) return false;

    try {
        const owner = await User.findById(sub.user).select("email").lean();
        await sendEmailService({
            senderName: sub.senderName,
            senderEmail: sub.senderEmail,
            toEmail: owner?.email || sub.receiverEmail,
            subject: sub.subject,
            message: sub.message,
            ipAddress: sub.ipAddress || "N/A",
            sourceUrl: sub.sourceUrl || "",
            emailTheme: sub.emailTheme || "classic"
        });
        await Submission.updateOne(
            { _id: sub._id },
            { $set: { status: "sent", sentAt: new Date(), lockedAt: null, lastError: null } }
        );
        return true;
    } catch (error) {
        const giveUp = sub.attempts >= SUB_MAX_ATTEMPTS;
        console.error(`[mail-queue] ${sub._id} attempt ${sub.attempts} failed:`, errText(error));
        await Submission.updateOne(
            { _id: sub._id },
            {
                $set: {
                    status: giveUp ? "failed" : "pending",
                    nextAttemptAt: new Date(Date.now() + backoff(SUB_BACKOFF_MS, sub.attempts)),
                    lockedAt: null,
                    lastError: errText(error)
                }
            }
        ).catch(() => {});
        return false;
    }
};

// Run in the background after the request finishes; this function never throws.
export const deliverInBackground = id => {
    setImmediate(() => {
        deliver(id).catch(e => console.error("[mail-queue] deliver error:", e.message));
    });
};

// ================= OTP and notification emails (MailJob) =================

export const deliverJob = async id => {
    const job = await claim(MailJob, id);
    if (!job) return false;

    // The OTP has expired, so there is no reason to send it.
    if (job.expiresAt <= new Date()) {
        await MailJob.deleteOne({ _id: job._id }).catch(() => {});
        return false;
    }

    try {
        await sendMail({
            to: job.to,
            subject: job.subject,
            html: job.html,
            fromName: job.fromName || undefined,
            replyTo: job.replyTo ? { email: job.replyTo } : undefined
        });
        await MailJob.deleteOne({ _id: job._id }); // Delivered — remove it from the database so the OTP is not retained.
        return true;
    } catch (error) {
        const wait = backoff(JOB_BACKOFF_MS, job.attempts);
        const giveUp = job.attempts >= JOB_MAX_ATTEMPTS;
        console.error(`[mail-queue] job ${job._id} (${job.kind}) attempt ${job.attempts} failed:`, errText(error));
        await MailJob.updateOne(
            { _id: job._id },
            {
                $set: {
                    status: giveUp ? "failed" : "pending",
                    nextAttemptAt: new Date(Date.now() + wait),
                    lockedAt: null,
                    lastError: errText(error)
                }
            }
        ).catch(() => {});
        // If the process is awake, retry immediately instead of waiting for the 30-second sweep.
        if (!giveUp) {
            setTimeout(
                () => deliverJob(job._id).catch(() => {}),
                wait + 200
            ).unref?.();
        }
        return false;
    }
};

// Save the email as pending in the database before attempting delivery.
// When waitMs > 0 (for OTP), wait for up to that duration; the request is considered successful even if delivery is not completed,
// while delivery continues retrying in the background. An error is returned only if saving to the database fails.
export const queueMail = async ({ kind, to, subject, html, fromName, replyTo, ttlMs, waitMs = 0 }) => {
    const job = await MailJob.create({
        kind,
        to,
        subject,
        html,
        fromName: fromName || "",
        replyTo: replyTo || "",
        expiresAt: new Date(Date.now() + ttlMs)
    });

    const run = deliverJob(job._id).catch(e => {
        console.error("[mail-queue] job error:", e.message);
        return false;
    });
    if (!waitMs) return { id: job._id, delivered: false };

    let timer;
    const delivered = await Promise.race([
        run,
        new Promise(resolve => {
            timer = setTimeout(() => resolve(false), waitMs);
        })
    ]);
    clearTimeout(timer);
    return { id: job._id, delivered };
};

const OTP_TTL_PAD_MS = 60 * 1000;

export const queueOtpEmail = ({ to, code, purpose, minutes }) => {
    const { subject, html } = buildOtpMail({ code, purpose, minutes });
    return queueMail({
        kind: "otp",
        to,
        subject,
        html,
        ttlMs: minutes * 60 * 1000 + OTP_TTL_PAD_MS,
        waitMs: 8_000
    });
};

// Replacement for the previous sendNotificationEmail (same signature); it no longer blocks the request and queues the email in the background.
export const sendNotificationEmail = ({ to, subject, heading, lines, danger = false }) => {
    const mail = buildNotificationMail({ subject, heading, lines, danger });
    return queueMail({
        kind: "notify",
        to,
        subject: mail.subject,
        html: mail.html,
        ttlMs: 3 * 24 * 3600 * 1000
    });
};

// ================= sweep =================

let sweeping = false;

// force = true: deliver all pending messages immediately without waiting for backoff, and retry messages marked "failed" within the last 7 days.
// This gives them another chance, so messages are not lost permanently. Used when the server wakes up and by /cron.
// boot = true: the process has just started, so stale "sending" jobs are released sooner.
export const sweep = async ({ force = false, boot = false } = {}) => {
    if (sweeping) return 0;
    sweeping = true;
    let done = 0;
    try {
        const now = new Date();
        const lockCutoff = new Date(Date.now() - (boot ? BOOT_LOCK_TIMEOUT_MS : LOCK_TIMEOUT_MS));

        // Return jobs stuck in "sending" to the queue.
        await Promise.all([
            Submission.updateMany(
                { status: "sending", lockedAt: { $lt: lockCutoff } },
                { $set: { status: "pending", lockedAt: null } }
            ),
            MailJob.updateMany(
                { status: "sending", lockedAt: { $lt: lockCutoff } },
                { $set: { status: "pending", lockedAt: null } }
            )
        ]);

        if (force) {
            await Submission.updateMany(
                { status: "failed", createdAt: { $gte: new Date(Date.now() - WEEK_MS) } },
                { $set: { status: "pending", attempts: SUB_MAX_ATTEMPTS - 1, nextAttemptAt: now } }
            );
            await Submission.updateMany(
                { status: "pending", nextAttemptAt: { $gt: now } },
                { $set: { nextAttemptAt: now } }
            );
            await MailJob.updateMany(
                { status: "failed", expiresAt: { $gt: now } },
                { $set: { status: "pending", attempts: JOB_MAX_ATTEMPTS - 1, nextAttemptAt: now } }
            );
            await MailJob.updateMany(
                { status: "pending", nextAttemptAt: { $gt: now } },
                { $set: { nextAttemptAt: now } }
            );
        }

        // Process OTP and notification emails first because they are time-sensitive, then contact form messages.
        done += await drain(MailJob, deliverJob, "expiresAt", force);
        done += await drain(Submission, deliver, "createdAt", force);
    } catch (error) {
        console.error("[mail-queue] sweep error:", error.message);
    } finally {
        sweeping = false;
    }
    return done;
};

const drain = async (Model, deliverOne, sortField, force) => {
    let done = 0;
    const limit = MAX_PARALLEL * 10;
    for (let round = 0; round < (force ? 10 : 1); round++) {
        const due = await Model.find({ status: "pending", nextAttemptAt: { $lte: new Date() } })
            .sort({ [sortField]: 1 })
            .limit(limit)
            .select("_id")
            .lean();
        if (!due.length) break;

        for (let i = 0; i < due.length; i += MAX_PARALLEL) {
            const batch = due.slice(i, i + MAX_PARALLEL);
            const results = await Promise.all(batch.map(d => deliverOne(d._id)));
            const ok = results.filter(Boolean).length;
            done += ok;
            // If the entire batch fails, the relay is likely unavailable. Stop instead of retrying every job; each job already has its own backoff.
            if (!ok && batch.length > 1) return done;
        }
        if (due.length < limit) break;
    }
    return done;
};

// Queue overview for mobile clients (the /mail-queue route in system.routes.js).
export const queueStats = async () => {
    const count = async Model =>
        Object.fromEntries(
            (await Model.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }])).map(r => [r._id, r.n])
        );
    const [submissions, jobs, recentErrors] = await Promise.all([
        count(Submission),
        count(MailJob),
        Submission.find({ status: { $in: ["pending", "failed"] }, lastError: { $ne: null } })
            .sort({ updatedAt: -1 })
            .limit(5)
            .select("status attempts lastError nextAttemptAt updatedAt")
            .lean()
    ]);
    return {
        provider: mailProvider(),
        configProblem: mailConfigProblem(),
        submissions,
        jobs,
        recentErrors
    };
};

export const startMailQueue = () => {
    // The server has just started (Render woke up or deployed), so process all queued jobs immediately.
    setTimeout(() => sweep({ force: true, boot: true }), 2_000).unref?.();
    setInterval(() => sweep(), SWEEP_EVERY_MS).unref?.();
};
