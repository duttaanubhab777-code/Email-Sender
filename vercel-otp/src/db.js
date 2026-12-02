import mongoose from "mongoose";

const DEFAULT_DB = "email_sender";

function buildMongoUri(raw) {
    const uri = String(raw || "").trim();
    if (!uri) throw new Error("MONGODB_URI is not configured");
    const dbName = String(process.env.DB_NAME || DEFAULT_DB).trim();
    const [base, query] = uri.split("?");
    const hasDb = /^mongodb(\+srv)?:\/\/[^/]+\/[^/]+/.test(base);
    if (hasDb) return uri;
    const cleanBase = base.replace(/\/+$/, "");
    return query ? `${cleanBase}/${dbName}?${query}` : `${cleanBase}/${dbName}`;
}

let connecting;
export function connectDB() {
    if (mongoose.connection.readyState === 1) return Promise.resolve();
    connecting ??= mongoose
        .connect(buildMongoUri(process.env.MONGODB_URI), {
            serverSelectionTimeoutMS: 10_000,
            maxPoolSize: 5
        })
        .catch(err => {
            connecting = undefined;
            throw err;
        });
    return connecting;
}
