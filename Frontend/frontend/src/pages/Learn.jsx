
import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../api.js";
import "../pages.css";
import "../learn.css";

const fmt = (iso) => {
  if (!iso) return "Date unavailable";

  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

function useLoad(path, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let stale = false;

    setData(null);
    setError(null);

    api(path)
      .then((d) => {
        if (!stale) setData(d);
      })
      .catch((err) => {
        if (!stale) setError(err);
      });

    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error };
}

/* =========================================
   LEARN LANDING PAGE: /learn
========================================= */

export default function Learn() {
  const { data, error } = useLoad("/awareness/", []);
  const articles = Array.isArray(data) ? data : [];

  return (
    <main className="ln-page">

      

        

      {/* ABOUT THE LEARN PAGE */}
      <section className="ln-intro-panel">

        <div className="ln-intro-panel-icon" aria-hidden="true">
          ✧
        </div>

        <div className="ln-intro-panel-content">

          <span className="ln-eyebrow">
            A SPACE TO KNOW MORE
          </span>

          <h2>What can you expect from Learn?</h2>

          <p>
            Think of this as your little library of knowledge and
            inspiration. Here, you'll find easy-to-understand guides,
            useful information and thoughtful articles on topics that
            matter to women.
          </p>

          <p>
            Explore women's health, financial literacy, education,
            careers, relationships, leadership and personal growth.
            Whether you're looking for answers to a question or simply
            curious to learn something new, take your time, explore
            and find something that speaks to you.
          </p>

          

          <div className="ln-intro-topics">
            <span>Women's health</span>
            <span>Money & finance</span>
            <span>Career & education</span>
            <span>Relationships</span>
            <span>Personal growth</span>
            <span>Life skills</span>
          </div>

          <div className="ln-hero-note">
            <span className="ln-note-icon">✿</span>
            <span>
              Learn something new. Challenge yourself. Grow into who
              you want to become.
            </span>
          </div>
          

        

        </div>
      </section>

      {/* UPCOMING LEARNING ANNOUNCEMENT */}
      <section className="ln-upcoming">

        <div className="ln-upcoming-top">
          <span className="ln-upcoming-label">
            ✦ COMING NEXT WEEK
          </span>

          <span className="ln-upcoming-flower" aria-hidden="true">
            ✿
          </span>
        </div>

        <div className="ln-upcoming-content">

          <span className="ln-eyebrow">
            OUR NEXT LEARNING CONVERSATION
          </span>

          <h2>Let's talk money, ladies!</h2>

          <h3>Next week: Financial Literacy for Women</h3>

          <p>
            We're diving into financial literacy, exploring how women
            can manage money, create budgets, save, understand investments
            and work towards financial independence.
          </p>

          <div className="ln-question-invitation">

            <strong>Have questions you'd like us to answer?</strong>

            <p>
              Whether it's about next week's topic or something we've
              covered before, feel free to share your questions.
              You can ask about any of the topics we've explored so far, too.
            </p>

            <p>
              Your curiosity helps shape what we learn together. 💗
            </p>

          </div>

          <span className="ln-upcoming-signoff">
            Learn together. Ask freely. Grow together.
          </span>

        </div>
      </section>

      {/* LATEST ARTICLES */}
      <section className="ln-guides-section ln-published-section">

        <div className="ln-section-heading">

          <div>
            <span className="ln-eyebrow">
              READ, LEARN & REFLECT
            </span>

            <h2>Latest Guides & Articles</h2>

            <p>
              A collection of information, conversations and resources
              created to inform, encourage and inspire you.
            </p>
          </div>

          <span className="ln-section-flower" aria-hidden="true">
            ✿
          </span>

        </div>

        {/* ERROR */}
        {error && (
          <div className="ln-error" role="alert">
            <strong>We couldn't load the guides.</strong>
            <p>{errorText(error)}</p>
          </div>
        )}

        {/* LOADING */}
        {!error && data === null && (
          <div className="ln-loading" role="status">
            <span className="ln-loader">✿</span>
            <p>Preparing your guides...</p>
          </div>
        )}

        {/* EMPTY STATE */}
        {data !== null && !error && articles.length === 0 && (
          <div className="ln-empty">

            <span className="ln-empty-icon">✿</span>

            <h3>Something helpful is on its way.</h3>

            <p>
              New guides are being prepared. Check back soon for
              something worth reading.
            </p>

          </div>
        )}

        {/* ARTICLE CARDS */}
        {!error && articles.length > 0 && (
          <div className="ln-grid">

            {articles.map((a, index) => (
              <Link
                key={a.slug}
                to={`/learn/${a.slug}`}
                className="ln-card"
              >

                <div className="ln-card-top">

                  <span className="ln-card-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  {index === 0 ? (
                    <span className="ln-latest-label">
                      <span>✦</span> LATEST
                    </span>
                  ) : (
                    <span className="ln-card-icon">✿</span>
                  )}

                </div>

                <div className="ln-card-content">

                  <span className="ln-card-kicker">
                    HER SPACE · GUIDE
                  </span>

                  <h3>{a.title}</h3>

                  <p>{a.summary}</p>

                </div>

                <div className="ln-card-bottom">

                  <span className="ln-card-date">
                    Reviewed {fmt(a.last_reviewed)}
                  </span>

                  <span className="ln-card-read">
                    Read article <span aria-hidden="true">→</span>
                  </span>

                </div>

              </Link>
            ))}

          </div>
        )}

      </section>

      {/* DISCLAIMER */}
      <div className="ln-disclaimer">

        <span className="ln-disclaimer-icon">ⓘ</span>

        <p>
          <strong>A gentle reminder:</strong> Health guides are for
          awareness and education. They are not a replacement for
          professional medical advice. For personal health concerns,
          speak to a qualified healthcare professional.
        </p>

      </div>

    </main>
  );
}


/* =========================================
   INDIVIDUAL ARTICLE PAGE: /learn/:slug
========================================= */

export function LearnArticle() {
  const { slug } = useParams();

  const { data: a, error } = useLoad(
    `/awareness/${encodeURIComponent(slug)}/`,
    [slug]
  );

  /* ERROR STATE */
  if (error) {
    return (
      <main className="ln-page ln-reading-page">

        <div className="ln-error-page">

          <span className="ln-error-flower">✿</span>

          <span className="ln-eyebrow">
            HER SPACE · LEARN
          </span>

          <h1>
            {error.status === 404
              ? "We can't find that guide"
              : "We couldn't load this guide"}
          </h1>

          <p>
            Something went wrong while opening this article.
            You can return to the Learn page to explore other guides.
          </p>

          <Link className="ln-back-button" to="/learn">
            ← Back to all guides
          </Link>

        </div>

      </main>
    );
  }

  /* LOADING STATE */
  if (!a) {
    return (
      <main className="ln-page ln-reading-page">

        <div className="ln-loading" role="status">
          <span className="ln-loader">✿</span>
          <p>Loading your guide...</p>
        </div>

      </main>
    );
  }

  const body = Array.isArray(a.body) ? a.body : [];

  const warningSigns = Array.isArray(a.warning_signs)
    ? a.warning_signs
    : [];

  const helpItems = Array.isArray(a.when_to_seek_help)
    ? a.when_to_seek_help
    : [];

  const sources = Array.isArray(a.sources)
    ? a.sources
    : [];

  /* ARTICLE CONTENT */
  return (
    <main className="ln-page ln-reading-page">

      {/* BREADCRUMB */}
      <nav className="ln-breadcrumb" aria-label="Breadcrumb">
        <Link to="/learn">Learn</Link>
        <span>/</span>
        <span>{a.title}</span>
      </nav>

      {/* ARTICLE HEADER */}
      <header className="ln-article-hero">

        <span className="ln-eyebrow">
          HER SPACE · HEALTH GUIDE
        </span>

        <h1>{a.title}</h1>

        <p className="ln-article-summary">
          {a.summary}
        </p>

        <div className="ln-review-details">

          <span className="ln-review-icon">✓</span>

          <div>
            <strong>Medically reviewed</strong>

            <span>
              {a.reviewed_by} · {fmt(a.last_reviewed)}
            </span>
          </div>

        </div>

      </header>

      {/* ARTICLE CONTENT */}
      <div className="ln-article-layout">

        <article className="ln-article">

          <div className="ln-article-label">
            <span>✿</span>
            UNDERSTANDING YOUR HEALTH
          </div>

          {/* ARTICLE BODY */}
          <div className="ln-article-body">

            {body.map((p, i) => (
              <p key={i} className="ln-body">
                {p}
              </p>
            ))}

          </div>

          {/* WARNING SIGNS */}
          {warningSigns.length > 0 && (
            <section className="ln-warning-section">

              <div className="ln-content-heading">
                <span className="ln-section-icon">!</span>
                <h2>Signs to look out for</h2>
              </div>

              <ul className="ln-list">
                {warningSigns.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>

            </section>
          )}

          {/* WHEN TO SEEK HELP */}
          {helpItems.length > 0 && (
            <section
              className="ln-help"
              aria-label="When to see a doctor"
            >

              <div className="ln-content-heading">
                <span className="ln-section-icon">♡</span>
                <h2>When to see a doctor</h2>
              </div>

              {helpItems.map((p, i) => (
                <p key={i}>{p}</p>
              ))}

            </section>
          )}

          {/* COMMUNITY STORIES */}
          <section className="ln-community">

            <span className="ln-community-flower" aria-hidden="true">
              ✿
            </span>

            <div className="ln-community-content">

              <span className="ln-eyebrow">
                YOU ARE NOT ALONE
              </span>

              <h2>Let's talk about it.</h2>

              <p>
                Learning doesn't have to end here. Explore experiences
                and conversations shared by members of the Her Space
                community.
              </p>

              <Link
                className="ln-community-link"
                to={`/search?q=${encodeURIComponent(
                  a.search_term || a.title
                )}`}
              >
                Read members' stories <span>→</span>
              </Link>

            </div>

          </section>

          {/* SOURCES */}
          {sources.length > 0 && (
            <section className="ln-sources">

              <span className="ln-eyebrow">
                FURTHER READING
              </span>

              <h2>Where this information comes from</h2>

              <p>
                Explore the trusted sources used to prepare this guide.
              </p>

              <ul className="ln-list">

                {sources.map((s, i) => (
                  <li key={i}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {s.name} ↗
                    </a>
                  </li>
                ))}

              </ul>

            </section>
          )}

          {/* MEDICAL DISCLAIMER */}
          <div className="ln-disclaimer">

            <span className="ln-disclaimer-icon">ⓘ</span>

            <p>
              <strong>Important:</strong> This guide is for awareness
              only. It cannot diagnose a condition or replace medical
              advice. If you experience severe pain, heavy bleeding
              or a possible medical emergency, seek care at the
              nearest health facility or contact local emergency
              services.
            </p>

          </div>

          {/* BACK TO GUIDES */}
          <div className="ln-bottom-navigation">

            <Link className="ln-bottom-back" to="/learn">
              <span aria-hidden="true">←</span>
              Explore more health guides
            </Link>

          </div>

        </article>

      </div>

    </main>
  );
}
