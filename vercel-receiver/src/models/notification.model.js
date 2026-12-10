import mongoose from "mongoose";

// Each notification belongs to one recipient. If readAt is unset, the notification is "unread".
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
        // Frontend page to open (for example, /approvals).
        link: { type: String, default: "", trim: true, maxlength: 200 },
        readAt: { type: Date, default: null },

        // ---- Important notices sent by an Admin (only these trigger a popup) ----
        // When alert = true, show the popup repeatedly until the user clicks "OK" (ackAt is set).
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

// Speed up unread-count and notification-list queries.
notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
// Find notices still awaiting popup acknowledgement and count how many users acknowledged an announcement.
notificationSchema.index({ recipient: 1, alert: 1, ackAt: 1 });
notificationSchema.index({ announcement: 1, ackAt: 1 }, { sparse: true });
// Automatically delete notifications after 60 days to prevent unnecessary database growth.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

export const Notification = mongoose.model("Notification", notificationSchema);
