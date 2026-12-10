import mongoose from "mongoose";

// Tracks PDF downloads of the /docs book; visible only to Admins and Super Admins.
// Uses a single document (key = "readme"); daily counts are stored in daily.{YYYY-MM-DD}.
const docStatSchema = new mongoose.Schema(
    {
        key: { type: String, default: "readme", unique: true },
        downloads: { type: Number, default: 0 },
        daily: { type: mongoose.Schema.Types.Mixed, default: {} },
        lastDownloadAt: { type: Date }
    },
    { timestamps: true, minimize: false }
);

export const DocStat = mongoose.model("DocStat", docStatSchema);
