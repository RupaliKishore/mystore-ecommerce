-- Adds 4-5 pictures to every product that has no picture yet (use this if you ALREADY ran the first products-500.sql).
-- Safe to run more than once: products that already have a picture are skipped.
BEGIN;

-- Extra pictures live in their own table. Product-Service creates it too; IF NOT EXISTS makes this safe either way.
CREATE TABLE IF NOT EXISTS product_images (
    product_id bigint  NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sort_order integer NOT NULL,
    image_url  varchar(500),
    PRIMARY KEY (product_id, sort_order)
);

-- Give every product that has no picture yet 4 or 5 pictures (alternating by id), then set the cover (first) picture.
-- The URLs are free stock photos from picsum.photos: each seed always returns the same photo, but the photos are
-- NOT related to the product names. Replace them with real product photos later (Edit button in the app, or UPDATE).
INSERT INTO product_images (product_id, sort_order, image_url)
SELECT p.id, n.i, 'https://picsum.photos/seed/kartly-' || p.id || '-' || n.i || '/800/600'
FROM products p
CROSS JOIN LATERAL generate_series(0, 3 + (p.id % 2)) AS n(i)
WHERE p.image_url IS NULL
  AND NOT EXISTS (SELECT 1 FROM product_images x WHERE x.product_id = p.id);

UPDATE products p
SET image_url = pi.image_url
FROM product_images pi
WHERE pi.product_id = p.id AND pi.sort_order = 0 AND p.image_url IS NULL;

COMMIT;
