
import { useState, useEffect } from "react";
import { api, errorText } from "../api.js";
import "../pages.css";
import "../opportunities.css";

const OPP_TYPES = [
  { value: "training", label: "Training" },
  { value: "scholarship", label: "Scholarships" },
  { value: "programme", label: "Programmes" },
];

const typeLabel = (value) =>
  OPP_TYPES.find((t) => t.value === value)?.label ?? value;

const DAY = 24 * 60 * 60 * 1000;

function Opportunity({ opp }) {
  const end = new Date(`${opp.deadline}T23:59:59`);
  const daysLeft = Math.ceil((end - new Date()) / DAY);
  const soon = daysLeft <= 14;

  const deadlineText = end.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <article className="opp-card">
      <div className="opp-main">
        <div className="opp-tags">
          <span className="opp-tag">{typeLabel(opp.type)}</span>

          {soon && (
            <span className="opp-tag soon">
              {daysLeft < 0
                ? "Deadline passed"
                : `Closes in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`}
            </span>
          )}
        </div>

        <h2>{opp.title}</h2>

        <p className="opp-org">{opp.organisation}</p>

        <p className="opp-description">{opp.description}</p>

        <div className="opp-cost">
          <span>Cost</span>
          <strong>{opp.cost}</strong>
        </div>
      </div>

      <div className="opp-side">
        <div className="opp-deadline">
          <span>APPLICATION DEADLINE</span>
          <strong>{deadlineText}</strong>
        </div>

        <a
          className="opp-apply"
          href={opp.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Apply on their site <span>↗</span>
        </a>
      </div>
    </article>
  );
}

export default function Opportunities() {
  const [type, setType] = useState("");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let stale = false;
    setItems(null);
    setError("");

    api("/opportunities/")
      .then((data) => {
        if (!stale) setItems(data);
      })
      .catch((err) => {
        if (!stale) setError(errorText(err));
      });

    return () => {
      stale = true;
    };
  }, [tries]);

  const shown = items
    ? items.filter((o) => type === "" || o.type === type)
    : [];

  return (
    <main className="opportunities-page">
      <section className="opp-hero">
        <div className="opp-hero-content">
          <span className="opp-eyebrow">GROW • LEARN • ACHIEVE</span>

          <h1>
            Opportunities to help you <span>move forward.</span>
          </h1>

          <p>
            Discover training, scholarships and programmes designed to
            support your education, career and personal growth.
          </p>

          <div className="opp-hero-stats">
            <div>
              <strong>{items ? items.length : "—"}</strong>
              <span>Opportunities</span>
            </div>
            <div>
              <strong>03</strong>
              <span>Categories</span>
            </div>
            <div>
              <strong>YOU</strong>
              <span>Your next step</span>
            </div>
          </div>
        </div>

        <div className="opp-hero-decoration" aria-hidden="true">
          <span>✿</span>
          <span>✧</span>
          <span>♡</span>
        </div>
      </section>

      <section className="opp-content">
        <div className="opp-notice">
          <span className="opp-notice-icon">♡</span>
          <div>
            <strong>A little reminder before you apply</strong>
            <p>
              Her Space isn’t part of these organisations and doesn’t take
              applications. Always check details on the organiser’s own site,
              and be careful of anyone who asks for money just to process an
              application.
            </p>
          </div>
        </div>

        <div className="opp-section-heading">
          <div>
            <span className="opp-section-eyebrow">FIND YOUR NEXT STEP</span>
            <h2>Explore opportunities</h2>
            <p>Find something that matches your goals and interests.</p>
          </div>
        </div>

        <div
          className="opp-filters"
          role="group"
          aria-label="Filter by type"
        >
          <button
            type="button"
            className={type === "" ? "active" : ""}
            aria-pressed={type === ""}
            onClick={() => setType("")}
          >
            All opportunities
          </button>

          {OPP_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              className={type === t.value ? "active" : ""}
              aria-pressed={type === t.value}
              onClick={() => setType(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="opp-results-heading">
          <h3>
            {type ? typeLabel(type) : "Available opportunities"}
          </h3>

          {items && !error && (
            <span>
              {shown.length} {shown.length === 1 ? "result" : "results"}
            </span>
          )}
        </div>

        <div className="opp-list">
          {error && (
            <div className="opp-state opp-error" role="alert">
              <span>!</span>
              <h3>Something went wrong</h3>
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setTries(tries + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!error && items === null && (
            <p className="opp-state" role="status">
              Loading opportunities…
            </p>
          )}

          {items && shown.length === 0 && (
            <div className="opp-state opp-empty">
              <span>♡</span>
              <h3>Nothing to see here just yet</h3>
              <p>
                Nothing open here right now. Check back soon for new
                opportunities.
              </p>
              {type && (
                <button type="button" onClick={() => setType("")}>
                  View all opportunities
                </button>
              )}
            </div>
          )}

          {shown.map((o) => (
            <Opportunity key={o.id} opp={o} />
          ))}
        </div>
      </section>
    </main>
  );
}
