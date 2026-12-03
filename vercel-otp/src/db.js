import mongoose from "mongoose";

// Exact same DB name as backend/src/constants.js ("email-sender" with hyphen!)
const DEFAULT_DB = "email-sender";

function buildMongoUri(raw) {
    const uri = String(raw ?? "").trim().replace(/^["']|["']$/g, "");
    if (!uri) throw new Error("MONGODB_URI is not configured");
    const scheme = uri.match(/^mongodb(?:\+srv)?:\/\//);
    if (!scheme) throw new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://");

    const dbName = String(process.env.DB_NAME || DEFAULT_DB).trim();
    const q = uri.indexOf("?");
    const base = q === -1 ? uri : uri.slice(0, q);
    const query = q === -1 ? "" : uri.slice(q);
    const rest = base.slice(scheme[0].length);
    const slash = rest.indexOf("/");
    const hosts = slash === -1 ? rest : rest.slice(0, slash);
    return `${scheme[0]}${hosts}/${dbName}${query}`;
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
