import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../api.js";
import PostCard from "./PostCard.jsx";
import "../profile.css";
import "../profile-extras.css";

export default function PublicProfile() {
  const { username } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let stale = false;
    setData(null);
    setError("");
    setMissing(false);
    api(`/members/${encodeURIComponent(username)}/`, { auth: true })
      .then((d) => {
        if (!stale) setData(d);
      })
      .catch((err) => {
        if (stale) return;
        // Django answers 404 for both "no such member" and "profile is private"
        if (err && err.detail && String(err.detail).includes("couldn")) setMissing(true);
        else setError(errorText(err));
      });
    return () => {
      stale = true;
    };
  }, [username]);

  if (missing) {
    return (
      <div className="create">
        <h1>We couldn’t find that member</h1>
        <p>The name may be spelled differently, or the member may keep their profile private.</p>
        <p><Link className="btn" to="/search">Back to search</Link></p>
      </div>
    );
  }
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p className="pf-empty" role="status">Loading profile…</p>;

  const joined = new Date(data.joined).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="pf">
      <section className="pf-card">
        <div className="pf-cover" aria-hidden="true" />
        <div className="pf-body">
          <div className="pf-top">
            <div className="pf-avatar" aria-hidden="true">{data.username[0].toUpperCase()}</div>
          </div>

          <h1>{data.username}</h1>
          <p className="meta" style={{ margin: 0 }}>Member since {joined}</p>
          {data.bio && <p className="pf-bio">{data.bio}</p>}

          <dl className="pf-stats">
            <div><dt>Public stories</dt><dd>{data.posts.length}</dd></div>
            <div><dt>Public photos</dt><dd>{data.shares.length}</dd></div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="pp-stories">
        <h2 id="pp-stories" className="pf-section-h">Stories</h2>
        {data.posts.length === 0 ? (
          <p className="meta">{data.username} hasn’t shared a public story yet.</p>
        ) : (
          <div className="feed">
            {data.posts.map((p) => <PostCard key={p.id} post={p} />)}
          </div>
        )}
      </section>

      <section className="pfx" aria-labelledby="pp-photos">
        <h2 id="pp-photos">Photos</h2>
        {data.shares.length === 0 ? (
          <p className="meta">No public photos yet.</p>
        ) : (
          <ul className="pfx-grid">
            {data.shares.map((s) => (
              <li key={s.id} className="pfx-photo">
                <img src={s.image} alt={s.alt_text || s.caption} loading="lazy" />
                <p>{s.caption}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

