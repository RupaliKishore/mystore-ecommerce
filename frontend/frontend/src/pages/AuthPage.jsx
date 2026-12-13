import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/auth-context";
import { BagIcon } from "../components/Icons";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = isRegister
        ? { fullName: form.fullName, email: form.email, password: form.password, phone: form.phone }
        : { email: form.email, password: form.password };
      const data = await api(`/api/users/${isRegister ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      login(data.user);
      navigate("/products", { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <aside className="auth__side">
        <span className="brand brand--big">
          <span className="brand__mark"><BagIcon width={20} height={20} /></span>
          Kartly
        </span>
        <h1>Good things, delivered to your door.</h1>
        <p>Browse the catalogue, like what you love, and check out in a few taps.</p>
      </aside>

      <main className="auth__main">
        <div className="auth__card">
          <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
          <p className="muted">
            {isRegister ? "Already have an account? " : "New here? "}
            <Link to={isRegister ? "/login" : "/register"} className="link">
              {isRegister ? "Log in" : "Create an account"}
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="form">
            {isRegister && (
              <label className="field">Full name
                <input name="fullName" type="text" required value={form.fullName} onChange={handleChange} placeholder="Rupali Tompe" />
              </label>
            )}
            <label className="field">Email
              <input name="email" type="email" required value={form.email} onChange={handleChange} placeholder="rupali@example.com" />
            </label>
            <label className="field">Password
              <input name="password" type="password" required minLength={6} value={form.password} onChange={handleChange} placeholder="At least 6 characters" />
            </label>
            {isRegister && (
              <label className="field">Phone (optional)
                <input name="phone" type="text" value={form.phone} onChange={handleChange} placeholder="+91 9876543210" />
              </label>
            )}
            <button type="submit" disabled={loading} className="btn btn--primary btn--block">
              {loading ? "Please wait..." : isRegister ? "Create account" : "Log in"}
            </button>
          </form>
          {error && <p className="msg msg--err">{error}</p>}
        </div>
      </main>
    </div>
  );
}
