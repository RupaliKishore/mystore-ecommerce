# E-Commerce-Application — setup & overview

## Services
| Service          | Port | Database             | Purpose                                              |
|------------------|------|----------------------|------------------------------------------------------|
| Service-Registry | 8761 | –                    | Eureka server (service discovery)                    |
| Config-Service   | 8888 | –                    | Spring Cloud Config server (shared/per-service config) |
| User-Service     | 8081 | ecommerce_users      | Register / login / users                             |
| Product-Service  | 8082 | ecommerce_products   | Catalogue + stock                                    |
| Cart-Service     | 8083 | ecommerce_carts      | One cart per user                                    |
| Order-Service    | 8084 | ecommerce_orders     | Checkout + order lifecycle                           |
| Payment-Service  | 8085 | ecommerce_payments   | Simulated payments + refunds                         |
| API-Gateway      | 8089 | –                    | Single entry point for the frontend (+ CORS)         |
| frontend         | 5173 | –                    | React app                                            |

## Start order
1. `docker compose up -d` (this folder) — Postgres with all 5 databases
2. Service-Registry
3. Config-Service (optional but recommended; services start without it)
4. User-Service, Product-Service, Cart-Service, Payment-Service (any order)
5. Order-Service
6. API-Gateway
7. frontend (`npm install && npm run dev`)

Each Java service: `./mvnw spring-boot:run` (Java 25). Check Eureka at http://localhost:8761 — all services should be listed.

## Request flow
frontend -> **API-Gateway :8080** -> (Eureka lookup) -> service.
Order-Service calls Cart-, Product- and Payment-Service directly by name (`http://Product-Service/...`).

## Checkout flow (Order-Service)
1. read cart  2. reduce stock (atomic, 409 if insufficient)  3. save order PENDING
4. charge payment  5. CONFIRMED + clear cart.
Failure at step 2 -> stock given back; failure at step 4 -> order `PAYMENT_FAILED` + stock given back.
Cancel (`PENDING`/`CONFIRMED` only) -> refund + stock given back.

## Try it (all through the gateway)
```bash
# 1. register (note the returned user id, assume 1)
curl -X POST localhost:8080/api/users/register -H 'Content-Type: application/json' \
  -d '{"fullName":"Rupali Tompe","email":"r@example.com","password":"secret1"}'
# 2. products (5 demo products are seeded on first start)
curl localhost:8080/api/products
# 3. add to cart
curl -X POST localhost:8080/api/carts/1/items -H 'Content-Type: application/json' -d '{"productId":1,"quantity":2}'
# 4. checkout
curl -X POST localhost:8080/api/orders/checkout -H 'Content-Type: application/json' \
  -d '{"userId":1,"shippingAddress":"Pune, India","paymentMethod":"UPI"}'
# 5. force a declined payment (stock is restored): add "paymentToken":"FAIL" to the checkout body
```

## API summary
- **Products** `/api/products` GET(?q=&category=) POST · `/{id}` GET PUT DELETE · `/{id}/stock/reduce|restore` POST (internal)
- **Cart** `/api/carts/{userId}` GET DELETE · `/{userId}/items` POST · `/{userId}/items/{productId}` PUT DELETE
- **Orders** `/api/orders/checkout` POST · `/api/orders` GET · `/{id}` GET · `/user/{userId}` GET · `/{id}/status` PUT · `/{id}/cancel` POST
- **Payments** (gateway exposes GET only) `/api/payments/{id}` · `/order/{orderId}` · `/user/{userId}`; internal: POST `/api/payments`, POST `/{id}/refund`

## Known limitations (not built yet)
- **No authentication/authorization.** `userId` is passed by the client; anyone can read any cart/order. Add JWT login in
  User-Service + validation in the gateway before going public. The internal `/stock/*` endpoints on Product-Service are
  currently reachable through the gateway — lock them down together with auth.
- Payment-Service is a simulator (no real gateway). Never send raw card numbers; send a gateway token.
- No automated tests are included; no Docker images/Kubernetes files.
