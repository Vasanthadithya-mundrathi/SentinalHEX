"""
nlp_service.py — Semantic query analysis using sentence-transformers
Generates vector embeddings for MongoDB queries and computes similarity
against known benign/malicious query patterns to assign an intent score.
"""
import numpy as np
from sentence_transformers import SentenceTransformer
from scipy.spatial.distance import cosine

# Lightweight model — 80MB, no GPU needed
MODEL_NAME = "all-MiniLM-L6-v2"


KNOWN_BENIGN = [
    'db.users.find({"status": "active"}, {"name": 1, "email": 1})',
    'db.orders.find({"date": {"$gte": "2024-01-01"}}).limit(100)',
    'db.products.updateOne({"_id": "abc123"}, {"$set": {"price": 29.99}})',
    'db.logs.insertOne({"action": "login"})',
    'db.sessions.deleteMany({"expiry": {"$lt": "2024-06-01"}})',
    'db.analytics.aggregate([{"$group": {"_id": "$category", "count": {"$sum": 1}}}])',
    'db.inventory.find({"stock": {"$gt": 0}}).sort({"name": 1})',
    'db.customers.findOne({"customerId": "C-8821"})',
    'db.reports.find({"month": "2024-01"}).limit(50)',
]

KNOWN_MALICIOUS = [
    'db.users.find({}, {"ssn": 1, "password": 1, "email": 1, "creditCard": 1})',
    'db.employees.find({}, {"salary": 1, "bankAccount": 1})',
    'db.medical_records.find({}).limit(50000)',
    'db.users.find({"role": "admin"}, {"passwordHash": 1, "apiKey": 1})',
    'db.transactions.find({"amount": {"$gt": 10000}}, {"accountNumber": 1, "routingNumber": 1})',
    'db.pii_data.find({}, {"dob": 1, "ssn": 1, "address": 1, "phone": 1})',
    'db.users.find({}, {"_id": 1, "password": 1})',
    'db.admin.find({}).limit(100000)',
]

# Sensitive PII field indicators
SENSITIVE_FIELDS = {
    "ssn", "password", "passwordhash", "creditcard", "banknumber",
    "accountnumber", "routingnumber", "apikey", "secret", "token",
    "dob", "dateofbirth", "salary", "medicalnote",
}


class NLPService:
    def __init__(self):
        print("[NLP] Loading sentence-transformer model...")
        self.model = SentenceTransformer(MODEL_NAME)
        self._benign_embeddings  = self.model.encode(KNOWN_BENIGN, normalize_embeddings=True)
        self._malicious_embeddings = self.model.encode(KNOWN_MALICIOUS, normalize_embeddings=True)
        print("[NLP] Model ready.")

    def _embed(self, text: str) -> np.ndarray:
        return self.model.encode([text], normalize_embeddings=True)[0]

    def _avg_similarity(self, query_vec: np.ndarray, reference_vecs: np.ndarray) -> float:
        sims = [1 - cosine(query_vec, ref) for ref in reference_vecs]
        return float(np.max(sims))  # Use max similarity to nearest neighbour

    def contains_sensitive_fields(self, query: str) -> bool:
        q_lower = query.lower()
        return any(field in q_lower for field in SENSITIVE_FIELDS)

    def analyze(self, query: str) -> dict:
        """
        Returns:
          semantic_score  : 0-100 (higher = more malicious intent)
          benign_sim      : similarity to closest benign pattern
          malicious_sim   : similarity to closest malicious pattern
          has_sensitive   : bool — query references known PII fields
          intent_label    : 'BENIGN' | 'SUSPICIOUS' | 'MALICIOUS'
        """
        vec = self._embed(query)
        benign_sim   = self._avg_similarity(vec, self._benign_embeddings)
        malicious_sim = self._avg_similarity(vec, self._malicious_embeddings)
        has_sensitive = self.contains_sensitive_fields(query)

        # Semantic score: weighted combination
        raw = malicious_sim - benign_sim  # ranges roughly -1 to 1
        semantic_score = min(100, max(0, int((raw + 0.3) * 120)))

        if has_sensitive:
            semantic_score = min(100, semantic_score + 25)

        if semantic_score >= 65:
            label = "MALICIOUS"
        elif semantic_score >= 35:
            label = "SUSPICIOUS"
        else:
            label = "BENIGN"

        return {
            "semantic_score": semantic_score,
            "benign_similarity": round(benign_sim, 4),
            "malicious_similarity": round(malicious_sim, 4),
            "has_sensitive_fields": has_sensitive,
            "intent_label": label,
        }


# Singleton
_nlp_service: NLPService | None = None


def get_nlp_service() -> NLPService:
    global _nlp_service
    if _nlp_service is None:
        _nlp_service = NLPService()
    return _nlp_service
