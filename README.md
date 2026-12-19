# EventDrivenStore

A distributed, event-driven e-commerce platform built to demonstrate scalable backend patterns and decoupled architecture.

## 🏗️ Project Summary & Architecture

This project implements an **Early Reservation Pattern (Synchronous Reservation + Asynchronous Processing)** to decouple order processing from payment and fulfillment logic, ensuring both high responsiveness and data consistency.

### Order Processing Workflow:
1. **API (Synchronous):** When a user places an order, the API immediately validates and performs an **atomic stock reservation** in MongoDB (decrementing `available_stock` and incrementing `reserved_stock` safely). 
   - If stock is insufficient, the API rejects the request *immediately* (HTTP 400).
   - If stock is available, it publishes an `order.created` event to RabbitMQ and returns `202 Accepted` to the client.
2. **Worker (Asynchronous):** The background worker consumes the event, simulates the payment processing, and:
   - **On Success:** Finalizes the order (clears the reservation) and marks it as completed.
   - **On Failure (Saga Pattern / Compensation):** Performs a compensation transaction, rolling back the stock reservation (returning `reserved_stock` to `available_stock`) and marking the order as cancelled due to payment failure.
3. **Real-time (SSE):** The API notifies the React frontend about state updates via Server-Sent Events.

### Technology Stack
- **Backend API:** Node.js, Express, TypeScript
- **Event Consumer (Worker):** Node.js, TypeScript (Pure consumer process)
- **Message Broker:** RabbitMQ (Topic exchanges, Dead-Letter Queues for error handling)
- **Database:** MongoDB (using Mongoose for schemas and atomic operations)
- **Validation:** Zod (Runtime boundary validation and TypeScript type inference)
- **Authentication:** JWT stored in `HttpOnly` cookies + `bcryptjs` password hashing
- **Frontend:** React + Vite + TypeScript (dark-mode UI, ESLint feature-boundary checks, Prettier)

### Architectural Patterns Used
- **Event-Driven Architecture:** Services communicate via RabbitMQ events rather than direct HTTP calls.
- **Hexagonal Architecture (Ports & Adapters):** Core business logic is decoupled from external tools, databases, and message brokers via explicit interfaces.
- **CQRS (Command Query Responsibility Segregation):** Write operations (Commands) and read operations (Queries) are split into dedicated handlers and dispatched via an in-memory bus.
- **Idempotency & Resiliency:** MongoDB `$inc` operations are used to prevent race conditions, and RabbitMQ `ack`/`nack` disciplines ensure no messages are lost if a worker fails.

---

## 🏛️ Hexagonal Architecture & CQRS (API Service)

The API service (`api/src/`) follows **Hexagonal Architecture (Ports & Adapters)** combined with **CQRS**. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full folder layout.

### Key Architectural Benefits:

1. **Decoupled from Frameworks & Storage:**  
   Command and Query handlers only depend on abstract ports (`IProductRepository`, `IOrderRepository`, `IEventPublisher`). MongoDB or RabbitMQ can be replaced or mocked without modifying a single line of business logic.
2. **Command & Query Separation:**  
   Write side (e.g. stock reservations, order placement) and read side (e.g. product listings, order lookups) are strictly segregated, making each flow focused, easily auditable, and testable.
3. **Dispatcher Pattern (`CommandBus` & `QueryBus`):**  
   Express controllers do not instantiate or couple to specific handlers. Controllers dispatch commands/queries via the bus (`commandBus.execute(new CreateOrderCommand(...))`), enabling cross-cutting concerns (logging, metrics, validation) to be applied transparently.
4. **Isolated Unit Testing:**  
   Because all handlers receive ports via constructor injection, unit tests run purely in-memory using lightweight mocks without spinning up MongoDB or RabbitMQ.

---

## 🎨 Frontend — Feature-First / Clean Architecture

The React frontend (`frontend/src/`) follows a **Feature-First** pattern aligned with **Clean Frontend** principles.  
Each business feature is a self-contained module that owns its domain types, API adapters, hooks, and UI components.

### Key rules

1. **No business logic in visual components** — components receive typed props and render UI.
2. **Custom hooks encapsulate effects & state** — data fetching, loading, and error states live in hooks, never in JSX.
3. **Features are isolated modules** — external consumers import only via the feature's barrel export (`index.ts`).
4. **Shared code is cross-cutting** — the global HTTP client, generic UI components, and utilities live in `shared/`.

### Pages

1. **Catalog** — Browse products, see live available stock (and how many units are already in the cart), and add items to the cart. Refreshes cart snapshots whenever fresh catalog data loads.
2. **Cart & Checkout** — Multi-item shopping cart persisted in `localStorage`. Update quantities, remove items, clear the cart, enter a customer email, and place a single multi-item order. Stays subscribed to Server-Sent Events (SSE) to show the final `completed` or `cancelled` payment notification.
3. **Login** — Admin sign-in form calling `POST /auth/login`. The backend sets an `HttpOnly` JWT session cookie that the browser attaches automatically on subsequent requests.
4. **Admin Stock** — Visible only when signed in as an admin. Create new products (`POST /products`) and update product prices and stock levels (`PUT /products/:id`).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full `frontend/src/` folder layout and ESLint-enforced dependency rules.

---

## 🚀 Setup Instructions


1. **Clone the repository** (if you haven't already).
2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   Fill in `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (the rest are pre-configured for Docker Compose).
3. **Start the infrastructure:**
   ```bash
   make du
   ```
4. **Access the services:**
   - **Frontend:** http://localhost:5173
   - **API:** http://localhost:3000/health
   - **RabbitMQ UI:** http://localhost:15672 (Credentials: `guest` / `guest`)

---

## 🛠️ Available Make Commands

We use a `Makefile` to simplify common Docker and testing commands.

| Command | Description |
|---|---|
| `make du` | **Docker Up**: Starts all containers in detached mode (`docker-compose up -d`) and seeds sample products. |
| `make dr` | **Docker Restart**: Restarts all containers. |
| `make de` | **Docker Enter (API)**: Opens an interactive shell inside the API container. |
| `make den` | **Docker Enter (Frontend)**: Opens an interactive shell inside the Frontend container. |
| `make dd` | **Docker Destroy**: Stops and removes all containers, networks, and persistent data volumes. |
| `make seed-db` | **Seed DB**: Populates MongoDB with sample catalog products (`api/scripts/mongo-init.js`). |
| `make test` | **Test**: Runs frontend validations (`lint-ui`, `format-check-ui`) first, then tests for API, Worker, and Frontend. Aborts if validation fails. |
| `make test-api` | **Test API**: Runs unit and integration tests for the API service. |
| `make test-worker` | **Test Worker**: Runs unit tests for the Worker service. |
| `make test-ui` | **Test UI**: Runs frontend validations (`lint-ui`, `format-check-ui`), then Frontend tests. |
| `make lint-ui` | **Lint UI**: Runs ESLint (including feature-boundary rules) in the Frontend container. |
| `make format-check-ui` | **Format Check UI**: Verifies Prettier formatting in the Frontend container. |
| `make format-ui` | **Format UI**: Auto-formats Frontend files with Prettier. |
| `make test-postman` | **Test Postman**: Executes Postman collection tests via Newman in the API container. |

---

## 📁 Directory Structure

- `api/` — The Express HTTP server acting as the gateway.
- `worker/` — The background processor listening to RabbitMQ.
- `frontend/` — The React application.
- `docker-compose.yml` — Orchestrates the network, database, broker, and services.
