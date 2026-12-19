
import { useEffect, useState } from "react";
import { api } from "../api.js";

const initialForm = {
  title: "",
  body: "",
  topic: "general",
  is_anonymous: false,
};

const topics = [
  { value: "general", label: "General" },
  { value: "menstrual", label: "Menstrual health" },
  { value: "hygiene", label: "Hygiene & wellbeing" },
  { value: "career", label: "Career" },
  { value: "education", label: "Education" },
  { value: "opinions", label: "Opinions" },
];

export default function AdminPosts() {
  const [form, setForm] = useState(initialForm);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadPosts() {
    setLoading(true);
    setError("");

    try {
      const data = await api("/posts/", {
        auth: true,
      });

      setPosts(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (err) {
      setError(
        err.message || "Could not load community posts."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  function updateField(e) {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await api("/posts/", {
        method: "POST",
        body: form,
        auth: true,
      });

      setForm(initialForm);
      setMessage("Post published successfully.");

      await loadPosts();
    } catch (err) {
      setError(
        err.message || "Could not publish the post."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(post) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${post.title}"? This will also delete its comments and reactions.`
    );

    if (!confirmed) return;

    setDeletingId(post.id);
    setError("");
    setMessage("");

    try {
      await api(`/posts/${post.id}/`, {
        method: "DELETE",
        auth: true,
      });

      setPosts((previous) =>
        previous.filter((item) => item.id !== post.id)
      );

      setMessage("Post deleted successfully.");
    } catch (err) {
      setError(
        err.message || "Could not delete this post."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function formatDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-KE", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="admin-page">

      <div className="admin-page-heading">
        <h1>Community posts</h1>
        <p>
          Create announcements, share updates and manage
          conversations across the Her Space community.
        </p>
      </div>

      {/* CREATE POST */}
      <form
        className="admin-editor"
        onSubmit={handleSubmit}
      >
        <h2>Create a community post</h2>

        <label htmlFor="post-title">Post title</label>

        <input
          id="post-title"
          name="title"
          value={form.title}
          onChange={updateField}
          placeholder="Enter a post title"
          maxLength={200}
          required
        />

        <label htmlFor="post-topic">Choose a topic</label>

        <select
          id="post-topic"
          name="topic"
          value={form.topic}
          onChange={updateField}
        >
          {topics.map((topic) => (
            <option
              key={topic.value}
              value={topic.value}
            >
              {topic.label}
            </option>
          ))}
        </select>

        <label htmlFor="post-body">Post content</label>

        <textarea
          id="post-body"
          name="body"
          value={form.body}
          onChange={updateField}
          placeholder="What would you like to share with the community?"
          rows={7}
          required
        />

        <label className="admin-checkbox-label">
          <input
            type="checkbox"
            name="is_anonymous"
            checked={form.is_anonymous}
            onChange={updateField}
          />
          Publish anonymously
        </label>

        {error && (
          <p className="admin-error">{error}</p>
        )}

        {message && (
          <p className="admin-success">{message}</p>
        )}

        <button
          type="submit"
          className="admin-primary-button"
          disabled={saving}
        >
          {saving ? "Publishing..." : "Publish post"}
        </button>
      </form>

      {/* MANAGE POSTS */}
      <section className="admin-editor">
        <div className="admin-posts-heading">
          <div>
            <h2>Published community posts</h2>
            <p>Review and manage posts shared by members.</p>
          </div>

          <span className="admin-post-count">
            {posts.length} posts
          </span>
        </div>

        {loading ? (
          <p className="admin-empty">Loading posts...</p>
        ) : posts.length === 0 ? (
          <p className="admin-empty">
            No community posts available yet.
          </p>
        ) : (
          <div className="admin-post-list">

            {posts.map((post) => (
              <article
                className="admin-post-item"
                key={post.id}
              >
                <div className="admin-post-content">

                  <div className="admin-post-meta">
                    <span className="admin-post-topic">
                      {post.topic}
                    </span>

                    <span>
                      {formatDate(post.created)}
                    </span>
                  </div>

                  <h3>{post.title}</h3>

                  <p className="admin-post-body">
                    {post.body}
                  </p>

                  <p className="admin-post-author">
                    Posted by:{" "}
                    {post.is_anonymous
                      ? "Anonymous member"
                      : post.author || "Community member"}
                  </p>

                </div>

                <button
                  type="button"
                  className="admin-delete-button"
                  onClick={() => handleDelete(post)}
                  disabled={deletingId === post.id}
                >
                  {deletingId === post.id
                    ? "Deleting..."
                    : "Delete post"}
                </button>

              </article>
            ))}

          </div>
        )}
      </section>

    </div>
  );
}
