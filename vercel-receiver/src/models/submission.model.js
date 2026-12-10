import mongoose from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const submissionSchema = new mongoose.Schema(
    {
        // Link directly to the API Key collection.
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        apiKey: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ApiKey",
            required: true
        },
        senderName: {
            type: String,
            required: true
        },
        senderEmail: {
            type: String,
            lowercase: true,
            required: true
        },
        receiverEmail: {
            type: String,
            required: true
        },
        subject: {
            type: String
        },
        message: {
            type: String,
            required: true
        },
        ipAddress: {
            type: String,
            default: null
        },
        // Full URL of the page where the form was submitted (including the port for localhost); null for older messages.
        sourceUrl: {
            type: String,
            default: null
        },
        emailTheme: {
            type: String,
            default: "classic",
            trim: true
        },

        // pending = queued or waiting for a retry; sending = currently being delivered,
        // sent = delivered; failed = delivery failed after all attempts (the message remains in the database).
        status: {
            type: String,
            enum: ["pending", "sending", "sent", "failed"],
            default: "pending"
        },
        attempts: { type: Number, default: 0 },
        nextAttemptAt: { type: Date, default: Date.now },
        lockedAt: { type: Date, default: null },
        lastError: { type: String, default: null },
        sentAt: { type: Date, default: null },
        // Unique ID from the form — prevents duplicate email delivery when the same message is retried.
        clientRef: { type: String, default: undefined }
    },
    { timestamps: true }
);

submissionSchema.index({ status: 1, nextAttemptAt: 1 });
submissionSchema.index(
    { apiKey: 1, clientRef: 1 },
    { unique: true, partialFilterExpression: { clientRef: { $type: "string" } } }
);

submissionSchema.plugin(mongooseAggregatePaginate);

export const Submission = mongoose.model("Submission", submissionSchema);
