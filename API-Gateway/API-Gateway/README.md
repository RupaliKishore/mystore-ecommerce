# API-Gateway
Port **8080** · registers in Eureka · routes `/api/users/**` -> `lb://User-Service`
CORS (http://localhost:5173, :3000) is configured here (config/CorsConfig.java).

Start after Service-Registry and User-Service: `./mvnw spring-boot:run`
Check routing: http://localhost:8080/actuator/gateway/routes
