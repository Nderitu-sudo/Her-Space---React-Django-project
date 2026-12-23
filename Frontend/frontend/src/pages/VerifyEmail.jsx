
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api, errorText } from "../api.js";
import "../auth.css";

export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(
    location.state?.email || ""
  );

  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [retryAfter, setRetryAfter] = useState(0);

  const verify = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Enter the email address you registered with.");
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setError("Enter your six-digit verification code.");
      return;
    }

    setBusy(true);

    try {
      await api("/verify-email/", {
        method: "POST",
        body: {
          email: email.trim(),
          code,
        },
      });

      navigate("/login", {
        replace: true,
        state: {
          email: email.trim(),
          message: "Your email has been verified. You can now log in.",
        },
      });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Enter your registered email address first.");
      return;
    }

    setResending(true);

    try {
      const response = await api("/resend-otp/", {
        method: "POST",
        body: {
          email: email.trim(),
        },
      });

      setMessage(
        response?.detail ||
        "If an unverified account uses that email, a new code will be sent."
      );

      if (response?.retry_after) {
        setRetryAfter(response.retry_after);
      }
    } catch (err) {
      const retry = err?.data?.retry_after;
      if (retry) setRetryAfter(retry);

      setError(errorText(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="auth">
      <form className="card auth-form" onSubmit={verify}>
        <div className="form-heading">
          <span className="auth-eyebrow">
            ♡ ONE LAST STEP
          </span>

          <h2>Verify your email</h2>

          <p>
            We've created your Her Space account.
            Enter the six-digit code sent to your email
            to activate it.
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="verify-email">
            Email address
          </label>

          <input
            id="verify-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="otp-code">
            Verification code
          </label>

          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="Enter 6-digit code"
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            required
          />

          <span className="field-hint">
            Your code expires after 10 minutes.
          </span>
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className="field-hint" role="status">
            {message}
          </p>
        )}

        <button
          className="btn"
          type="submit"
          disabled={busy}
        >
          {busy ? "Verifying…" : "Verify email"}
        </button>

        <button
          className="btn"
          type="button"
          disabled={resending || retryAfter > 0}
          onClick={resend}
          style={{ marginTop: "12px" }}
        >
          {resending
            ? "Sending…"
            : retryAfter > 0
              ? `Wait ${retryAfter} seconds`
              : "Resend verification code"}
        </button>

        <p className="auth-alt">
          Already verified? <Link to="/login">Log in</Link>
        </p>

        <div className="form-footer">
          ♡ Your space is waiting.
        </div>
      </form>
    </main>
  );
}
