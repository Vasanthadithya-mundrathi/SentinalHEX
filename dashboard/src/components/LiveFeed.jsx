/**
 * LiveFeed.jsx — Real-time alert stream with WebSocket-driven updates
 */

const TYPE_MAP = {
    GHOST: { label: "GHOST", cls: "badge-ghost" },
    EXFILTRATION: { label: "EXFIL", cls: "badge-exfil" },
    GHOST_AND_EXFIL: { label: "G+EXFIL", cls: "badge-ghost_and_exfil" },
    SEMANTIC_THREAT: { label: "SEMANTIC", cls: "badge-semantic" },
    SUSPICIOUS: { label: "SUSPECT", cls: "badge-suspicious" },
};

function scoreClass(s) {
    if (s >= 70) return "score-high";
    if (s >= 45) return "score-medium";
    return "score-low";
}

function timeAgo(ts) {
    const diff = Math.floor((Date.now() - new Date(ts)) / 1000);
    if (diff < 5) return "just now";
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return new Date(ts).toLocaleTimeString();
}

export default function LiveFeed({ alerts = [], onSelect }) {
    return (
        <div className="alert-feed">
            {alerts.length === 0 && (
                <div className="empty-state">
                    ✅ No alerts yet — waiting for events...
                </div>
            )}
            {alerts.map((alert) => {
                const type = TYPE_MAP[alert.alertType] || TYPE_MAP.SUSPICIOUS;
                return (
                    <div
                        key={alert._id}
                        className="alert-row"
                        onClick={() => onSelect?.(alert)}
                    >
                        <span className={`alert-type-badge ${type.cls}`}>
                            {type.label}
                        </span>
                        <div className="alert-info">
                            <div className="alert-user">{alert.userId}</div>
                            <div className="alert-detail">
                                {alert.collection ? `${alert.collection} · ` : ""}
                                {alert.sourceIp} · {timeAgo(alert.timestamp)}
                            </div>
                        </div>
                        <span className={`alert-score-chip ${scoreClass(alert.threatScore)}`}>
                            {alert.threatScore}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
