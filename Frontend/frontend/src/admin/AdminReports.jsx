
import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "../api.js";

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await api("/admin/reports/", { auth: true });
      setReports(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  async function updateStatus(id, action) {
    const label = action === "review"
      ? "mark this report as reviewed"
      : "dismiss this report";

    if (!window.confirm(`Are you sure you want to ${label}?`)) return;

    setBusyId(id);
    setError("");
    setMessage("");

    try {
      const result = await api(
        `/admin/reports/${id}/${action}/`,
        { method: "POST", auth: true }
      );

      setMessage(result.detail);
      await loadReports();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  function reportedContent(report) {
    if (report.post) {
      return `Post: ${report.post_title || `#${report.post}`}`;
    }

    if (report.comment) {
      return `Comment: ${report.comment_text || `#${report.comment}`}`;
    }

    if (report.share) {
      return `Share: ${report.share_title || `#${report.share}`}`;
    }

    return "Content unavailable";
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">COMMUNITY MODERATION</p>
          <h1>Reports</h1>
          <p>Review content reported by Her Space members.</p>
        </div>

        <span className="admin-post-count">
          {reports.length} reports
        </span>
      </div>

      {error && <div className="admin-error">{error}</div>}
      {message && <div className="admin-success">{message}</div>}

      {loading ? (
        <div className="admin-empty">Loading reports...</div>
      ) : reports.length === 0 ? (
        <div className="admin-empty">
          No reports have been submitted.
        </div>
      ) : (
        <div className="admin-moderation-list">
          {reports.map((report) => (
            <article className="admin-moderation-card" key={report.id}>
              <div className="admin-moderation-heading">
                <div>
                  <strong>Report #{report.id}</strong>
                  <small>
                    Reported by {report.reporter_username || "Member"}
                  </small>
                </div>

                <span className={`admin-status admin-report-${report.status}`}>
                  {report.status}
                </span>
              </div>

              <p>
                <strong>Reported content:</strong>{" "}
                {reportedContent(report)}
              </p>

              <p>
                <strong>Reason:</strong>{" "}
                {report.reason || "No reason provided."}
              </p>

              <small>
                {report.created
                  ? new Date(report.created).toLocaleString()
                  : ""}
              </small>

              {report.status === "pending" && (
                <div className="admin-moderation-actions">
                  <button
                    className="admin-action-button"
                    disabled={busyId === report.id}
                    onClick={() => updateStatus(report.id, "review")}
                  >
                    Mark reviewed
                  </button>

                  <button
                    className="admin-secondary-button"
                    disabled={busyId === report.id}
                    onClick={() => updateStatus(report.id, "dismiss")}
                  >
                    Dismiss report
                  </button>
                </div>
              )}

              {busyId === report.id && <small>Updating...</small>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
