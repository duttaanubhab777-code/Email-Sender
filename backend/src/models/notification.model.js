import mongoose from "mongoose";

// Each notification belongs to one recipient. Without readAt it is "unread".
const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        type: { type: String, required: true, trim: true },
        title: { type: String, required: true, trim: true, maxlength: 140 },
        body: { type: String, default: "", trim: true, maxlength: 600 },
        // Frontend page to navigate to (e.g., /approvals)
        link: { type: String, default: "", trim: true, maxlength: 200 },
        readAt: { type: Date, default: null },

        // ---- Important notices sent by Admin (only these trigger a popup) ----
        // When alert = true, keep showing the popup until the user clicks "OK" (ackAt)
        alert: { type: Boolean, default: false },
        ackAt: { type: Date, default: null },
        announcement: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Announcement",
            default: null
        },
        senderName: { type: String, default: "", trim: true, maxlength: 120 }
    },
    { timestamps: true }
);

// For fast unread count + list queries
notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
// For finding unacknowledged popup notices + counting how many saw an announcement
notificationSchema.index({ recipient: 1, alert: 1, ackAt: 1 });
notificationSchema.index({ announcement: 1, ackAt: 1 }, { sparse: true });
// Auto-delete after 60 days (prevents database bloat)
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

export const Notification = mongoose.model("Notification", notificationSchema);
