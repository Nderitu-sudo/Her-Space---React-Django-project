
import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

export default function AdminResource({ title, description, endpoint, columns }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api(endpoint, { auth: true });
      setItems(Array.isArray(result) ? result : result.results || []);
    } catch (err) {
      setError(
        err.status === 403
          ? "You do not have permission to view these records."
          : "Could not load records. Check that the admin API endpoint exists."
      );
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const displayValue = (item, field) => {
    const value = item[field];

    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "object") return value.username || value.name || "—";
    if (field.includes("amount") || field.includes("price")) return `KES ${value}`;
    return String(value);
  };

  return (
    <div className="admin-resource">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">MANAGEMENT</p>
          <h1>{title}</h1>
          <span>{description}</span>
        </div>

        <button className="admin-secondary-button" onClick={loadItems}>
          ↻ Refresh
        </button>
      </div>

      {error && <div className="admin-alert">{error}</div>}

      <div className="admin-table-card">
        <div className="admin-table-heading">
          <div>
            <h3>{title} records</h3>
            <span>{items.length} records loaded</span>
          </div>
        </div>

        {loading ? (
          <div className="admin-empty">Loading records...</div>
        ) : items.length === 0 ? (
          <div className="admin-empty">No records found.</div>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={item.id ?? index}>
                    {columns.map((column) => (
                      <td key={column.key}>
                        {displayValue(item, column.key)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
