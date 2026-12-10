import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiKey } from "../models/ApiKey.model.js";
import { notifyUser } from "../services/notification.service.js";
import { isLeadTheme } from "../services/leadEmailThemes.js";

// ১. নতুন API Key তৈরি করার কন্ট্রোলার
const createApiKey = asyncHandler(async (req, res) => {
    // ফ্রন্টএন্ড থেকে ইউজার প্রজেক্টের একটা নাম দেবে (যেমন: "My Portfolio Site")
    const { name } = req.body;

    if (!name?.trim()) {
        throw new ApiError(400, "Project name is required for the API Key");
    }

    // ডেটাবেসে Key সেভ করা (আসল স্ট্রিংটা মডেল নিজে থেকেই জেনারেট করে নেবে)
    const newApiKey = await ApiKey.create({
        user: req.user._id, // লগ-ইন করা ইউজারের আইডি
        name: name
    });

    if (!newApiKey) {
        throw new ApiError(500, "Something went wrong while generating API Key");
    }

    notifyUser(req.user._id, {
        type: "api_key_created",
        title: "API key created",
        body: String(name).trim().slice(0, 80),
        link: "/apiKeys/all"
    });

    return res.status(201).json(
        new ApiResponse(201, newApiKey, "API Key generated successfully!")
    );
});

// ২. ইউজারের সমস্ত API Key দেখানোর কন্ট্রোলার
const getUserApiKeys = asyncHandler(async (req, res) => {
    // লগ-ইন করা ইউজারের আইডি দিয়ে ডেটাবেস থেকে তার সব Key খুঁজে বের করা
    // .sort({ createdAt: -1 }) দেওয়া হলো যাতে নতুন তৈরি করা Key লিস্টের একদম ওপরে থাকে
    const apiKeys = await ApiKey.find({ user: req.user._id }).sort({ createdAt: -1 });

    if (!apiKeys) {
        throw new ApiError(404, "No API Keys found for this user");
    }

    return res.status(200).json(
        new ApiResponse(200, apiKeys, "User API Keys fetched successfully")
    );
});

// ৩. API Key ডিলিট করার কন্ট্রোলার
const deleteApiKey = asyncHandler(async (req, res) => {
    // ফ্রন্টএন্ড থেকে যে Key-টা ডিলিট করতে হবে, তার আইডিটা URL থেকে আসবে
    const { keyId } = req.params;

    if (!keyId) {
        throw new ApiError(400, "API Key ID is required");
    }

    // Key-টা খুঁজে ডিলিট করা
    const deletedKey = await ApiKey.findOneAndDelete({
        _id: keyId,
        user: req.user._id // 🌟 সিকিউরিটি চেক: Key-টা যেন এই ইউজারেরই হয়!
    });

    if (!deletedKey) {
        throw new ApiError(404, "API Key not found or you are not authorized to delete it");
    }

    notifyUser(req.user._id, {
        type: "api_key_deleted",
        title: "API key deleted",
        body: deletedKey.name,
        link: "/apiKeys/all"
    });

    return res.status(200).json(
        new ApiResponse(200, {}, "API Key deleted successfully")
    );
});

// 4. Controller for updating an API key's Gmail email-template theme.
const updateApiKeyTheme = asyncHandler(async (req, res) => {
    const { keyId } = req.params;
    const rawTheme = typeof req.body?.emailTheme === "string" ? req.body.emailTheme.trim().toLowerCase() : "";

    if (!keyId) {
        throw new ApiError(400, "API Key ID is required");
    }
    if (!isLeadTheme(rawTheme) && !/^[a-z0-9_-]{2,40}$/.test(rawTheme)) {
        throw new ApiError(400, "Invalid email template theme");
    }

    const updatedKey = await ApiKey.findOneAndUpdate(
        { _id: keyId, user: req.user._id },
        { $set: { emailTheme: rawTheme } },
        { new: true }
    );

    if (!updatedKey) {
        throw new ApiError(404, "API Key not found or you are not authorized to update it");
    }

    return res.status(200).json(
        new ApiResponse(200, updatedKey, "Email template theme updated")
    );
});

// Update the export list with the new controller.
export { createApiKey, getUserApiKeys, deleteApiKey, updateApiKeyTheme };
