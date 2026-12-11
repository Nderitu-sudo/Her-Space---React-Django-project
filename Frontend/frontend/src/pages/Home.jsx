
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import "../home.css";
import { api, TOPICS, topicLabel } from "../api.js";

const BLURBS = {
  menstrual: "Cramps, cycles, first periods and what helped.",
  hygiene: "Everyday habits that help you feel good.",
  career: "Interviews, workplaces and finding your footing.",
  education: "School, university and learning on your own.",
  opinions: "Say what you think, kindly.",
};

function MeToo({ start }) {
  const [on, setOn] = useState(false);



  return (
    <button
      type="button"
      className={`actbtn ${on ? "on" : ""}`}
      aria-pressed={on}
      onClick={() => setOn(!on)}
    >
      ♡ {start + (on ? 1 : 0)} me too
    </button>
  );
}

function AnonDemo() {
  const [anon, setAnon] = useState(false);

  return (
    <div className="card demo">
      <div className="demo-top">
        <span className="tag">Menstrual health</span>
        <span className="demo-icon">♡</span>
      </div>

      <h3>I still get embarrassed buying pads</h3>

      <p className="meta">
        Shared by{" "}
        <strong className={anon ? "demo-name hidden" : "demo-name"}>
          {anon ? "Anonymous" : "Amina"}
        </strong>
      </p>

      <div className="check">
        <input
          id="demo-anon"
          type="checkbox"
          checked={anon}
          onChange={(e) => setAnon(e.target.checked)}
        />
        <label htmlFor="demo-anon" style={{ fontWeight: 400 }}>
          <strong>Post anonymously</strong>
        </label>
      </div>
    </div>
  );
}

export default function Home() {
const [posts, setPosts] = useState([]);
useEffect(() => { api("/posts/").then(setPosts).catch(() => {}); }, []);

  return (
    <div className="home-page">

      {/* HERO */}
      <section className="home-hero">
        <div className="hero-content">
          <span className="eyebrow">
            ♡ YOUR VOICE. YOUR SPACE. YOUR STORY.
          </span>

          <h1>
            A space where
            <span> you're heard, </span>
            not judged.
          </h1>

          <p className="lead">
            Her Space is where women share what they've lived through,
            from first periods to first jobs, under their own name
            or anonymously. Nobody is judged.
          </p>

          <div className="hero-actions">
            <Link className="btn" to="/register">
              Join Her Space <span>→</span>
            </Link>

            <Link className="btn ghost" to="/posts">
              Explore stories
            </Link>
          </div>

          <div className="hero-trust">
            <span>♡</span>
            A safe space to share, listen and grow together.
          </div>
        </div>

        <div className="stack" aria-label="Recent posts">
          <div className="stack-heading">
            <div>
              <span className="eyebrow">COMMUNITY VOICES</span>
              <h2>Stories worth sharing</h2>
            </div>
            <span className="stack-heart">♡</span>
          </div>

          {posts.slice(0, 3).map((p, i) => (
            <article key={p.id} className={`snip snip-${i}`}>
              <div className="snip-tags">
                <span className="tag">{topicLabel(p.topic)}</span>
                {p.is_anonymous && (
                  <span className="tag anon">Anonymous</span>
                )}
              </div>

              <h3>
                <Link to={`/posts/${p.id}`}>{p.title}</Link>
              </h3>

              <div className="acts">
                <span className="meta">By {p.author}</span>
                <MeToo start={p.me_too} />
              </div>
            </article>
          ))}

          <Link className="stack-link" to="/posts">
            Discover more stories →
          </Link>
        </div>
      </section>

      {/* TOPICS */}
      <section className="topics-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FIND YOUR COMMUNITY</span>
            <h2>Where would you like to start?</h2>
            <p>Every story matters. Find the conversations that speak to you.</p>
          </div>

          <span className="section-decoration">✿</span>
        </div>

        <ul className="topics">
          {TOPICS.map((t, i) => {
            const n = posts.filter(
              (p) => p.topic === t.value
            ).length;

            return (
              <li key={t.value} className={`topic-${i}`}>
                <Link to={`/posts?topic=${t.value}`}>
                  <span className="topic-number">
                    0{i + 1}
                  </span>

                  <span className="tname">{t.label}</span>

                  <span className="tdesc">
                    {BLURBS[t.value]}
                  </span>

                  <span className="tcount">
                    {n === 0
                      ? "Be the first to share"
                      : `${n} ${n === 1 ? "post" : "posts"}`}
                  </span>

                  <span className="topic-arrow">↗</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ANONYMOUS POSTING */}
      <section className="anon-sec">
        <div className="anon-content">
          <span className="eyebrow">SHARE WITH CONFIDENCE</span>

          <h2>
            Your story matters.
            <span> Your identity is your choice.</span>
          </h2>

          <p>
            Some things are easier to say when no one knows it's you.
            Switch on anonymous posting and other members see
            "Anonymous". Try it on the post beside this.
          </p>

          <p className="meta">
            Your post stays linked to your account, so moderators
            can remove abuse.
          </p>

          <div className="anon-points">
            <span>♡ Your choice</span>
            <span>♡ Your voice</span>
            <span>♡ Your space</span>
          </div>
        </div>

        <AnonDemo />
      </section>

      {/* CLOSING CTA */}
      <section className="closing">
        <span className="closing-heart">♡</span>

        <span className="eyebrow">YOU BELONG HERE</span>

        <h2>
          Someone is waiting to read
          <span> what you've been carrying.</span>
        </h2>

        <p>
          Join in a minute, and choose each time whether your name shows.
        </p>

        <Link className="btn" to="/register">
          Create your account →
        </Link>
      </section>

      {/* DISCLAIMER */}
      <div className="note">
        ♡ Posts are shared experiences, not medical advice.
        If you're worried about your health, talk to a doctor.
      </div>

    </div>
  );
}
