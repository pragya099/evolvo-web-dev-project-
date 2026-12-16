import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { loginUser } from "../services/api";
import { useAuth } from "../context/auth";
import { useToast } from "../context/toast";
import { Field } from "./ui/Misc";

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const from = location.state?.from || "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  // Admins who log in from the default location land on the admin panel
  if (user) return <Navigate to={user.role === "admin" && from === "/" ? "/admin" : from} replace />;

  const change = (event) => setForm((f) => ({ ...f, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email address.";
    if (!form.password) found.password = "Enter your password.";
    setErrors(found);
    setServerError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const data = await loginUser({ email: form.email.trim(), password: form.password });
      login(data.token, data.user);
      toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
    } catch (error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit} noValidate>
        <p className="eyebrow">Welcome back</p>
        <h1>Log in to EVOLVO</h1>
        <p className="muted">Access your orders, wishlist and resale listings.</p>

        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

        <Field label="Email" id="email" error={errors.email}>
          <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} />
        </Field>
        <Field label="Password" id="password" error={errors.password}>
          <input id="password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={change} />
        </Field>

        <button className="btn btn-primary btn-block btn-lg" disabled={loading}>{loading ? "Logging in…" : "Log in"}</button>
        <p className="auth-switch">New to EVOLVO? <Link to="/signup" state={{ from }}>Create an account</Link></p>
      </form>
    </div>
  );
}
