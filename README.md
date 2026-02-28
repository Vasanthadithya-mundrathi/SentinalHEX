# SentinelHEX 🛡

> **AI-powered MongoDB security intelligence platform** for hackathon submission.
> Real-time dual-engine threat detection: Ghost Hunter (behavioral anomaly) + Exfiltration Sentinel (data theft).

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      SentinelHEX Stack                          │
│                                                                 │
│  [MongoDB Logs] → [Kafka] → [AI Engine] → [Node API] → [React] │
│                              ├─ NLP (sentence-BERT)            │
│                              ├─ Ghost Hunter (Isolation Forest) │
│                              └─ Exfil Sentinel (time-series)   │
└─────────────────────────────────────────────────────────────────┘
```

| Service       | Tech Stack             | Port  |
| ------------- | ---------------------- | ----- |
| AI Engine     | Python + FastAPI       | 8001  |
| API           | Node.js + Express + WS | 5001  |
| Dashboard     | React + Vite           | 3000  |
| Kafka         | bitnami/kafka          | 29092 |
| MongoDB Atlas | Cloud (via .env)       | —     |

---

## Quick Start

### 1. Configure environment
```bash
cp .env.example .env
# Edit .env and fill in your MongoDB Atlas URI:
# MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/sentinelhex
```

### 2. Run with Docker
```bash
make up
```

### 3. Open Dashboard
Visit **http://localhost:3000**

---

## Demo

```bash
# Run the scripted attack demo (ghost login + exfiltration)
make demo

# Or stream random events for 60 seconds
make simulate
```

---

## Development (without Docker)

**Python AI Engine:**
```bash
cd ai-engine
pip install -r requirements.txt
python src/main.py
```

**Node.js API:**
```bash
cd api
npm install
npm run dev
```

**React Dashboard:**
```bash
cd dashboard
npm install
npm run dev   # → http://localhost:3000
```

---

## Environment Variables

| Variable            | Description                           | Default      |
| ------------------- | ------------------------------------- | ------------ |
| `MONGODB_URI`       | MongoDB Atlas connection string       | *(required)* |
| `KAFKA_BROKER`      | Kafka broker address                  | `kafka:9092` |
| `KAFKA_TOPIC`       | Kafka topic for log events            | `mongo-logs` |
| `ANOMALY_THRESHOLD` | Min threat score to generate an alert | `50`         |
| `API_PORT`          | Node.js API port                      | `5001`       |
| `AI_ENGINE_PORT`    | Python FastAPI port                   | `8001`       |

---

## API Reference

| Method | Endpoint                 | Description                                          |
| ------ | ------------------------ | ---------------------------------------------------- |
| GET    | `/api/alerts`            | List alerts (filter: userId, type, minScore, status) |
| GET    | `/api/alerts/:id`        | Alert detail                                         |
| POST   | `/api/alerts`            | Ingest new alert (from AI engine)                    |
| PATCH  | `/api/alerts/:id/status` | Update alert status                                  |
| GET    | `/api/users`             | All user behavioral profiles                         |
| GET    | `/api/users/:userId`     | Single user profile                                  |
| GET    | `/api/stats`             | Aggregate stats + threat breakdown                   |
| GET    | `/health` (API & AI)     | Health check endpoints                               |

**WebSocket:** Connect to `ws://localhost:5001` — receives `{ type: "NEW_ALERT", data: {...} }` on each alert.

---

## AI Models

### Ghost Hunter
- **Model:** Isolation Forest (scikit-learn)
- **Features:** login hour, day-of-week, IP familiarity, query volume
- **Signal:** Deviations flagged as compromised credential use

### Exfiltration Sentinel
- **Method:** Rolling 3σ spike detection + linear trend (slope)
- **Features:** docs_returned time-series, PII field access, collection sensitivity
- **Signal:** "Low and slow" escalating data theft

### NLP Service
- **Model:** `all-MiniLM-L6-v2` (sentence-transformers, 80MB)
- **Method:** Cosine similarity against 17 known benign + malicious query patterns
- **Signal:** Semantic intent classification: BENIGN / SUSPICIOUS / MALICIOUS

---

## Threat Score Computation

```
Composite Score = (NLP × 25%) + (Ghost × 40%) + (Exfil × 35%)
```

| Score  | Status   |
| ------ | -------- |
| 0–24   | SECURE   |
| 25–49  | ELEVATED |
| 50–74  | WARNING  |
| 75–100 | CRITICAL |

---

## Project Structure

```
SentinelHEX/
├── ai-engine/
│   ├── src/
│   │   ├── main.py                  # Orchestrator + FastAPI
│   │   ├── kafka_producer.py
│   │   ├── kafka_consumer.py
│   │   ├── log_simulator.py         # Synthetic log generator
│   │   ├── nlp_service.py           # sentence-BERT embeddings
│   │   ├── ghost_hunter.py          # Isolation Forest
│   │   └── exfiltration_sentinel.py # Time-series analysis
│   ├── tests/
│   ├── requirements.txt
│   └── Dockerfile
├── api/
│   ├── src/
│   │   ├── server.js                # Express + WebSocket
│   │   ├── models/
│   │   │   ├── Alert.js
│   │   │   └── UserProfile.js
│   │   └── routes/
│   │       ├── alerts.js
│   │       ├── users.js
│   │       └── stats.js
│   ├── package.json
│   └── Dockerfile
├── dashboard/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── components/
│   │   │   ├── ThreatGauge.jsx
│   │   │   ├── LiveFeed.jsx
│   │   │   ├── AlertDetail.jsx
│   │   │   ├── UserProfileCard.jsx
│   │   │   └── AnomalyChart.jsx
│   │   └── hooks/
│   │       └── useWebSocket.js
│   └── Dockerfile
├── docker-compose.yml
├── Makefile
└── .env.example
```

---

## Team

**Team HEX** — MongoDB Log Anomaly & Security Monitor Hackathon

Solution document: [View on Drive](https://drive.google.com/file/d/1g3Pl_KrL9YeL6u_ev6EJEytkGsmstCdB/view?usp=sharing)
