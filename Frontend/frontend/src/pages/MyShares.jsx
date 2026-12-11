
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api.js";
import "../profile-extras.css";

const TYPE_DETAILS = {
  photo: { label: "Photo", icon: "📸" },
  music: { label: "Music", icon: "🎵" },
  podcast: { label: "Podcast", icon: "🎙️" },
  book: { label: "Book", icon: "📚" },
};

export default function MyShares() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    let stale = false;

    api("/shares/mine/", { auth: true })
      .then((data) => {
        if (!stale) {
          const results = Array.isArray(data)
            ? data
            : Array.isArray(data?.results)
              ? data.results
              : [];

          setItems(results);
        }
      })
      .catch((err) => {
        if (!stale) setError(errorText(err));
      });

    return () => {
      stale = true;
    };
  }, []);

  const remove = async (id) => {
    setError("");
    setDeleting(id);

    try {
      await api(`/shares/${id}/`, {
        method: "DELETE",
        auth: true,
      });

      setItems((current) =>
        (current || []).filter((share) => share.id !== id)
      );

      setConfirming(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <section className="pfx" aria-labelledby="pfx-shares">
      <div className="pfx-head">
        <div>
          <span className="pfx-eyebrow">YOUR INSPIRATION BOARD</span>
          <h2 id="pfx-shares">My shares</h2>
          <p className="pfx-description">
            Your photos, favourite music, podcasts and book recommendations.
          </p>
        </div>

        <Link className="pfx-add-btn" to="/share">
          <span aria-hidden="true">＋</span>
          Share something
        </Link>
      </div>

      {error && (
        <div className="pfx-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}

      {items === null && !error ? (
        <div className="pfx-loading" role="status">
          <span className="pfx-spinner" />
          <p>Loading your collection…</p>
        </div>
      ) : items && items.length === 0 ? (
        <div className="pfx-empty">
          <div className="pfx-empty-icon" aria-hidden="true">♡</div>
          <h3>Your collection starts here.</h3>
          <p>
            You haven't shared anything yet. Add a photo, song, podcast
            or book that you'd love the community to discover.
          </p>
          <Link className="pfx-add-btn" to="/share">
            <span aria-hidden="true">＋</span>
            Create your first share
          </Link>
        </div>
      ) : (
        <ul className="pfx-grid">
          {(items || []).map((share) => {
            const type = share.share_type || "photo";
            const details = TYPE_DETAILS[type] || TYPE_DETAILS.photo;
            const isPhoto = type === "photo";
            const isDeleting = deleting === share.id;

            return (
              <li
                key={share.id}
                className={`pfx-card ${isPhoto ? "pfx-photo-item" : "pfx-resource-item"}`}
              >
                {isPhoto ? (
                  share.image ? (
                    <div className="pfx-image-wrap">
                      <img
                        src={share.image}
                        alt={
                          share.alt_text ||
                          share.caption ||
                          "Shared photo"
                        }
                        loading="lazy"
                      />
                      {share.category && (
                        <span className="pfx-image-category">
                          {share.category}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="pfx-resource-cover pfx-resource-photo">
                      <span className="pfx-resource-icon">📸</span>
                      <span className="pfx-resource-type">Photo unavailable</span>
                    </div>
                  )
                ) : (
                  <div className={`pfx-resource-cover pfx-resource-${type}`}>
                    <span className="pfx-resource-decoration" aria-hidden="true">
                      ♡
                    </span>
                    <span className="pfx-resource-icon" aria-hidden="true">
                      {details.icon}
                    </span>
                    <span className="pfx-resource-type">
                      {details.label}
                    </span>
                  </div>
                )}

                <div className="pfx-share-body">
                  {!isPhoto && (
                    <>
                      <span className="pfx-content-type">
                        {details.label}
                      </span>

                      <h3 className="pfx-resource-title">
                        {share.title || "Untitled"}
                      </h3>

                      {share.creator && (
                        <p className="pfx-resource-creator">
                          {type === "music"
                            ? "Artist"
                            : type === "podcast"
                              ? "Host"
                              : "Author"}: {share.creator}
                        </p>
                      )}
                    </>
                  )}

                  {isPhoto && share.title && (
                    <h3 className="pfx-resource-title">{share.title}</h3>
                  )}

                  {share.caption && (
                    <p className="pfx-share-caption">{share.caption}</p>
                  )}

                  {share.external_url && !isPhoto && (
                    <a
                      className="pfx-resource-link"
                      href={share.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {type === "book" ? "Explore book" : "Listen now"}
                      <span aria-hidden="true"> ↗</span>
                    </a>
                  )}

                  <div className="pfx-share-meta">
                    <span>
                      <span aria-hidden="true">♡</span>
                      {share.likes ?? 0}{" "}
                      {(share.likes ?? 0) === 1 ? "like" : "likes"}
                    </span>

                    {share.is_anonymous && (
                      <span className="pfx-anonymous">
                        <span aria-hidden="true">◉</span>
                        Name hidden
                      </span>
                    )}
                  </div>

                  <div className="pfx-card-footer">
                    {confirming === share.id ? (
                      <div className="pfx-confirm" role="group" aria-label="Confirm delete">
                        <p>Delete this share permanently?</p>

                        <div>
                          <button
                            type="button"
                            className="pfx-delete-confirm"
                            onClick={() => remove(share.id)}
                            disabled={isDeleting}
                          >
                            {isDeleting ? "Deleting…" : "Yes, delete"}
                          </button>

                          <button
                            type="button"
                            className="pfx-cancel-confirm"
                            onClick={() => setConfirming(null)}
                            disabled={isDeleting}
                          >
                            Keep it
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="pfx-delete-btn"
                        onClick={() => setConfirming(share.id)}
                      >
                        <span aria-hidden="true">⌫</span>
                        Delete share
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
