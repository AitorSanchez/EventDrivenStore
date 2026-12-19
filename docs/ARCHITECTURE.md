# EventDrivenStore — Architecture & Directory Structure

Detailed folder layout for the API and Frontend services. For setup instructions, pages, and Make commands, see [README.md](../README.md).

---

## API Service (`api/src/`) — Hexagonal Architecture & CQRS

```text
api/src/
├── domain/                  # Enterprise business rules & typed domain errors (framework-free)
│   └── errors.ts
│
├── ports/                   # Inbound & outbound contracts (interfaces only)
│   ├── productRepository.port.ts
│   ├── orderRepository.port.ts
│   ├── userRepository.port.ts
│   └── eventPublisher.port.ts
│
├── application/             # Application business logic (CQRS)
│   ├── bus/                 # CommandBus & QueryBus dispatchers
│   │   ├── commandBus.ts
│   │   └── queryBus.ts
│   ├── commands/            # Write operations (Command DTOs + Handlers)
│   │   ├── createOrder.{command,handler}.ts
│   │   ├── createProduct.{command,handler}.ts
│   │   └── updateProduct.{command,handler}.ts
│   └── queries/             # Read operations (Query DTOs + Handlers)
│       ├── getOrderById.{query,handler}.ts
│       ├── getProductById.{query,handler}.ts
│       └── listProducts.{query,handler}.ts
│
├── infrastructure/          # Adapters (implementing ports)
│   ├── database/
│   │   ├── models/          # Mongoose schemas (Order, Product, User)
│   │   └── repositories/    # MongoProductRepository, MongoOrderRepository, MongoUserRepository
│   ├── messaging/
│   │   ├── consumers/       # RabbitMQ consumers (orderStatus.consumer.ts)
│   │   └── events/          # RabbitMQ publishers (rabbitMqPublisher.ts)
│   └── services/            # AuthService (JWT/bcrypt) & OrderEventsService (SSE pub/sub)
│
├── middleware/              # Auth (requireAuth, requireRole), Zod validation, error handling
├── controllers/             # Thin HTTP endpoints (auth, product, order)
├── routes/                  # Express routers (auth, product, order)
├── config/                  # DB, RabbitMQ, and env-based admin seed
├── container.ts             # Composition Root (Dependency Injection & bus registration)
└── index.ts                 # Express setup & server bootloader
```

---

## Frontend (`frontend/src/`) — Feature-First / Clean Frontend

```text
frontend/src/
├── App.tsx                          # Composition root (connects features & page navigation)
├── main.tsx                         # Vite entry point
├── index.css                        # Dark-mode design system styles
│
├── shared/                          # Global, cross-cutting code
│   ├── api/httpClient.ts            # Fetch wrapper (credentials: 'include', GET/POST/PUT, errors)
│   ├── components/                  # NotificationBanner
│   ├── config/                      # env.ts, viteEnv.ts, apiBaseUrl.ts
│   └── hooks/                       # useNotification.ts
│
└── features/                        # Isolated business modules (each with index.ts barrel)
    ├── catalog/                     # Product browsing & Add-to-Cart UI
    │   ├── api/productApi.ts
    │   ├── components/{CatalogList,ProductCard}.tsx
    │   ├── domain/{types,validations}.ts
    │   └── hooks/useProducts.ts
    ├── cart/                        # Persistent cart, multi-item checkout & SSE updates
    │   ├── api/orderApi.ts          # Maps DTOs to domain types (PlacedOrder, OrderOutcome)
    │   ├── components/{CartPage,CartItemRow}.tsx
    │   ├── context/CartContext.tsx
    │   ├── domain/{types,validations}.ts
    │   ├── hooks/useCheckout.ts
    │   └── storage/cartStorage.ts   # localStorage persistence
    ├── auth/                        # Session state & Login page
    │   ├── api/authApi.ts
    │   ├── components/LoginPage.tsx
    │   ├── context/AuthContext.tsx
    │   └── domain/types.ts
    └── admin/                       # Admin-only product & stock management
        ├── api/adminProductApi.ts
        └── components/AdminStockPage.tsx
```

### Frontend Dependency Rules (enforced by ESLint)

- `catalog` cannot import from `cart`.
- `cart` and `admin` import from `catalog` only via its public barrel (`index.ts`).
- `auth` stays independent from all other features.
- `shared` cannot import from any feature module.
- `App.tsx` is the composition root that wires features together.
