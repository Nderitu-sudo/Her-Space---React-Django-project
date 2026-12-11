import { useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api.js";
import "../auth.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/password-reset/", { method: "POST", body: { email } });
      setSent(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth login-page">
      <section className="auth-side">
        <h1>Forgot your password?</h1>
        <p className="lead">
          It happens to everyone. Enter the email you signed up with and we will
          send you a link to choose a new one.
        </p>
      </section>

      <div className="card auth-form">
        {sent ? (
          <div role="status">
            <h2>Check your email</h2>
            <p>
              If an account uses <strong>{email}</strong>, a reset link is on its
              way. It works for one hour. Check your spam folder if it doesn’t
              arrive in a few minutes.
            </p>
            <p className="auth-alt">
              <Link to="/login">Back to log in</Link>
            </p>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="form-heading">
              <h2>Reset your password</h2>
            </div>

            <div className="form-group">
              <label htmlFor="fp-email">Email address</label>
              <input
                id="fp-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {error && <p className="error" role="alert">{error}</p>}

            <button className="btn" type="submit" disabled={busy} style={{ marginTop: 20 }}>
              {busy ? "Sending…" : "Send reset link"}
            </button>

            <p className="auth-alt">
              Remembered it? <Link to="/login">Log in</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
