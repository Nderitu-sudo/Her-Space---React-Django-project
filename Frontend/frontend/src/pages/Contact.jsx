
import { useState } from "react";
import { api, errorText } from "../api.js";
import "../auth.css";

const EMPTY = {
  name: "",
  email: "",
  subject: "General question",
  message: "",
};

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await api("/contact/", { method: "POST", body: form });
      setSent(true);
      setForm(EMPTY);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="contact-page">

      <section className="contact-hero">
        <span className="contact-eyebrow">WE'D LOVE TO HEAR FROM YOU</span>
        <h1>Every conversation <span>matters.</span></h1>
        <p>
          Have a question, an idea, or something on your mind?
          We're always happy to listen. Reach out and let's make
          Her Space even better together.
        </p>
        <div className="contact-hero-decoration">♡</div>
      </section>

      <section className="contact-layout">

        <aside className="contact-info">
          <div className="contact-info-top">
            <div className="contact-info-icon">♡</div>
            <span>YOUR SPACE, YOUR VOICE</span>
          </div>

          <h2>We're listening.</h2>
          <p className="contact-info-intro">
            Her Space is more than a community. It's a place where
            every voice deserves to be heard and every concern
            deserves attention.
          </p>

          <div className="contact-divider" />

          <div className="contact-tip">
            <span className="contact-tip-icon">01</span>
            <div>
              <h3>Need to report something?</h3>
              <p>
                Include the post title or details so our moderation
                team can locate it easily.
              </p>
            </div>
          </div>

          <div className="contact-tip">
            <span className="contact-tip-icon">02</span>
            <div>
              <h3>Your privacy comes first.</h3>
              <p>
                You can write to us without using your name.
                Only share information you're comfortable sharing.
              </p>
            </div>
          </div>

          <div className="contact-tip">
            <span className="contact-tip-icon">03</span>
            <div>
              <h3>Every suggestion counts.</h3>
              <p>
                Your feedback helps us create a safer, kinder
                and more supportive community.
              </p>
            </div>
          </div>

          <div className="contact-note">
            <span>“</span>
            <p>
              A little conversation can make a big difference.
            </p>
          </div>
        </aside>

        <div className="contact-form-card">
          {sent ? (
            <div className="contact-success">
              <div className="success-icon">✓</div>
              <span className="contact-success-label">MESSAGE RECEIVED</span>
              <h2>Thank you for reaching out!</h2>
              <p>
                Your message has been sent successfully.
                We appreciate you taking the time to connect with us.
              </p>
              <p className="success-small">
                We'll reply by email as soon as we can.
              </p>
              <button
                type="button"
                className="contact-submit"
                onClick={() => setSent(false)}
              >
                Send another message <span>→</span>
              </button>
            </div>
          ) : (
            <>
              <div className="contact-form-heading">
                <span className="contact-form-label">GET IN TOUCH</span>
                <h2>Send us a message</h2>
                <p>
                  Complete the form below. We'll get back to you
                  as soon as possible.
                </p>
              </div>

              <form onSubmit={submit}>
                <div className="contact-field">
                  <label htmlFor="n">Your name</label>
                  <input
                    id="n"
                    name="name"
                    placeholder="How should we call you?"
                    autoComplete="name"
                    value={form.name}
                    onChange={change}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="contact-field">
                  <label htmlFor="e">Email address</label>
                  <input
                    id="e"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={form.email}
                    onChange={change}
                    required
                  />
                </div>

                <div className="contact-field">
                  <label htmlFor="s">What is this about?</label>
                  <select
                    id="s"
                    name="subject"
                    value={form.subject}
                    onChange={change}
                  >
                    <option>General question</option>
                    <option>Report a problem</option>
                    <option>Feedback</option>
                  </select>
                </div>

                <div className="contact-field">
                  <label htmlFor="m">Your message</label>
                  <textarea
                    id="m"
                    name="message"
                    placeholder="Tell us what's on your mind..."
                    value={form.message}
                    onChange={change}
                    required
                  />
                </div>

                {error && (
                  <p className="error" role="alert">{error}</p>
                )}

                <button
                  className="contact-submit"
                  type="submit"
                  disabled={busy}
                >
                  {busy ? "Sending your message..." : "Send message"}
                  {!busy && <span>→</span>}
                </button>

                <p className="contact-privacy">
                  ♡ Your message matters. We appreciate your trust.
                </p>
              </form>
            </>
          )}
        </div>

      </section>
    </main>
  );
}
