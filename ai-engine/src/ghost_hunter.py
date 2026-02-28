"""
ghost_hunter.py — Behavioral anomaly detection for compromised credentials
Uses Isolation Forest trained on synthetic 30-day baseline per user.
Flags deviations in: login hour, day-of-week, IP cluster, query frequency.
"""
import numpy as np
import pickle
import os
from collections import defaultdict
from datetime import datetime
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from typing import Optional

# Per-user in-memory state
_user_profiles: dict[str, dict] = {}
_user_models:   dict[str, dict] = {}  # {user_id: {"model": IsolationForest, "scaler": StandardScaler}}

KNOWN_IPS: dict[str, list[str]] = {
    "user_alice": ["10.0.1.10", "10.0.1.11", "10.0.1.12"],
    "user_bob":   ["10.0.2.20", "10.0.2.21"],
    "user_carol": ["10.0.3.30"],
    "user_dave":  ["10.0.4.40"],
    "svc_etl":    ["10.0.5.50", "10.0.5.51"],
}


def _ip_is_unknown(user_id: str, ip: str) -> int:
    return 0 if ip in KNOWN_IPS.get(user_id, []) else 1


def _extract_features(event: dict) -> Optional[np.ndarray]:
    """Extract a feature vector from a log event."""
    try:
        ts = datetime.fromisoformat(event["timestamp"].replace("Z", ""))
        hour = ts.hour
        dow  = ts.weekday()  # 0=Mon, 6=Sun
        is_weekend = 1 if dow >= 5 else 0
        is_off_hours = 1 if hour < 7 or hour > 20 else 0
        ip_unknown = _ip_is_unknown(event["user_id"], event.get("source_ip", ""))
        docs_returned = min(event.get("docs_returned", 0), 100000)
        duration_ms   = min(event.get("duration_ms", 0), 30000)

        return np.array([
            hour,
            dow,
            is_weekend,
            is_off_hours,
            ip_unknown,
            docs_returned,
            duration_ms,
        ], dtype=float)
    except Exception as e:
        print(f"[GhostHunter] Feature extraction failed: {e}")
        return None


def _generate_baseline(user_id: str, n_samples: int = 500) -> np.ndarray:
    """Generate synthetic 30-day normal behavior for a user."""
    rng = np.random.default_rng(hash(user_id) % 2**31)

    # Normal hours: 8-18, weekdays mostly
    hours   = rng.integers(8, 19, size=n_samples)
    dows    = rng.integers(0, 5, size=n_samples)   # Weekdays only
    weekends = np.zeros(n_samples, dtype=float)
    off_hours_flag = np.zeros(n_samples, dtype=float)
    ip_unknowns = np.zeros(n_samples, dtype=float)
    docs    = rng.integers(1, 200, size=n_samples).astype(float)
    durations = rng.integers(2, 150, size=n_samples).astype(float)

    return np.column_stack([hours, dows, weekends, off_hours_flag, ip_unknowns, docs, durations])


def _get_user_model(user_id: str) -> tuple[IsolationForest, StandardScaler]:
    if user_id not in _user_models:
        print(f"[GhostHunter] Training baseline model for {user_id}...")
        baseline = _generate_baseline(user_id)
        scaler = StandardScaler().fit(baseline)
        scaled = scaler.transform(baseline)
        model = IsolationForest(
            n_estimators=100,
            contamination=0.05,
            random_state=42,
        )
        model.fit(scaled)
        _user_models[user_id] = {"model": model, "scaler": scaler}
        print(f"[GhostHunter] Model ready for {user_id}")

    m = _user_models[user_id]
    return m["model"], m["scaler"]


def analyze(event: dict) -> dict:
    """
    Returns:
      ghost_score    : 0-100 (higher = more anomalous behaviour)
      anomaly_flag   : bool
      features_used  : list of feature names and values
      reason_flags   : list of human-readable reasons
    """
    user_id = event.get("user_id", "unknown")
    vec = _extract_features(event)

    if vec is None:
        return {"ghost_score": 0, "anomaly_flag": False, "reason_flags": ["feature_extraction_failed"]}

    model, scaler = _get_user_model(user_id)
    scaled = scaler.transform([vec])

    # IsolationForest: decision_function returns negative for anomalies
    raw_score = model.decision_function(scaled)[0]  # ~ -0.5 to +0.5
    # Convert: more negative → higher ghost score
    ghost_score = min(100, max(0, int((0.5 - raw_score) * 100)))

    # Determine which features contributed
    reason_flags = []
    hour = vec[0]
    if vec[3] == 1:  # off-hours
        reason_flags.append(f"off_hours_access (hour={int(hour)})")
    if vec[4] == 1:  # unknown ip
        reason_flags.append(f"unknown_ip ({event.get('source_ip')})")
    if vec[2] == 1:  # weekend
        reason_flags.append("weekend_access")
    if vec[5] > 5000:
        reason_flags.append(f"high_volume ({int(vec[5])} docs)")

    return {
        "ghost_score": ghost_score,
        "anomaly_flag": ghost_score >= 60,
        "features": {
            "hour": int(hour),
            "day_of_week": int(vec[1]),
            "is_weekend": bool(vec[2]),
            "is_off_hours": bool(vec[3]),
            "unknown_ip": bool(vec[4]),
            "docs_returned": int(vec[5]),
            "duration_ms": int(vec[6]),
        },
        "reason_flags": reason_flags,
    }
