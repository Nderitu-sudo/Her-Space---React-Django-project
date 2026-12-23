
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import PasswordField from "./PasswordField.jsx";
import "../auth.css";
import { api, errorText } from "../api.js";

export default function Login() {
  const nav = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: location.state?.email || "",
    password: ""
  });

  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    location.state?.message || ""
  );
  const [loading, setLoading] = useState(false);

  const change = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const submit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const data = await api("/token/", {
        method: "POST",
        body: {
          username: form.email.trim(),
          password: form.password
        }
      });

      // Do not store JWT tokens here.
      // The backend must send an OTP first.
      if (data.requires_otp) {
        nav("/verify-login", {
          state: {
            email: data.email || form.email.trim()
          }
        });

        return;
      }

      setError(
        "Login verification was not started. Please try again."
      );

    } catch (err) {
      setError(
        err && err.detail
          ? err.detail
          : errorText(err)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth login-page">
      <section className="auth-side">
        <span className="auth-eyebrow">
          ♡ YOUR SPACE IS WAITING
        </span>

        <h1>
          Welcome
          <span> back.</span>
        </h1>

        <p className="lead">
          Pick up where you left off, or read what others
          have shared today. Your community is always here
          to listen.
        </p>

        <div className="register-benefits">
          <div className="benefit">
            <span className="benefit-icon">♡</span>

            <div>
              <h3>Stay connected</h3>
              <p>
                Continue exploring stories and experiences
                shared by other women.
              </p>
            </div>
          </div>

          <div className="benefit">
            <span className="benefit-icon">✿</span>

            <div>
              <h3>Your voice still matters</h3>
              <p>
                Share your thoughts, experiences and
                questions whenever you're ready.
              </p>
            </div>
          </div>
        </div>
      </section>

      <form className="card auth-form" onSubmit={submit}>
        <div className="form-heading">
          <span className="auth-eyebrow">
            WELCOME HOME
          </span>

          <h2>Log in to Her Space</h2>

          <p>
            We're glad you're back. Enter your details below.
          </p>
        </div>

        {message && (
          <p className="success" role="status">
            {message}
          </p>
        )}

        <div className="form-group">
          <label htmlFor="e">Email address</label>

          <input
            id="e"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={change}
            required
          />
        </div>

        <div className="form-group">
          <PasswordField
            id="p"
            name="password"
            label="Password"
            autoComplete="current-password"
            value={form.password}
            onChange={change}
            required
          />
        </div>

        <div className="login-forgot">
          <Link to="/forgot-password">
            Forgot your password?
          </Link>
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button
          className="btn"
          type="submit"
          disabled={loading}
          style={{ marginTop: 20 }}
        >
          {loading ? "Checking details..." : "Log in"}
          {!loading && <span> →</span>}
        </button>

        <p className="auth-alt">
          New here?{" "}
          <Link to="/register">
            Create an account
          </Link>
        </p>

        <div className="form-footer">
          ♡ It's good to have you here.
        </div>
      </form>
    </main>
  );
}
