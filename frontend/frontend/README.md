# Frontend (React + Vite) - "Kartly" storefront
Calls the API Gateway at http://localhost:8080 (override with `VITE_API_BASE_URL`, see `.env.example`).

    npm install
    npm run dev      # http://localhost:5173

Pages: /login, /register, /products (shop), /products/:id (product page with picture gallery), /wishlist (liked), /cart (+ checkout), /orders, /admin/products (add product + image).
Liked products are saved per user in the browser (localStorage).
Startup order: Postgres -> Service-Registry -> User/Product/Cart/Payment -> Order -> API-Gateway -> frontend
