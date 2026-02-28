/**
 * UserProfile.js — Stores per-user behavioral baselines and current risk
 */
const mongoose = require("mongoose");

const UserProfileSchema = new mongoose.Schema(
    {
        userId: { type: String, required: true, unique: true },
        userName: { type: String },
        role: { type: String },
        baseline: {
            avgLoginHour: { type: Number },
            avgQueryVolume: { type: Number },
            stdQueryVolume: { type: Number },
            knownIPs: [{ type: String }],
            typicalCollections: [{ type: String }],
        },
        currentRisk: { type: Number, default: 0, min: 0, max: 100 },
        totalAlerts: { type: Number, default: 0 },
        lastAlertType: { type: String },
        lastSeenAt: { type: Date },
        lastSeenIP: { type: String },
    },
    { timestamps: true }
);

module.exports = mongoose.model("UserProfile", UserProfileSchema);
