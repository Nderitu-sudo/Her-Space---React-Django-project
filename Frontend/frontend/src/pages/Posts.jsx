
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorText, TOPICS, topicLabel } from "../api.js";
import PostCard from "./PostCard.jsx";
import "../pages.css";
import "../posts.css";

const TOPIC_INFO = {
  general: {
    emoji: "🌸",
    description:
      "Everyday experiences, friendships, relationships, family, lifestyle, celebrations and anything else you'd like to share.",
  },
  menstrual: {
    emoji: "🩷",
    description:
      "Period experiences, menstrual cycles, cramps, hormonal changes, endometriosis and learning more about your body.",
  },
  hygiene: {
    emoji: "🧴",
    description:
      "Self-care, personal hygiene, skincare, mental wellness, healthy habits and looking after yourself.",
  },
  career: {
    emoji: "💼",
    description:
      "Career journeys, internships, job opportunities, workplace experiences, networking and building your professional future.",
  },
  education: {
    emoji: "🎓",
    description:
      "Campus life, academic experiences, scholarships, study tips, learning opportunities and lessons along the way.",
  },
  opinions: {
    emoji: "💭",
    description:
      "Your thoughts, perspectives, questions and conversations about issues that matter to you. Every respectful voice is welcome.",
  },
};

export default function Posts() {
  const [params, setParams] = useSearchParams();
  const topic = params.get("topic") || "";

  const [posts, setPosts] = useState(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let stale = false;

    setPosts(null);
    setError("");

    api(`/posts/${topic ? `?topic=${encodeURIComponent(topic)}` : ""}`, {
      auth: true,
    })
      .then((data) => {
        if (!stale) setPosts(data);
      })
      .catch((err) => {
        if (!stale) setError(errorText(err));
      });

    return () => {
      stale = true;
    };
  }, [topic, tries]);

  const pick = (value) => {
    setParams(value ? { topic: value } : {});
  };

  const selectedInfo = TOPIC_INFO[topic];

  const description = selectedInfo
    ? selectedInfo.description
    : "Explore different conversations, share your experiences, ask questions and connect with women in the community.";

  const emoji = selectedInfo ? selectedInfo.emoji : "♡";

  return (
    <main className="posts-page">

      {/* Hero */}
      <section className="posts-hero">
        <div className="posts-hero-inner">

          <span className="posts-eyebrow">
            SHARE · CONNECT · INSPIRE
          </span>

          <h1>
            Every story <span>deserves to be heard.</span>
          </h1>

          <p>
            A space to share experiences, ask questions and learn
            from one another. Connect with women who understand
            your journey and discover stories that inspire you.
          </p>

          <div className="posts-hero-note">
            <span>♡</span>
            <span>Your voice matters. Your story matters.</span>
          </div>

          <Link to="/create" className="btn posts-hero-btn">
            ＋ Write a post
          </Link>

        </div>
      </section>

      {/* Main content */}
      <section className="posts-main">

        <div className="posts-section-heading">
          <div>
            <span className="posts-eyebrow">THE COMMUNITY</span>
            <h2>Explore conversations</h2>
            <p>Discover stories, advice and shared experiences.</p>
          </div>

          <span className="posts-count">
            {posts && !error
              ? `${posts.length} ${posts.length === 1 ? "post" : "posts"}`
              : "Community feed"}
          </span>
        </div>

        {/* Topic filters */}
        <div className="posts-filter">
          <span className="posts-filter-label">
            Explore by topic
          </span>

          <div
            className="chips-row"
            role="group"
            aria-label="Filter by topic"
          >
            <button
              type="button"
              className={`chip ${topic === "" ? "on" : ""}`}
              aria-pressed={topic === ""}
              onClick={() => pick("")}
            >
              All posts
            </button>

            {TOPICS.map((t) => (
              <button
                key={t.value}
                type="button"
                className={`chip ${topic === t.value ? "on" : ""}`}
                aria-pressed={topic === t.value}
                onClick={() => pick(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Selected category introduction */}
        <div className="posts-category-intro">
          <div className="posts-category-icon" aria-hidden="true">
            {emoji}
          </div>

          <div className="posts-category-content">
            <span className="posts-category-label">
              {topic ? "EXPLORE THIS TOPIC" : "A SPACE FOR EVERY STORY"}
            </span>

            <h2>
              {topic ? topicLabel(topic) : "Community conversations"}
            </h2>

            <p>{description}</p>
          </div>
        </div>

        {/* Feed heading */}
        <div className="posts-feed-heading">
          <div>
            <h2>
              {topic ? `Latest ${topicLabel(topic)} discussions` : "Latest discussions"}
            </h2>

            <p>
              {topic
                ? `See what members are sharing in ${topicLabel(topic)}.`
                : "See what the community is talking about."}
            </p>
          </div>

          <Link to="/create" className="posts-write-link">
            Start a conversation →
          </Link>
        </div>

        <div className="posts-list">

          {error && (
            <div className="posts-empty">
              <span>!</span>
              <h3>Unable to load posts</h3>
              <p>{error}</p>

              <button
                type="button"
                className="btn small"
                onClick={() => setTries((n) => n + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!error && posts === null && (
            <div className="posts-empty" role="status">
              <span>♡</span>
              <h3>Loading conversations...</h3>
              <p>Please wait while we fetch the latest posts.</p>
            </div>
          )}

          {posts && !error && posts.length === 0 && (
            <div className="posts-empty">
              <span>♡</span>
              <h3>No posts to show just yet</h3>

              <p>
                {topic
                  ? `There aren't any posts in ${topicLabel(topic)} yet.`
                  : "Be the first to share something with the community."}
              </p>

              <Link to="/create" className="btn small">
                Write the first post
              </Link>
            </div>
          )}

          {posts && !error && posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}

        </div>

        {/* Community reminder */}
        <div className="posts-community-note">
          <span>♡</span>
          <p>
            Her Space is a supportive community. Be kind, respect
            different experiences and remember that health posts
            are shared experiences, not medical advice.
          </p>
        </div>

      </section>
    </main>
  );
}
