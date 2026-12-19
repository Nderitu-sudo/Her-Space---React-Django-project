
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PasswordField from "./PasswordField.jsx";
import "../auth.css";
import { api, errorText } from "../api.js";

export default function Login() {
  const nav = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [error, setError] = useState("");

  const change = (e) =>
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      // Log in the user
      const data = await api("/token/", {
        method: "POST",
        body: {
          username: form.email,
          password: form.password
        }
      });

      // Save authentication tokens
      localStorage.setItem("access", data.access);
      localStorage.setItem("refresh", data.refresh);
      localStorage.setItem("username", data.username);

      // Check whether the logged-in user is an administrator
      try {
        await api("/admin/me/", { auth: true });
        nav("/admin");
      } catch (adminError) {
        if (adminError.status === 403) {
          nav("/posts");
        } else {
          throw adminError;
        }
      }

    } catch (err) {
      setError(
        err && err.detail
          ? "That email and password don’t match."
          : errorText(err)
      );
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
          style={{ marginTop: 20 }}
        >
          Log in <span>→</span>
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
