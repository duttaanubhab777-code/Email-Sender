import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

// Fail with an error after a timeout instead of leaving a stalled query in a permanent loading state.
mongoose.set("bufferTimeoutMS", 15_000);

// Normalize the MongoDB Atlas URI and insert the database name correctly, whether or not it already contains
// a trailing slash or query parameters. Previously, an existing query string could break the connection.
export const buildMongoUri = (raw, dbName = DB_NAME) => {
    const uri = String(raw ?? "").trim().replace(/^["']|["']$/g, "");
    if (!uri) throw new Error("MONGODB_URI is not set");
    const scheme = uri.match(/^mongodb(?:\+srv)?:\/\//);
    if (!scheme) throw new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://");

    const q = uri.indexOf("?");
    const base = q === -1 ? uri : uri.slice(0, q);
    const query = q === -1 ? "" : uri.slice(q);
    const rest = base.slice(scheme[0].length);
    const slash = rest.indexOf("/");
    const hosts = slash === -1 ? rest : rest.slice(0, slash);
    return `${scheme[0]}${hosts}/${dbName}${query}`;
};

const connectDB = async () => {
    try {
        const connectionInstance = await mongoose.connect(
            buildMongoUri(process.env.MONGODB_URI),
            {
                serverSelectionTimeoutMS: 15_000,
                socketTimeoutMS: 45_000
            }
        );
        console.log(
            `\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`
        );
    } catch (error) {
        console.log("MongoDB connection error", error);
        process.exit(1);
    }
};

mongoose.connection.on("disconnected", () =>
    console.warn("[DB] disconnected — driver will try to reconnect")
);
mongoose.connection.on("reconnected", () => console.log("[DB] reconnected"));

/**
 * Ensures that every model's collection and indexes exist and are up to date.
 *
 * This runs:
 *  1. When the server starts, so unique indexes exist before the first request.
 *  2. After the kill switch drops the database. Collections and indexes are removed while the server
 *     remains running. Without this step, the recreated database would operate without indexes
 *     and a manual server restart would be required.
 */
export const prepareDatabase = async () => {
    const models = Object.values(mongoose.models);
    for (const model of models) {
        try {
            await model.createCollection();
        } catch (error) {
            // It is safe to continue if the collection already exists.
            if (error?.codeName !== "NamespaceExists" && error?.code !== 48) {
                console.error(
                    `[DB] createCollection failed for ${model.modelName}:`,
                    error.message
                );
            }
        }
        try {
            await model.syncIndexes();
        } catch (error) {
            console.error(
                `[DB] syncIndexes failed for ${model.modelName}:`,
                error.message
            );
        }
    }
    console.log(`[DB] ready — ${models.length} models synced`);
};

export default connectDB;
