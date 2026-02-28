"""
Tests for exfiltration_sentinel.py
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from src.exfiltration_sentinel import analyze


def make_event(user_id="user_carol", docs=10, query="db.users.find({}).limit(10)", collection="users"):
    return {
        "user_id": user_id,
        "timestamp": "2024-06-15T14:30:00Z",
        "source_ip": "10.0.3.30",
        "docs_returned": docs,
        "query": query,
        "collection": collection,
    }


def test_normal_event_low_score():
    result = analyze(make_event(docs=5))
    assert result["exfil_score"] < 55


def test_pii_query_raises_score():
    pii_query = 'db.users.find({}, {"ssn": 1, "password": 1})'
    result = analyze(make_event(query=pii_query))
    assert result["pii_fields_hit"], "Should have detected PII fields"
    assert result["exfil_score"] > 0


def test_sensitive_collection_flag():
    result = analyze(make_event(collection="pii_data"))
    assert result["sensitive_collection"] is True


def test_high_volume_anomaly():
    # Warm up with normal volumes
    user = "test_volume_user"
    for _ in range(10):
        analyze(make_event(user_id=user, docs=10))
    # Now spike
    result = analyze(make_event(user_id=user, docs=100000))
    assert result["volume_spike"] is True or result["exfil_score"] >= 20


def test_returns_required_keys():
    result = analyze(make_event())
    for key in ["exfil_score", "anomaly_flag", "volume_spike", "pii_fields_hit",
                "sensitive_collection", "trend_slope", "reason_flags"]:
        assert key in result, f"Missing key: {key}"
