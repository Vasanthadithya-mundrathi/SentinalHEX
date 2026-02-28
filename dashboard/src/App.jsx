/**
 * App.jsx — Main SentinelHEX Dashboard
 * Sidebar navigation, WebSocket live feed, all panels wired up
 */
import { useState, useCallback, useEffect } from "react";
import "./index.css";
import { useWebSocket } from "./hooks/useWebSocket";
import ThreatGauge from "./components/ThreatGauge";
import LiveFeed from "./components/LiveFeed";
import AlertDetail from "./components/AlertDetail";
import UserProfileCard from "./components/UserProfileCard";
import AnomalyChart from "./components/AnomalyChart";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";

const NAV = [
    { id: "overview", icon: "🛡", label: "Overview" },
    { id: "feed", icon: "⚡", label: "Live Feed" },
    { id: "analytics", icon: "📊", label: "Analytics" },
    { id: "users", icon: "👥", label: "Users" },
    { id: "project", icon: "💡", label: "About Project" },
    { id: "team", icon: "👨‍💻", label: "About Us" },
];

async function fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.statusText);
    return res.json();
}

export default function App() {
    const [page, setPage] = useState("overview");
    const [alerts, setAlerts] = useState([]);
    const [users, setUsers] = useState([]);
    const [stats, setStats] = useState(null);
    const [selectedAlert, setSelectedAlert] = useState(null);
    const [filterType, setFilterType] = useState("");
    const [filterMinScore, setFilterMinScore] = useState(0);
    const [loading, setLoading] = useState(true);

    // ── Load initial data ───────────────────────────────────────────────────
    const reload = useCallback(async () => {
        try {
            const [alertsData, usersData, statsData] = await Promise.all([
                fetchJSON(`${API}/api/alerts?limit=100`),
                fetchJSON(`${API}/api/users`),
                fetchJSON(`${API}/api/stats`),
            ]);
            setAlerts(alertsData.data || []);
            setUsers(usersData);
            setStats(statsData);
        } catch (e) {
            console.warn("API not reachable:", e.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { reload(); }, [reload]);

    // Poll stats every 10 seconds
    useEffect(() => {
        const interval = setInterval(async () => {
            try {
                const s = await fetchJSON(`${API}/api/stats`);
                setStats(s);
            } catch { }
        }, 10000);
        return () => clearInterval(interval);
    }, []);

    // ── WebSocket — push new alerts to top of list ─────────────────────────
    const handleNewAlert = useCallback((alert) => {
        setAlerts((prev) => [alert, ...prev].slice(0, 200));
        setStats((prev) => {
            if (!prev) return prev;

            const newByType = { ...prev.byType };
            if (alert.alertType === "GHOST" || alert.alertType === "GHOST_AND_EXFIL") newByType.ghost = (newByType.ghost || 0) + 1;
            if (alert.alertType === "EXFILTRATION" || alert.alertType === "GHOST_AND_EXFIL") newByType.exfil = (newByType.exfil || 0) + 1;
            if (alert.alertType === "SEMANTIC_THREAT") newByType.semantic = (newByType.semantic || 0) + 1;

            return {
                ...prev,
                totalAlerts: (prev.totalAlerts || 0) + 1,
                openAlerts: (prev.openAlerts || 0) + 1,
                byType: newByType,
                avgThreatScore: Math.round(
                    ((prev.avgThreatScore ?? 0) * (prev.totalAlerts || 1) + alert.threatScore) /
                    ((prev.totalAlerts || 1) + 1)
                ),
            };
        });
    }, []);

    const { connected } = useWebSocket({ onAlert: handleNewAlert });

    // ── Derived ────────────────────────────────────────────────────────────
    const filteredAlerts = alerts.filter((a) => {
        if (filterType && a.alertType !== filterType) return false;
        if (a.threatScore < filterMinScore) return false;
        return true;
    });

    const compositeScore = stats?.avgThreatScore ?? 0;
    const openCount = stats?.openAlerts ?? 0;

    return (
        <div className="app-layout">
            {/* ── Topbar ──────────────────────────────────────────────────────── */}
            <header className="topbar">
                <div className="topbar-brand">
                    <img src="/logo.svg" alt="Logo" style={{ width: 36, height: 36 }} />
                    <span>Sentinel<span className="hex">HEX</span></span>
                </div>
                <div className="topbar-right">
                    <button
                        onClick={async () => {
                            try {
                                await fetch(`${API}/api/alerts/demo`, { method: "POST" });
                                alert("🔥 Demo Barrage Initiated for 30 Seconds! Watch the live feed.");
                            } catch (e) {
                                alert("Error: " + e.message);
                            }
                        }}
                        style={{
                            background: "rgba(255, 69, 96, 0.1)", border: "1px solid rgba(255, 69, 96, 0.4)",
                            color: "var(--red)", padding: "6px 14px", borderRadius: "16px",
                            cursor: "pointer", fontSize: "0.8rem", fontWeight: "600", transition: "all 0.2s",
                            marginRight: "12px", textTransform: "uppercase", letterSpacing: "0.5px"
                        }}
                        onMouseOver={(e) => { e.target.style.background = "rgba(255, 69, 96, 0.2)"; e.target.style.boxShadow = "var(--shadow-glow-red)" }}
                        onMouseOut={(e) => { e.target.style.background = "rgba(255, 69, 96, 0.1)"; e.target.style.boxShadow = "none" }}
                    >
                        ▶ Run Live Demo
                    </button>
                    <button
                        onClick={async () => {
                            if (window.confirm("Initialize Clean State? This drops all SentinelHEX records from MongoDB.")) {
                                await fetch(`${API}/api/alerts/reset`, { method: "DELETE" });
                                window.location.reload();
                            }
                        }}
                        style={{
                            background: "rgba(255, 255, 255, 0.05)", border: "1px solid rgba(255,255,255,0.1)",
                            color: "var(--text-secondary)", padding: "6px 14px", borderRadius: "16px",
                            cursor: "pointer", fontSize: "0.8rem", fontWeight: "600", transition: "all 0.2s"
                        }}
                        onMouseOver={(e) => { e.target.style.background = "rgba(0, 229, 255, 0.1)"; e.target.style.color = "var(--cyan)"; e.target.style.borderColor = "rgba(0, 229, 255, 0.3)" }}
                        onMouseOut={(e) => { e.target.style.background = "rgba(255, 255, 255, 0.05)"; e.target.style.color = "var(--text-secondary)"; e.target.style.borderColor = "rgba(255,255,255,0.1)" }}
                    >
                        🔄 Reset Demo System
                    </button>
                    {stats?.systemStatus && (
                        <span className={`status-badge status-${stats.systemStatus.toLowerCase()}`}>
                            {stats.systemStatus}
                        </span>
                    )}
                    <div className="live-indicator">
                        <span className={`live-dot ${connected ? "" : "offline"}`} />
                        {connected ? "LIVE" : "OFFLINE"}
                    </div>
                </div>
            </header>

            {/* ── Sidebar ─────────────────────────────────────────────────────── */}
            <nav className="sidebar">
                <div className="sidebar-section-label">Navigation</div>
                {NAV.map((item) => (
                    <div
                        key={item.id}
                        className={`nav-item ${page === item.id ? "active" : ""}`}
                        onClick={() => setPage(item.id)}
                    >
                        <span className="nav-icon">{item.icon}</span>
                        {item.label}
                        {item.id === "feed" && openCount > 0 && (
                            <span className="nav-badge">{openCount}</span>
                        )}
                    </div>
                ))}

                <div className="sidebar-section-label" style={{ marginTop: 16 }}>Quick Stats</div>
                <div style={{ padding: "0 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                    {[
                        { label: "Total Alerts", value: stats?.totalAlerts ?? "—" },
                        { label: "Ghost Threats", value: stats?.byType?.ghost ?? "—" },
                        { label: "Exfil Attempts", value: stats?.byType?.exfil ?? "—" },
                        { label: "Semantic", value: stats?.byType?.semantic ?? "—" },
                    ].map(({ label, value }) => (
                        <div key={label} className="flex justify-between" style={{ fontSize: "0.8rem" }}>
                            <span className="text-muted">{label}</span>
                            <span className="fw-600">{value}</span>
                        </div>
                    ))}
                </div>
            </nav>

            {/* ── Main content ─────────────────────────────────────────────────── */}
            <main className="main-content">
                {loading && (
                    <div style={{ textAlign: "center", padding: 40 }}>
                        <div className="loading-spinner" style={{ width: 32, height: 32 }} />
                        <div className="text-muted mt-12">Connecting to SentinelHEX API...</div>
                    </div>
                )}

                {!loading && (
                    <>
                        {/* ── OVERVIEW ─────────────────────────────────────────────── */}
                        {page === "overview" && (
                            <>
                                <div className="page-heading">
                                    🛡 Overview
                                    <span className="subtitle">Real-time MongoDB threat intelligence</span>
                                </div>

                                {/* Stat cards */}
                                <div className="stats-grid">
                                    {[
                                        { label: "Total Alerts", value: stats?.totalAlerts ?? 0, color: "var(--cyan)", shadow: "var(--shadow-glow-cyan)" },
                                        { label: "Open Threats", value: stats?.openAlerts ?? 0, color: "var(--red)", shadow: "var(--shadow-glow-red)" },
                                        { label: "Ghost Attacks", value: stats?.byType?.ghost ?? 0, color: "var(--purple)", shadow: "0 0 24px rgba(119,93,208,0.2)" },
                                        { label: "Exfil Attempts", value: stats?.byType?.exfil ?? 0, color: "var(--amber)", shadow: "var(--shadow-glow-amber)" },
                                        { label: "Avg Threat Score", value: stats?.avgThreatScore ?? 0, color: stats?.avgThreatScore >= 60 ? "var(--red)" : "var(--cyan)", shadow: "var(--shadow-glow-cyan)" },
                                    ].map(({ label, value, color, shadow }) => (
                                        <div
                                            key={label}
                                            className="stat-card"
                                            style={{ "--accent-color": color, "--accent-shadow": shadow }}
                                        >
                                            <div className="stat-label">{label}</div>
                                            <div className="stat-value">{value}</div>
                                        </div>
                                    ))}
                                </div>

                                {/* Gauge + Feed + Users */}
                                <div className="grid-3">
                                    {/* Threat Gauge */}
                                    <div className="card" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                                        <div className="card-header" style={{ width: "100%" }}>
                                            <div className="card-title">🎯 Threat Level</div>
                                        </div>
                                        <ThreatGauge score={compositeScore} />
                                    </div>

                                    {/* Live Alert Feed */}
                                    <div className="card">
                                        <div className="card-header">
                                            <div className="card-title">⚡ Live Alerts</div>
                                            <span className="text-muted fs-sm">{alerts.length} total</span>
                                        </div>
                                        <LiveFeed
                                            alerts={alerts.slice(0, 20)}
                                            onSelect={setSelectedAlert}
                                        />
                                    </div>

                                    {/* Users at Risk */}
                                    <div className="card">
                                        <div className="card-header">
                                            <div className="card-title">👥 Users at Risk</div>
                                        </div>
                                        <UserProfileCard users={users.slice(0, 8)} />
                                    </div>
                                </div>

                                {/* Anomaly Chart */}
                                <div className="card">
                                    <div className="card-header">
                                        <div className="card-title">📊 Volume Anomaly Timeline</div>
                                        <span className="text-muted fs-sm">Docs returned · Threat score</span>
                                    </div>
                                    <AnomalyChart alerts={alerts} />
                                </div>
                            </>
                        )}

                        {/* ── LIVE FEED ──────────────────────────────────────────────── */}
                        {page === "feed" && (
                            <>
                                <div className="page-heading">⚡ Live Feed</div>
                                <div className="card">
                                    <div className="card-header">
                                        <div className="filter-bar">
                                            <select
                                                className="filter-select"
                                                value={filterType}
                                                onChange={(e) => setFilterType(e.target.value)}
                                            >
                                                <option value="">All Types</option>
                                                <option value="GHOST">Ghost</option>
                                                <option value="EXFILTRATION">Exfiltration</option>
                                                <option value="GHOST_AND_EXFIL">Ghost + Exfil</option>
                                                <option value="SEMANTIC_THREAT">Semantic</option>
                                                <option value="SUSPICIOUS">Suspicious</option>
                                            </select>
                                            <select
                                                className="filter-select"
                                                value={filterMinScore}
                                                onChange={(e) => setFilterMinScore(Number(e.target.value))}
                                            >
                                                <option value={0}>Score ≥ 0</option>
                                                <option value={25}>Score ≥ 25</option>
                                                <option value={50}>Score ≥ 50</option>
                                                <option value={70}>Score ≥ 70</option>
                                            </select>
                                            <span className="text-muted fs-sm">{filteredAlerts.length} results</span>
                                        </div>
                                    </div>
                                    <div className="alert-feed" style={{ maxHeight: "65vh" }}>
                                        {filteredAlerts.map((a) => (
                                            <div
                                                key={a._id}
                                                className="alert-row"
                                                onClick={() => setSelectedAlert(a)}
                                            >
                                                <span className={`alert-type-badge badge-${a.alertType?.toLowerCase()}`}>
                                                    {a.alertType}
                                                </span>
                                                <div className="alert-info">
                                                    <div className="alert-user">{a.userId}</div>
                                                    <div className="alert-detail mono">{a.query?.slice(0, 80)}</div>
                                                </div>
                                                <div style={{ textAlign: "right", flexShrink: 0 }}>
                                                    <span className={`alert-score-chip ${a.threatScore >= 70 ? "score-high" : a.threatScore >= 45 ? "score-medium" : "score-low"}`}>
                                                        {a.threatScore}
                                                    </span>
                                                    <div className="text-muted fs-sm" style={{ marginTop: 2 }}>
                                                        {new Date(a.timestamp).toLocaleTimeString()}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}

                        {/* ── ANALYTICS ──────────────────────────────────────────────── */}
                        {page === "analytics" && (
                            <>
                                <div className="page-heading">📊 Analytics</div>
                                <div className="card">
                                    <div className="card-header">
                                        <div className="card-title">📈 Query Volume · Anomalies Over Time</div>
                                    </div>
                                    <AnomalyChart alerts={alerts} />
                                </div>
                                <div className="grid-2">
                                    {/* Top at-risk users */}
                                    <div className="card">
                                        <div className="card-header">
                                            <div className="card-title">🏆 Top At-Risk Users</div>
                                        </div>
                                        <div className="score-bar-group">
                                            {(stats?.topUsers ?? []).map((u) => (
                                                <div key={u._id} className="score-bar-item">
                                                    <div className="score-bar-meta">
                                                        <span className="score-bar-name">{u._id}</span>
                                                        <span className="score-bar-val" style={{ color: "var(--red)" }}>
                                                            {Math.round(u.maxScore)}
                                                        </span>
                                                    </div>
                                                    <div className="score-bar-track">
                                                        <div
                                                            className="score-bar-fill"
                                                            style={{ width: `${u.maxScore}%`, background: "var(--red)" }}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Alert type breakdown */}
                                    <div className="card">
                                        <div className="card-header">
                                            <div className="card-title">🔀 Alert Breakdown</div>
                                        </div>
                                        <div className="score-bar-group">
                                            {stats && [
                                                { label: "Ghost", value: stats.byType?.ghost ?? 0, color: "var(--purple)" },
                                                { label: "Exfil", value: stats.byType?.exfil ?? 0, color: "var(--red)" },
                                                { label: "Semantic", value: stats.byType?.semantic ?? 0, color: "var(--amber)" },
                                            ].map(({ label, value, color }) => (
                                                <div key={label} className="score-bar-item">
                                                    <div className="score-bar-meta">
                                                        <span className="score-bar-name">{label}</span>
                                                        <span className="score-bar-val" style={{ color }}>{value}</span>
                                                    </div>
                                                    <div className="score-bar-track">
                                                        <div
                                                            className="score-bar-fill"
                                                            style={{
                                                                width: `${stats.totalAlerts ? (value / stats.totalAlerts) * 100 : 0}%`,
                                                                background: color,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* ── USERS ──────────────────────────────────────────────────── */}
                        {page === "users" && (
                            <>
                                <div className="page-heading">👥 User Profiles</div>
                                <div className="card">
                                    <div className="card-header">
                                        <div className="card-title">Behavioral Baselines</div>
                                        <span className="text-muted fs-sm">{users.length} monitored users</span>
                                    </div>
                                    <UserProfileCard users={users} />
                                </div>
                            </>
                        )}

                        {/* ── ABOUT PROJECT ───────────────────────────────────────────── */}
                        {page === "project" && (
                            <>
                                <div className="page-heading">💡 About Project</div>
                                <div className="card" style={{ padding: "2rem" }}>
                                    <h2 style={{ color: "var(--cyan)", marginBottom: "1rem" }}>SentinelHEX</h2>
                                    <p style={{ color: "var(--text-secondary)", lineHeight: "1.6", marginBottom: "1rem" }}>
                                        SentinelHEX is a next-generation, AI-driven SIEM (Security Information and Event Management) platform specifically designed to protect data layer assets (like MongoDB Atlas) from advanced insider threats, credential compromise, and data exfiltration.
                                    </p>
                                    <p style={{ color: "var(--text-secondary)", lineHeight: "1.6", marginBottom: "1rem" }}>
                                        Unlike traditional rule-based platforms, SentinelHEX uses a multi-layered AI pipeline:
                                    </p>
                                    <ul style={{ color: "var(--text-secondary)", lineHeight: "1.8", marginLeft: "1.5rem" }}>
                                        <li><strong style={{ color: "var(--text-main)" }}>NLP Semantic Threat Engine:</strong> Analyzes raw NoSQL queries for malicious intent.</li>
                                        <li><strong style={{ color: "var(--text-main)" }}>Ghost Hunter:</strong> Detects stolen credentials by analyzing behavioral anomalies (IPs, time, query frequency).</li>
                                        <li><strong style={{ color: "var(--text-main)" }}>Exfiltration Sentinel:</strong> Identifies slow-drip and massive data dumps of PII and sensitive collections.</li>
                                    </ul>
                                </div>
                            </>
                        )}

                        {/* ── ABOUT US ────────────────────────────────────────────────── */}
                        {page === "team" && (
                            <>
                                <div className="page-heading">👨‍💻 About Us</div>
                                <div className="grid-2">
                                    <div className="card" style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
                                        <h3 style={{ color: "var(--cyan)", fontSize: "1.4rem", margin: 0 }}>Vasanthadithya Mundrathi</h3>
                                        <div style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>3rd Year CET Student @ CBIT Hyderabad</div>
                                        <div style={{ color: "var(--text-secondary)", lineHeight: "1.5" }}>Specialized in Cybersecurity, IoT & Blockchain.</div>
                                        <div style={{ marginTop: "1rem", display: "flex", gap: "1rem" }}>
                                            <a href="https://github.com/Vasanthadithya-mundrathi" target="_blank" rel="noreferrer" style={{ color: "var(--purple)", textDecoration: "none", fontWeight: "600", borderBottom: "1px dashed var(--purple)" }}>GitHub Profile</a>
                                            <a href="https://www.linkedin.com/in/vasanthadithya-mundrathi-84a54031a/" target="_blank" rel="noreferrer" style={{ color: "var(--cyan)", textDecoration: "none", fontWeight: "600", borderBottom: "1px dashed var(--cyan)" }}>LinkedIn Connect</a>
                                        </div>
                                    </div>

                                    <div className="card" style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
                                        <h3 style={{ color: "var(--cyan)", fontSize: "1.4rem", margin: 0 }}>Yedla Sai Geethika</h3>
                                        <div style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>3rd Year CET Student @ CBIT Hyderabad</div>
                                        <div style={{ color: "var(--text-secondary)", lineHeight: "1.5" }}>Specialized in Cybersecurity, IoT & Blockchain.</div>
                                        <div style={{ marginTop: "1rem", display: "flex", gap: "1rem" }}>
                                            <a href="https://github.com/GeethikaYedla37" target="_blank" rel="noreferrer" style={{ color: "var(--purple)", textDecoration: "none", fontWeight: "600", borderBottom: "1px dashed var(--purple)" }}>GitHub Profile</a>
                                            <a href="https://www.linkedin.com/in/sai-geethika-yedla/" target="_blank" rel="noreferrer" style={{ color: "var(--cyan)", textDecoration: "none", fontWeight: "600", borderBottom: "1px dashed var(--cyan)" }}>LinkedIn Connect</a>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </>
                )}
            </main>

            {/* ── Alert Detail Modal ────────────────────────────────────────────── */}
            {selectedAlert && (
                <AlertDetail
                    alert={selectedAlert}
                    onClose={() => setSelectedAlert(null)}
                />
            )}
        </div>
    );
}
