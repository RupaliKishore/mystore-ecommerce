# E-Commerce Application

A full-stack online store built as **Java Spring Boot microservices** with a **React** storefront. Customers can register, browse a catalogue of 500+ products, like items, build a cart and check out; admins can add and edit products with several pictures each.

The project shows how a real microservice system fits together: service discovery, an API gateway, centralised configuration, a database per service, service-to-service calls, and a checkout flow that undoes its steps when something fails.

## Features

**Storefront**
- Register and log in (passwords stored as BCrypt hashes), with redirects so signed-in users never see the login pages again
- Product catalogue with category tiles, search, sorting and "Show more" paging
- Product page with a picture gallery (thumbnails, arrows, keyboard control) and a quantity picker
- Like button with a Liked products page
- Cart with quantity controls, then checkout with UPI, card, net banking or cash on delivery
- Order history with cancel (refunds the payment and puts the stock back)
- Add and edit products with several pictures each (upload files or paste links, choose the cover)

**Back end**
- Stock is reduced atomically, so two buyers can never oversell the last item
- Checkout uses current prices from the Product service, never a stale price from the cart
- Failed payment or failed stock step triggers compensation: stock is restored and the order is marked `PAYMENT_FAILED`
- Payments are idempotent per order, so a retry never charges twice

## Architecture

```mermaid
flowchart TB
    UI["React frontend<br/>:5173"] --> GW["API Gateway :8080<br/>routing and CORS"]

    GW --> US["User Service :8081<br/>ecommerce_users"]
    GW --> PS["Product Service :8082<br/>ecommerce_products"]
    GW --> CS["Cart Service :8083<br/>ecommerce_carts"]
    GW --> OS["Order Service :8084<br/>ecommerce_orders"]
    GW -- "read-only" --> PAY["Payment Service :8085<br/>ecommerce_payments"]

    OS -- "REST" --> CS
    OS -- "REST" --> PS
    OS -- "REST" --> PAY
    CS -- "REST" --> PS

    GW -.-> INFRA["Service Registry (Eureka) :8761<br/>Config Service :8888"]
```

Each service owns its own PostgreSQL database (named inside its box). Services find each other by name through Eureka (for example `http://Product-Service/...`) instead of fixed addresses, so every service and the gateway registers with the **Service Registry** (dotted line). Product, Cart, Order and Payment also read shared settings from the **Config Service**. The browser only ever talks to the gateway, which also handles CORS.

### Checkout flow

```mermaid
sequenceDiagram
    participant UI as Frontend
    participant OS as Order Service
    participant CS as Cart Service
    participant PS as Product Service
    participant PAY as Payment Service

    UI->>OS: POST /api/orders/checkout (via gateway)
    OS->>CS: get cart
    OS->>PS: reduce stock for each item (atomic)
    OS->>OS: save order as PENDING
    OS->>PAY: charge payment
    alt payment succeeded or cash on delivery
        OS->>OS: mark CONFIRMED
        OS->>CS: clear cart
        OS-->>UI: 201 order
    else payment failed
        OS->>PS: restore stock
        OS->>OS: mark PAYMENT_FAILED
        OS-->>UI: 402 payment failed
    end
```

## Tech stack

| Area | Technology |
|---|---|
| Language / runtime | Java 25 |
| Framework | Spring Boot 4.2.0, Spring Web MVC, Spring Data JPA (Hibernate), Bean Validation |
| Microservice tooling | Spring Cloud 2026.0.0: Netflix Eureka, Gateway (Server MVC), Config Server, LoadBalancer |
| Database | PostgreSQL 16 (one database per service) |
| Frontend | React, Vite, React Router |
| Build / tooling | Maven (wrapper included), Lombok, Docker Compose (for the database) |

## Services

| Service | Port | Database | What it does |
|---|---|---|---|
| Service-Registry | 8761 | none | Eureka server: every service registers here |
| Config-Service | 8888 | none | Serves shared and per-service configuration (optional at start-up) |
| API-Gateway | 8080 | none | Single entry point, routing by path, CORS |
| User-Service | 8081 | `ecommerce_users` | Register, login, users |
| Product-Service | 8082 | `ecommerce_products` | Catalogue, stock, product pictures |
| Cart-Service | 8083 | `ecommerce_carts` | One cart per user |
| Order-Service | 8084 | `ecommerce_orders` | Checkout, order history, cancel |
| Payment-Service | 8085 | `ecommerce_payments` | Simulated payments and refunds |
| frontend | 5173 | none | React storefront |

## Getting started

### Prerequisites
- JDK 25
- Node.js 20 or newer
- Docker Desktop (for PostgreSQL), or a local PostgreSQL 16 where you create the five databases yourself

### 1. Start PostgreSQL
From the `E-Commerce-Setup` folder:

```bash
docker compose up -d
```

This starts PostgreSQL on port 5432 (user `postgres`, password `postgres`) and creates all five databases. These credentials are for local development only.

### 2. Start the services, in this order
Open one terminal per service, go into its folder, and run:

```bash
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```

1. `Service-Registry`
2. `Config-Service` (optional, but recommended)
3. `User-Service`, `Product-Service`, `Cart-Service`, `Payment-Service` (any order)
4. `Order-Service`
5. `API-Gateway`

Open <http://localhost:8761>. When `USER-SERVICE`, `PRODUCT-SERVICE`, `CART-SERVICE`, `ORDER-SERVICE`, `PAYMENT-SERVICE` and `API-GATEWAY` are listed, the backend is ready. Registration takes up to about 30 seconds.

### 3. Start the frontend
```bash
cd frontend
npm install
npm run dev
```
Open <http://localhost:5173>, create an account, and you land on the shop.

To point the frontend at a different gateway, copy `.env.example` to `.env` and change `VITE_API_BASE_URL`.

### 4. Load the demo catalogue (optional)
Product-Service adds 5 sample products the first time it starts. For 500 products with 4 to 5 pictures each, run `products-500.sql` once against the `ecommerce_products` database:

```bash
# Mac / Linux / Command Prompt
docker exec -i ecommerce-users-db psql -U postgres -d ecommerce_products < products-500.sql
# PowerShell
Get-Content products-500.sql | docker exec -i ecommerce-users-db psql -U postgres -d ecommerce_products
```

The pictures are placeholder stock photos from picsum.photos and do not match the product names. Replace them from the **Add product** page (Edit button).

## Using the app

| Page | Path | Purpose |
|---|---|---|
| Login / Register | `/login`, `/register` | Create an account or sign in |
| Shop | `/products` | Browse, search, filter, sort, like, add to cart |
| Product | `/products/:id` | Gallery, quantity, add to cart |
| Liked products | `/wishlist` | Everything you hearted |
| Cart and checkout | `/cart` | Change quantities, enter address, pick payment, place order |
| Orders | `/orders` | History and cancel |
| Add product | `/admin/products` | Add, edit, delete products and manage their pictures |

**Testing a failed payment:** the simulated Payment-Service declines any payment whose `paymentToken` is `FAIL`. Send it in the checkout request to see the order become `PAYMENT_FAILED` with the stock restored:

```bash
curl -X POST http://localhost:8080/api/orders/checkout -H "Content-Type: application/json" \
  -d '{"userId":1,"shippingAddress":"Pune, India","paymentMethod":"CARD","paymentToken":"FAIL"}'
```

## API overview

Everything goes through the gateway at `http://localhost:8080`.

| Area | Endpoints |
|---|---|
| Users | `POST /api/users/register`, `POST /api/users/login`, `GET /api/users/{id}` |
| Products | `GET /api/products?q=&category=`, `GET /api/products/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Product pictures | `POST /api/products/images` (multipart `file`), `GET /api/products/images/{file}` |
| Cart | `GET /api/carts/{userId}`, `POST /{userId}/items`, `PUT` and `DELETE /{userId}/items/{productId}`, `DELETE /{userId}` |
| Orders | `POST /api/orders/checkout`, `GET /api/orders/{id}`, `GET /api/orders/user/{userId}`, `PUT /{id}/status`, `POST /{id}/cancel` |
| Payments | read-only through the gateway: `GET /api/payments/{id}`, `/order/{orderId}`, `/user/{userId}` |

Errors always come back as JSON with a readable `message`, for example `{"message":"Insufficient stock for product 3"}`.

## Project structure

```
E-Commerce-Application/
├── Service-Registry/     Eureka server
├── Config-Service/       Spring Cloud Config server (config-repo inside)
├── API-Gateway/          routing + CORS
├── User-Service/
├── Product-Service/      uploads/ folder holds uploaded pictures
├── Cart-Service/
├── Order-Service/
├── Payment-Service/
├── frontend/             React + Vite
└── E-Commerce-Setup/     docker-compose.yml + database init script
```

Each Java service is a standard Maven project with `controller`, `service`, `repository`, `entity` and `dto` packages.

## Troubleshooting

| Problem | What to check |
|---|---|
| "Failed to fetch" or "Cannot reach the server" in the browser | The API Gateway (8080) is not running. Start it, then reload |
| `503` or "service is unavailable" | The target service has not registered with Eureka yet. Wait about 30 seconds and check <http://localhost:8761> |
| `database "ecommerce_products" does not exist` | The extra databases were not created. Run `docker compose down -v` then `docker compose up -d` in `E-Commerce-Setup` (this deletes existing data) |
| Port already in use | Another program uses that port. Stop it or change `server.port` in that service's `application.yaml` |
| Product pictures vanish after moving the project | Uploaded files live in Product-Service's `uploads/` folder. Keep it with the project |
| Add to cart says the cart service is unavailable | Start Cart-Service and Product-Service before shopping |

## Known limitations and roadmap

- **No authentication or authorization yet.** The browser sends `userId` itself, any signed-in user can use the Add product page, and Product-Service's stock endpoints are reachable through the gateway. Planned: JWT login, an admin role, and token checks at the gateway.
- Payments are simulated. A real gateway such as Razorpay or Stripe would replace `PaymentService.charge`. Raw card numbers are never accepted.
- Liked products are stored in the browser (localStorage) per user, not in a database.
- Database tables are created by Hibernate (`ddl-auto: update`); a migration tool such as Flyway would be better for production.
- No automated tests yet. The checkout compensation logic is the first candidate.
- Services are started by hand; a full Docker Compose file for every service is planned.

## Author

**Rupali Tompe**, Java Developer, Pune, India
GitHub: [RupaliKishore](https://github.com/RupaliKishore/mystore-ecommerce)
