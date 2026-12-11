import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiKey } from "../models/ApiKey.model.js";
import { notifyUser } from "../services/notification.service.js";
import { isLeadTheme } from "../services/leadEmailThemes.js";

// 1. Controller to create a new API Key
const createApiKey = asyncHandler(async (req, res) => {
    // User provides a project name from the frontend (e.g., "My Portfolio Site")
    const { name } = req.body;

    if (!name?.trim()) {
        throw new ApiError(400, "Project name is required for the API Key");
    }

    // Save Key to the database (the model generates the actual key string automatically)
    const newApiKey = await ApiKey.create({
        user: req.user._id, // Logged-in user's ID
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

// 2. Controller to list all API Keys for the user
const getUserApiKeys = asyncHandler(async (req, res) => {
    // Fetch all Keys belonging to the logged-in user from the database
    // .sort({ createdAt: -1 }) puts newly created Keys at the top of the list
    const apiKeys = await ApiKey.find({ user: req.user._id }).sort({ createdAt: -1 });

    if (!apiKeys) {
        throw new ApiError(404, "No API Keys found for this user");
    }

    return res.status(200).json(
        new ApiResponse(200, apiKeys, "User API Keys fetched successfully")
    );
});

// 3. Controller to delete an API Key
const deleteApiKey = asyncHandler(async (req, res) => {
    // The ID of the Key to delete comes from the URL params
    const { keyId } = req.params;

    if (!keyId) {
        throw new ApiError(400, "API Key ID is required");
    }

    // Find and delete the Key
    const deletedKey = await ApiKey.findOneAndDelete({
        _id: keyId,
        user: req.user._id // 🌟 Security check: ensure the Key belongs to this user!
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
