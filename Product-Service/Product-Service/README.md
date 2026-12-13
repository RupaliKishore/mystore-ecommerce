# Product-Service
Port **8082** · DB `ecommerce_products` · Eureka name `Product-Service`
Seeds 5 demo products on first start. Stock changes are atomic (no overselling).

- POST/GET `/api/products` (`?q=` name search, `?category=`), GET/PUT/DELETE `/api/products/{id}`
- Internal (Order-Service): POST `/api/products/{id}/stock/reduce` and `/stock/restore` body `{"quantity":n}`

Run (after Postgres + Service-Registry): `./mvnw spring-boot:run`

## Product images
- POST `/api/products/images` (multipart, field `file`, JPG/PNG/WEBP/GIF, max 5 MB) -> `{"url":"/api/products/images/<id>.png"}`
- GET `/api/products/images/{file}` serves the picture
- Put that `url` (or any https image link) into the product's `imageUrl`.
Files are saved in the `uploads/` folder next to where the service starts (back it up / mount a volume in production).

## Several pictures per product
A product has a cover `imageUrl` plus an ordered `images` list (up to 8, table `product_images`).
- Send `"images": ["url1","url2",...]` on POST/PUT `/api/products`; the first one becomes the cover (`imageUrl`).
- Sending only `imageUrl` still works (it becomes the single picture).
- Hibernate (`ddl-auto: update`) creates the `product_images` table automatically on start.
