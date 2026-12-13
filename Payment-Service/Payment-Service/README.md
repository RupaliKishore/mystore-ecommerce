# Payment-Service (simulated)
Port **8085** · DB `ecommerce_payments` · Eureka name `Payment-Service`

- POST `/api/payments` `{orderId, userId, amount, method, paymentToken?}` — idempotent per order
  - CARD/UPI/NET_BANKING → SUCCESS · COD → PENDING · `paymentToken: "FAIL"` → FAILED (for testing)
- GET `/api/payments/{id}`, `/order/{orderId}`, `/user/{userId}`
- POST `/api/payments/{id}/refund` (SUCCESS→REFUNDED, COD PENDING→CANCELLED)

Swap `PaymentService.charge(...)` for a real gateway (Razorpay/Stripe) later. Run: `./mvnw spring-boot:run`
