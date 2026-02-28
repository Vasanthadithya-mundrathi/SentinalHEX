/**
 * stats.js — Aggregate statistics for the dashboard
 */
const express = require("express");
const router = express.Router();
const Alert = require("../models/Alert");

// GET /api/stats — overall threat statistics
router.get("/", async (req, res) => {
    try {
        const [
            totalAlerts,
            openAlerts,
            ghostCount,
            exfilCount,
            semanticCount,
            avgScoreResult,
            recentTrend,
            topUsers,
        ] = await Promise.all([
            Alert.countDocuments(),
            Alert.countDocuments({ status: "OPEN" }),
            Alert.countDocuments({ alertType: { $in: ["GHOST", "GHOST_AND_EXFIL"] } }),
            Alert.countDocuments({ alertType: { $in: ["EXFILTRATION", "GHOST_AND_EXFIL"] } }),
            Alert.countDocuments({ alertType: "SEMANTIC_THREAT" }),

            // Average threat score
            Alert.aggregate([{ $group: { _id: null, avg: { $avg: "$threatScore" } } }]),

            // Last 24h bucketed by hour (for sparkline)
            Alert.aggregate([
                {
                    $match: {
                        timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
                    },
                },
                {
                    $group: {
                        _id: { $hour: "$timestamp" },
                        count: { $sum: 1 },
                        avgScore: { $avg: "$threatScore" },
                    },
                },
                { $sort: { _id: 1 } },
            ]),

            // Top 5 at-risk users
            Alert.aggregate([
                {
                    $match: {
                        threatScore: { $gte: 50 },
                    },
                },
                {
                    $group: {
                        _id: "$userId",
                        alertCount: { $sum: 1 },
                        maxScore: { $max: "$threatScore" },
                        avgScore: { $avg: "$threatScore" },
                    },
                },
                { $sort: { maxScore: -1 } },
                { $limit: 5 },
            ]),
        ]);

        const avgScore = avgScoreResult[0]?.avg ?? 0;

        // Overall system threat level
        let systemStatus = "SECURE";
        if (avgScore >= 70 || openAlerts > 10) systemStatus = "CRITICAL";
        else if (avgScore >= 50 || openAlerts > 5) systemStatus = "WARNING";
        else if (openAlerts > 0) systemStatus = "ELEVATED";

        res.json({
            totalAlerts,
            openAlerts,
            byType: {
                ghost: ghostCount,
                exfil: exfilCount,
                semantic: semanticCount,
            },
            avgThreatScore: Math.round(avgScore),
            systemStatus,
            recentTrend,
            topUsers,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
