import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { authorizeExtra } from "../utils/approval.js";
import { normEmail, isEmail } from "../utils/validators.js";
import { normalizeUsername, usernameFromEmail, findFreeUsername } from "../utils/username.js";
import { deleteFromCloudinary, publicIdFromUrl } from "../utils/cloudinary.js";
import { User } from "../models/user.model.js";
import { ApiKey } from "../models/ApiKey.model.js";
import { Submission } from "../models/submission.model.js";
import { Approval } from "../models/approval.model.js";
import { Otp } from "../models/otp.model.js";
import { notifyUser, notifyAdmins } from "../services/notification.service.js";
import { PASSWORD_MIN_LENGTH, USERNAME_REGEX } from "../constants.js";

const SAFE = "-password -refreshToken";

const loadTarget = async (req, id) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid user id");
    if (req.user._id.toString() === id) {
        throw new ApiError(400, "You cannot do this action on yourself");
    }
    const target = await User.findById(id);
    if (!target) throw new ApiError(404, "User not found");
    if (target.isSuperAdmin) throw new ApiError(403, "Super Admin cannot be blocked, deleted or changed");
    return target;
};

// ১. Stats (Admin + Super Admin)
const getAdminStats = asyncHandler(async (req, res) => {
    const [totalUsers, totalAdmins, blockedUsers, totalApiKeys, totalEmails, pendingApprovals] =
        await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: "admin" }),
            User.countDocuments({ isBlocked: true }),
            ApiKey.countDocuments(),
            Submission.countDocuments(),
            req.user.isSuperAdmin
                ? Approval.countDocuments({ status: "pending", expiresAt: { $gt: new Date() } })
                : Promise.resolve(0)
        ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            { totalUsers, totalAdmins, blockedUsers, totalApiKeys, totalEmails, pendingApprovals },
            "Admin stats fetched successfully"
        )
    );
});

// ২. সব ইউজার (Admin + Super Admin)
const getAdminUsers = asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.role === "admin" || req.query.role === "user") filter.role = req.query.role;
    if (req.query.blocked === "true") filter.isBlocked = true;

    const users = await User.find(filter).select(SAFE).sort({ createdAt: -1 });
    return res.status(200).json(new ApiResponse(200, users, "All users fetched successfully"));
});

// ৩. Block / Unblock (সাধারণ ইউজার: সরাসরি। অন্য Admin: Super Admin এর permission)
const toggleBlockUser = asyncHandler(async (req, res) => {
    const target = await loadTarget(req, req.params.id);

    const wanted =
        typeof req.body.isBlocked === "boolean" ? req.body.isBlocked : !target.isBlocked;

    if (target.role === "admin") {
        await authorizeExtra(req, "block_admin", String(target._id));
    }

    target.isBlocked = wanted;
    if (wanted) target.refreshToken = undefined; // block হলে সাথে সাথে session শেষ
    await target.save({ validateBeforeSave: false });
    if (wanted)
        await User.updateOne({ _id: target._id }, { $set: { refreshSessions: [] } });

    notifyAdmins(
        {
            type: wanted ? "user_blocked" : "user_unblocked",
            title: wanted ? "User blocked" : "User unblocked",
            body: `${target.fullName} (${target.email}) by ${req.user.fullName}`,
            link: "/admin/users"
        },
        { exclude: [req.user._id] }
    );

    return res.status(200).json(
        new ApiResponse(
            200,
            { _id: target._id, isBlocked: target.isBlocked },
            `User successfully ${wanted ? "blocked" : "unblocked"}`
        )
    );
});

// ৪. User delete (সাধারণ ইউজার: সরাসরি। অন্য Admin: Super Admin এর permission)
const deleteUser = asyncHandler(async (req, res) => {
    const target = await loadTarget(req, req.params.id);

    if (target.role === "admin") {
        await authorizeExtra(req, "delete_admin", String(target._id));
    }

    await Promise.all([
        ApiKey.deleteMany({ user: target._id }),
        Submission.deleteMany({ user: target._id }),
        Otp.deleteMany({ email: target.email })
    ]);
    if (target.avatar) await deleteFromCloudinary(publicIdFromUrl(target.avatar));
    await target.deleteOne();

    notifyAdmins(
        {
            type: "user_deleted",
            title: "User deleted",
            body: `${target.fullName} (${target.email}) by ${req.user.fullName}`,
            link: "/admin/users"
        },
        { exclude: [req.user._id] }
    );

    return res.status(200).json(new ApiResponse(200, { _id: target._id }, "User deleted successfully"));
});

// ৫. আগের ইউজারকে Admin বানানো (Super Admin সরাসরি / Admin permission নিয়ে)
const makeAdmin = asyncHandler(async (req, res) => {
    const email = normEmail(req.body.targetEmail);
    if (!isEmail(email)) throw new ApiError(400, "Target email is required");

    const target = await User.findOne({ email });
    if (!target) throw new ApiError(404, "User with this email not found");
    if (target.role === "admin") throw new ApiError(409, "User is already an admin");

    await authorizeExtra(req, "make_admin", email);

    target.role = "admin";
    await target.save({ validateBeforeSave: false });

    notifyUser(target._id, {
        type: "role_changed",
        title: "You are now an admin",
        body: `Granted by ${req.user.fullName}`,
        link: "/admin/stats"
    });
    notifyAdmins(
        {
            type: "admin_added",
            title: "New admin",
            body: `${target.fullName} (${target.email}) was made admin by ${req.user.fullName}`,
            link: "/admin/users"
        },
        { exclude: [req.user._id, target._id] }
    );

    return res.status(200).json(
        new ApiResponse(200, await User.findById(target._id).select(SAFE), "Successfully made the user an admin")
    );
});

// ৬. একদম নতুন Admin account বানানো
const createAdmin = asyncHandler(async (req, res) => {
    const fullName = String(req.body.fullName ?? "").trim();
    const email = normEmail(req.body.email);
    const { password } = req.body;

    if (!fullName || !isEmail(email) || !password) {
        throw new ApiError(400, "fullName, a valid email and password are required");
    }
    if (String(password).length < PASSWORD_MIN_LENGTH) {
        throw new ApiError(400, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`);
    }
    if (await User.exists({ email })) throw new ApiError(409, "User with this email already exists");

    let username = normalizeUsername(req.body.username);
    if (username) {
        if (!USERNAME_REGEX.test(username)) throw new ApiError(400, "Invalid username");
        if (await User.exists({ username })) throw new ApiError(409, "Username already taken");
    } else {
        username = await findFreeUsername(usernameFromEmail(email));
    }

    await authorizeExtra(req, "create_admin", email);

    const admin = await User.create({
        fullName,
        email,
        username,
        password,
        role: "admin",
        ipAddress: req.ip
    });

    notifyAdmins(
        {
            type: "admin_added",
            title: "New admin created",
            body: `${admin.fullName} (${admin.email}) by ${req.user.fullName}`,
            link: "/admin/users"
        },
        { exclude: [req.user._id, admin._id] }
    );

    return res
        .status(201)
        .json(new ApiResponse(201, await User.findById(admin._id).select(SAFE), "Admin created successfully"));
});

// ৭. Admin থেকে সাধারণ ইউজার করে দেওয়া
const removeAdmin = asyncHandler(async (req, res) => {
    const email = normEmail(req.body.targetEmail);
    const target = await User.findOne({ email });
    if (!target) throw new ApiError(404, "User with this email not found");

    await loadTarget(req, String(target._id)); // self / super admin চেক
    if (target.role !== "admin") throw new ApiError(409, "User is not an admin");

    await authorizeExtra(req, "remove_admin", String(target._id));

    target.role = "user";
    await target.save({ validateBeforeSave: false });

    notifyUser(target._id, {
        type: "role_changed",
        title: "Your admin role was removed",
        body: `Changed by ${req.user.fullName}`,
        link: "/users/dashboard"
    });

    return res.status(200).json(
        new ApiResponse(200, await User.findById(target._id).select(SAFE), "Admin role removed")
    );
});

// regex এ ব্যবহারের আগে বিশেষ চিহ্ন escape (search injection আটকাতে)
const escapeRegex = v => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pageParams = query => {
    const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    return { limit, page, skip: (page - 1) * limit };
};

// ৮. সব ইউজারের email + API key (Admin + Super Admin দুজনেই দেখতে পারবে)
const getUserDirectory = asyncHandler(async (req, res) => {
    const { limit, page, skip } = pageParams(req.query);
    const q = String(req.query.q ?? "").trim().slice(0, 60);

    const filter = {};
    if (req.query.role === "admin" || req.query.role === "user") filter.role = req.query.role;
    if (q) {
        const rx = new RegExp(escapeRegex(q), "i");
        const keyOwners = await ApiKey.find({ $or: [{ key: rx }, { name: rx }] }).distinct("user");
        filter.$or = [
            { fullName: rx },
            { username: rx },
            { email: rx },
            { _id: { $in: keyOwners } }
        ];
    }

    const [users, total] = await Promise.all([
        User.find(filter)
            .select("fullName username email avatar role isSuperAdmin isBlocked createdAt")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        User.countDocuments(filter)
    ]);

    const keys = await ApiKey.find({ user: { $in: users.map(u => u._id) } })
        .select("user name key isActive usageCount createdAt")
        .sort({ createdAt: -1 })
        .lean();

    const byUser = new Map();
    for (const k of keys) {
        const id = String(k.user);
        if (!byUser.has(id)) byUser.set(id, []);
        byUser.get(id).push({
            _id: k._id,
            name: k.name,
            key: k.key,
            isActive: k.isActive,
            usageCount: k.usageCount,
            createdAt: k.createdAt
        });
    }

    const items = users.map(u => ({ ...u, apiKeys: byUser.get(String(u._id)) || [] }));
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res
        .status(200)
        .json(new ApiResponse(200, { items, total, page, limit, totalPages }, "User directory fetched successfully"));
});

// ৯. সব ইউজারের login history (IP + সময়) — নতুনটা আগে (Admin + Super Admin)
const getLoginHistory = asyncHandler(async (req, res) => {
    const { limit, page, skip } = pageParams(req.query);
    const q = String(req.query.q ?? "").trim().slice(0, 60);

    const match = { "loginHistory.0": { $exists: true } };
    if (mongoose.isValidObjectId(req.query.userId)) {
        match._id = new mongoose.Types.ObjectId(req.query.userId);
    }
    if (q) {
        const rx = new RegExp(escapeRegex(q), "i");
        match.$or = [{ fullName: rx }, { username: rx }, { email: rx }, { "loginHistory.ipAddress": rx }];
    }

    // search IP দিয়ে হলে শুধু মিলে যাওয়া IP এর এন্ট্রি দেখানো
    const ipRx = q ? new RegExp(escapeRegex(q), "i") : null;

    const [result] = await User.aggregate([
        { $match: match },
        { $unwind: "$loginHistory" },
        ...(ipRx
            ? [
                  {
                      $match: {
                          $or: [
                              { fullName: ipRx },
                              { username: ipRx },
                              { email: ipRx },
                              { "loginHistory.ipAddress": ipRx }
                          ]
                      }
                  }
              ]
            : []),
        { $sort: { "loginHistory.loginTime": -1 } },
        {
            $facet: {
                items: [
                    { $skip: skip },
                    { $limit: limit },
                    {
                        $project: {
                            _id: 0,
                            userId: "$_id",
                            fullName: 1,
                            username: 1,
                            email: 1,
                            avatar: 1,
                            role: 1,
                            isSuperAdmin: 1,
                            isBlocked: 1,
                            ipAddress: "$loginHistory.ipAddress",
                            loginTime: "$loginHistory.loginTime"
                        }
                    }
                ],
                total: [{ $count: "n" }]
            }
        }
    ]);

    const total = result?.total?.[0]?.n ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { items: result?.items ?? [], total, page, limit, totalPages },
                "Login history fetched successfully"
            )
        );
});

// ১০. সব ইউজারের পাঠানো/পাওয়া email (Admin + Super Admin) — IP, sender, message সহ
const getAllEmails = asyncHandler(async (req, res) => {
    const { limit, page, skip } = pageParams(req.query);
    const q = String(req.query.q ?? "").trim().slice(0, 60);

    const filter = {};
    if (req.query.status === "sent" || req.query.status === "failed") filter.status = req.query.status;
    else if (req.query.status === "pending") filter.status = { $in: ["pending", "sending"] };
    if (mongoose.isValidObjectId(req.query.userId)) filter.user = req.query.userId;

    if (q) {
        const rx = new RegExp(escapeRegex(q), "i");
        const owners = await User.find({ $or: [{ fullName: rx }, { username: rx }, { email: rx }] }).distinct("_id");
        filter.$or = [
            { senderName: rx },
            { senderEmail: rx },
            { receiverEmail: rx },
            { subject: rx },
            { message: rx },
            { ipAddress: rx },
            { sourceUrl: rx },
            { user: { $in: owners } }
        ];
    }

    const [items, total, sent, failed] = await Promise.all([
        Submission.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("user", "fullName username email avatar")
            .populate("apiKey", "name")
            .lean(),
        Submission.countDocuments(filter),
        Submission.countDocuments({ ...filter, status: "sent" }),
        Submission.countDocuments({ ...filter, status: "failed" })
    ]);

    const data = items.map(s => ({
        _id: s._id,
        senderName: s.senderName,
        senderEmail: s.senderEmail,
        receiverEmail: s.receiverEmail,
        subject: s.subject,
        message: s.message,
        ipAddress: s.ipAddress,
        sourceUrl: s.sourceUrl || null,
        status: s.status,
        createdAt: s.createdAt,
        owner: s.user
            ? {
                  _id: s.user._id,
                  fullName: s.user.fullName,
                  username: s.user.username,
                  email: s.user.email,
                  avatar: s.user.avatar
              }
            : null,
        apiKeyName: s.apiKey?.name ?? "Deleted key"
    }));

    return res.status(200).json(
        new ApiResponse(
            200,
            { items: data, total, sent, failed, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
            "Emails fetched successfully"
        )
    );
});


// ১১. অ্যাডভান্সড অ্যানালিটিক্স — গ্রাফ, ট্রেন্ড, টপ ইউজার/কি ও স্মার্ট ইনসাইটস (Admin + Super Admin)
const getAdminAnalytics = asyncHandler(async (req, res) => {
    const rawDays = parseInt(req.query.days, 10);
    const days = [7, 14, 30, 90].includes(rawDays) ? rawDays : 30;

    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const startDate = new Date(todayUtc);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

    const prevStartDate = new Date(startDate);
    prevStartDate.setUTCDate(prevStartDate.getUTCDate() - days);

    const [
        totalUsers,
        totalAdmins,
        blockedUsers,
        totalApiKeys,
        activeApiKeys,
        totalEmails,
        pendingApprovals,
        statusAgg,
        dailyEmailAgg,
        dailyUserAgg,
        prevEmailsCount,
        prevUsersCount,
        usersBeforeStart,
        hourlyAgg,
        topSendersAgg,
        topKeysDocs,
        recentEmailsDocs,
        recentLoginsAgg
    ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: "admin" }),
        User.countDocuments({ isBlocked: true }),
        ApiKey.countDocuments(),
        ApiKey.countDocuments({ isActive: true }),
        Submission.countDocuments(),
        req.user.isSuperAdmin
            ? Approval.countDocuments({ status: "pending", expiresAt: { $gt: now } })
            : Promise.resolve(0),
        Submission.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ]),
        Submission.aggregate([
            { $match: { createdAt: { $gte: startDate } } },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
                    total: { $sum: 1 },
                    sent: { $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] } },
                    failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
                    pending: {
                        $sum: {
                            $cond: [{ $in: ["$status", ["pending", "sending"]] }, 1, 0]
                        }
                    }
                }
            },
            { $sort: { _id: 1 } }
        ]),
        User.aggregate([
            { $match: { createdAt: { $gte: startDate } } },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]),
        Submission.countDocuments({ createdAt: { $gte: prevStartDate, $lt: startDate } }),
        User.countDocuments({ createdAt: { $gte: prevStartDate, $lt: startDate } }),
        User.countDocuments({ createdAt: { $lt: startDate } }),
        Submission.aggregate([
            { $match: { createdAt: { $gte: startDate } } },
            { $group: { _id: { $hour: { date: "$createdAt", timezone: "UTC" } }, count: { $sum: 1 } } }
        ]),
        Submission.aggregate([
            { $match: { createdAt: { $gte: startDate } } },
            {
                $group: {
                    _id: "$user",
                    total: { $sum: 1 },
                    sent: { $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] } },
                    failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } }
                }
            },
            { $sort: { total: -1 } },
            { $limit: 6 },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "u"
                }
            },
            { $unwind: { path: "$u", preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    _id: 1,
                    total: 1,
                    sent: 1,
                    failed: 1,
                    fullName: { $ifNull: ["$u.fullName", "Deleted user"] },
                    username: { $ifNull: ["$u.username", "deleted"] },
                    email: { $ifNull: ["$u.email", ""] },
                    avatar: "$u.avatar"
                }
            }
        ]),
        ApiKey.find()
            .sort({ usageCount: -1 })
            .limit(6)
            .populate("user", "fullName username email")
            .select("name usageCount isActive createdAt user")
            .lean(),
        Submission.find()
            .sort({ createdAt: -1 })
            .limit(6)
            .populate("user", "fullName username email avatar")
            .select("senderName senderEmail subject status createdAt user")
            .lean(),
        User.aggregate([
            { $match: { "loginHistory.0": { $exists: true } } },
            { $unwind: "$loginHistory" },
            { $sort: { "loginHistory.loginTime": -1 } },
            { $limit: 6 },
            {
                $project: {
                    _id: 0,
                    userId: "$_id",
                    fullName: 1,
                    username: 1,
                    email: 1,
                    avatar: 1,
                    ipAddress: "$loginHistory.ipAddress",
                    loginTime: "$loginHistory.loginTime"
                }
            }
        ])
    ]);

    const statusMap = { sent: 0, failed: 0, pending: 0, sending: 0 };
    for (const s of statusAgg) {
        if (s._id in statusMap) statusMap[s._id] = s.count;
    }
    const statusBreakdown = {
        sent: statusMap.sent,
        failed: statusMap.failed,
        pending: statusMap.pending + statusMap.sending
    };

    const emailByDate = new Map(dailyEmailAgg.map(d => [d._id, d]));
    const userByDate = new Map(dailyUserAgg.map(d => [d._id, d.count]));

    const emailSeries = [];
    const userSeries = [];
    let runningUsers = usersBeforeStart;
    let emailsInRange = 0;
    let newUsersInRange = 0;
    let peakDay = { date: null, count: 0 };

    for (let i = 0; i < days; i++) {
        const dt = new Date(startDate);
        dt.setUTCDate(startDate.getUTCDate() + i);
        const key = dt.toISOString().slice(0, 10);
        const e = emailByDate.get(key) || { total: 0, sent: 0, failed: 0, pending: 0 };
        const u = userByDate.get(key) || 0;

        runningUsers += u;
        emailsInRange += e.total;
        newUsersInRange += u;
        if (e.total >= peakDay.count) peakDay = { date: key, count: e.total };

        emailSeries.push({
            date: key,
            total: e.total,
            sent: e.sent,
            failed: e.failed,
            pending: e.pending
        });
        userSeries.push({
            date: key,
            newUsers: u,
            cumulativeUsers: runningUsers
        });
    }

    const hourMap = new Map(hourlyAgg.map(h => [h._id, h.count]));
    const hourlyActivity = [];
    let peakHour = { hour: 0, count: 0 };
    for (let h = 0; h < 24; h++) {
        const count = hourMap.get(h) || 0;
        if (count > peakHour.count) peakHour = { hour: h, count };
        hourlyActivity.push({ hour: h, label: `${String(h).padStart(2, "0")}:00`, count });
    }

    const deliveryRate =
        totalEmails > 0 ? Math.round((statusBreakdown.sent / totalEmails) * 1000) / 10 : 100;
    const failureRate =
        totalEmails > 0 ? Math.round((statusBreakdown.failed / totalEmails) * 1000) / 10 : 0;

    const pctDelta = (curr, prev) => {
        if (prev === 0) return curr > 0 ? 100 : 0;
        return Math.round(((curr - prev) / prev) * 100);
    };
    const emailGrowthPct = pctDelta(emailsInRange, prevEmailsCount);
    const userGrowthPct = pctDelta(newUsersInRange, prevUsersCount);

    // Smart platform insights
    const insights = [];
    if (totalEmails > 0 && deliveryRate >= 95) {
        insights.push({
            tone: "green",
            icon: "checkCircle",
            title: "Excellent delivery health",
            text: `${deliveryRate}% of all emails delivered cleanly across the platform.`
        });
    } else if (totalEmails > 0 && failureRate >= 10) {
        insights.push({
            tone: "red",
            icon: "alert",
            title: "Elevated failure rate detected",
            text: `${failureRate}% of emails failed (${statusBreakdown.failed} total). Check SMTP relay or key activity.`
        });
    }
    if (emailGrowthPct > 15 && emailsInRange > 0) {
        insights.push({
            tone: "blue",
            icon: "trendingUp",
            title: "Traffic momentum up",
            text: `Email volume grew +${emailGrowthPct}% in the last ${days} days compared to the prior period.`
        });
    } else if (emailGrowthPct < -15 && prevEmailsCount > 0) {
        insights.push({
            tone: "amber",
            icon: "trendingDown",
            title: "Traffic slowdown",
            text: `Email volume is down ${Math.abs(emailGrowthPct)}% over the last ${days} days.`
        });
    }
    if (req.user.isSuperAdmin && pendingApprovals > 0) {
        insights.push({
            tone: "amber",
            icon: "shieldCheck",
            title: `${pendingApprovals} pending approval${pendingApprovals === 1 ? "" : "s"}`,
            text: "Admin permission requests are waiting for your review."
        });
    }
    if (peakHour.count > 0) {
        insights.push({
            tone: "blue",
            icon: "clock",
            title: `Peak traffic around ${String(peakHour.hour).padStart(2, "0")}:00 UTC`,
            text: `${peakHour.count} emails processed in the busiest hour over the last ${days} days.`
        });
    }
    if (blockedUsers > 0) {
        insights.push({
            tone: "red",
            icon: "ban",
            title: `${blockedUsers} blocked account${blockedUsers === 1 ? "" : "s"}`,
            text: `${Math.round((blockedUsers / Math.max(1, totalUsers)) * 100)}% of registered users are currently restricted.`
        });
    }

    const topApiKeys = topKeysDocs.map(k => ({
        _id: k._id,
        name: k.name,
        usageCount: k.usageCount || 0,
        isActive: !!k.isActive,
        ownerName: k.user?.fullName || "Deleted user",
        ownerEmail: k.user?.email || ""
    }));

    const recentEmails = recentEmailsDocs.map(m => ({
        _id: m._id,
        senderName: m.senderName,
        senderEmail: m.senderEmail,
        subject: m.subject || "(No subject)",
        status: m.status,
        createdAt: m.createdAt,
        ownerName: m.user?.fullName || "Deleted user"
    }));

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                rangeDays: days,
                summary: {
                    totalUsers,
                    totalAdmins,
                    blockedUsers,
                    activeUsers: Math.max(0, totalUsers - blockedUsers),
                    totalApiKeys,
                    activeApiKeys,
                    totalEmails,
                    pendingApprovals,
                    emailsInRange,
                    prevEmailsCount,
                    emailGrowthPct,
                    newUsersInRange,
                    prevUsersCount,
                    userGrowthPct,
                    deliveryRate,
                    failureRate,
                    avgEmailsPerUser: totalUsers > 0 ? Math.round((totalEmails / totalUsers) * 10) / 10 : 0,
                    peakDay,
                    peakHour
                },
                statusBreakdown,
                emailSeries,
                userSeries,
                hourlyActivity,
                topSenders: topSendersAgg,
                topApiKeys,
                recentEmails,
                recentLogins: recentLoginsAgg,
                insights
            },
            "Admin analytics fetched successfully"
        )
    );
});

export {
    getAllEmails,
    getAdminStats,
    getAdminAnalytics,
    getAdminUsers,
    toggleBlockUser,
    deleteUser,
    makeAdmin,
    createAdmin,
    removeAdmin,
    getUserDirectory,
    getLoginHistory
};
