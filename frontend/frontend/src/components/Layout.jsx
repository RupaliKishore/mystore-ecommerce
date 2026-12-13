import { Outlet } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import CartProvider from "../state/CartProvider";
import ToastProvider from "../state/ToastProvider";
import WishlistProvider from "../state/WishlistProvider";
import Navbar from "./Navbar";

export default function Layout() {
  const { user } = useAuth();
  return (
    <ToastProvider>
      <CartProvider key={user.id}>
        <WishlistProvider key={user.id}>
          <Navbar />
          <main className="page">
            <Outlet />
          </main>
          <footer className="footer">
            <div className="container">Kartly · built with Spring Boot microservices and React</div>
          </footer>
        </WishlistProvider>
      </CartProvider>
    </ToastProvider>
  );
}
