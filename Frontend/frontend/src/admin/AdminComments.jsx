
import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "../api.js";

export default function AdminComments() {
  const [comments, setComments] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadComments = useCallback(async (term = "") => {
    setLoading(true);
    setError("");

    try {
      const query = term.trim()
        ? `?search=${encodeURIComponent(term.trim())}`
        : "";

      const data = await api(`/admin/comments/${query}`, {
        auth: true,
      });

      setComments(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  async function deleteComment(comment) {
    if (!window.confirm(
      "Delete this comment? This action cannot be undone."
    )) return;

    setBusyId(comment.id);
    setError("");
    setMessage("");

    try {
      await api(`/admin/comments/${comment.id}/`, {
        method: "DELETE",
        auth: true,
      });

      setMessage("Comment deleted successfully.");
      await loadComments(search);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  function handleSearch(event) {
    event.preventDefault();
    loadComments(search);
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">COMMUNITY MODERATION</p>
          <h1>Comments</h1>
          <p>Review and moderate comments posted by members.</p>
        </div>

        <span className="admin-post-count">
          {comments.length} comments
        </span>
      </div>

      <form className="admin-member-search" onSubmit={handleSearch}>
        <input
          type="search"
          placeholder="Search comment, member or post..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <button type="submit" disabled={loading}>Search</button>

        <button
          type="button"
          className="admin-secondary-button"
          onClick={() => {
            setSearch("");
            loadComments("");
          }}
        >
          Clear
        </button>
      </form>

      {error && <div className="admin-error">{error}</div>}
      {message && <div className="admin-success">{message}</div>}

      {loading ? (
        <div className="admin-empty">Loading comments...</div>
      ) : comments.length === 0 ? (
        <div className="admin-empty">No comments found.</div>
      ) : (
        <div className="admin-moderation-list">
          {comments.map((comment) => (
            <article className="admin-moderation-card" key={comment.id}>
              <div className="admin-moderation-heading">
                <div>
                  <strong>
                    {comment.username || "Community member"}
                  </strong>
                  <small>
                    On: {comment.post_title || `Post #${comment.post}`}
                  </small>
                </div>

                <small>
                  {comment.created
                    ? new Date(comment.created).toLocaleString()
                    : ""}
                </small>
              </div>

              <p className="admin-comment-body">{comment.body}</p>

              <button
                className="admin-delete-button"
                disabled={busyId === comment.id}
                onClick={() => deleteComment(comment)}
              >
                {busyId === comment.id ? "Deleting..." : "Delete comment"}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
