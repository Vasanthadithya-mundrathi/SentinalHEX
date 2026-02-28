/**
 * ThreatGauge.jsx — Animated SVG arc gauge showing 0-100 composite threat score
 */
import { useMemo } from "react";

const RADIUS = 70;
const STROKE = 10;
const SIZE = 180;
const CENTER = SIZE / 2;
const ARC_START = -Math.PI * 0.8;
const ARC_END = Math.PI * 0.8;
const TOTAL_ARC = ARC_END - ARC_START;

function polarToCartesian(cx, cy, r, angle) {
    return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
    };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
    const start = polarToCartesian(cx, cy, r, startAngle);
    const end = polarToCartesian(cx, cy, r, endAngle);
    const large = endAngle - startAngle > Math.PI ? 1 : 0;
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y}`;
}

const SCORE_COLOR = (score) => {
    if (score >= 75) return "#FF4560";
    if (score >= 50) return "#FFB347";
    if (score >= 25) return "#00D4FF";
    return "#00E396";
};

const STATUS_LABEL = (score) => {
    if (score >= 75) return { text: "CRITICAL", cls: "status-critical" };
    if (score >= 50) return { text: "WARNING", cls: "status-warning" };
    if (score >= 25) return { text: "ELEVATED", cls: "status-elevated" };
    return { text: "SECURE", cls: "status-secure" };
};

export default function ThreatGauge({ score = 0 }) {
    const clampedScore = Math.min(100, Math.max(0, score));
    const fillAngle = ARC_START + (clampedScore / 100) * TOTAL_ARC;
    const trackPath = describeArc(CENTER, CENTER, RADIUS, ARC_START, ARC_END);
    const fillPath = clampedScore > 0
        ? describeArc(CENTER, CENTER, RADIUS, ARC_START, fillAngle)
        : null;

    const color = SCORE_COLOR(clampedScore);
    const status = STATUS_LABEL(clampedScore);
    const circumference = 2 * Math.PI * RADIUS;

    return (
        <div className="gauge-container">
            <svg
                className="gauge-svg"
                width={SIZE}
                height={SIZE * 0.72}
                viewBox={`0 0 ${SIZE} ${SIZE}`}
            >
                {/* Track */}
                <path
                    d={trackPath}
                    fill="none"
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth={STROKE}
                    strokeLinecap="round"
                />
                {/* Fill */}
                {fillPath && (
                    <path
                        d={fillPath}
                        fill="none"
                        stroke={color}
                        strokeWidth={STROKE}
                        strokeLinecap="round"
                        style={{
                            filter: `drop-shadow(0 0 8px ${color}80)`,
                            transition: "all 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
                        }}
                    />
                )}
                {/* Glow dot at end */}
                {fillPath && (() => {
                    const pt = polarToCartesian(CENTER, CENTER, RADIUS, fillAngle);
                    return (
                        <circle
                            cx={pt.x} cy={pt.y} r={5}
                            fill={color}
                            style={{ filter: `drop-shadow(0 0 6px ${color})` }}
                        />
                    );
                })()}
                {/* Score text */}
                <text
                    x={CENTER} y={CENTER + 10}
                    className="gauge-value-text"
                    style={{ fill: color }}
                >
                    {clampedScore}
                </text>
                <text x={CENTER} y={CENTER + 28} className="gauge-label-text">
                    / 100
                </text>
            </svg>

            <div className={`gauge-status ${status.cls}`}>{status.text}</div>
        </div>
    );
}
