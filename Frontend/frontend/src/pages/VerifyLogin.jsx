
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "../auth.css";
import { api, errorText } from "../api.js";

export default function VerifyLogin() {
  const nav = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(
    location.state?.email || ""
  );
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    "Enter the six-digit login code sent to your email."
  );
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const verifyCode = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await api("/verify-login-otp/", {
        method: "POST",
        body: {
          email: email.trim(),
          code: code.trim()
        }
      });

      if (!data.access || !data.refresh) {
        throw new Error("Verification did not return login tokens.");
      }

      // Save tokens only after successful OTP verification.
      localStorage.setItem("access", data.access);
      localStorage.setItem("refresh", data.refresh);
      localStorage.setItem("username", data.username || "");

      try {
        await api("/admin/me/", { auth: true });
        nav("/admin", { replace: true });
      } catch (adminError) {
        if (adminError.status === 403) {
          nav("/posts", { replace: true });
        } else {
          // Login was successful even if the admin check failed.
          nav("/posts", { replace: true });
        }
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    setError("");
    setMessage("");
    setResending(true);

    try {
      const data = await api("/resend-login-otp/", {
        method: "POST",
        body: {
          email: email.trim()
        }
      });

      setMessage(
        data.detail || "If your account is eligible, a new code will be sent."
      );
    } catch (err) {
      const retry = err?.retry_after;

      setError(
        retry
          ? `Please wait ${retry} seconds before requesting another code.`
          : errorText(err)
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="auth login-page">
      <section className="auth-side">
        <span className="auth-eyebrow">
          ♡ ONE MORE STEP
        </span>

        <h1>
          Your security
          <span> matters.</span>
        </h1>

        <p className="lead">
          We've sent a verification code to your email.
          Enter it to securely access your Her Space account.
        </p>

        <div className="register-benefits">
          <div className="benefit">
            <span className="benefit-icon">♡</span>
            <div>
              <h3>Private and secure</h3>
              <p>
                Your account deserves an extra layer of protection.
              </p>
            </div>
          </div>

          <div className="benefit">
            <span className="benefit-icon">✿</span>
            <div>
              <h3>Keep your space safe</h3>
              <p>
                Never share your verification code with anyone.
              </p>
            </div>
          </div>
        </div>
      </section>

      <form className="card auth-form" onSubmit={verifyCode}>
        <div className="form-heading">
          <span className="auth-eyebrow">
            EMAIL VERIFICATION
          </span>

          <h2>Verify your login</h2>

          <p>
            Enter the six-digit code we sent to your email.
          </p>
        </div>

        {message && (
          <p className="success" role="status">
            {message}
          </p>
        )}

        <div className="form-group">
          <label htmlFor="login-email">
            Email address
          </label>

          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-code">
            Verification code
          </label>

          <input
            id="login-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="[0-9]{6}"
            placeholder="Enter 6-digit code"
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            required
          />
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button
          className="btn"
          type="submit"
          disabled={loading || code.length !== 6 || !email.trim()}
          style={{ marginTop: 20 }}
        >
          {loading ? "Verifying..." : "Verify and log in"}
          {!loading && <span> →</span>}
        </button>

        <button
          className="btn"
          type="button"
          onClick={resendCode}
          disabled={resending || !email.trim()}
          style={{ marginTop: 12 }}
        >
          {resending ? "Sending..." : "Resend code"}
        </button>

        <p className="auth-alt">
          Wrong account?{" "}
          <Link to="/login">
            Back to login
          </Link>
        </p>

        <div className="form-footer">
          ♡ Your Her Space community is waiting.
        </div>
      </form>
    </main>
  );
}
