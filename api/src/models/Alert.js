/**
 * Alert.js — Mongoose model for security alerts
 */
const mongoose = require("mongoose");

const AlertSchema = new mongoose.Schema(
    {
        userId: { type: String, required: true, index: true },
        timestamp: { type: Date, required: true, index: true },
        alertType: {
            type: String,
            enum: ["NORMAL", "GHOST", "EXFILTRATION", "GHOST_AND_EXFIL", "SEMANTIC_THREAT", "SUSPICIOUS"],
            required: true,
            index: true,
        },
        threatScore: { type: Number, min: 0, max: 100, required: true },
        sourceIp: { type: String },
        collection: { type: String },
        operation: { type: String },
        query: { type: String },
        nlpAnalysis: {
            semantic_score: Number,
            intent_label: String,
            has_sensitive_fields: Boolean,
            benign_similarity: Number,
            malicious_similarity: Number,
        },
        ghostAnalysis: {
            ghost_score: Number,
            anomaly_flag: Boolean,
            reason_flags: [String],
            features: mongoose.Schema.Types.Mixed,
        },
        exfilAnalysis: {
            exfil_score: Number,
            anomaly_flag: Boolean,
            volume_spike: Boolean,
            pii_fields_hit: [String],
            sensitive_collection: Boolean,
            trend_slope: Number,
            docs_returned: Number,
            rolling_mean: Number,
            reason_flags: [String],
        },
        status: {
            type: String,
            enum: ["CLOSED", "OPEN", "INVESTIGATING", "RESOLVED", "FALSE_POSITIVE"],
            default: "OPEN",
            index: true,
        },
    },
    { timestamps: true }
);

// Text index for search
AlertSchema.index({ userId: "text", query: "text" });

module.exports = mongoose.model("Alert", AlertSchema);
