"""
kafka_consumer.py — Consumes log events from Kafka and routes to AI pipeline
"""
import json
import os
from kafka import KafkaConsumer
from dotenv import load_dotenv

load_dotenv()

KAFKA_BROKER = os.getenv("KAFKA_BROKER", "localhost:29092")
KAFKA_TOPIC  = os.getenv("KAFKA_TOPIC", "mongo-logs")


class KafkaLogConsumer:
    def __init__(self, handler_fn):
        """
        handler_fn: async callable that receives a log event dict
        """
        self.handler_fn = handler_fn
        self.consumer = KafkaConsumer(
            KAFKA_TOPIC,
            bootstrap_servers=KAFKA_BROKER,
            value_deserializer=lambda b: json.loads(b.decode("utf-8")),
            auto_offset_reset="latest",
            group_id="sentinelhex-ai-group",
            enable_auto_commit=True,
        )
        print(f"[KafkaConsumer] Subscribed to {KAFKA_TOPIC} on {KAFKA_BROKER}")

    def start(self):
        print("[KafkaConsumer] Waiting for messages...")
        for message in self.consumer:
            try:
                event = message.value
                self.handler_fn(event)
            except Exception as e:
                print(f"[KafkaConsumer] Error processing message: {e}")

    def close(self):
        self.consumer.close()
