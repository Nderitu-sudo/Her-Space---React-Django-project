
import { useEffect, useState } from "react";
import { api } from "../api.js";

const initialStats = {
 total_users: 0,
  total_events: 0,
  total_opportunities: 0,
  total_bookings: 0,
  confirmed_bookings: 0,
  pending_payments: 0,
  successful_payments: 0,
  failed_payments: 0,
  total_donations: 0,
  donation_amount: 0,
};

const money = (value) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export default function AdminDashboard() {
  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/admin/dashboard/", { auth: true })
      .then(setStats)
      .catch(() => setError("Could not load dashboard statistics."))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    ["Total events", stats.total_events, "◷"],
    ["Opportunities", stats.total_opportunities, "✧"],
    ["Ticket bookings", stats.total_bookings, "▤"],
    ["Confirmed bookings", stats.confirmed_bookings, "✓"],
    ["Pending payments", stats.pending_payments, "◷"],
    ["Successful payments", stats.successful_payments, "✓"],
    ["Total donations", stats.total_donations, "♡"],
    ["Amount raised", money(stats.amount_raised), "↗"],
  ];

  return (
    <div className="admin-dashboard">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">OVERVIEW</p>
          <h1>Welcome to Her Space</h1>
          <span>Here's what's happening in your community.</span>
        </div>
      </div>

      {error && <div className="admin-alert">{error}</div>}

      <div className="admin-stats-grid">
        {cards.map(([label, value, icon]) => (
          <div className="admin-stat-card" key={label}>
            <div className="admin-stat-top">
              <span>{label}</span>
              <span className="admin-stat-icon">{icon}</span>
            </div>
            <h2>{loading ? "…" : value}</h2>
          </div>
        ))}
      </div>

      <div className="admin-welcome-card">
        <p className="admin-eyebrow">HER SPACE COMMUNITY</p>
        <h2>Your community, your control.</h2>
        <p>
          Manage events and opportunities, monitor ticket bookings,
          track donations and review payment activity from this dashboard.
        </p>
      </div>
    </div>
  );
}
