"""
Tests for ghost_hunter.py
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from src.ghost_hunter import analyze


def make_event(user_id, hour, ip, docs=10, duration=50):
    return {
        "user_id": user_id,
        "timestamp": f"2024-06-15T{hour:02d}:30:00Z",
        "source_ip": ip,
        "docs_returned": docs,
        "duration_ms": duration,
        "query": "db.users.find({})",
        "collection": "users",
    }


def test_normal_event_low_score():
    event = make_event("user_alice", hour=10, ip="10.0.1.10", docs=5)
    result = analyze(event)
    assert result["ghost_score"] < 60, f"Expected low score for normal event, got {result['ghost_score']}"
    assert result["anomaly_flag"] is False


def test_unknown_ip_raises_score():
    event = make_event("user_alice", hour=10, ip="185.220.101.10", docs=5)
    result = analyze(event)
    assert "unknown_ip" in " ".join(result["reason_flags"])


def test_off_hours_raises_flag():
    event = make_event("user_alice", hour=3, ip="10.0.1.10", docs=5)
    result = analyze(event)
    reasons = " ".join(result["reason_flags"])
    assert "off_hours" in reasons


def test_ghost_attack_high_score():
    """Classic ghost: off-hours, unknown IP, high volume"""
    event = make_event("user_alice", hour=3, ip="185.220.101.10", docs=50000)
    result = analyze(event)
    assert result["ghost_score"] >= 60, f"Expected high ghost score, got {result['ghost_score']}"
    assert result["anomaly_flag"] is True


def test_returns_required_keys():
    event = make_event("user_bob", hour=14, ip="10.0.2.20")
    result = analyze(event)
    for key in ["ghost_score", "anomaly_flag", "features", "reason_flags"]:
        assert key in result, f"Missing key: {key}"
