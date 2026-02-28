"""
exfiltration_sentinel.py — Detects low-and-slow data exfiltration attempts
Uses time-series analysis: rolling mean, standard deviation, linear trend
to flag volume spikes and unusual field access patterns.
"""
import numpy as np
from collections import defaultdict, deque
from datetime import datetime

# Rolling window: last N data points per user (5-minute buckets effectively)
WINDOW_SIZE = 20
SPIKE_THRESHOLD_SIGMA = 3.0  # 3σ rule
TREND_SLOPE_THRESHOLD = 50.0  # docs/event growing faster than this is suspicious

SENSITIVE_FIELDS = {
    "ssn", "password", "passwordhash", "creditcard", "banknumber",
    "accountnumber", "routingnumber", "apikey", "secret", "token",
    "dob", "dateofbirth", "salary", "medicalnote", "pii",
}

SENSITIVE_COLLECTIONS = {
    "users", "employees", "medical_records", "pii_data",
    "transactions", "secrets", "credentials", "admin",
}

# In-memory time-series per user
_user_volume_history: dict[str, deque] = defaultdict(lambda: deque(maxlen=WINDOW_SIZE))
_user_event_count: dict[str, int] = defaultdict(int)


def _extract_pii_fields(query: str) -> list[str]:
    """Scan query string for references to known sensitive fields."""
    q_lower = query.lower()
    return [f for f in SENSITIVE_FIELDS if f in q_lower]


def _compute_trend_slope(history: list[float]) -> float:
    """Linear regression slope on volume over time."""
    if len(history) < 3:
        return 0.0
    x = np.arange(len(history), dtype=float)
    y = np.array(history, dtype=float)
    # np.polyfit degree=1
    coeffs = np.polyfit(x, y, 1)
    return float(coeffs[0])  # slope


def analyze(event: dict) -> dict:
    """
    Returns:
      exfil_score     : 0-100 (higher = stronger exfiltration signal)
      anomaly_flag    : bool
      volume_spike    : bool
      pii_fields_hit  : list[str]
      sensitive_collection : bool
      trend_slope     : float
      reason_flags    : list[str]
    """
    user_id = event.get("user_id", "unknown")
    docs_returned = event.get("docs_returned", 0)
    query = event.get("query", "")
    collection = event.get("collection", "").lower()

    # Update history
    _user_volume_history[user_id].append(docs_returned)
    _user_event_count[user_id] += 1

    history = list(_user_volume_history[user_id])
    reason_flags = []
    score = 0

    # ── 1. Volume spike detection (3σ) ──────────────────────────────────────
    volume_spike = False
    if len(history) >= 5:
        arr = np.array(history[:-1])  # Exclude current observation
        mean, std = arr.mean(), arr.std()
        if std > 0 and (docs_returned - mean) / std > SPIKE_THRESHOLD_SIGMA:
            volume_spike = True
            sigma_val = (docs_returned - mean) / std
            reason_flags.append(f"volume_spike ({sigma_val:.1f}σ above mean)")
            score += 40

    # ── 2. Trend analysis (linear regression slope) ─────────────────────────
    trend_slope = _compute_trend_slope(history)
    if trend_slope > TREND_SLOPE_THRESHOLD:
        reason_flags.append(f"escalating_volume (slope={trend_slope:.1f} docs/event)")
        score += 25

    # ── 3. PII field access ──────────────────────────────────────────────────
    pii_fields = _extract_pii_fields(query)
    if pii_fields:
        reason_flags.append(f"pii_field_access ({', '.join(pii_fields[:3])})")
        score += 20 * min(len(pii_fields), 2)

    # ── 4. Sensitive collection access ──────────────────────────────────────
    in_sensitive_collection = collection in SENSITIVE_COLLECTIONS
    if in_sensitive_collection:
        reason_flags.append(f"sensitive_collection ({collection})")
        score += 15

    # ── 5. Absolute high volume ──────────────────────────────────────────────
    if docs_returned > 10000:
        reason_flags.append(f"absolute_high_volume ({docs_returned:,} docs)")
        score += 20
    elif docs_returned > 2000:
        score += 10

    exfil_score = min(100, score)

    return {
        "exfil_score": exfil_score,
        "anomaly_flag": exfil_score >= 55,
        "volume_spike": volume_spike,
        "pii_fields_hit": pii_fields,
        "sensitive_collection": in_sensitive_collection,
        "trend_slope": round(trend_slope, 2),
        "docs_returned": docs_returned,
        "rolling_mean": round(float(np.mean(history)), 2) if history else 0,
        "reason_flags": reason_flags,
    }
