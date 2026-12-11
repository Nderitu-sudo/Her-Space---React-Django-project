
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api, errorText, isLoggedIn, topicLabel } from "../api.js";
import "../profile.css";
import MyShares from "./MyShares.jsx";
import MyTickets from "./MyTickets.jsx";

const BIO_LIMIT = 200;

export default function Profile() {
  const loggedIn = isLoggedIn();

  const [me, setMe] = useState(null);
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState("loading");
  const [confirming, setConfirming] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState("");
  const [draftPublic, setDraftPublic] = useState(true);

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarLoading, setAvatarLoading] = useState(false);

  useEffect(() => {
    if (!loggedIn) return;

    let stale = false;

    Promise.all([
      api("/me/", { auth: true }),
      api("/posts/mine/", { auth: true }),
    ])
      .then(([profile, myPosts]) => {
        if (!stale) {
          setMe(profile);
          setPosts(Array.isArray(myPosts) ? myPosts : []);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!stale) setStatus("error");
      });

    return () => {
      stale = true;
    };
  }, [loggedIn]);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview("");
      return;
    }

    const preview = URL.createObjectURL(avatarFile);
    setAvatarPreview(preview);

    return () => URL.revokeObjectURL(preview);
  }, [avatarFile]);

  const remove = async (id) => {
    setMsg("");

    try {
      await api(`/posts/${id}/`, {
        method: "DELETE",
        auth: true,
      });

      setPosts((current) => current.filter((post) => post.id !== id));
      setMsg("Story deleted successfully.");
    } catch (err) {
      setMsg(errorText(err));
    }

    setConfirming(null);
  };

  const saveBio = async (e) => {
    e.preventDefault();
    setMsg("");

    try {
      const response = await api("/me/", {
        method: "PATCH",
        auth: true,
        body: {
          bio: draft,
          is_public: draftPublic,
        },
      });

      setMe((current) => ({ ...current, ...response }));
      setEditing(false);
      setMsg("Profile updated successfully.");
    } catch (err) {
      setMsg(errorText(err));
    }
  };

  const uploadAvatar = async () => {
    if (!avatarFile) {
      setMsg("Please choose a photo first.");
      return;
    }

    setMsg("");
    setAvatarLoading(true);

    try {
      const formData = new FormData();
      formData.append("avatar", avatarFile);

      const response = await api("/me/", {
        method: "PATCH",
        auth: true,
        body: formData,
      });

      setMe((current) => ({ ...current, ...response }));
      setAvatarFile(null);
      setMsg("Profile picture updated successfully.");
    } catch (err) {
      setMsg(errorText(err));
    } finally {
      setAvatarLoading(false);
    }
  };

  const removeAvatar = async () => {
    setMsg("");
    setAvatarLoading(true);

    try {
      const response = await api("/me/", {
        method: "PATCH",
        auth: true,
        body: { avatar: null },
      });

      setMe((current) => ({ ...current, ...response }));
      setAvatarFile(null);
      setMsg("Profile picture removed.");
    } catch (err) {
      setMsg(errorText(err));
    } finally {
      setAvatarLoading(false);
    }
  };

  if (!loggedIn) {
    return (
      <main className="pf pf-logged-out">
        <div className="pf-empty">
          <span className="pf-empty-icon" aria-hidden="true">♡</span>
          <h1>Your space starts here.</h1>
          <p>Log in to see your profile, stories and community activity.</p>
          <Link className="btn" to="/login">Log in</Link>
        </div>
      </main>
    );
  }

  if (status === "loading") {
    return (
      <main className="pf">
        <div className="pf-loading" role="status">
          <span className="pf-spinner" />
          <p>Getting your space ready…</p>
        </div>
      </main>
    );
  }

  if (status === "error" || !me) {
    return (
      <main className="pf">
        <div className="pf-error" role="alert">
          <h2>We couldn’t load your profile.</h2>
          <p>Please check your connection and try again.</p>
        </div>
      </main>
    );
  }

  const joined = me.joined
    ? new Date(me.joined).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
      })
    : "Recently";

  const meTooTotal = posts.reduce(
    (sum, post) => sum + (Number(post.me_too) || 0),
    0
  );

  const displayedAvatar = avatarPreview || me.avatar;
  const username = me.username || "Member";
  const successMessage =
    msg.includes("successfully") || msg.includes("removed");

  return (
    <main className="pf">
      <div className="pf-heading">
        <div>
          <span className="pf-eyebrow">YOUR PERSONAL SPACE</span>
          <h1>My profile</h1>
          <p>Manage your profile and keep track of what you've shared.</p>
        </div>

        <Link className="pf-create-btn" to="/create">
          <span aria-hidden="true">＋</span>
          Write a story
        </Link>
      </div>

      {msg && (
        <div
          className={`pf-message ${successMessage ? "success" : "failure"}`}
          role="status"
        >
          <span aria-hidden="true">{successMessage ? "✓" : "!"}</span>
          {msg}
          <button
            type="button"
            onClick={() => setMsg("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {/* PROFILE CARD */}
      <section className="pf-card" aria-label="Your profile information">
        <div className="pf-cover">
          <div className="pf-cover-decoration pf-cover-decoration-one" />
          <div className="pf-cover-decoration pf-cover-decoration-two" />
          <span className="pf-cover-caption">A little space to be yourself.</span>
        </div>

        <div className="pf-card-content">
          <div className="pf-profile-top">
            <div className="pf-avatar-area">
              <div className="pf-avatar-wrap">
                {displayedAvatar ? (
                  <img
                    src={displayedAvatar}
                    alt={`${username}'s profile`}
                    className="pf-avatar-img"
                  />
                ) : (
                  <div className="pf-avatar" aria-label="No profile picture">
                    {username[0].toUpperCase()}
                  </div>
                )}
              </div>

              <div className="pf-avatar-actions">
                <label className="pf-upload-label" htmlFor="avatar-upload">
                  <span aria-hidden="true">📷</span>
                  {avatarFile ? "Choose another" : "Change photo"}
                </label>

                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;

                    if (file && file.size > 5 * 1024 * 1024) {
                      setMsg("Please choose an image smaller than 5 MB.");
                      e.target.value = "";
                      return;
                    }

                    setAvatarFile(file);
                    setMsg("");
                  }}
                  hidden
                />

                {avatarFile && (
                  <div className="pf-avatar-controls">
                    <button
                      type="button"
                      className="pf-mini-btn primary"
                      onClick={uploadAvatar}
                      disabled={avatarLoading}
                    >
                      {avatarLoading ? "Uploading…" : "Save photo"}
                    </button>

                    <button
                      type="button"
                      className="pf-mini-btn"
                      onClick={() => setAvatarFile(null)}
                      disabled={avatarLoading}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {!avatarFile && me.avatar && (
                  <button
                    type="button"
                    className="pf-remove-photo"
                    onClick={removeAvatar}
                    disabled={avatarLoading}
                  >
                    {avatarLoading ? "Removing…" : "Remove photo"}
                  </button>
                )}
              </div>
            </div>

            <div className="pf-profile-actions">
              {!editing && (
                <button
                  type="button"
                  className="pf-secondary-btn"
                  onClick={() => {
                    setDraft(me.bio || "");
                    setDraftPublic(me.is_public ?? true);
                    setEditing(true);
                    setMsg("");
                  }}
                >
                  <span aria-hidden="true">✎</span>
                  Edit profile
                </button>
              )}

              <Link className="pf-primary-btn" to="/create">
                <span aria-hidden="true">＋</span>
                Write a story
              </Link>

              <Link className="pf-secondary-btn" to="/cycle">
                <span aria-hidden="true">♡</span>
                My cycle
                <span className="pf-private-tag">Private</span>
              </Link>
            </div>
          </div>

          <div className="pf-identity">
            <span className="pf-member-label">HER SPACE MEMBER</span>
            <h2>{username}</h2>
            <p className="pf-joined">
              <span aria-hidden="true">♡</span>
              Member since {joined}
            </p>
          </div>

          {editing ? (
            <form className="pf-edit" onSubmit={saveBio}>
              <div className="pf-edit-heading">
                <div>
                  <h3>Edit your profile</h3>
                  <p>Let the community know a little about you.</p>
                </div>
                <span className="pf-edit-icon" aria-hidden="true">✎</span>
              </div>

              <label htmlFor="bio">About you</label>

              <textarea
                id="bio"
                value={draft}
                maxLength={BIO_LIMIT}
                onChange={(e) => setDraft(e.target.value)}
                rows={4}
                placeholder="Tell other members a little about yourself..."
              />

              <div className="pf-character-count">
                {draft.length}/{BIO_LIMIT} characters
              </div>

              <label className="pf-visibility-option" htmlFor="pub">
                <input
                  id="pub"
                  type="checkbox"
                  checked={draftPublic}
                  onChange={(e) => setDraftPublic(e.target.checked)}
                />
                <span className="pf-custom-check" />
                <span>
                  <strong>Make my profile discoverable</strong>
                  <small>
                    Let other members find your profile. Anonymous posts are
                    never shown on it.
                  </small>
                </span>
              </label>

              <div className="pf-edit-foot">
                <button
                  type="button"
                  className="pf-secondary-btn"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="pf-primary-btn">
                  Save changes
                </button>
              </div>
            </form>
          ) : (
            <div className="pf-bio-area">
              <span className="pf-about-label">ABOUT ME</span>
              <p className="pf-bio">
                {me.bio || "Your story is still being written. Add a short bio so other members can get to know you."}
              </p>

              <div className="pf-visibility-status">
                <span className={`pf-visibility-dot ${me.is_public ? "public" : "private"}`} />
                {me.is_public ? "Profile discoverable" : "Profile not discoverable"}
              </div>
            </div>
          )}

          <div className="pf-stats">
            <div className="pf-stat">
              <span className="pf-stat-icon">✎</span>
              <div>
                <strong>{posts.length}</strong>
                <span>Stories shared</span>
              </div>
            </div>

            <div className="pf-stat-divider" />

            <div className="pf-stat">
              <span className="pf-stat-icon">♡</span>
              <div>
                <strong>{meTooTotal}</strong>
                <span>Me toos received</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pf-extra-section" aria-label="Your shares">
        <div className="pf-section-heading">
          <div>
            <span className="pf-eyebrow">YOUR COMMUNITY FINDS</span>
            <h2>My Activity</h2>
            <p>Inspiration and things you've shared with other members.</p>
          </div>
        </div>
        <MyShares />
      </section>

      {/* MY STORIES */}
      <section className="pf-section" aria-labelledby="stories-heading">
        <div className="pf-section-heading">
          <div>
            <span className="pf-eyebrow">YOUR VOICE MATTERS</span>
            <h2 id="stories-heading">My stories</h2>
            <p>Your thoughts, experiences and moments shared with the community.</p>
          </div>

          <Link className="pf-text-link" to="/create">
            Share something <span aria-hidden="true">→</span>
          </Link>
        </div>

        {posts.length === 0 ? (
          <div className="pf-empty">
            <div className="pf-empty-icon" aria-hidden="true">♡</div>
            <h3>Your story starts here.</h3>
            <p>
              You haven't shared anything yet. Whenever you're ready,
              your experience has a place here.
            </p>
            <Link className="pf-primary-btn" to="/create">
              Write your first story
            </Link>
          </div>
        ) : (
          <div className="pf-list">
            {posts.map((post) => (
              <article className="pf-post" key={post.id}>
                <div className="pf-post-top">
                  <div className="pf-post-tags">
                    <span className="pf-topic-tag">
                      {topicLabel(post.topic)}
                    </span>

                    {post.is_anonymous && (
                      <span className="pf-anon-tag">
                        <span aria-hidden="true">◉</span>
                        Anonymous
                      </span>
                    )}
                  </div>

                  <span className="pf-post-reactions">
                    <span aria-hidden="true">♡</span>
                    {Number(post.me_too) || 0} me too
                  </span>
                </div>

                <h3>
                  <Link to={`/posts/${post.id}`}>{post.title}</Link>
                </h3>

                <p className="pf-post-visibility">
                  {post.is_anonymous
                    ? "Only you can see that this story is yours."
                    : "Shared with the community"}
                </p>

                <div className="pf-post-footer">
                  {confirming === post.id ? (
                    <div
                      role="group"
                      aria-label="Confirm story deletion"
                      className="pf-confirm"
                    >
                      <span>Delete this story permanently?</span>

                      <button
                        type="button"
                        className="pf-delete-confirm"
                        onClick={() => remove(post.id)}
                      >
                        Yes, delete
                      </button>

                      <button
                        type="button"
                        className="pf-cancel-confirm"
                        onClick={() => setConfirming(null)}
                      >
                        Keep it
                      </button>
                    </div>
                  ) : (
                    <div className="pf-post-actions">
                      <Link to={`/create?edit=${post.id}`}>
                        <span aria-hidden="true">✎</span> Edit story
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setConfirming(post.id);
                          setMsg("");
                        }}
                      >
                        <span aria-hidden="true">⌫</span> Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* OTHER PROFILE SECTIONS */}
      

      <section className="pf-extra-section" aria-label="Your event tickets">
        <div className="pf-section-heading">
          <div>
            <span className="pf-eyebrow">YOUR EXPERIENCES</span>
            <h2>My tickets</h2>
            <p>Keep track of your event bookings and tickets.</p>
          </div>
        </div>
        <MyTickets />
      </section>
    </main>
  );
}
