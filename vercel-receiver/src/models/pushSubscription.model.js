import mongoose from "mongoose";

// Push subscription for each of a user's devices/browsers (one user can have multiple devices)
const pushSubscriptionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        // Push service endpoint URL — unique per device
        endpoint: { type: String, required: true, unique: true, maxlength: 1000 },
        keys: {
            p256dh: { type: String, required: true, maxlength: 200 },
            auth: { type: String, required: true, maxlength: 100 }
        },
        userAgent: { type: String, default: "", maxlength: 300 }
    },
    { timestamps: true }
);

// updatedAt is refreshed whenever the app is opened. Devices unused for 90 days are removed automatically.
pushSubscriptionSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const PushSubscription = mongoose.model("PushSubscription", pushSubscriptionSchema);
