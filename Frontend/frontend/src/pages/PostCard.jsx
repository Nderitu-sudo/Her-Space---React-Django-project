
import { Link } from "react-router-dom";
import { topicLabel, timeAgo } from "../api.js";

export default function PostCard({ post }) {
  const excerpt =
    post.body.length > 160
      ? post.body.slice(0, 160) + "…"
      : post.body;

  const authorInitial = (post.author || "?").charAt(0).toUpperCase();

  return (
    <article className="feed-item">
      {/* Post labels */}
      <div className="feed-top">
        <div className="feed-tags">
          <span className="tag">
            {topicLabel(post.topic)}
          </span>

          {post.is_anonymous && (
            <span className="tag anon">
              Anonymous
            </span>
          )}
        </div>

        <span className="feed-heart" aria-hidden="true">
          ♡
        </span>
      </div>

      {/* Post title */}
      <h2 className="feed-title">
        <Link to={`/posts/${post.id}`}>
          {post.title}
        </Link>
      </h2>

      {/* Author details */}
      <div className="feed-author-row">
        {!post.is_anonymous && (
          <div className="feed-author-avatar">
            {post.author_avatar ? (
              <img
                src={post.author_avatar}
                alt={`${post.author}'s profile`}
                loading="lazy"
              />
            ) : (
              <span>{authorInitial}</span>
            )}
          </div>
        )}

        <p className="meta feed-author-info">
          <span className="feed-author">
            {post.is_anonymous
              ? "Anonymous member"
              : `By ${post.author}`}
          </span>

          <span className="feed-meta-dot">·</span>

          <span>{timeAgo(post.created)}</span>
        </p>
      </div>

      {/* Post excerpt */}
      <p className="feed-body">
        {excerpt}
      </p>

      {/* Engagement footer */}
      <div className="feed-footer">
        <div className="feed-acts">
          <span className="feed-stat">
            <span aria-hidden="true">♡</span>
            {post.me_too} me too
          </span>

          <span className="feed-stat">
            <span aria-hidden="true">▢</span>
            {post.comment_count}{" "}
            {post.comment_count === 1 ? "comment" : "comments"}
          </span>
        </div>

        <Link
          to={`/posts/${post.id}`}
          className="feed-read-more"
        >
          Read discussion <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
