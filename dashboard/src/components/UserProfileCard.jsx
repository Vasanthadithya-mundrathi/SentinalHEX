/**
 * UserProfileCard.jsx — Mini card showing user behavioral baseline vs current
 */

const USER_COLORS = [
    ["#00D4FF", "#001a2e"],
    ["#775DD0", "#1a0f2e"],
    ["#FFB347", "#2e1a00"],
    ["#FF4560", "#2e0010"],
    ["#00E396", "#00221a"],
];

function getColor(userId) {
    const idx = [...userId].reduce((a, c) => a + c.charCodeAt(0), 0) % USER_COLORS.length;
    return USER_COLORS[idx];
}

function riskBarColor(risk) {
    if (risk >= 70) return "var(--red)";
    if (risk >= 45) return "var(--amber)";
    return "var(--green)";
}

export default function UserProfileCard({ users = [] }) {
    if (users.length === 0) {
        return <div className="empty-state">No user profiles yet</div>;
    }

    return (
        <div className="user-cards-grid">
            {users.map((user) => {
                const [color, bg] = getColor(user.userId);
                const risk = user.currentRisk ?? 0;
                const initials = user.userId
                    .split(/[_-]/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0].toUpperCase())
                    .join("");

                return (
                    <div key={user._id || user.userId} className="user-card">
                        <div
                            className="user-avatar"
                            style={{ background: bg, color, border: `1.5px solid ${color}40` }}
                        >
                            {initials || "?"}
                        </div>
                        <div className="user-meta">
                            <div className="user-name">{user.userId}</div>
                            <div className="user-role">{user.role} · {user.totalAlerts ?? 0} alerts</div>
                        </div>
                        <div className="risk-bar-wrap">
                            <div className="risk-bar-label" style={{ color: riskBarColor(risk) }}>
                                {risk}%
                            </div>
                            <div className="risk-bar-track">
                                <div
                                    className="risk-bar-fill"
                                    style={{ width: `${risk}%`, background: riskBarColor(risk) }}
                                />
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
