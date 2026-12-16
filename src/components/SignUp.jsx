import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { registerUser } from "../services/api";
import { useAuth } from "../context/auth";
import { useToast } from "../context/toast";
import { Field } from "./ui/Misc";

export default function SignUp() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const change = (event) => setForm((f) => ({ ...f, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    if (form.name.trim().length < 2) found.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email address.";
    if (form.phone && !/^\+?[0-9\s-]{7,15}$/.test(form.phone)) found.phone = "Enter a valid phone number.";
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      found.password = "Use at least 8 characters with a letter and a number.";
    }
    if (form.confirm !== form.password) found.confirm = "Passwords do not match.";
    setErrors(found);
    setServerError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const data = await registerUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(form.phone ? { phone: form.phone.trim() } : {}),
      });
      login(data.token, data.user);
      toast.success("Account created. Welcome to EVOLVO!");
      navigate(from, { replace: true });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit} noValidate>
        <p className="eyebrow">Join EVOLVO</p>
        <h1>Create your account</h1>
        <p className="muted">Shop, track orders and resell what you own.</p>

        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

        <Field label="Full name" id="name" error={errors.name}>
          <input id="name" name="name" autoComplete="name" value={form.name} onChange={change} />
        </Field>
        <Field label="Email" id="email" error={errors.email}>
          <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} />
        </Field>
        <Field label="Phone (optional)" id="phone" error={errors.phone}>
          <input id="phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={change} />
        </Field>
        <Field label="Password" id="password" error={errors.password} hint="At least 8 characters, with a letter and a number.">
          <input id="password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={change} />
        </Field>
        <Field label="Confirm password" id="confirm" error={errors.confirm}>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={change} />
        </Field>

        <button className="btn btn-primary btn-block btn-lg" disabled={loading}>{loading ? "Creating account…" : "Create account"}</button>
        <p className="auth-switch">Already have an account? <Link to="/login" state={{ from }}>Log in</Link></p>
      </form>
    </div>
  );
}
