/**
 * alerts.js — CRUD routes for security alerts
 */
const express = require("express");
const router = express.Router();
const Alert = require("../models/Alert");
const UserProfile = require("../models/UserProfile");

// GET /api/alerts — paginated, with optional filters
router.get("/", async (req, res) => {
    try {
        const {
            userId, alertType, status,
            page = 1, limit = 50,
            minScore = 0,
            search,
        } = req.query;

        const filter = {};
        if (userId) filter.userId = userId;
        if (alertType) filter.alertType = alertType;
        if (status) filter.status = status;
        if (minScore) filter.threatScore = { $gte: Number(minScore) };
        if (search) filter.$text = { $search: search };

        const skip = (Number(page) - 1) * Number(limit);
        const [alerts, total] = await Promise.all([
            Alert.find(filter).sort({ timestamp: -1 }).skip(skip).limit(Number(limit)),
            Alert.countDocuments(filter),
        ]);

        res.json({ data: alerts, total, page: Number(page), limit: Number(limit) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/alerts/:id
router.get("/:id", async (req, res) => {
    try {
        const alert = await Alert.findById(req.params.id);
        if (!alert) return res.status(404).json({ error: "Alert not found" });
        res.json(alert);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/alerts — receives from Python AI engine, broadcasts via WS
router.post("/", async (req, res) => {
    try {
        const data = req.body;

        // Parse timestamp
        if (data.timestamp && typeof data.timestamp === "string") {
            data.timestamp = new Date(data.timestamp);
        }
        if (!data.timestamp || isNaN(data.timestamp)) {
            data.timestamp = new Date();
        }

        const alert = await Alert.create(data);

        // Upsert user profile risk score
        await UserProfile.findOneAndUpdate(
            { userId: data.userId },
            {
                $set: {
                    currentRisk: data.threatScore,
                    lastAlertType: data.alertType,
                    lastSeenAt: data.timestamp,
                    lastSeenIP: data.sourceIp,
                },
                $inc: { totalAlerts: 1 },
                $setOnInsert: {
                    userName: data.userId,
                    role: "unknown",
                    baseline: {
                        avgLoginHour: 9,
                        avgQueryVolume: 50,
                        stdQueryVolume: 15,
                        knownIPs: [],
                        typicalCollections: [],
                    },
                },
            },
            { upsert: true, new: true }
        );

        // Broadcast to all WS clients
        const broadcast = req.app.get("broadcast");
        if (broadcast) {
            broadcast({ type: "NEW_ALERT", data: alert });
        }

        res.status(201).json(alert);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PATCH /api/alerts/:id/status — update alert status
router.patch("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;
        const alert = await Alert.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        if (!alert) return res.status(404).json({ error: "Alert not found" });
        res.json(alert);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});


// DELETE /api/reset — Wipe all real alerts and seed safe demo data
router.delete("/reset", async (req, res) => {
    try {
        await Alert.deleteMany({});
        await UserProfile.deleteMany({});

        const now = new Date();
        const safeAlerts = [];
        const users = [
            { id: "j.smith", name: "John Smith", role: "developer", dept: "Engineering", ip: "10.10.1.42" },
            { id: "a.chen", name: "Alice Chen", role: "developer", dept: "Engineering", ip: "10.10.2.11" },
            { id: "k.williams", name: "Karen Williams", role: "hr_admin", dept: "HR", ip: "10.20.1.5" },
            { id: "p.davis", name: "Paul Davis", role: "analyst", dept: "Finance", ip: "10.30.1.77" },
            { id: "l.martinez", name: "Lisa Martinez", role: "sales_rep", dept: "Sales", ip: "10.40.1.25" }
        ];

        // Seed 15 safe events over the last 12 hours
        for (let i = 0; i < 15; i++) {
            const u = users[i % users.length];
            // random time in last 12 hrs
            const ts = new Date(now.getTime() - Math.random() * 12 * 60 * 60 * 1000);
            safeAlerts.push({
                userId: u.id,
                timestamp: ts,
                alertType: "NORMAL", // completely safe
                threatScore: 0, // exactly 0 so the red threat graph is completely flat
                sourceIp: u.ip,
                collection: ["product_catalog", "inventory", "telemetry"][Math.floor(Math.random() * 3)],
                operation: "find",
                query: `db.collection.find({ _id: "..." })`,
                status: "CLOSED", // Keep system status secure
                nlpAnalysis: { intent_label: "NORMAL", semantic_score: 0 },
                ghostAnalysis: { anomaly_flag: false, ghost_score: 0 },
                exfilAnalysis: { anomaly_flag: false, exfil_score: 0, docs_returned: Math.floor(Math.random() * 300) + 20 }
            });
        }

        await Alert.insertMany(safeAlerts);

        // Seed user profiles
        const safeProfiles = users.map(u => ({
            userId: u.id,
            userName: u.name,
            role: u.role,
            currentRisk: Math.floor(Math.random() * 5) + 1, // very safe risk score
            totalAlerts: 3,
            lastAlertType: "NORMAL",
            lastSeenAt: now,
            lastSeenIP: u.ip
        }));

        await UserProfile.insertMany(safeProfiles);

        res.json({ message: "Dashboard Reset: Seeded with Safe Data." });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/alerts/demo — Trigger the 30-sec live attack barrage
router.post("/demo", async (req, res) => {
    try {
        // AI engine runs on port 8001
        const aiUrl = process.env.AI_ENGINE_URL || "http://sentinelhex-ai:8001/demo";
        const response = await fetch(aiUrl, { method: "POST" });
        const text = await response.text();
        res.json({ message: "Attack simulation initiated.", aiResponse: text });
    } catch (err) {
        res.status(500).json({ error: "Failed to trigger AI Engine: " + err.message });
    }
});

module.exports = router;
