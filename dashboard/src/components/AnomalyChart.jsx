/**
 * AnomalyChart.jsx — Time-series chart of query volume with anomaly markers
 */
import { useMemo } from "react";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, ReferenceDot, Area, AreaChart
} from "recharts";

function groupByHour(alerts) {
    const buckets = {};
    alerts.forEach((a) => {
        const d = new Date(a.timestamp);
        const hour = `${d.getHours().toString().padStart(2, "0")}:00`;
        if (!buckets[hour]) buckets[hour] = { time: hour, volume: 0, maxScore: 0, count: 0 };
        buckets[hour].volume += a.exfilAnalysis?.docs_returned || 0;
        buckets[hour].maxScore = Math.max(buckets[hour].maxScore, a.threatScore);
        buckets[hour].count += 1;
    });
    return Object.values(buckets).sort((a, b) => a.time.localeCompare(b.time));
}

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="card" style={{ padding: "10px 14px", fontSize: "0.78rem" }}>
            <div style={{ color: "var(--text-secondary)", marginBottom: 4 }}>{label}</div>
            {payload.map((p) => (
                <div key={p.name} style={{ color: p.color }}>
                    {p.name}: <strong>{typeof p.value === "number" ? p.value.toLocaleString() : p.value}</strong>
                </div>
            ))}
        </div>
    );
};

export default function AnomalyChart({ alerts = [] }) {
    const data = useMemo(() => groupByHour(alerts), [alerts]);
    const spikes = data.filter((d) => d.maxScore >= 70);

    if (data.length === 0) {
        return <div className="empty-state">📊 Waiting for data...</div>;
    }

    return (
        <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                    <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FF4560" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#FF4560" stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                />
                <XAxis
                    dataKey="time"
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                />
                <YAxis
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />

                {/* Volume area */}
                <Area
                    type="monotone"
                    dataKey="volume"
                    name="Docs Returned"
                    stroke="#00D4FF"
                    strokeWidth={2}
                    fill="url(#volGrad)"
                    dot={false}
                    activeDot={{ r: 4, fill: "#00D4FF" }}
                />

                {/* Threat score area */}
                <Area
                    type="monotone"
                    dataKey="maxScore"
                    name="Max Threat Score"
                    stroke="#FF4560"
                    strokeWidth={1.5}
                    strokeDasharray="4 2"
                    fill="url(#scoreGrad)"
                    dot={false}
                    activeDot={{ r: 4, fill: "#FF4560" }}
                />

                {/* Anomaly spike markers */}
                {spikes.map((s) => (
                    <ReferenceDot
                        key={s.time}
                        x={s.time}
                        y={s.volume}
                        r={6}
                        fill="#FF4560"
                        stroke="rgba(255,69,96,0.4)"
                        strokeWidth={8}
                    />
                ))}
            </AreaChart>
        </ResponsiveContainer>
    );
}
