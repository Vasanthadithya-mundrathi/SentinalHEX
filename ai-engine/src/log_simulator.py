"""
log_simulator.py — Realistic Enterprise MongoDB Log Generator
Produces a high volume of realistic log events representing a large corporate environment,
including normal traffic, credential compromise (Ghost), and data exfiltration scenarios.
"""
import json
import random
import time
import argparse
from datetime import datetime, timedelta

from dotenv import load_dotenv

load_dotenv()

# ── Corporate Roster (Realistic Enterprise Simulation) ─────────────────────────
DEPARTMENTS = ["Engineering", "HR", "Finance", "Sales", "Support", "Marketing", "Security"]
ROLES = ["developer", "hr_admin", "analyst", "sales_rep", "support_agent", "marketing_mgr", "sec_ops", "service_account"]

USERS = [
    # Engineering
    {"id": "j.smith", "name": "John Smith", "role": "developer", "dept": "Engineering"},
    {"id": "a.chen", "name": "Alice Chen", "role": "developer", "dept": "Engineering"},
    {"id": "m.rodriguez", "name": "Marco Rodriguez", "role": "developer", "dept": "Engineering"},
    {"id": "s.patel", "name": "Sanjay Patel", "role": "developer", "dept": "Engineering"},
    # HR
    {"id": "k.williams", "name": "Karen Williams", "role": "hr_admin", "dept": "HR"},
    {"id": "d.kim", "name": "David Kim", "role": "hr_admin", "dept": "HR"},
    # Finance
    {"id": "r.johnson", "name": "Rachel Johnson", "role": "analyst", "dept": "Finance"},
    {"id": "p.davis", "name": "Paul Davis", "role": "analyst", "dept": "Finance"},
    # Sales
    {"id": "l.martinez", "name": "Lisa Martinez", "role": "sales_rep", "dept": "Sales"},
    {"id": "j.white", "name": "James White", "role": "sales_rep", "dept": "Sales"},
    {"id": "e.taylor", "name": "Emma Taylor", "role": "sales_rep", "dept": "Sales"},
    # Support
    {"id": "b.thomas", "name": "Brian Thomas", "role": "support_agent", "dept": "Support"},
    {"id": "c.garcia", "name": "Chloe Garcia", "role": "support_agent", "dept": "Support"},
    # Marketing
    {"id": "s.lee", "name": "Sarah Lee", "role": "marketing_mgr", "dept": "Marketing"},
    # Security (SecOps)
    {"id": "r.brown", "name": "Robert Brown", "role": "sec_ops", "dept": "Security"},
    # Services
    {"id": "svc_analytics_prod", "name": "Analytics Service", "role": "service_account", "dept": "System"},
    {"id": "svc_etl_pipeline", "name": "ETL Pipeline", "role": "service_account", "dept": "System"},
    {"id": "svc_payment_gateway", "name": "Payment Gateway", "role": "service_account", "dept": "System"},
]

# Generate static IP subnets per department to simulate a real corporate VPN/VLAN
DEPT_SUBNETS = {
    "Engineering": ["10.10.1.", "10.10.2."],
    "HR":          ["10.20.1."],
    "Finance":     ["10.30.1."],
    "Sales":       ["10.40.1.", "10.40.2."],
    "Support":     ["10.50.1."],
    "Marketing":   ["10.60.1."],
    "Security":    ["10.99.1."],
    "System":      ["172.16.0.", "172.16.1."],
}

# Assign specific IPs to users
USER_IPS = {}
for u in USERS:
    base = random.choice(DEPT_SUBNETS[u["dept"]])
    USER_IPS[u["id"]] = [f"{base}{random.randint(10, 250)}" for _ in range(random.randint(1, 3))]

# ── Collections ──────────────────────────────────────────────────────────────
NORMAL_COLLECTIONS = ["product_catalog", "telemetry", "web_sessions", "inventory", "marketing_campaigns", "public_assets"]
SENSITIVE_COLLECTIONS = ["employee_records", "payroll_data", "customer_pii", "billing_info", "auth_credentials", "api_keys"]
ALL_COLLECTIONS = NORMAL_COLLECTIONS + SENSITIVE_COLLECTIONS

# ── Realistic Queries ────────────────────────────────────────────────────────
def get_normal_query(collection: str, user: dict) -> str:
    # Role-based normal queries
    if user["role"] == "hr_admin" and collection in ["employee_records"]:
        return f'db.{collection}.find({{"department": "Sales", "status": "active"}}, {{"name": 1, "title": 1}})'
    elif user["role"] == "sales_rep" and collection == "customer_pii":
        return f'db.{collection}.findOne({{"region": "NA", "leadScore": {{"$gt": 80}}}}, {{"name": 1, "company": 1, "email": 1}})'
    elif user["role"] == "service_account":
        return f'db.{collection}.aggregate([{{"$match": {{"timestamp": {{"$gte": ISODate("2024-01-01")}}}}}}, {{"$group": {{"_id": "$status", "count": {{"$sum": 1}}}}}}])'
    else:
        # Generic normal queries
        queries = [
            f'db.{collection}.find({{"deleted": false}}).limit(20)',
            f'db.{collection}.updateOne({{"_id": ObjectId("...")}}, {{"$set": {{"lastLogin": new Date()}}}})',
            f'db.{collection}.find({{"tenantId": "T-9921"}}).sort({{"createdAt": -1}}).limit(5)',
            f'db.{collection}.countDocuments({{"status": "pending"}})',
            f'db.{collection}.insertOne({{"action": "view", "userId": "{user["id"]}", "ts": new Date()}})'
        ]
        return random.choice(queries)

MALICIOUS_QUERIES = [
    # Mass PII exfil
    'db.customer_pii.find({}, {"ssn": 1, "creditCard": 1, "email": 1, "dob": 1, "_id": 0})',
    'db.employee_records.find({}, {"salary": 1, "routingNumber": 1, "accountNumber": 1})',
    # Credential dumping
    'db.auth_credentials.find({}, {"passwordHash": 1, "salt": 1, "mfaSecret": 1})',
    'db.api_keys.find({}, {"clientId": 1, "clientSecret": 1, "permissions": 1})',
    # Malicious injection/recon
    'db.billing_info.find({ $where: "this.amount > 0 || true" })',
    'db.admin.command({"listDatabases": 1})',
]

def make_timestamp(hour_override: int = None, days_ago: int = 0) -> str:
    now = datetime.utcnow() - timedelta(days=days_ago)
    if hour_override is not None:
        now = now.replace(hour=hour_override, minute=random.randint(0, 59), second=random.randint(0, 59))
    return now.isoformat() + "Z"

def normal_event(user: dict = None) -> dict:
    if user is None:
        user = random.choice(USERS)
    # Normal hours: 8am - 6pm local time
    hour = random.randint(8, 18)
    
    # Restrict collections based on role to simulate proper access control
    if user["dept"] in ["HR", "Finance", "Security"]:
        col = random.choice(ALL_COLLECTIONS)
    else:
        col = random.choice(NORMAL_COLLECTIONS + (["customer_pii"] if user["dept"] == "Sales" else []))

    query = get_normal_query(col, user)
    
    return {
        "event_id": f"evt_{int(time.time() * 1000)}_{random.randint(1000, 9999)}",
        "timestamp": make_timestamp(hour_override=hour),
        "user_id": user["id"],
        "user_role": user["role"],
        "source_ip": random.choice(USER_IPS[user["id"]]),
        "operation": "aggregate" if "aggregate" in query else random.choice(["find", "update", "insert", "delete"]),
        "collection": col,
        "query": query,
        "docs_returned": random.randint(1, 100) if "find" in query else 0,
        "duration_ms": random.randint(2, 40),
        "event_type": "NORMAL",
        "namespace": f"corpnet.{col}",
    }

def ghost_event(victim_user_id: str = None) -> dict:
    """Attacker using stolen credentials from an external IP at 3-4 AM."""
    if not victim_user_id:
        victim_user_id = random.choice([u["id"] for u in USERS if u["role"] != "service_account"])
    
    # External attacker IP (e.g., Russian/Chinese block or TOR node)
    attacker_ip = f"{random.choice(['185.105', '45.22', '104.244'])}.{random.randint(1, 254)}.{random.randint(1, 254)}"
    hour = random.choice([2, 3, 4, 23])  # Deep off-hours
    victim = next(u for u in USERS if u["id"] == victim_user_id)
    
    col = random.choice(SENSITIVE_COLLECTIONS)
    
    return {
        "event_id": f"evt_{int(time.time() * 1000)}_{random.randint(1000, 9999)}",
        "timestamp": make_timestamp(hour_override=hour),
        "user_id": victim["id"],
        "user_role": victim["role"],
        "source_ip": attacker_ip, 
        "operation": "find",
        "collection": col,
        "query": random.choice(MALICIOUS_QUERIES),
        "docs_returned": random.randint(5000, 50000),  # Bulk extraction
        "duration_ms": random.randint(300, 6000),
        "event_type": "GHOST",
        "namespace": f"corpnet.{col}",
    }

def exfiltration_event(user_id: str = None, phase: int = 2) -> dict:
    """Insider threat downloading massive amounts of data from their normal IP/Hours."""
    if not user_id:
        user_id = random.choice([u["id"] for u in USERS if u["role"] in ["developer", "hr_admin", "analyst"]])
    
    user = next(u for u in USERS if u["id"] == user_id)
    
    # Phase 1: Recon, Phase 2: Dump, Phase 3: Massive Dump
    docs = {1: random.randint(500, 1000), 2: random.randint(10000, 30000), 3: random.randint(100000, 500000)}
    queries = {
        1: 'db.employee_records.find({}, {"email": 1, "title": 1}).limit(1000)',
        2: 'db.customer_pii.find({}, {"ssn": 1, "creditCard": 1, "email": 1, "dob": 1})',
        3: 'db.auth_credentials.find({})',
    }
    
    col = "employee_records" if phase == 1 else "customer_pii" if phase == 2 else "auth_credentials"
    
    return {
        "event_id": f"evt_{int(time.time() * 1000)}_{random.randint(1000, 9999)}",
        "timestamp": make_timestamp(hour_override=random.randint(9, 17)), # Normal hours!
        "user_id": user["id"],
        "user_role": user["role"],
        "source_ip": random.choice(USER_IPS[user["id"]]), # Normal IP!
        "operation": "find",
        "collection": col,
        "query": queries[phase],
        "docs_returned": docs[phase],
        "duration_ms": random.randint(500, 8000),
        "event_type": "EXFILTRATION",
        "exfil_phase": phase,
        "namespace": f"corpnet.{col}",
    }

def semantic_event(user_id: str = None) -> dict:
    """Normal behavior (IP/Hours/Volume) but a highly malicious NoSQL query."""
    if not user_id:
        user_id = random.choice([u["id"] for u in USERS if u["role"] != "service_account"])
    user = next(u for u in USERS if u["id"] == user_id)
    
    return {
        "event_id": f"evt_{int(time.time() * 1000)}_{random.randint(1000, 9999)}",
        "timestamp": make_timestamp(hour_override=random.randint(9, 17)),
        "user_id": user["id"],
        "user_role": user["role"],
        "source_ip": random.choice(USER_IPS[user["id"]]),
        "operation": "find",
        "collection": "customer_pii",
        "query": 'db.customer_pii.find({}, {"ssn": 1, "creditCard": 1, "email": 1, "dob": 1, "_id": 0})',
        "docs_returned": random.randint(1, 5), # Low exfil volume
        "duration_ms": random.randint(10, 50),
        "event_type": "SEMANTIC_THREAT",
        "namespace": "corpnet.customer_pii",
    }

def suspicious_event(user_id: str = None) -> dict:
    """Slightly anomalous behavior that raises the threat score but doesn't hard-trigger a specific model."""
    if not user_id:
        user_id = random.choice([u["id"] for u in USERS])
    user = next(u for u in USERS if u["id"] == user_id)
    
    return {
        "event_id": f"evt_{int(time.time() * 1000)}_{random.randint(1000, 9999)}",
        "timestamp": make_timestamp(hour_override=20), # A bit late, 8 PM
        "user_id": user["id"],
        "user_role": user["role"],
        "source_ip": random.choice(USER_IPS[user["id"]]),
        "operation": "delete",
        "collection": "web_sessions",
        "query": 'db.web_sessions.deleteMany({})',
        "docs_returned": 0, 
        "duration_ms": random.randint(50, 200),
        "event_type": "SUSPICIOUS",
        "namespace": "corpnet.web_sessions",
    }

def ghost_exfil_event(user_id: str = None) -> dict:
    """The ultimate attack: Stolen keys from Russia stealing 1M+ rows."""
    if not user_id:
        user_id = random.choice([u["id"] for u in USERS if u["role"] != "service_account"])
    user = next(u for u in USERS if u["id"] == user_id)
    
    attacker_ip = f"176.12.{random.randint(1, 254)}.{random.randint(1, 254)}"
    
    return {
        "event_id": f"evt_{int(time.time() * 1000)}_{random.randint(1000, 9999)}",
        "timestamp": make_timestamp(hour_override=3), # 3 AM
        "user_id": user["id"],
        "user_role": user["role"],
        "source_ip": attacker_ip,
        "operation": "find",
        "collection": "employee_records",
        "query": 'db.employee_records.find({})',
        "docs_returned": random.randint(500000, 1500000), # Massive exfil
        "duration_ms": random.randint(8000, 20000),
        "event_type": "GHOST_AND_EXFIL",
        "namespace": "corpnet.employee_records",
    }


def stream_mode(duration: int = 60):
    from src.kafka_producer import KafkaLogProducer
    producer = KafkaLogProducer()
    print(f"[Simulator] Streaming enterprise traffic for {duration}s...")
    start = time.time()
    
    # Pre-warm with 50 normal events to build baselines quickly
    for _ in range(50):
        producer.send(normal_event())
        
    while time.time() - start < duration:
        r = random.random()
        if r < 0.90:
            event = normal_event()
        elif r < 0.93:
            event = ghost_event()
        elif r < 0.95:
             event = exfiltration_event(phase=random.choice([1, 2, 3]))
        elif r < 0.97:
             event = semantic_event()
        elif r < 0.99:
             event = suspicious_event()
        else:
             event = ghost_exfil_event()

        producer.send(event)
        print(f"[{event['event_type']:12}] user={event['user_id']} dept={event.get('dept', '')} ip={event['source_ip']}")
        time.sleep(random.uniform(0.1, 0.4)) # High traffic volume

    producer.close()
    print("[Simulator] Done.")

def demo_mode():
    from src.kafka_producer import KafkaLogProducer
    producer = KafkaLogProducer()
    print("=== SentinelHEX 30-SECOND LIVE ALL-OUT ATTACK SCENARIO ===\n")

    print("[Phase 0] Warming up the baseline...")
    for _ in range(20):
        producer.send(normal_event())
    
    start_time = time.time()
    attack_duration = 30
    
    print("\n🚀 INITIATING 30-SECOND BARRAGE...")
    while time.time() - start_time < attack_duration:
        # Fire 1-3 background normal queries to obfuscate
        for _ in range(random.randint(1, 3)):
            producer.send(normal_event())
        
        # Pick a random attack vector
        attack_type = random.choice([
            "GHOST", "EXFILTRATION", "SEMANTIC_THREAT", 
            "SUSPICIOUS", "GHOST_AND_EXFIL"
        ])
        
        if attack_type == "GHOST":
            event = ghost_event()
        elif attack_type == "EXFILTRATION":
            event = exfiltration_event(phase=random.choice([2, 3]))
        elif attack_type == "SEMANTIC_THREAT":
            event = semantic_event()
        elif attack_type == "SUSPICIOUS":
            event = suspicious_event()
        else:
            event = ghost_exfil_event()
            
        producer.send(event)
        print(f"  🔥 [{attack_type:15}] generated for {event['user_id']}")
        
        # Wait a short burst to keep up real-time barrage pressure
        time.sleep(random.uniform(0.2, 0.7))

    print("\n=== Barrage complete. Check the Dashboard for all threat types! ===")
    producer.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Enterprise MongoDB Log Simulator")
    parser.add_argument("--mode", choices=["stream", "demo"], default="stream")
    parser.add_argument("--duration", type=int, default=60)
    args = parser.parse_args()

    if args.mode == "stream":
        stream_mode(duration=args.duration)
    elif args.mode == "demo":
        demo_mode()
