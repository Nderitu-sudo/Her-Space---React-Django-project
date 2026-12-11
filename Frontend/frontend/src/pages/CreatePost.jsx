
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, errorText, isLoggedIn, TOPICS } from "../api.js";
import "../pages.css";

const EMOJIS = [
  "❤️", "🩷", "🧡", "💛", "💚", "💙", "💜", "🤍",
  "😂", "🤣", "🥹", "😭", "😊", "🥰", "😍", "😘",
  "✨", "🌸", "🌷", "🌻", "🦋", "🌈", "☀️", "🌙",
  "💪", "👏", "🙌", "🤗", "💃", "🎉", "🥳", "🏆",
  "💕", "💖", "💗", "💓", "💞", "💐", "🫶",
  "📚", "🎓", "💼", "💰", "💡", "🔥", "⭐", "🙏",
];

const TOPIC_INFO = {
  general: {
    emoji: "🌸",
    description:
      "Everyday experiences, friendships, relationships, family, lifestyle, celebrations and anything else you'd like to share.",
    placeholder: "What's happening in your world? Share a story, experience or little moment...",
  },
  menstrual: {
    emoji: "🩷",
    description:
      "Period experiences, menstrual cycles, cramps, hormonal changes, endometriosis and learning more about your body.",
    placeholder: "Share your experience, ask a question or talk about something you've learned...",
  },
  hygiene: {
    emoji: "🧴",
    description:
      "Self-care, personal hygiene, skincare, mental wellbeing, healthy habits and looking after yourself.",
    placeholder: "What self-care tips, experiences or lessons would you like to share?",
  },
  career: {
    emoji: "💼",
    description:
      "Career journeys, internships, job opportunities, workplace experiences, networking and professional growth.",
    placeholder: "Tell us about your career journey, an opportunity or something you've learned...",
  },
  education: {
    emoji: "🎓",
    description:
      "Campus life, academic experiences, scholarships, study tips, learning opportunities and lessons along the way.",
    placeholder: "Share your campus experience, academic journey or a lesson you've learned...",
  },
  opinions: {
    emoji: "💭",
    description:
      "Your thoughts, perspectives, questions and conversations about issues that matter to you. Every respectful voice is welcome.",
    placeholder: "What's on your mind? Start a conversation or share your perspective...",
  },
};

export default function CreatePost() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get("edit");
  const editing = Boolean(editId);

  const [form, setForm] = useState({
    title: "",
    topic: TOPICS[0].value,
    body: "",
    is_anonymous: false,
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [notYours, setNotYours] = useState(false);
  const [emojiFor, setEmojiFor] = useState(null);

  const titleRef = useRef(null);
  const bodyRef = useRef(null);
  const selectionRef = useRef({ start: 0, end: 0 });

  useEffect(() => {
    if (!editing || !isLoggedIn()) return;

    let stale = false;
    setLoading(true);
    setNotYours(false);

    api(`/posts/${editId}/`, { auth: true })
      .then((post) => {
        if (stale) return;

        if (!post.is_mine) {
          setNotYours(true);
          return;
        }

        setForm({
          title: post.title,
          topic: post.topic,
          body: post.body,
          is_anonymous: post.is_anonymous,
        });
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
  }, [editId, editing]);

  if (!isLoggedIn()) {
    return (
      <div className="create">
        <h1>{editing ? "Edit your post" : "Write a post"}</h1>
        <p>
          {editing
            ? "Log in to edit your post."
            : "You need an account to share a story. It takes a minute, and you can still post anonymously."}
        </p>
        <p>
          <Link className="btn" to="/login">Log in</Link>{" "}
          <Link className="btn ghost" to="/register">Join Her Space</Link>
        </p>
      </div>
    );
  }

  if (loading) {
    return <p className="meta" role="status">Loading your post…</p>;
  }

  if (notYours) {
    return (
      <div className="create">
        <h1>You can’t edit this post</h1>
        <p>Only the person who wrote a post can change it.</p>
        <p>
          <Link className="btn" to="/posts">Back to posts</Link>
        </p>
      </div>
    );
  }

  const myName = localStorage.getItem("username") || "you";
  const health =
    form.topic === "menstrual" || form.topic === "hygiene";

  const selectedTopic = TOPIC_INFO[form.topic] || {
    emoji: "🌸",
    description: "Choose a topic that best describes what you'd like to share.",
    placeholder: "Write your story here...",
  };

  const change = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const openEmojiPicker = (field) => {
    const ref = field === "title" ? titleRef : bodyRef;
    const element = ref.current;

    if (element) {
      selectionRef.current = {
        start: element.selectionStart ?? element.value.length,
        end: element.selectionEnd ?? element.value.length,
      };
    }

    setEmojiFor((current) => current === field ? null : field);
  };

  const insertEmoji = (emoji) => {
    const field = emojiFor;
    if (!field) return;

    const ref = field === "title" ? titleRef : bodyRef;
    const element = ref.current;

    const { start, end } = selectionRef.current;
    const currentText = form[field];

    const newText =
      currentText.slice(0, start) +
      emoji +
      currentText.slice(end);

    setForm((prev) => ({
      ...prev,
      [field]: newText,
    }));

    const newCursor = start + emoji.length;

    selectionRef.current = {
      start: newCursor,
      end: newCursor,
    };

    setEmojiFor(null);

    requestAnimationFrame(() => {
      if (element) {
        element.focus();
        element.setSelectionRange(newCursor, newCursor);
      }
    });
  };

  const EmojiPicker = () => (
    <div className="create-emoji-picker">
      <div className="create-emoji-heading">
        <strong>Choose an emoji</strong>
        <button
          type="button"
          onClick={() => setEmojiFor(null)}
          aria-label="Close emoji picker"
        >
          ✕
        </button>
      </div>

      <div className="create-emoji-grid">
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
  );

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const post = editing
        ? await api(`/posts/${editId}/`, {
            method: "PATCH",
            auth: true,
            body: form,
          })
        : await api("/posts/", {
            method: "POST",
            auth: true,
            body: form,
          });

      nav(`/posts/${post.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <div className="create create-page">
      <div className="create-heading">
        <span className="create-eyebrow">YOUR SPACE, YOUR STORY</span>

        <h1>{editing ? "Edit your post" : "What's on your mind?"}</h1>

        <p className="meta">
          {editing
            ? "Make your changes below, then save your post."
            : "Every experience matters. Share your thoughts, celebrate a moment, ask a question or tell your story."}
        </p>
      </div>

      <form onSubmit={submit} className="create-form">
        <div className="create-field">
          <label htmlFor="t">Give your post a title</label>

          <input
            ref={titleRef}
            id="t"
            name="title"
            value={form.title}
            onChange={change}
            onSelect={(e) => {
              selectionRef.current = {
                start: e.target.selectionStart,
                end: e.target.selectionEnd,
              };
            }}
            placeholder="A few words to introduce your story..."
            maxLength={200}
            required
          />

          <div className="create-field-footer">
            <button
              type="button"
              className="create-emoji-trigger"
              onClick={() => openEmojiPicker("title")}
            >
              😊 Add emoji
            </button>

            <span>{form.title.length}/200</span>
          </div>

          {emojiFor === "title" && <EmojiPicker />}
        </div>

        <div className="create-field">
          <label htmlFor="c">Choose a topic</label>

          <select
            id="c"
            name="topic"
            value={form.topic}
            onChange={change}
          >
            {TOPICS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <div className="create-topic-info" aria-live="polite">
            <span className="create-topic-emoji" aria-hidden="true">
              {selectedTopic.emoji}
            </span>

            <div>
              <strong>{TOPICS.find((t) => t.value === form.topic)?.label || "Your topic"}</strong>
              <p>{selectedTopic.description}</p>
            </div>
          </div>
        </div>

        <div className="create-field">
          <label htmlFor="b">Tell your story</label>

          <textarea
            ref={bodyRef}
            id="b"
            name="body"
            value={form.body}
            onChange={change}
            onSelect={(e) => {
              selectionRef.current = {
                start: e.target.selectionStart,
                end: e.target.selectionEnd,
              };
            }}
            placeholder={selectedTopic.placeholder}
            rows={9}
            required
          />

          <div className="create-field-footer">
            <button
              type="button"
              className="create-emoji-trigger"
              onClick={() => openEmojiPicker("body")}
            >
              😊 Add emoji
            </button>
          </div>

          {emojiFor === "body" && <EmojiPicker />}
        </div>

        {health && (
          <div className="note">
            Please share your own experience, not medical advice.
            If you’re worried about your health, talk to a doctor.
          </div>
        )}

        <div className="create-anonymous">
          <div className="create-anonymous-text">
            <strong>Would you like to post anonymously?</strong>
            <p>
              Your identity will be hidden from other members.
            </p>
          </div>

          <input
            id="a"
            type="checkbox"
            name="is_anonymous"
            checked={form.is_anonymous}
            onChange={change}
          />
        </div>

        <p className="as-line">
          This post will appear as{" "}
          <strong>
            {form.is_anonymous ? "Anonymous" : myName}
          </strong>.
        </p>

        {error && (
          <p className="error" role="alert">{error}</p>
        )}

        <div className="create-actions">
          <button className="btn" type="submit" disabled={busy}>
            {busy
              ? editing ? "Saving…" : "Publishing…"
              : editing ? "Save changes" : "Publish post"}
          </button>

          <Link
            className="create-cancel"
            to={editing ? `/posts/${editId}` : "/posts"}
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
