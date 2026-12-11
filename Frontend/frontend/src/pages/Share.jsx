
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorText, isLoggedIn, timeAgo } from "../api.js";
import "../pages.css";
import "../share.css";

const CATEGORIES = [
  { value: "hair", label: "Hair" },
  { value: "nails", label: "Nails" },
  { value: "style", label: "Outfits" },
  { value: "books", label: "Books" },
  { value: "milestones", label: "Milestones" },
  { value: "hauls", label: "Hauls" },
  { value: "other", label: "Other" },
];

const SHARE_TYPES = [
  { value: "photo", label: "Photo", icon: "📸" },
  { value: "music", label: "Music", icon: "🎵" },
  { value: "podcast", label: "Podcast", icon: "🎙️" },
  { value: "book", label: "Book", icon: "📚" },
];

const EMOJIS = [
  "❤️", "🩷", "🧡", "💛", "💚", "💙", "💜", "🤍",
  "😂", "🤣", "🥹", "😭", "😊", "🥰", "😍", "😘",
  "✨", "🌸", "🌷", "🌻", "🦋", "🌈", "☀️", "🌙",
  "💪", "👏", "🙌", "🤗", "💃", "🎉", "🥳", "🏆",
  "💕", "💖", "💗", "💓", "💞", "💐", "🫶", "🙏",
  "📚", "🎓", "💼", "💰", "💡", "🔥", "⭐",
];

const categoryLabel = (value) =>
  CATEGORIES.find((c) => c.value === value)?.label ?? value;

const typeLabel = (value) =>
  SHARE_TYPES.find((t) => t.value === value)?.label ?? "Photo";

const MAX_MB = 5;
const CAPTION_LIMIT = 150;

const EMPTY = {
  share_type: "photo",
  caption: "",
  category: CATEGORIES[0].value,
  alt: "",
  title: "",
  creator: "",
  external_url: "",
  anon: false,
};

/* ==========================================
   PHOTO VIEWER
========================================== */

function PhotoViewer({
  item,
  onClose,
  onChanged,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
}) {
  const nav = useNavigate();
  const [likeError, setLikeError] = useState("");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();

      if (e.key === "ArrowLeft" && hasPrevious) {
        onPrevious();
      }

      if (e.key === "ArrowRight" && hasNext) {
        onNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, onPrevious, onNext, hasPrevious, hasNext]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const like = async () => {
    if (!isLoggedIn()) {
      onClose();
      nav("/login");
      return;
    }

    setLikeError("");

    try {
      const response = await api(`/shares/${item.id}/like/`, {
        method: "POST",
        auth: true,
        body: {},
      });

      onChanged({
        ...item,
        likes: response.likes,
        i_liked: response.i_liked,
      });
    } catch (err) {
      setLikeError(errorText(err));
    }
  };

  return (
    <div
      className="shx-viewer-overlay"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="shx-viewer"
        role="dialog"
        aria-modal="true"
        aria-label="Photo viewer"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="shx-viewer-close"
          onClick={onClose}
          aria-label="Close photo viewer"
        >
          ×
        </button>

        <div className="shx-viewer-image-area">
          {hasPrevious && (
            <button
              type="button"
              className="shx-viewer-arrow shx-viewer-prev"
              onClick={onPrevious}
              aria-label="Previous photo"
            >
              ‹
            </button>
          )}

          <img
            className="shx-viewer-image"
            src={item.image}
            alt={
              item.alt_text ||
              item.caption ||
              "Community photo"
            }
          />

          {hasNext && (
            <button
              type="button"
              className="shx-viewer-arrow shx-viewer-next"
              onClick={onNext}
              aria-label="Next photo"
            >
              ›
            </button>
          )}
        </div>

        <div className="shx-viewer-details">
          <div className="shx-viewer-meta">
            <span className="shx-viewer-category">
              {categoryLabel(item.category)}
            </span>

            <span className="shx-viewer-author">
              By {item.author}
              {item.is_mine && " (you)"}
              {" · "}
              {timeAgo(item.created)}
            </span>
          </div>

          {item.caption && (
            <p className="shx-viewer-caption">
              {item.caption}
            </p>
          )}

          <div className="shx-viewer-actions">
            <button
              type="button"
              className={`shx-like ${item.i_liked ? "liked" : ""}`}
              aria-pressed={!!item.i_liked}
              onClick={like}
            >
              <span aria-hidden="true">
                {item.i_liked ? "♥" : "♡"}
              </span>
              {item.likes}
              <span className="sr-only"> likes</span>
            </button>

            <span className="shx-viewer-hint">
              Use ← and → to browse
            </span>
          </div>

          {likeError && (
            <p className="shx-error" role="alert">
              {likeError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==========================================
   SHARE CARD
========================================== */

function ShareCard({
  item,
  onChanged,
  onDeleted,
  onPhotoClick,
}) {
  const nav = useNavigate();

  const [step, setStep] = useState("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [msg, setMsg] = useState("");

  const type = item.share_type || "photo";
  const isPhoto = type === "photo";

  const like = async () => {
    if (!isLoggedIn()) return nav("/login");

    setMsg("");

    try {
      const r = await api(`/shares/${item.id}/like/`, {
        method: "POST",
        auth: true,
        body: {},
      });

      onChanged({
        ...item,
        likes: r.likes,
        i_liked: r.i_liked,
      });
    } catch (err) {
      setMsg(errorText(err));
    }
  };

  const report = async () => {
    setMsg("");

    try {
      await api(`/shares/${item.id}/report/`, {
        method: "POST",
        auth: true,
        body: {},
      });

      setStep("reported");
    } catch (err) {
      setMsg(errorText(err));
      setStep("idle");
    }
  };

  const remove = async () => {
    setMsg("");

    try {
      await api(`/shares/${item.id}/`, {
        method: "DELETE",
        auth: true,
      });

      onDeleted(item.id);
    } catch (err) {
      setMsg(errorText(err));
      setConfirmDelete(false);
    }
  };

  return (
    <article className={`shx-card shx-card-${type}`}>
      {isPhoto ? (
        <div className="shx-image-wrap">
          {item.image ? (
            <button
              type="button"
              className="shx-image-button"
              onClick={() => onPhotoClick(item)}
              aria-label={`View photo shared by ${item.author}`}
            >
              <img
                className="shx-image"
                src={item.image}
                alt={
                  item.alt_text ||
                  item.caption ||
                  "Community photo"
                }
                loading="lazy"
              />

              <span className="shx-view-photo">
                View photo ↗
              </span>
            </button>
          ) : (
            <div className="shx-resource-placeholder">
              Photo unavailable
            </div>
          )}

          <span className="shx-image-category">
            {categoryLabel(item.category)}
          </span>
        </div>
      ) : (
        <div className={`shx-resource-header shx-resource-${type}`}>
          <span className="shx-resource-icon" aria-hidden="true">
            {type === "music"
              ? "🎵"
              : type === "podcast"
              ? "🎙️"
              : "📚"}
          </span>

          <span className="shx-resource-label">
            {typeLabel(type)}
          </span>
        </div>
      )}

      <div className="shx-card-body">
        {!isPhoto && (
          <div className="shx-resource-details">
            <h3 className="shx-resource-title">
              {item.title}
            </h3>

            {item.creator && (
              <p className="shx-resource-creator">
                {type === "music"
                  ? "Artist"
                  : type === "podcast"
                  ? "Host"
                  : "Author"}: {item.creator}
              </p>
            )}

            {item.external_url && (
              <a
                className="shx-resource-link"
                href={item.external_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {type === "book"
                  ? "Explore book"
                  : "Listen now"} ↗
              </a>
            )}
          </div>
        )}

        {item.caption && (
          <p className="shx-caption">
            {item.caption}
          </p>
        )}

        <p className="shx-author">
          By {item.author}
          {item.is_mine && " (you)"}
          <span>·</span>
          {timeAgo(item.created)}
        </p>

        <div className="shx-actions">
          <button
            type="button"
            className={`shx-like ${item.i_liked ? "liked" : ""}`}
            aria-pressed={!!item.i_liked}
            onClick={like}
          >
            <span aria-hidden="true">
              {item.i_liked ? "♥" : "♡"}
            </span>
            {item.likes}
            <span className="sr-only"> likes</span>
          </button>

          {item.is_mine ? (
            confirmDelete ? (
              <span className="shx-confirm">
                Delete this share?

                <button
                  type="button"
                  className="sh-linkbtn shx-danger"
                  onClick={remove}
                >
                  Yes
                </button>

                <button
                  type="button"
                  className="sh-linkbtn"
                  onClick={() => setConfirmDelete(false)}
                >
                  No
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="shx-report"
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </button>
            )
          ) : (
            <>
              {step === "idle" && (
                <button
                  type="button"
                  className="shx-report"
                  onClick={() =>
                    isLoggedIn()
                      ? setStep("confirm")
                      : nav("/login")
                  }
                >
                  Report
                </button>
              )}

              {step === "confirm" && (
                <span className="shx-confirm">
                  Report this share?

                  <button
                    type="button"
                    className="sh-linkbtn shx-danger"
                    onClick={report}
                  >
                    Yes
                  </button>

                  <button
                    type="button"
                    className="sh-linkbtn"
                    onClick={() => setStep("idle")}
                  >
                    No
                  </button>
                </span>
              )}

              {step === "reported" && (
                <span className="shx-reported" role="status">
                  Reported. A moderator will take a look.
                </span>
              )}
            </>
          )}
        </div>

        {msg && (
          <p className="shx-error" role="alert">
            {msg}
          </p>
        )}
      </div>
    </article>
  );
}

/* ==========================================
   MAIN SHARE PAGE
========================================== */

export default function Share() {
  const nav = useNavigate();

  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [tries, setTries] = useState(0);

  const [typeFilter, setTypeFilter] = useState("");
  const [filter, setFilter] = useState("");

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");

  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  // Photo viewer
  const [activePhotoId, setActivePhotoId] = useState(null);

  // Emoji picker and caption cursor
  const [emojiOpen, setEmojiOpen] = useState(false);
  const captionRef = useRef(null);
  const captionSelection = useRef({
    start: 0,
    end: 0,
  });

  const fileRef = useRef(null);

  /* LOAD SHARES */

  useEffect(() => {
    let stale = false;

    setItems(null);
    setLoadError("");

    api("/shares/", { auth: true })
      .then((data) => {
        if (!stale) setItems(data);
      })
      .catch((err) => {
        if (!stale) setLoadError(errorText(err));
      });

    return () => {
      stale = true;
    };
  }, [tries]);

  /* SUCCESS NOTICE */

  useEffect(() => {
    if (!notice) return;

    const t = setTimeout(() => setNotice(""), 6000);

    return () => clearTimeout(t);
  }, [notice]);

  /* PREVIEW CLEANUP */

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  /* FORM CHANGES */

  const change = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    if (name === "caption") {
      captionSelection.current = {
        start: e.target.selectionStart,
        end: e.target.selectionEnd,
      };
    }
  };

  const rememberCaptionCursor = (e) => {
    captionSelection.current = {
      start: e.target.selectionStart,
      end: e.target.selectionEnd,
    };
  };

  /* EMOJI PICKER */

  const openEmojiPicker = () => {
    if (captionRef.current) {
      captionSelection.current = {
        start: captionRef.current.selectionStart,
        end: captionRef.current.selectionEnd,
      };
    }

    setEmojiOpen((previous) => !previous);
  };

  const insertEmoji = (emoji) => {
    const textarea = captionRef.current;

    if (!textarea) return;

    const { start, end } = captionSelection.current;
    const currentCaption = form.caption;

    const updatedCaption =
      currentCaption.slice(0, start) +
      emoji +
      currentCaption.slice(end);

    if (updatedCaption.length > CAPTION_LIMIT) {
      setFormError(
        `Your caption cannot exceed ${CAPTION_LIMIT} characters.`
      );

      setEmojiOpen(false);
      return;
    }

    setForm((previous) => ({
      ...previous,
      caption: updatedCaption,
    }));

    setFormError("");
    setEmojiOpen(false);

    const newCursorPosition = start + emoji.length;

    captionSelection.current = {
      start: newCursorPosition,
      end: newCursorPosition,
    };

    requestAnimationFrame(() => {
      textarea.focus();

      textarea.setSelectionRange(
        newCursorPosition,
        newCursorPosition
      );
    });
  };

  /* PHOTO TYPE AND UPLOAD */

  const changeType = (e) => {
    const value = e.target.value;

    clearPhoto();
    setEmojiOpen(false);

    setForm((previous) => ({
      ...previous,
      share_type: value,
      category: CATEGORIES[0].value,
      alt: "",
    }));

    setFormError("");
  };

  const pickFile = (e) => {
    const f = e.target.files?.[0];

    if (!f) return;

    if (!f.type.startsWith("image/")) {
      setFormError(
        "Please choose an image file (JPG, PNG or WebP)."
      );

      e.target.value = "";
      return;
    }

    if (f.size > MAX_MB * 1024 * 1024) {
      setFormError(
        `That photo is too big. Please choose one under ${MAX_MB} MB.`
      );

      e.target.value = "";
      return;
    }

    if (preview) URL.revokeObjectURL(preview);

    setFormError("");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const clearPhoto = () => {
    if (preview) URL.revokeObjectURL(preview);

    setFile(null);
    setPreview("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  };

  /* CLOSE COMPOSER */

  const closeComposer = () => {
    clearPhoto();

    setForm(EMPTY);
    setFormError("");
    setEmojiOpen(false);

    captionSelection.current = {
      start: 0,
      end: 0,
    };

    setOpen(false);
  };

  /* SUBMIT SHARE */

  const submit = async (e) => {
    e.preventDefault();

    const isPhoto = form.share_type === "photo";

    if (isPhoto && !file) {
      return setFormError("Choose a photo to share.");
    }

    if (!isPhoto && !form.title.trim()) {
      return setFormError("Please enter a title.");
    }

    if (!isPhoto && !form.external_url.trim()) {
      return setFormError(
        "Please provide a link to the content."
      );
    }

    if (!form.caption.trim()) {
      return setFormError("Please add a caption.");
    }

    setFormError("");
    setBusy(true);

    try {
      const data = new FormData();

      data.append("share_type", form.share_type);
      data.append("caption", form.caption.trim());
      data.append(
        "is_anonymous",
        form.anon ? "true" : "false"
      );

      if (isPhoto) {
        data.append("image", file);
        data.append("category", form.category);
        data.append("alt_text", form.alt.trim());
      } else {
        data.append("title", form.title.trim());
        data.append("creator", form.creator.trim());
        data.append("external_url", form.external_url.trim());
      }

      const item = await api("/shares/", {
        method: "POST",
        auth: true,
        body: data,
      });

      setItems((previous) => [
        item,
        ...(previous || []),
      ]);

      closeComposer();

      setNotice(
        `Your ${typeLabel(form.share_type).toLowerCase()} has been shared. Thanks for contributing!`
      );
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  /* UPDATE AND DELETE SHARES */

  const replaceItem = (updated) => {
    setItems((previous) =>
      previous.map((i) =>
        i.id === updated.id ? updated : i
      )
    );
  };

  const removeItem = (id) => {
    setItems((previous) =>
      previous.filter((i) => i.id !== id)
    );

    if (activePhotoId === id) {
      setActivePhotoId(null);
    }
  };

  /* FILTERS */

  const selectType = (value) => {
    setTypeFilter(value);
    setFilter("");
  };

  const shown = items
    ? items.filter((i) => {
        const type = i.share_type || "photo";

        const matchesType =
          !typeFilter || type === typeFilter;

        const matchesCategory =
          !filter ||
          (type === "photo" && i.category === filter);

        return matchesType && matchesCategory;
      })
    : [];

  /* PHOTO VIEWER NAVIGATION */

  const photoItems = shown.filter(
    (item) =>
      (item.share_type || "photo") === "photo" &&
      item.image
  );

  const activePhotoIndex = photoItems.findIndex(
    (item) => item.id === activePhotoId
  );

  const activePhoto =
    activePhotoIndex >= 0
      ? photoItems[activePhotoIndex]
      : null;

  const closePhotoViewer = () => {
    setActivePhotoId(null);
  };

  const showPreviousPhoto = () => {
    if (activePhotoIndex > 0) {
      setActivePhotoId(
        photoItems[activePhotoIndex - 1].id
      );
    }
  };

  const showNextPhoto = () => {
    if (activePhotoIndex < photoItems.length - 1) {
      setActivePhotoId(
        photoItems[activePhotoIndex + 1].id
      );
    }
  };

  /* FORM LABELS */

  const isPhoto = form.share_type === "photo";

  const titlePlaceholder =
    form.share_type === "music"
      ? "e.g. Flowers"
      : form.share_type === "podcast"
      ? "e.g. The Mindset Mentor"
      : "e.g. Atomic Habits";

  const creatorLabel =
    form.share_type === "music"
      ? "Artist"
      : form.share_type === "podcast"
      ? "Host"
      : "Author";

  const creatorPlaceholder =
    form.share_type === "music"
      ? "Who performs this song?"
      : form.share_type === "podcast"
      ? "Who hosts this podcast?"
      : "Who wrote this book?";

  const contentLinkLabel =
    form.share_type === "book"
      ? "Book link"
      : form.share_type === "podcast"
      ? "Podcast link"
      : "Music link";

  /* ==========================================
     PAGE
  ========================================== */

  return (
    <main className="share-page">
      {/* HERO */}

      <section className="shx-hero">
        <div className="shx-hero-content">
          <span className="shx-eyebrow">
            HER SPACE COMMUNITY
          </span>

          <h1>
            Your moments.
            <br />
            Your <span>spotlight.</span>
          </h1>

          <p>
            From a fresh hairstyle to a favourite song, an inspiring
            podcast or a book worth recommending. Share the little
            things that make you, you.
          </p>

          {!open && (
            <button
              type="button"
              className="shx-hero-button"
              onClick={() =>
                isLoggedIn() ? setOpen(true) : nav("/login")
              }
            >
              <span aria-hidden="true">＋</span>
              Share something
            </button>
          )}
        </div>

        <div
          className="shx-hero-decoration"
          aria-hidden="true"
        >
          <span>♡</span>
          <span>✦</span>
          <span>✿</span>
        </div>
      </section>

      {/* NOTICE */}

      {notice && (
        <div className="shx-notice" role="status">
          <span aria-hidden="true">✓</span>
          {notice}
        </div>
      )}

      {/* COMPOSER */}

      {open && (
        <form className="shx-composer" onSubmit={submit}>
          <div className="shx-composer-heading">
            <div>
              <h2>Share something lovely</h2>
              <p>
                Give the community a little glimpse of what you love.
              </p>
            </div>

            <button
              type="button"
              className="shx-close"
              aria-label="Close form"
              onClick={closeComposer}
            >
              ×
            </button>
          </div>

          <div className="shx-form-field">
            <label htmlFor="share_type">
              What would you like to share?
            </label>

            <select
              id="share_type"
              name="share_type"
              value={form.share_type}
              onChange={changeType}
            >
              {SHARE_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.icon} {type.label}
                </option>
              ))}
            </select>
          </div>

          {isPhoto ? (
            <>
              <input
                id="photo"
                ref={fileRef}
                className="sh-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={pickFile}
              />

              {preview ? (
                <div className="shx-preview">
                  <img
                    src={preview}
                    alt="Preview of your photo"
                  />

                  <button
                    type="button"
                    className="shx-remove"
                    onClick={clearPhoto}
                  >
                    Remove photo
                  </button>
                </div>
              ) : (
                <label className="shx-drop" htmlFor="photo">
                  <span
                    className="shx-upload-icon"
                    aria-hidden="true"
                  >
                    ↑
                  </span>

                  <strong>Choose a photo to upload</strong>
                  <span>Click here to browse your device</span>

                  <small>
                    JPG, PNG or WebP · Up to {MAX_MB} MB
                  </small>
                </label>
              )}

              <div className="shx-form-field">
                <label htmlFor="category">
                  What's it about?
                </label>

                <select
                  id="category"
                  name="category"
                  value={form.category}
                  onChange={change}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="shx-form-field">
                <label htmlFor="alt">
                  Describe the photo <span>(optional)</span>
                </label>

                <input
                  id="alt"
                  name="alt"
                  value={form.alt}
                  onChange={change}
                  maxLength={200}
                  placeholder="For people who use screen readers"
                />
              </div>
            </>
          ) : (
            <>
              <div className="shx-form-field">
                <label htmlFor="title">
                  {form.share_type === "music"
                    ? "Song or album title"
                    : form.share_type === "podcast"
                    ? "Podcast title"
                    : "Book title"}
                </label>

                <input
                  id="title"
                  name="title"
                  value={form.title}
                  onChange={change}
                  maxLength={200}
                  placeholder={titlePlaceholder}
                  required
                />
              </div>

              <div className="shx-form-field">
                <label htmlFor="creator">
                  {creatorLabel} <span>(optional)</span>
                </label>

                <input
                  id="creator"
                  name="creator"
                  value={form.creator}
                  onChange={change}
                  maxLength={150}
                  placeholder={creatorPlaceholder}
                />
              </div>

              <div className="shx-form-field">
                <label htmlFor="external_url">
                  {contentLinkLabel}
                </label>

                <input
                  id="external_url"
                  name="external_url"
                  type="url"
                  value={form.external_url}
                  onChange={change}
                  maxLength={500}
                  placeholder="https://..."
                  required
                />

                <small className="shx-field-help">
                  Paste a link to the song, podcast or book.
                </small>
              </div>
            </>
          )}

          {/* CAPTION + EMOJI PICKER */}

          <div className="shx-form-field">
            <label htmlFor="caption">
              Why are you sharing this?
            </label>

            <textarea
              ref={captionRef}
              id="caption"
              name="caption"
              value={form.caption}
              maxLength={CAPTION_LIMIT}
              onChange={change}
              onSelect={rememberCaptionCursor}
              onKeyUp={rememberCaptionCursor}
              onClick={rememberCaptionCursor}
              onFocus={rememberCaptionCursor}
              placeholder={
                isPhoto
                  ? "Just got my hair done!"
                  : "I really enjoyed this and thought you might too..."
              }
              required
            />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
                marginTop: "9px",
              }}
            >
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={openEmojiPicker}
                aria-expanded={emojiOpen}
                aria-controls="shx-emoji-picker"
                style={{
                  border: "1px solid #f0dce3",
                  background: "#fff7fa",
                  color: "#98566a",
                  borderRadius: "20px",
                  padding: "8px 13px",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                😊 Add emoji
              </button>

              <span className="shx-counter">
                {form.caption.length}/{CAPTION_LIMIT}
              </span>
            </div>

            {emojiOpen && (
              <div
                id="shx-emoji-picker"
                role="group"
                aria-label="Choose an emoji"
                style={{
                  marginTop: "12px",
                  padding: "14px",
                  background: "#fff7fa",
                  border: "1px solid #f2d5e0",
                  borderRadius: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    marginBottom: "12px",
                  }}
                >
                  <strong
                    style={{
                      color: "#533b4a",
                      fontSize: "13px",
                    }}
                  >
                    Choose an emoji 💕
                  </strong>

                  <button
                    type="button"
                    onClick={() => setEmojiOpen(false)}
                    aria-label="Close emoji picker"
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#98566a",
                      fontSize: "19px",
                      cursor: "pointer",
                    }}
                  >
                    ×
                  </button>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(8, minmax(0, 1fr))",
                    gap: "7px",
                  }}
                >
                  {EMOJIS.map((emoji, index) => (
                    <button
                      key={`${emoji}-${index}`}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertEmoji(emoji)}
                      aria-label={`Insert ${emoji}`}
                      style={{
                        minWidth: 0,
                        minHeight: "37px",
                        display: "grid",
                        placeItems: "center",
                        border: "1px solid #f4e2e9",
                        borderRadius: "8px",
                        background: "#ffffff",
                        fontSize: "20px",
                        cursor: "pointer",
                        transition: "background .2s ease",
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ANONYMOUS OPTION */}

          <label className="shx-anonymous" htmlFor="anon">
            <input
              id="anon"
              type="checkbox"
              name="anon"
              checked={form.anon}
              onChange={change}
            />

            <span>
              <strong>Hide my name</strong>
              <small>
                Others will see “Anonymous”.
                {isPhoto &&
                  " Anyone who knows you could still recognise you in the photo."}
              </small>
            </span>
          </label>

          {/* GUIDELINE */}

          <div className="shx-guideline">
            <strong>A little reminder</strong>

            <p>
              {isPhoto
                ? "Only share photos you're comfortable with others seeing. Please don't post someone else's photo without permission. We remove location details from photos when you upload them."
                : "Share links from sources you trust. Make sure the content is appropriate for the community and respect the creator's work."}
            </p>
          </div>

          {formError && (
            <p className="shx-error" role="alert">
              {formError}
            </p>
          )}

          <div className="shx-form-actions">
            <button
              className="shx-submit"
              type="submit"
              disabled={busy}
            >
              {busy
                ? "Sharing…"
                : `Share ${typeLabel(form.share_type).toLowerCase()}`}
            </button>

            <button
              className="shx-cancel"
              type="button"
              onClick={closeComposer}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* COMMUNITY GALLERY */}

      <section className="shx-content">
        <div className="shx-section-heading">
          <div>
            <span className="shx-section-eyebrow">
              THE COMMUNITY GALLERY
            </span>

            <h2>A little inspiration wall</h2>

            <p>
              Discover what everyone has been sharing.
              Leave some love along the way.
            </p>
          </div>

          {items && (
            <span className="shx-total">
              {shown.length}{" "}
              {shown.length === 1 ? "share" : "shares"}
            </span>
          )}
        </div>

        {/* TYPE FILTERS */}

        <div
          className="shx-filters"
          role="group"
          aria-label="Filter by content type"
        >
          <button
            type="button"
            className={typeFilter === "" ? "active" : ""}
            aria-pressed={typeFilter === ""}
            onClick={() => selectType("")}
          >
            All
          </button>

          {SHARE_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              className={
                typeFilter === type.value ? "active" : ""
              }
              aria-pressed={typeFilter === type.value}
              onClick={() => selectType(type.value)}
            >
              {type.icon} {type.label}s
            </button>
          ))}
        </div>

        {/* CATEGORY FILTERS */}

        {(!typeFilter || typeFilter === "photo") && (
          <div
            className="shx-filters shx-category-filters"
            role="group"
            aria-label="Filter photos by category"
          >
            <button
              type="button"
              className={filter === "" ? "active" : ""}
              aria-pressed={filter === ""}
              onClick={() => setFilter("")}
            >
              All categories
            </button>

            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                className={
                  filter === c.value ? "active" : ""
                }
                aria-pressed={filter === c.value}
                onClick={() => setFilter(c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {/* ERRORS */}

        {loadError && (
          <p className="error" role="alert">
            {loadError}{" "}

            <button
              type="button"
              className="linkbtn"
              onClick={() =>
                setTries((previous) => previous + 1)
              }
            >
              Try again
            </button>
          </p>
        )}

        {/* LOADING */}

        {!loadError && items === null && (
          <p className="shx-state" role="status">
            Loading shares…
          </p>
        )}

        {/* EMPTY STATE */}

        {items && shown.length === 0 && (
          <div className="shx-empty">
            <span aria-hidden="true">♡</span>

            <h3>
              {filter
                ? `No ${categoryLabel(filter).toLowerCase()} photos yet`
                : typeFilter
                ? `No ${typeLabel(typeFilter).toLowerCase()} shares yet`
                : "The gallery is waiting for you"}
            </h3>

            <p>
              {filter
                ? "There aren't any photos in this category just yet."
                : "Be the first to share something with the community."}
            </p>

            {!open && (
              <button
                type="button"
                onClick={() =>
                  isLoggedIn() ? setOpen(true) : nav("/login")
                }
              >
                Share something
              </button>
            )}
          </div>
        )}

        {/* SHARE CARDS */}

        {items && shown.length > 0 && (
          <div className="shx-grid">
            {shown.map((i) => (
              <ShareCard
                key={i.id}
                item={i}
                onChanged={replaceItem}
                onDeleted={removeItem}
                onPhotoClick={(photo) =>
                  setActivePhotoId(photo.id)
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* FULL-SIZE PHOTO VIEWER */}

      {activePhoto && (
        <PhotoViewer
          item={activePhoto}
          onClose={closePhotoViewer}
          onChanged={replaceItem}
          onPrevious={showPreviousPhoto}
          onNext={showNextPhoto}
          hasPrevious={activePhotoIndex > 0}
          hasNext={activePhotoIndex < photoItems.length - 1}
        />
      )}
    </main>
  );
}
