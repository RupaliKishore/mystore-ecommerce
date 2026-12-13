# Cart-Service
Port **8083** · DB `ecommerce_carts` · Eureka name `Cart-Service` · calls Product-Service to validate product + stock

- GET `/api/carts/{userId}` (empty cart if none) · DELETE `/api/carts/{userId}` (clear)
- POST `/api/carts/{userId}/items` `{productId, quantity}` (adds to existing quantity)
- PUT/DELETE `/api/carts/{userId}/items/{productId}` (PUT `{quantity}`)

Needs Product-Service running. Run: `./mvnw spring-boot:run`
