
import { useState, useEffect, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  api,
  errorText,
  isLoggedIn,
  topicLabel,
  timeAgo,
} from "../api.js";
import "../pages.css";
import "../post-detail.css";

const EMOJIS = [
  "❤️", "🩷", "🧡", "💛", "💚", "💙", "💜", "🤍",
  "😂", "🤣", "🥹", "😭", "😊", "🥰", "😍", "😘",
  "✨", "🌸", "🌷", "🌻", "🦋", "🌈", "☀️", "🌙",
  "💪", "👏", "🙌", "🤗", "💃", "🎉", "🥳", "🏆",
  "💕", "💖", "💗", "💓", "💞", "💐", "🫶", "🙏",
  "📚", "🎓", "💼", "💰", "💡", "🔥", "⭐", "🌺",
];

function AuthorAvatar({
  name,
  avatar,
  anonymous = false,
  className = "",
}) {
  const initial = (name || "?").charAt(0).toUpperCase();

  return (
    <div
      className={`${className} ${anonymous ? "pd-avatar-anon" : ""}`}
    >
      {anonymous ? (
        <span aria-hidden="true">♡</span>
      ) : avatar ? (
        <img
          src={avatar}
          alt={`${name}'s profile`}
          loading="lazy"
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}

export default function PostDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const loggedIn = isLoggedIn();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [status, setStatus] = useState("loading");
  const [text, setText] = useState("");
  const [anon, setAnon] = useState(false);
  const [msg, setMsg] = useState("");
  const [reported, setReported] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [posting, setPosting] = useState(false);

  const commentRef = useRef(null);
  const selectionRef = useRef({ start: 0, end: 0 });

  useEffect(() => {
    let stale = false;

    setStatus("loading");

    Promise.all([
      api(`/posts/${id}/`, { auth: true }),
      api(`/posts/${id}/comments/`, { auth: true }),
    ])
      .then(([p, c]) => {
        if (!stale) {
          setPost(p);
          setComments(c);
          setStatus("ready");
        }
      })
      .catch((err) => {
        if (!stale) {
          setStatus(err && err.status === 404 ? "missing" : "error");
        }
      });

    return () => {
      stale = true;
    };
  }, [id]);

  const toggleMeToo = async () => {
    if (!loggedIn) return nav("/login");

    setMsg("");

    try {
      const r = await api(`/posts/${id}/me-too/`, {
        method: "POST",
        auth: true,
        body: {},
      });

      setPost((current) => ({
        ...current,
        me_too: r.me_too,
        i_reacted: r.i_reacted,
      }));
    } catch (err) {
      setMsg(errorText(err));
    }
  };

  // Remember where the user wants to insert an emoji
  const rememberCursor = (e) => {
    selectionRef.current = {
      start: e.target.selectionStart,
      end: e.target.selectionEnd,
    };
  };

  // Insert emoji at the selected position
  const insertEmoji = (emoji) => {
    const element = commentRef.current;
    const { start, end } = selectionRef.current;

    const newText =
      text.slice(0, start) +
      emoji +
      text.slice(end);

    setText(newText);
    setEmojiOpen(false);

    const newCursor = start + emoji.length;

    selectionRef.current = {
      start: newCursor,
      end: newCursor,
    };

    requestAnimationFrame(() => {
      if (element) {
        element.focus();
        element.setSelectionRange(newCursor, newCursor);
      }
    });
  };

  const addComment = async (e) => {
    e.preventDefault();

    if (!text.trim() || posting) return;

    setMsg("");
    setPosting(true);

    try {
      const c = await api(`/posts/${id}/comments/`, {
        method: "POST",
        auth: true,
        body: {
          body: text,
          is_anonymous: anon,
        },
      });

      setComments((current) => [...current, c]);
      setText("");
      setAnon(false);
      setEmojiOpen(false);
    } catch (err) {
      setMsg(errorText(err));
    } finally {
      setPosting(false);
    }
  };

  const report = async () => {
    if (!loggedIn) return nav("/login");

    setMsg("");

    try {
      await api(`/posts/${id}/report/`, {
        method: "POST",
        auth: true,
        body: {},
      });

      setReported(true);
    } catch (err) {
      setMsg(errorText(err));
    }
  };

  if (status === "loading") {
    return (
      <main className="pd-page">
        <div className="pd-state" role="status">
          <span className="pd-state-icon">♡</span>
          <h2>Loading discussion...</h2>
          <p>Please wait while we open this conversation.</p>
        </div>
      </main>
    );
  }

  if (status === "missing" || status === "error") {
    return (
      <main className="pd-page">
        <div className="pd-state">
          <span className="pd-state-icon">!</span>

          <h1>
            {status === "missing"
              ? "We can’t find that post"
              : "We couldn’t load this post"}
          </h1>

          <p>
            {status === "missing"
              ? "It may have been removed by its author."
              : "Check that Django is running, then try again."}
          </p>

          <Link className="btn" to="/posts">
            Back to posts
          </Link>
        </div>
      </main>
    );
  }

  const health =
    post.topic === "menstrual" || post.topic === "hygiene";

  return (
    <main className="pd-page">

      {/* Back navigation */}
      <div className="pd-back">
        <Link to="/posts">
          <span aria-hidden="true">←</span>
          Back to all posts
        </Link>
      </div>

      {/* Main post */}
      <article className="pd-post">
        <div className="pd-post-top">
          <div className="pd-tags">
            <span className="tag">
              {topicLabel(post.topic)}
            </span>

            {post.is_anonymous && (
              <span className="tag anon">
                Anonymous
              </span>
            )}
          </div>

          <span className="pd-heart" aria-hidden="true">
            ♡
          </span>
        </div>

        <h1 className="pd-title">
          {post.title}
        </h1>

        {/* Post author */}
        <div className="pd-author">
          <AuthorAvatar
            name={post.author}
            avatar={post.author_avatar}
            anonymous={post.is_anonymous}
            className="pd-avatar"
          />

          <div>
            <p className="pd-author-name">
              {post.is_anonymous
                ? "Anonymous member"
                : `By ${post.author}${post.is_mine ? " (you)" : ""}`}
            </p>

            <span className="pd-date">
              {timeAgo(post.created)}
            </span>
          </div>
        </div>

        <div className="pd-divider" />

        <div className="pd-body">
          {post.body}
        </div>

        {health && (
          <div className="pd-health-note">
            <span aria-hidden="true">♡</span>
            <p>
              <strong>A gentle reminder</strong>
              <br />
              Shared by a community member. This is not medical
              advice. Talk to a healthcare professional if
              something is worrying you.
            </p>
          </div>
        )}

        {/* Post actions */}
        <div className="pd-actions">
          <button
            type="button"
            className={`pd-react ${post.i_reacted ? "active" : ""}`}
            aria-pressed={post.i_reacted}
            onClick={toggleMeToo}
          >
            <span aria-hidden="true">♡</span>
            {post.me_too} me too
          </button>

          {reported ? (
            <span className="pd-reported" role="status">
              <span aria-hidden="true">✓</span>
              Report submitted
            </span>
          ) : (
            <button
              type="button"
              className="pd-report"
              onClick={report}
            >
              Report this post
            </button>
          )}
        </div>

        {msg && (
          <p className="pd-error" role="alert">
            {msg}
          </p>
        )}
      </article>

      {/* Comments */}
      <section className="pd-comments">
        <div className="pd-comments-heading">
          <div>
            <span className="pd-eyebrow">COMMUNITY VOICES</span>
            <h2>Join the conversation</h2>
            <p>
              Kind words and shared experiences make this space special.
            </p>
          </div>

          <span className="pd-comment-count">
            {comments.length}{" "}
            {comments.length === 1 ? "comment" : "comments"}
          </span>
        </div>

        {/* Comment list */}
        <div className="pd-comment-list">
          {comments.length === 0 && (
            <div className="pd-empty-comments">
              <span aria-hidden="true">♡</span>
              <h3>Be the first to respond</h3>
              <p>
                There are no comments yet. Start the conversation
                with something kind.
              </p>
            </div>
          )}

          {comments.map((c) => (
            <article className="pd-comment" key={c.id}>
              <AuthorAvatar
                name={c.author}
                avatar={c.author_avatar}
                anonymous={c.is_anonymous}
                className="pd-comment-avatar"
              />

              <div className="pd-comment-content">
                <div className="pd-comment-meta">
                  <strong>
                    {c.is_anonymous
                      ? "Anonymous member"
                      : c.author}
                    {!c.is_anonymous && c.is_mine && " (you)"}
                  </strong>

                  <span>{timeAgo(c.created)}</span>
                </div>

                <p>{c.body}</p>
              </div>
            </article>
          ))}
        </div>

        {/* Comment form */}
        {loggedIn ? (
          <form className="pd-comment-form" onSubmit={addComment}>
            <div className="pd-form-heading">
              <h3>Leave a comment</h3>
              <p>Your contribution can make someone's day.</p>
            </div>

            <label htmlFor="cm">
              Your message
            </label>

            <textarea
              ref={commentRef}
              id="cm"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onSelect={rememberCursor}
              placeholder="Share your thoughts or a little encouragement..."
              required
              rows={5}
            />

            {/* Emoji button and picker */}
            <div className="pd-emoji-section">
              <button
                type="button"
                className="pd-emoji-toggle"
                onClick={() => {
                  rememberCursor({
                    target: commentRef.current,
                  });
                  setEmojiOpen((current) => !current);
                }}
                aria-expanded={emojiOpen}
                aria-controls="pd-emoji-picker"
              >
                😊 Add emoji
              </button>
            </div>

            {emojiOpen && (
              <div
                className="pd-emoji-picker"
                id="pd-emoji-picker"
              >
                <div className="pd-emoji-heading">
                  <strong>Choose an emoji 💕</strong>

                  <button
                    type="button"
                    className="pd-emoji-close"
                    onClick={() => setEmojiOpen(false)}
                    aria-label="Close emoji picker"
                  >
                    ✕
                  </button>
                </div>

                <div className="pd-emoji-grid">
                  {EMOJIS.map((emoji, index) => (
                    <button
                      key={`${emoji}-${index}`}
                      type="button"
                      onClick={() => insertEmoji(emoji)}
                      aria-label={`Insert ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="pd-anon-check" htmlFor="ca">
              <input
                id="ca"
                type="checkbox"
                checked={anon}
                onChange={(e) => setAnon(e.target.checked)}
              />
              <span>Comment anonymously</span>
            </label>

            <div className="pd-form-footer">
              <span>♡ Be kind. Be respectful.</span>

              <button
                className="btn"
                type="submit"
                disabled={!text.trim() || posting}
              >
                {posting ? "Posting..." : "Post comment →"}
              </button>
            </div>

            {msg && (
              <p className="pd-error" role="alert">
                {msg}
              </p>
            )}
          </form>
        ) : (
          <div className="pd-login-note">
            <span aria-hidden="true">♡</span>

            <div>
              <h3>Your voice belongs here</h3>
              <p>
                <Link to="/login">Log in</Link> or{" "}
                <Link to="/register">join Her Space</Link> to
                comment and react to this post.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
