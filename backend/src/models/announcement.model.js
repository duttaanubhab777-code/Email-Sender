import mongoose from "mongoose";

export const AUDIENCES = Object.freeze(["users", "everyone", "admins", "user"]);

// Record of an important notice sent by an Admin (sender, audience, and delivery and read counts).
const announcementSchema = new mongoose.Schema(
    {
        sentBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        senderName: { type: String, default: "", trim: true, maxlength: 120 },
        title: { type: String, required: true, trim: true, maxlength: 80 },
        message: { type: String, required: true, trim: true, maxlength: 500 },
        audience: { type: String, enum: AUDIENCES, required: true },
        // Target user's email when audience is "user"
        targetEmail: { type: String, default: "", lowercase: true, trim: true },
        recipientCount: { type: Number, default: 0 },
        pushSent: { type: Number, default: 0 } // Number of devices where the mobile notification bar push was delivered
    },
    { timestamps: true }
);

announcementSchema.index({ createdAt: -1 });

export const Announcement = mongoose.model("Announcement", announcementSchema);
