.PHONY: up down logs simulate demo clean install-dev

# Bring up all services
up:
	@echo "🚀 Starting SentinelHEX..."
	@cp -n .env.example .env 2>/dev/null || true
	docker-compose up --build -d
	@echo "✅ Services running:"
	@echo "   Dashboard : http://localhost:3000"
	@echo "   API       : http://localhost:5001"
	@echo "   AI Engine : http://localhost:8001"
	@echo "   Kafka     : localhost:29092"

# Tear down all services
down:
	docker-compose down -v

# Stream logs from all services
logs:
	docker-compose logs -f

# Run the log simulator (generates 60 seconds of synthetic.PHONY: simulate
simulate:
	@echo "🟢 Starting log simulator (normal traffic)..."
	docker exec -it sentinelhex-ai python src/log_simulator.py --mode stream

.PHONY: demo
demo:
	@echo "🔴 Running DEMO attack scenario..."
	docker exec -it sentinelhex-ai python src/log_simulator.py --mode demo

# Install Python dev dependencies locally
install-dev-python:
	cd ai-engine && pip install -r requirements.txt

# Install Node dev dependencies locally  
install-dev-node:
	cd api && npm install
	cd dashboard && npm install

# Run API locally (dev mode)
dev-api:
	cd api && npm run dev

# Run Dashboard locally (dev mode)
dev-dashboard:
	cd dashboard && npm run dev

# Run AI engine locally (dev mode)
dev-ai:
	cd ai-engine && python src/main.py

# Clean docker volumes and images
clean:
	docker-compose down -v --rmi local
