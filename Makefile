.PHONY: du dr den de dd seed-db test test-api test-worker test-ui test-postman lint-ui format-check-ui format-ui help

# Default target
help:
	@echo "Available commands:"
	@echo "  make du           - Start all containers in detached mode (docker-compose up -d)"
	@echo "  make dr           - Restart all containers (docker-compose restart)"
	@echo "  make den          - Enter the frontend container console (sh)"
	@echo "  make de           - Enter the api container console (sh)"
	@echo "  make dd           - Destroy all containers, networks, and volumes (docker-compose down -v)"
	@echo "  make seed-db      - Seed sample products into MongoDB"
	@echo "  make test            - Run validations first, then tests for all services (stops if validation fails)"
	@echo "  make test-api        - Run tests for the API service only"
	@echo "  make test-worker     - Run tests for the Worker service only"
	@echo "  make test-ui         - Run frontend validations (ESLint + Prettier), then UI tests"
	@echo "  make lint-ui         - Run ESLint (including feature-boundary checks) in the frontend container"
	@echo "  make format-check-ui - Check Prettier formatting in the frontend container"
	@echo "  make format-ui       - Auto-format frontend files with Prettier in the frontend container"
	@echo "  make test-postman    - Execute Postman collection tests using Newman in API container"

# Start the containers and seed the database
du:
	docker-compose up -d
	@echo "Ensuring sample products are seeded in MongoDB..."
	docker exec -i eventstore-mongo mongosh --quiet --eval "db.adminCommand('ping')" >/dev/null 2>&1 || sleep 2
	@$(MAKE) seed-db

# Restart the containers
dr:
	docker-compose restart

# Enter the frontend container shell
# Note: The frontend container name will be eventstore-frontend once Phase 4 is built
den:
	docker exec -it eventstore-frontend sh

# Enter the api container shell
de:
	docker exec -it eventstore-api sh

# Destroy all containers and volumes
dd:
	docker-compose down -v

# Seed sample products into MongoDB
seed-db:
	@echo "Seeding products into MongoDB..."
	docker exec -i eventstore-mongo mongosh eventstore /docker-entrypoint-initdb.d/mongo-init.js

# Run validations before any tests; Make aborts immediately if a validation fails
test: lint-ui format-check-ui test-api test-worker test-ui

# Run frontend ESLint (architecture boundaries & code quality)
lint-ui:
	@echo "Running Frontend ESLint..."
	docker exec eventstore-frontend npm run lint

# Check frontend Prettier formatting
format-check-ui:
	@echo "Checking Frontend Prettier formatting..."
	docker exec eventstore-frontend npm run format:check

# Auto-format frontend files with Prettier
format-ui:
	@echo "Formatting Frontend files with Prettier..."
	docker exec eventstore-frontend npm run format

# Run API tests
test-api:
	@echo "Running API tests..."
	docker exec eventstore-api npm test

# Run Worker tests
test-worker:
	@echo "Running Worker tests..."
	docker exec eventstore-worker npm test

# Run Frontend validations, then tests (stops if validations fail)
test-ui: lint-ui format-check-ui
	@echo "Running Frontend tests..."
	docker exec eventstore-frontend npm test || docker run --rm -v $(CURDIR)/frontend:/app -w /app node:20-alpine npm test

# Run Postman integration tests via Newman in API container
test-postman:
	@echo "Running Postman integration tests..."
	docker exec -it eventstore-api npx newman run /app/tests/postman/postman_collection.json
