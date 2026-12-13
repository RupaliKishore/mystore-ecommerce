# Config-Service (Spring Cloud Config Server)
Port **8888** · native (file-based) config in `src/main/resources/config-repo/`
- `application.yaml` → shared by every client (actuator exposure, `show-sql: false`)
- `<Service-Name>.yaml` → only for that service (file name must equal `spring.application.name`, case-sensitive)

Test: http://localhost:8888/Product-Service/default

Clients import it with `spring.config.import: optional:configserver:http://localhost:8888`, so they still start if it is down.
Values from the Config Service override the service's local `application.yaml`. Restart a service to pick up edits.
To move config to Git later: replace the `native` profile with `spring.cloud.config.server.git.uri`.
