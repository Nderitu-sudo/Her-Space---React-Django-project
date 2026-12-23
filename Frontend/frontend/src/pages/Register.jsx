
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PasswordField from "./PasswordField.jsx";
import "../auth.css";
import { api, errorText } from "../api.js";

export default function Register() {
  const nav = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirm: "",
    agree: false,
    is_public: true,
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirm) {
      setError("The two passwords don’t match. Type them again.");
      return;
    }

    if (!form.agree) {
      setError("Please agree to the community guidelines.");
      return;
    }

    setError("");
    setBusy(true);

    try {
      await api("/register/", {
        method: "POST",
        body: {
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
          is_public: form.is_public,
        },
      });

      nav("/verify-email", {
        state: { email: form.email.trim() },
      });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth register-page">
      {/* LEFT WELCOME SECTION */}
      <section className="auth-side">
        <span className="auth-eyebrow">
          ♡ WELCOME TO HER SPACE
        </span>

        <h1>
          Make a space
          <span> of your own.</span>
        </h1>

        <p className="lead">
          It takes a minute. You decide, post by post,
          whether your name shows.
        </p>

        <div className="register-benefits">
          <div className="benefit">
            <span className="benefit-icon">♡</span>
            <div>
              <h3>Your voice matters</h3>
              <p>
                Share your experiences, thoughts and questions
                in a community that listens.
              </p>
            </div>
          </div>

          <div className="benefit">
            <span className="benefit-icon">✿</span>
            <div>
              <h3>Your username is public</h3>
              <p>
                Your username appears on posts you don't mark
                anonymous. Pick one you're happy with.
              </p>
            </div>
          </div>

          <div className="benefit">
            <span className="benefit-icon">☁</span>
            <div>
              <h3>Your privacy is your choice</h3>
              <p>
                You can post anonymously any time, and see
                all your own posts in your profile.
              </p>
            </div>
          </div>
        </div>

        <div className="register-quote">
          "Your story matters. Your voice belongs here."
          <span>— Her Space</span>
        </div>
      </section>

      {/* REGISTRATION FORM */}
      <form className="card auth-form" onSubmit={submit}>
        <div className="form-heading">
          <span className="auth-eyebrow">LET'S GET STARTED</span>
          <h2>Create your account</h2>
          <p>
            Join the community and make yourself at home.
          </p>
        </div>

        {/* USERNAME */}
        <div className="form-group">
          <label htmlFor="u">Username</label>
          <input
            id="u"
            name="username"
            minLength={3}
            autoComplete="username"
            placeholder="Choose a username"
            value={form.username}
            onChange={change}
            required
          />
          <span className="field-hint">
            This is the name other members will see on your public posts.
          </span>
        </div>

        {/* EMAIL */}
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

        {/* PASSWORD */}
        <div className="form-group">
          <PasswordField
            id="p"
            name="password"
            label="Password"
            hint="At least 8 characters."
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={change}
            required
          />
        </div>

        {/* CONFIRM PASSWORD */}
        <div className="form-group">
          <PasswordField
            id="c"
            name="confirm"
            label="Confirm password"
            minLength={8}
            autoComplete="new-password"
            value={form.confirm}
            onChange={change}
            required
          />
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {/* PROFILE PRIVACY */}
        <div className="check">
          <input
            id="pub"
            type="checkbox"
            name="is_public"
            checked={form.is_public}
            onChange={change}
          />
          <label htmlFor="pub" style={{ fontWeight: 400 }}>
            <strong>Let other members view my profile.</strong>{" "}
            Untick this to keep it private. Anonymous posts are
            never shown on a profile either way. You can change
            this later.
          </label>
        </div>

        {/* GUIDELINES AGREEMENT */}
        <div className="register-agreement">
          <div className="check">
            <input
              id="g"
              type="checkbox"
              name="agree"
              checked={form.agree}
              onChange={change}
              required
            />
            <label htmlFor="g" style={{ fontWeight: 400 }}>
              I've read the{" "}
              <Link to="/about">community guidelines</Link>
              {" "}and I'll be kind.
            </label>
          </div>
        </div>

        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Creating your account…" : "Create account"}
        </button>

        <p className="auth-alt">
          Already a member? <Link to="/login">Log in</Link>
        </p>

        <div className="form-footer">
          ♡ A little space to be yourself.
        </div>
      </form>
    </main>
  );
}
