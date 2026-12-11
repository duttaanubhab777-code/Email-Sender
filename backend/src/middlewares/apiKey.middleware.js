import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiKey } from "../models/ApiKey.model.js";
import { Submission } from "../models/submission.model.js";

const verifyApiKey = asyncHandler(async (req, res, next) => {
    const providedKey =
        req.header("x-api-key") || req.body?.access_key || req.query.apiKey;

    if (!providedKey) {
        throw new ApiError(401, "API Key is missing in the request header");
    }

    // 2. Look up this Key in the database and populate the owner's user data
    const apiKeyDoc = await ApiKey.findOne({ key: providedKey }).populate(
        "user",
        "fullName email monthlyEmailLimit isBlocked"
    );

    if (!apiKeyDoc) {
        throw new ApiError(401, "Invalid API Key");
    }

    // 3. Is the Key paused or disabled?
    if (!apiKeyDoc.isActive) {
        throw new ApiError(
            403,
            "This API Key is disabled. Please enable it from your dashboard."
        );
    }

    // 4. Reject if the owner is blocked or has reached this month's limit (stored in user.monthlyEmailLimit)
    if (!apiKeyDoc.user || apiKeyDoc.user.isBlocked) {
        throw new ApiError(
            403,
            "This API Key owner is not allowed to send emails"
        );
    }

    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);

    const usedThisMonth = await Submission.countDocuments({
        user: apiKeyDoc.user._id,
        createdAt: { $gte: monthStart }
    });

    if (usedThisMonth >= apiKeyDoc.user.monthlyEmailLimit) {
        throw new ApiError(
            429,
            "Monthly email limit exceeded. Please upgrade your plan."
        );
    }

    // Attach the validated data to the request for the next controller.
    req.apiKey = apiKeyDoc;
    req.user = apiKeyDoc.user; // Identifies the user whose API key is sending the email.

    // Guard checks passed; hand off to the actual controller (email sending logic)
    next();
});

export { verifyApiKey };
