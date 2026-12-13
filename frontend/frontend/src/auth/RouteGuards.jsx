import { Navigate } from "react-router-dom";
import { useAuth } from "./auth-context";

/** Only signed-in users may see the children; others are sent to the login page. */
export function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

/** Login/register are for guests only; signed-in users go straight to the products. */
export function GuestOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/products" replace /> : children;
}
