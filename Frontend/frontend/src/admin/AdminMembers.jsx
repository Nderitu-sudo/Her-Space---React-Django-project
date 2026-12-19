
import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "../api.js";

export default function AdminMembers() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [isSuperuser, setIsSuperuser] = useState(false);

  const loadMembers = useCallback(async (term = "") => {
    setLoading(true);
    setError("");

    try {
      const query = term.trim()
        ? `?search=${encodeURIComponent(term.trim())}`
        : "";

      const [memberData, adminData] = await Promise.all([
        api(`/admin/members/${query}`, { auth: true }),
        api("/admin/me/", { auth: true }),
      ]);

      setMembers(
        Array.isArray(memberData)
          ? memberData
          : memberData.results || []
      );

      setIsSuperuser(Boolean(adminData.is_superuser));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  async function handleAction(member, action) {
    const labels = {
      deactivate: "deactivate this member",
      reactivate: "reactivate this member",
      "grant-staff": "grant staff access to this member",
      "revoke-staff": "revoke staff access from this member",
    };

    if (!window.confirm(`Are you sure you want to ${labels[action]}?`)) {
      return;
    }

    setBusyId(member.id);
    setError("");
    setMessage("");

    try {
      const result = await api(
        `/admin/members/${member.id}/${action}/`,
        {
          method: "POST",
          auth: true,
        }
      );

      setMessage(result.detail || "Member updated successfully.");
      await loadMembers(search);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  function handleSearch(event) {
    event.preventDefault();
    loadMembers(search);
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">COMMUNITY MANAGEMENT</p>
          <h1>Members</h1>
          <p>View and manage Her Space member accounts.</p>
        </div>

        <span className="admin-post-count">
          {members.length} members
        </span>
      </div>

      <form className="admin-member-search" onSubmit={handleSearch}>
        <input
          type="search"
          placeholder="Search username, name or email..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <button type="submit" disabled={loading}>
          Search
        </button>

        <button
          type="button"
          className="admin-secondary-button"
          onClick={() => {
            setSearch("");
            loadMembers("");
          }}
        >
          Clear
        </button>
      </form>

      {error && <div className="admin-error">{error}</div>}
      {message && <div className="admin-success">{message}</div>}

      {loading ? (
        <div className="admin-empty">Loading members...</div>
      ) : members.length === 0 ? (
        <div className="admin-empty">
          No members found.
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Joined</th>
                <th>Account</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td>
                    <strong>
                      {member.first_name || member.last_name
                        ? `${member.first_name} ${member.last_name}`.trim()
                        : member.username}
                    </strong>
                    <small>@{member.username}</small>
                  </td>

                  <td>{member.email || "—"}</td>

                  <td>
                    {member.date_joined
                      ? new Date(member.date_joined).toLocaleDateString()
                      : "—"}
                  </td>

                  <td>
                    <span
                      className={
                        member.is_active
                          ? "admin-status admin-status-active"
                          : "admin-status admin-status-inactive"
                      }
                    >
                      {member.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    {member.is_superuser
                      ? "Superuser"
                      : member.is_staff
                        ? "Staff"
                        : "Member"}
                  </td>

                  <td>
                    <div className="admin-member-actions">
                      {member.is_active ? (
                        <button
                          type="button"
                          className="admin-delete-button"
                          disabled={busyId === member.id || member.is_superuser}
                          onClick={() =>
                            handleAction(member, "deactivate")
                          }
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="admin-action-button"
                          disabled={busyId === member.id}
                          onClick={() =>
                            handleAction(member, "reactivate")
                          }
                        >
                          Reactivate
                        </button>
                      )}

                      {isSuperuser && !member.is_superuser && (
                        member.is_staff ? (
                          <button
                            type="button"
                            className="admin-secondary-button"
                            disabled={busyId === member.id}
                            onClick={() =>
                              handleAction(member, "revoke-staff")
                            }
                          >
                            Revoke staff
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="admin-action-button"
                            disabled={
                              busyId === member.id || !member.is_active
                            }
                            onClick={() =>
                              handleAction(member, "grant-staff")
                            }
                          >
                            Grant staff
                          </button>
                        )
                      )}

                      {busyId === member.id && (
                        <small>Updating...</small>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
