
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api.js";
import "../profile-extras.css";

const STATUS = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
};

export default function MyTickets() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let stale = false;

    api("/tickets/", { auth: true })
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

  return (
    <section className="pfx pfx-tickets" aria-labelledby="pfx-tickets">
      <div className="pfx-head">
        <div>
          <span className="pfx-eyebrow">YOUR HER SPACE EXPERIENCES</span>
          <h2 id="pfx-tickets">Events I've applied to</h2>
          <p className="pfx-description">
            Keep track of your event applications, bookings and confirmation status.
          </p>
        </div>

        <Link className="pfx-add-btn" to="/events">
          Explore events
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      {error ? (
        <div className="pfx-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      ) : items === null ? (
        <div className="pfx-loading" role="status">
          <span className="pfx-spinner" />
          <p>Loading your event applications…</p>
        </div>
      ) : items.length === 0 ? (
        <div className="pfx-empty">
          <div className="pfx-empty-icon" aria-hidden="true">♡</div>
          <h3>Your next experience awaits.</h3>
          <p>
            You haven't applied to any internal events yet.
            Events you apply for through Her Space will appear here.
            Keep exploring and find something that interests you.
          </p>
          <Link className="pfx-add-btn" to="/events">
            Explore upcoming events
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : (
        <ul className="pfx-ticket-list">
          {items.map((ticket) => {
            const status = ticket.status || "pending";
            const statusLabel = STATUS[status] ?? status;

            const formattedDate = ticket.event_starts
              ? new Date(ticket.event_starts).toLocaleString("en-GB", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })
              : "Date to be confirmed";

            return (
              <li key={ticket.id} className="pfx-ticket">
                <div className="pfx-ticket-icon" aria-hidden="true">
                  <span>♡</span>
                </div>

                <div className="pfx-ticket-content">
                  <div className="pfx-ticket-title-row">
                    <h3>{ticket.event_title || "Her Space event"}</h3>

                    <span className={`pfx-status pfx-${status}`}>
                      <span className="pfx-status-dot" />
                      {statusLabel}
                    </span>
                  </div>

                  <div className="pfx-ticket-details">
                    <span>
                      <span aria-hidden="true">▦</span>
                      {formattedDate}
                    </span>

                    {ticket.quantity != null && (
                      <span>
                        <span aria-hidden="true">♙</span>
                        {ticket.quantity}{" "}
                        {ticket.quantity === 1 ? "ticket" : "tickets"}
                      </span>
                    )}

                    {ticket.amount != null && (
                      <span>
                        <span aria-hidden="true">KSh</span>
                        {Number(ticket.amount) === 0
                          ? "Free"
                          : `KES ${Number(ticket.amount).toLocaleString("en-KE")}`}
                      </span>
                    )}
                  </div>

                  {status === "pending" && (
                    <p className="pfx-ticket-note">
                      Your application is awaiting confirmation.
                    </p>
                  )}

                  {status === "confirmed" && (
                    <p className="pfx-ticket-note confirmed-note">
                      Your booking has been confirmed. We look forward to seeing you!
                    </p>
                  )}

                  {status === "cancelled" && (
                    <p className="pfx-ticket-note cancelled-note">
                      This booking has been cancelled.
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
