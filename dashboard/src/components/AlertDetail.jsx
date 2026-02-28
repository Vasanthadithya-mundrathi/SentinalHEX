/**
 * AlertDetail.jsx — Modal showing full alert analysis
 */

function ScoreBar({ label, score, color }) {
    return (
        <div className="score-bar-item">
            <div className="score-bar-meta">
                <span className="score-bar-name">{label}</span>
                <span className="score-bar-val" style={{ color }}>{score}</span>
            </div>
            <div className="score-bar-track">
                <div
                    className="score-bar-fill"
                    style={{ width: `${score}%`, background: color }}
                />
            </div>
        </div>
    );
}

function Flag({ text }) {
    return <span className="tag tag-red" style={{ marginRight: 6, marginBottom: 4 }}>⚠ {text}</span>;
}

export default function AlertDetail({ alert, onClose }) {
    if (!alert) return null;

    const nlp = alert.nlpAnalysis || {};
    const ghost = alert.ghostAnalysis || {};
    const exfil = alert.exfilAnalysis || {};

    const intentColor = {
        MALICIOUS: "var(--red)",
        SUSPICIOUS: "var(--amber)",
        BENIGN: "var(--green)",
    }[nlp.intent_label] || "var(--text-secondary)";

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="modal-header">
                    <div>
                        <div className="page-heading" style={{ fontSize: "1.1rem" }}>
                            🔴 Alert Detail
                        </div>
                        <div className="fs-sm text-muted" style={{ marginTop: 4 }}>
                            ID: <span className="mono">{alert._id}</span>
                        </div>
                    </div>
                    <button className="modal-close" onClick={onClose}>✕</button>
                </div>

                {/* Meta */}
                <div className="flex gap-12 flex-wrap" style={{ marginBottom: 20 }}>
                    <div>
                        <div className="text-muted fs-sm">User</div>
                        <div className="fw-700">{alert.userId}</div>
                    </div>
                    <div>
                        <div className="text-muted fs-sm">Source IP</div>
                        <div className="mono fw-600">{alert.sourceIp}</div>
                    </div>
                    <div>
                        <div className="text-muted fs-sm">Collection</div>
                        <div className="fw-600">{alert.collection}</div>
                    </div>
                    <div>
                        <div className="text-muted fs-sm">Time</div>
                        <div className="fw-600">{new Date(alert.timestamp).toLocaleString()}</div>
                    </div>
                    <div>
                        <div className="text-muted fs-sm">Status</div>
                        <span className={`status-badge status-${alert.status?.toLowerCase()}`}>
                            {alert.status}
                        </span>
                    </div>
                </div>

                {/* Query */}
                <div style={{ marginBottom: 20 }}>
                    <div className="card-title" style={{ marginBottom: 8 }}>📋 Query</div>
                    <div className="query-box">{alert.query || "(no query captured)"}</div>
                </div>

                {/* Threat Scores */}
                <div style={{ marginBottom: 20 }}>
                    <div className="card-title" style={{ marginBottom: 12 }}>🎯 Engine Scores</div>
                    <div className="score-bar-group">
                        <ScoreBar
                            label="Composite Threat Score"
                            score={alert.threatScore}
                            color={alert.threatScore >= 70 ? "var(--red)" : alert.threatScore >= 45 ? "var(--amber)" : "var(--cyan)"}
                        />
                        <ScoreBar
                            label="Ghost Hunter (Behavioral)"
                            score={ghost.ghost_score ?? 0}
                            color="var(--purple)"
                        />
                        <ScoreBar
                            label="Exfiltration Sentinel (Volume)"
                            score={exfil.exfil_score ?? 0}
                            color="var(--red)"
                        />
                        <ScoreBar
                            label="NLP Semantic Analysis"
                            score={nlp.semantic_score ?? 0}
                            color="var(--amber)"
                        />
                    </div>
                </div>

                {/* Ghost Analysis */}
                {ghost.reason_flags?.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                        <div className="card-title" style={{ marginBottom: 8 }}>👻 Ghost Hunter Signals</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {ghost.reason_flags.map((f, i) => <Flag key={i} text={f} />)}
                        </div>
                        {ghost.features && (
                            <div className="flex gap-12 flex-wrap" style={{ marginTop: 10 }}>
                                {Object.entries(ghost.features).map(([k, v]) => (
                                    <div key={k} className="card" style={{ padding: "8px 12px", background: "rgba(0,0,0,0.2)" }}>
                                        <div className="text-muted fs-sm">{k.replace(/_/g, " ")}</div>
                                        <div className="fw-600 mono fs-sm">{String(v)}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Exfil Analysis */}
                {exfil.reason_flags?.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                        <div className="card-title" style={{ marginBottom: 8 }}>📤 Exfiltration Signals</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {exfil.reason_flags.map((f, i) => <Flag key={i} text={f} />)}
                        </div>
                        {exfil.pii_fields_hit?.length > 0 && (
                            <div style={{ marginTop: 8 }}>
                                <span className="text-muted fs-sm">PII Fields: </span>
                                {exfil.pii_fields_hit.map((f) => (
                                    <span key={f} className="tag tag-red" style={{ marginRight: 4 }}>{f}</span>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* NLP Analysis */}
                <div>
                    <div className="card-title" style={{ marginBottom: 8 }}>🧠 NLP Semantic Analysis</div>
                    <div className="flex gap-12 flex-wrap">
                        <div>
                            <div className="text-muted fs-sm">Intent</div>
                            <div className="fw-700" style={{ color: intentColor }}>{nlp.intent_label}</div>
                        </div>
                        <div>
                            <div className="text-muted fs-sm">Malicious Similarity</div>
                            <div className="fw-700 mono">{(nlp.malicious_similarity ?? 0).toFixed(3)}</div>
                        </div>
                        <div>
                            <div className="text-muted fs-sm">Benign Similarity</div>
                            <div className="fw-700 mono">{(nlp.benign_similarity ?? 0).toFixed(3)}</div>
                        </div>
                        <div>
                            <div className="text-muted fs-sm">PII Fields</div>
                            <div className="fw-700" style={{ color: nlp.has_sensitive_fields ? "var(--red)" : "var(--green)" }}>
                                {nlp.has_sensitive_fields ? "YES ⚠" : "No"}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
