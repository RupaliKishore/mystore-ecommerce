# Order-Service
Port **8084** · DB `ecommerce_orders` · Eureka name `Order-Service`
Calls Cart-, Product- and Payment-Service.

- POST `/api/orders/checkout` `{userId, shippingAddress, paymentMethod: CARD|UPI|NET_BANKING|COD, paymentToken?}`
- GET `/api/orders`, `/api/orders/{id}`, `/api/orders/user/{userId}`
- PUT `/api/orders/{id}/status` `{"status":"SHIPPED"|"DELIVERED"}` (CONFIRMED→SHIPPED→DELIVERED)
- POST `/api/orders/{id}/cancel` (PENDING/CONFIRMED only; refunds + restores stock)

Statuses: PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED, PAYMENT_FAILED.
Start it last among the backend services. Run: `./mvnw spring-boot:run`
