import mongoose from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import crypto from "crypto";

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true
        },
        fullName: {
            type: String,
            required: true,
            trim: true,
            index: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true
        },

        avatar: {
            type: String //cloudnary URL
        },

        ipAddress: {
            type: String,
            default: null
        },
        loginHistory: {
            type: [
                {
                    ipAddress: { type: String },
                    loginTime: { type: Date, default: Date.now }
                }
            ],
            select: false
        },
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user",
            index: true
        },
        isSuperAdmin: {
            type: Boolean,
            default: false
        },
        isBlocked: {
            type: Boolean,
            default: false
        },

        apiKey: {
            type: String,

            unique: true,
            sparse: true // if apikey then not check the unique
        },
        monthlyEmailLimit: {
            type: Number,
            default: 500
        },

        // Legacy single-session field, retained only for users who logged in before; new code no longer writes to it.
        refreshToken: {
            type: String
        },

        // Each device or browser has its own session; logging in on one device does not log out other devices.
        // Store the token's SHA-256 hash rather than the token itself, so a database leak does not expose active tokens.
        refreshSessions: {
            type: [
                {
                    _id: false,
                    sid: { type: String, required: true },
                    hash: { type: String, required: true },
                    prevHash: String, // Token used immediately before rotation; it can be used if the response is lost.
                    rotatedAt: Date,
                    expiresAt: { type: Date, required: true },
                    createdAt: { type: Date, default: Date.now }
                }
            ],
            default: [],
            select: false
        }
    },
    { timestamps: true }
);

userSchema.pre("save", async function () {
    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();

    if (this.isNew && superAdminEmail && this.email === superAdminEmail) {
        this.role = "admin";
        this.isSuperAdmin = true;
    }

    // When registering with an OTP, the password is already hashed, so it must not be hashed again.
    if (!this.isModified("password") || this.$locals.skipHash) return;

    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

userSchema.methods.genarateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            username: this.username,
            fullName: this.fullName
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    );
};

userSchema.methods.genarateRefreshToken = function (sid) {
    return jwt.sign(
        {
            _id: this._id,
            sid, // Session identifier for this device.
            n: crypto.randomBytes(8).toString("hex") // Ensures tokens remain unique even when generated in the same second.
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    );
};

userSchema.plugin(mongooseAggregatePaginate);

export const User = mongoose.model("User", userSchema);
