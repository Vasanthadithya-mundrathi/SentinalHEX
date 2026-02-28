/**
 * server.js — SentinelHEX Node.js API
 * Express + WebSocket server connected to MongoDB Atlas
 */
require("dotenv").config();
const express = require("express");
const http    = require("http");
const cors    = require("cors");
const morgan  = require("morgan");
const mongoose = require("mongoose");
const WebSocket = require("ws");

const alertRoutes = require("./routes/alerts");
const userRoutes  = require("./routes/users");
const statsRoutes = require("./routes/stats");

const app    = express();
const server = http.createServer(app);

// ── WebSocket Server ──────────────────────────────────────────────────────────
const wss = new WebSocket.Server({ server });
const clients = new Set();

wss.on("connection", (ws) => {
  clients.add(ws);
  console.log(`[WS] Client connected. Total: ${clients.size}`);
  ws.send(JSON.stringify({ type: "CONNECTED", message: "SentinelHEX live feed active" }));

  ws.on("close", () => {
    clients.delete(ws);
    console.log(`[WS] Client disconnected. Total: ${clients.size}`);
  });
});

/** Broadcast a message to all connected WebSocket clients */
function broadcast(data) {
  const payload = JSON.stringify(data);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

// Expose broadcast to route handlers
app.set("broadcast", broadcast);

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(morgan("combined"));

// ── Routes ─────────────────────────────────────────────────────────────────
app.use("/api/alerts", alertRoutes);
app.use("/api/users",  userRoutes);
app.use("/api/stats",  statsRoutes);

app.get("/health", (_, res) => res.json({ status: "ok", service: "sentinelhex-api" }));

// ── MongoDB Atlas Connection ──────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI;
const PORT        = process.env.API_PORT || 5001;

async function start() {
  if (!MONGODB_URI) {
    console.error("[DB] ERROR: MONGODB_URI not set in .env");
    process.exit(1);
  }
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log("[DB] Connected to MongoDB Atlas ✅");

    server.listen(PORT, () => {
      console.log(`[API] Server running on http://localhost:${PORT}`);
      console.log(`[WS]  WebSocket ready on ws://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("[DB] Connection failed:", err.message);
    process.exit(1);
  }
}

start();
