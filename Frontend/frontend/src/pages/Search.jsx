
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorText } from "../api.js";
import PostCard from "./PostCard.jsx";
import "../pages.css";
import "../search.css";

function Section({ title, count, children }) {
  if (count === 0) return null;

  return (
    <section className="sr-section">
      <h2>
        {title} <span className="meta">({count})</span>
      </h2>
      {children}
    </section>
  );
}

function MemberAvatar({ member }) {
  const initials = (member.username || "?").charAt(0).toUpperCase();

  return (
    <div className="sr-member-avatar">
      {member.avatar ? (
        <img
          src={member.avatar}
          alt={`${member.username}'s profile`}
          loading="lazy"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = (params.get("q") || "").trim();

  const [term, setTerm] = useState(q);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    setTerm(q);
    setError("");

    if (q.length < 2) {
      setData(null);
      return;
    }

    let stale = false;
    setLoading(true);

    api(`/search/?q=${encodeURIComponent(q)}`)
      .then((d) => {
        if (!stale) setData(d);
      })
      .catch((err) => {
        if (!stale) setError(errorText(err));
      })
      .finally(() => {
        if (!stale) setLoading(false);
      });

    return () => {
      stale = true;
    };
  }, [q, tries]);

  const submit = (e) => {
    e.preventDefault();
    const t = term.trim();

    if (t) setParams({ q: t });
  };

  const events = data?.events || [];
  const members = data?.members || [];
  const posts = data?.posts || [];
  const opportunities = data?.opportunities || [];
  const shares = data?.shares || [];

  // Include members in the total results count.
  const total = data
    ? posts.length +
      members.length +
      opportunities.length +
      shares.length +
      events.length
    : 0;

  return (
    <>
      <h1>Search</h1>

      <form className="sr-form" role="search" onSubmit={submit}>
        <label htmlFor="sr-q" className="sr-only">
          Search Her Space
        </label>

        <input
          id="sr-q"
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search stories, events, opportunities and photos"
        />

        <button className="btn" type="submit">
          Search
        </button>
      </form>

      {q.length > 0 && q.length < 2 && (
        <p className="empty">Type at least 2 letters to search.</p>
      )}

      {error && (
        <p className="error" role="alert">
          {error}{" "}
          <button
            type="button"
            className="linkbtn"
            onClick={() => setTries((previous) => previous + 1)}
          >
            Try again
          </button>
        </p>
      )}

      {loading && (
        <p className="empty" role="status">
          Searching…
        </p>
      )}

      {data && !loading && total === 0 && (
        <div className="empty">
          <p>
            Nothing matched “{data.q}”. Try a shorter word, or browse by topic
            on the <Link to="/posts">Posts</Link> page.
          </p>
        </div>
      )}

      {data && !loading && total > 0 && (
        <p className="meta" role="status">
          {total} {total === 1 ? "result" : "results"} for “{data.q}”
        </p>
      )}

      {data && !loading && (
        <>
          <Section title="Members" count={members.length}>
            <div className="sr-list">
              {members.map((m) => (
                <article className="sr-member" key={m.username}>
                  <div className="sr-member-info">
                    <MemberAvatar member={m} />

                    <div className="sr-member-details">
                      <strong>{m.username}</strong>

                      {m.bio && (
                        <p className="meta">{m.bio}</p>
                      )}
                    </div>
                  </div>

                  <Link
                    className="btn small"
                    to={`/members/${encodeURIComponent(m.username)}`}
                  >
                    View profile
                  </Link>
                </article>
              ))}
            </div>
          </Section>

          <Section title="Stories" count={posts.length}>
            <div className="feed">
              {posts.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </Section>

          <Section title="Events" count={events.length}>
            <div className="sr-list">
              {events.map((ev) => (
                <article className="sr-opp" key={ev.id}>
                  <div>
                    <strong>{ev.title}</strong>

                    <p className="meta" style={{ margin: 0 }}>
                      {new Date(ev.starts).toLocaleDateString("en-GB", {
                        weekday: "short",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                      {ev.venue && ` · ${ev.venue}`}
                    </p>
                  </div>

                  {ev.is_internal || !ev.external_url ? (
                    <Link className="btn small" to="/events">
                      View event
                    </Link>
                  ) : (
                    <a
                      className="btn small"
                      href={ev.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Details ↗
                    </a>
                  )}
                </article>
              ))}
            </div>
          </Section>

          <Section title="Opportunities" count={opportunities.length}>
            <div className="sr-list">
              {opportunities.map((o) => (
                <article className="sr-opp" key={o.id}>
                  <div>
                    <strong>{o.title}</strong>

                    <p className="meta" style={{ margin: 0 }}>
                      {o.organisation} · Apply by{" "}
                      {new Date(`${o.deadline}T23:59:59`).toLocaleDateString(
                        "en-GB",
                        {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        }
                      )}
                    </p>
                  </div>

                  <a
                    className="btn small"
                    href={o.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Apply ↗
                  </a>
                </article>
              ))}
            </div>
          </Section>

          <Section title="Photos" count={shares.length}>
            <div className="sr-photos">
              {shares.map((s) => (
                <Link to="/share" className="sr-photo" key={s.id}>
                  <img
                    src={s.image}
                    alt={s.alt_text || s.caption}
                    loading="lazy"
                  />
                  <span>{s.caption}</span>
                </Link>
              ))}
            </div>
          </Section>
        </>
      )}
    </>
  );
}
