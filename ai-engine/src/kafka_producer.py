"""
kafka_producer.py — Sends log events to Kafka topic
"""
import json
import os
from kafka import KafkaProducer
from dotenv import load_dotenv

load_dotenv()

KAFKA_BROKER = os.getenv("KAFKA_BROKER", "localhost:29092")
KAFKA_TOPIC  = os.getenv("KAFKA_TOPIC", "mongo-logs")


class KafkaLogProducer:
    def __init__(self):
        self.producer = KafkaProducer(
            bootstrap_servers=KAFKA_BROKER,
            value_serializer=lambda v: json.dumps(v).encode("utf-8"),
            retries=5,
        )
        self.topic = KAFKA_TOPIC
        print(f"[KafkaProducer] Connected to {KAFKA_BROKER}, topic={KAFKA_TOPIC}")

    def send(self, event: dict):
        self.producer.send(self.topic, value=event)
        self.producer.flush()

    def close(self):
        self.producer.close()
