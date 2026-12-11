import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../api.js";
import "../auth.css";

export default function ResetPassword() {
  const { uid, token } = useParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("The two passwords don’t match. Type them again.");
      return;
    }
    setBusy(true);
    try {
      await api("/password-reset/confirm/", {
        method: "POST",
        body: { uid, token, password },
      });
      setDone(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth login-page">
      <section className="auth-side">
        <h1>Choose a new password</h1>
        <p className="lead">Pick something at least 8 characters long that you don’t use anywhere else.</p>
      </section>

      <div className="card auth-form">
        {done ? (
          <div role="status">
            <h2>Password changed</h2>
            <p>You can now log in with your new password.</p>
            <Link className="btn" to="/login">Go to log in</Link>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="form-heading">
              <h2>New password</h2>
            </div>

            <div className="form-group">
              <label htmlFor="rp-new">New password</label>
              <input
                id="rp-new"
                type={show ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="rp-confirm">Type it again</label>
              <input
                id="rp-confirm"
                type={show ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>

            <label className="check" htmlFor="rp-show" style={{ fontWeight: 400 }}>
              <input id="rp-show" type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
              Show passwords
            </label>

            {error && (
              <p className="error" role="alert">
                {error} <Link to="/forgot-password">Request a new link</Link>
              </p>
            )}

            <button className="btn" type="submit" disabled={busy} style={{ marginTop: 20 }}>
              {busy ? "Saving…" : "Save new password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
