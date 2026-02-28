/**
 * users.js — User behavioral profile routes
 */
const express = require("express");
const router = express.Router();
const UserProfile = require("../models/UserProfile");

// GET /api/users — all user profiles sorted by risk
router.get("/", async (req, res) => {
    try {
        const users = await UserProfile.find().sort({ currentRisk: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/users/:userId
router.get("/:userId", async (req, res) => {
    try {
        const user = await UserProfile.findOne({ userId: req.params.userId });
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
