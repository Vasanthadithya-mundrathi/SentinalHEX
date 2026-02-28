"""
main.py — SentinelHEX AI Engine Orchestrator
Starts Kafka consumer in a background thread and exposes FastAPI for health/status.
Each log event is processed through NLP + Ghost Hunter + Exfiltration Sentinel,
then POSTed to the Node.js API if threat score exceeds threshold.
"""
import os
import time
import threading
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

load_dotenv()

from src.kafka_consumer import KafkaLogConsumer
from src.nlp_service import get_nlp_service
import src.ghost_hunter as ghost_hunter
import src.exfiltration_sentinel as exfil_sentinel

API_URL       = os.getenv("API_URL", "http://localhost:5001")
THRESHOLD     = int(os.getenv("ANOMALY_THRESHOLD", "50"))
AI_PORT       = int(os.getenv("AI_ENGINE_PORT", "8001"))

app = FastAPI(title="SentinelHEX AI Engine", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Shared stats
_stats = {"processed": 0, "alerts_sent": 0, "last_event": None}


def compute_threat_score(nlp: dict, ghost: dict, exfil: dict) -> int:
    """
    Weighted composite threat score (0-100).
    Weights: NLP 25%, Ghost 40%, Exfil 35%
    """
    s = (
        nlp["semantic_score"]   * 0.25 +
        ghost["ghost_score"]    * 0.40 +
        exfil["exfil_score"]    * 0.35
    )
    return min(100, int(s))


def determine_alert_type(ghost: dict, exfil: dict, nlp: dict) -> str:
    if ghost["anomaly_flag"] and exfil["anomaly_flag"]:
        return "GHOST_AND_EXFIL"
    if ghost["anomaly_flag"]:
        return "GHOST"
    if exfil["anomaly_flag"]:
        return "EXFILTRATION"
    if nlp["intent_label"] == "MALICIOUS":
        return "SEMANTIC_THREAT"
    return "SUSPICIOUS"


def post_alert(event: dict, threat_score: int, nlp: dict, ghost: dict, exfil: dict):
    alert_type = determine_alert_type(ghost, exfil, nlp)
    payload = {
        "userId":         event.get("user_id"),
        "timestamp":      event.get("timestamp"),
        "alertType":      alert_type,
        "threatScore":    threat_score,
        "sourceIp":       event.get("source_ip"),
        "collection":     event.get("collection"),
        "operation":      event.get("operation"),
        "query":          event.get("query"),
        "nlpAnalysis":    nlp,
        "ghostAnalysis":  ghost,
        "exfilAnalysis":  exfil,
        "status":         "OPEN",
    }
    try:
        resp = httpx.post(f"{API_URL}/api/alerts", json=payload, timeout=5.0)
        if resp.status_code == 201:
            _stats["alerts_sent"] += 1
            print(f"[Main] ✅ Alert sent: {alert_type} score={threat_score}")
        else:
            print(f"[Main] ⚠️  API returned {resp.status_code}")
    except Exception as e:
        print(f"[Main] ❌ Failed to POST alert: {e}")


def process_event(event: dict):
    """Core pipeline: NLP → Ghost Hunter → Exfil Sentinel → Alert."""
    _stats["processed"] += 1
    _stats["last_event"] = event.get("timestamp")

    nlp   = get_nlp_service().analyze(event.get("query", ""))
    ghost = ghost_hunter.analyze(event)
    exfil = exfil_sentinel.analyze(event)

    threat_score = compute_threat_score(nlp, ghost, exfil)

    print(
        f"[Pipeline] user={event.get('user_id'):15} "
        f"score={threat_score:3d} "
        f"nlp={nlp['semantic_score']:3d} "
        f"ghost={ghost['ghost_score']:3d} "
        f"exfil={exfil['exfil_score']:3d} "
        f"| {event.get('event_type')}"
    )

    if threat_score >= THRESHOLD:
        post_alert(event, threat_score, nlp, ghost, exfil)


def start_consumer():
    """Run Kafka consumer in background thread with retries."""
    while True:
        try:
            consumer = KafkaLogConsumer(handler_fn=process_event)
            consumer.start()
        except Exception as e:
            print(f"[Consumer] Error: {e}. Retrying in 10s...")
            time.sleep(10)


# ── FastAPI Routes ────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "service": "sentinelhex-ai-engine"}


@app.get("/stats")
def stats():
    return _stats


@app.post("/analyze")
def analyze_single(payload: dict):
    """On-demand analysis for a single event (for testing/demo)."""
    event = payload.get("event", {})
    nlp   = get_nlp_service().analyze(event.get("query", ""))
    ghost = ghost_hunter.analyze(event)
    exfil = exfil_sentinel.analyze(event)
    score = compute_threat_score(nlp, ghost, exfil)
    return {
        "threat_score": score,
        "nlp": nlp,
        "ghost_hunter": ghost,
        "exfiltration_sentinel": exfil,
        "alert_type": determine_alert_type(ghost, exfil, nlp),
    }

import subprocess

@app.post("/demo")
def trigger_demo():
    """Trigger the 30-second live attack barrage via API."""
    try:
        # Run the demo mode asynchronously in the background
        subprocess.Popen(["python", "src/log_simulator.py", "--mode", "demo"])
        return {"status": "ok", "message": "Demo barrage initiated for 30 seconds."}
    except Exception as e:
        return {"status": "error", "message": str(e)}


if __name__ == "__main__":
    # Pre-warm NLP model
    print("[Main] Warming up NLP model...")
    get_nlp_service()

    # Start Kafka consumer in background thread
    thread = threading.Thread(target=start_consumer, daemon=True)
    thread.start()
    print("[Main] Kafka consumer started in background thread.")

    # Start FastAPI server
    print(f"[Main] Starting FastAPI on port {AI_PORT}")
    uvicorn.run(app, host="0.0.0.0", port=AI_PORT, log_level="warning")
