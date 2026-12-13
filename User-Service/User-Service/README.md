# User-Service
Port **8081** · registers in Eureka as `User-Service` · PostgreSQL db `ecommerce_users`

1. Start Postgres: `docker compose up -d` (or create db `ecommerce_users` yourself; creds in application.yaml)
2. Start Service-Registry, then: `./mvnw spring-boot:run`

Endpoints (reach them through the gateway at :8080):
- POST /api/users/register  `{fullName, email, password, phone?}`
- POST /api/users/login     `{email, password}`
- GET  /api/users/{id}, GET /api/users
