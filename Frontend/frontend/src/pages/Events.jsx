
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { api, errorText, isLoggedIn } from "../api.js";

import "../pages.css";
import "../events.css";

const CURRENCY = "KES ";
const money = (n) => `${CURRENCY}${Number(n || 0).toLocaleString("en-KE")}`;
const PRESETS = [100, 500, 1000];
const MIN_DONATION = 10;

const EVENT_TYPES = [
  { value: "herspace", label: "Her Space" },
  { value: "tech", label: "Tech" },
  { value: "concert", label: "Concerts" },
  { value: "forum", label: "Forums" },
];

const typeLabel = (v) => EVENT_TYPES.find((t) => t.value === v)?.label ?? v;

function LoginPrompt({ what }) {
  return (
    <p className="meta">
      <Link to="/login">Log in</Link> or <Link to="/register">join</Link> to {what}.
    </p>
  );
}

function TicketBox({ event, onChange }) {
  const [qty, setQty] = useState(1);
  const [booked, setBooked] = useState(0);
  const [phone, setPhone] = useState("");
  const [paymentRequest, setPaymentRequest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const free = event.ticket_price === 0;
  const left = event.tickets_left;
  const soldOut = left !== null && left === 0 && booked === 0;
  const maxQty = Math.max(1, Math.min(left ?? 6, 6));

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!free && !phone.trim()) {
      setError("Enter your M-Pesa phone number.");
      return;
    }

    setBusy(true);

    try {
      if (free) {
        const data = await api(`/events/${event.id}/book/`, {
          method: "POST",
          body: { quantity: qty },
          auth: true,
        });

        setBooked(data.booking.quantity);
        onChange(data.event);
      } else {
        const data = await api("/mpesa/ticket/", {
          method: "POST",
          body: {
            event_id: event.id,
            quantity: qty,
            phone_number: phone.trim(),
          },
          auth: true,
        });

        setPaymentRequest(data);
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ev-box">
      <div className="ev-box-heading">
        <span className="ev-box-icon" aria-hidden="true">♡</span>
        <div>
          <h3>{free ? "Reserve your spot" : "Get your tickets"}</h3>
          <p>{free ? "Join us at this event." : "Pay securely with M-Pesa."}</p>
        </div>
      </div>

      {booked > 0 ? (
        <div className="ok">
          <strong>Booking received</strong>
          <p>Your free reservation has been recorded. See you there!</p>
        </div>
      ) : paymentRequest ? (
        <div className="ok" role="status">
          <strong>Check your phone!</strong>
          <p>
            An M-Pesa payment request has been sent to {phone}.
            Enter your M-Pesa PIN to complete your payment.
          </p>
          <p><strong>Payment status:</strong> Awaiting confirmation</p>
          <p className="meta">
            Your ticket is not confirmed yet. Please wait for payment
            confirmation before making another payment.
          </p>
        </div>
      ) : soldOut ? (
        <p className="meta">This event is sold out.</p>
      ) : !isLoggedIn() ? (
        <LoginPrompt what={free ? "reserve a spot" : "book tickets"} />
      ) : (
        <form onSubmit={submit}>
          <div className="ev-ticket-info">
            <strong>
              {free ? "Free entry" : `${money(event.ticket_price)} per ticket`}
            </strong>
            <span>
              {left === null ? "Spaces available" : `${left} available`}
            </span>
          </div>

          <label htmlFor={`qty-${event.id}`}>Number of tickets</label>
          <select
            id={`qty-${event.id}`}
            value={Math.min(qty, maxQty)}
            onChange={(e) => setQty(Number(e.target.value))}
          >
            {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "ticket" : "tickets"}
              </option>
            ))}
          </select>

          {!free && (
            <>
              <label htmlFor={`ticket-phone-${event.id}`}>
                M-Pesa phone number
              </label>
              <input
                id={`ticket-phone-${event.id}`}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0712345678"
                autoComplete="tel"
                required
              />
              <p className="meta">
                Enter the number that should receive the M-Pesa prompt.
              </p>
            </>
          )}

          <div className="ev-total">
            <span>Total amount</span>
            <strong>
              {free ? "Free" : money(event.ticket_price * Math.min(qty, maxQty))}
            </strong>
          </div>

          {error && <p className="error" role="alert">{error}</p>}

          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Processing…" : free ? "Reserve my spot" : "Pay with M-Pesa"}
          </button>
        </form>
      )}
    </div>
  );
}


/* PADS FOR HER DONATION FORM */

function DonateBox({ campaign }) {
  const [choice, setChoice] = useState(PRESETS[1]);
  const [custom, setCustom] = useState("");
  const [anon, setAnon] = useState(false);
  const [phone, setPhone] = useState("");
  const [paymentRequest, setPaymentRequest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const amount = custom !== "" ? Number(custom) : choice;
  const goal = Number(campaign.goal || 0);
  const raised = Number(campaign.raised || 0);

  const pct = goal > 0
    ? Math.min(100, Math.round((raised / goal) * 100))
    : 0;

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!(amount >= MIN_DONATION) || !Number.isInteger(amount)) {
      setError(`Enter a whole-number amount of at least ${money(MIN_DONATION)}.`);
      return;
    }

    if (!phone.trim()) {
      setError("Enter your M-Pesa phone number.");
      return;
    }

    setBusy(true);

    try {
      const data = await api("/mpesa/donation/", {
        method: "POST",
        body: {
          amount,
          phone_number: phone.trim(),
          is_anonymous: anon,
        },
        auth: true,
      });

      setPaymentRequest(data);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ev-box ev-donation-box">
      <div className="ev-box-heading">
        <span className="ev-box-icon" aria-hidden="true">♡</span>
        <div>
          <h3>Pads for Her 🩷</h3>
          <p>Helping girls stay comfortable, confident and in school.</p>
        </div>
      </div>

      <p className="ev-donation-message">
        We're planning to visit girls in junior and secondary schools
        to distribute sanitary pads and support menstrual hygiene.
      </p>

      <p className="ev-donation-message">
        We'd really appreciate your support in making this initiative
        possible. Any amount, no matter how small, makes a difference.
        Every contribution counts. Thank you for supporting us!
      </p>

      {goal > 0 && (
        <div className="ev-donation-progress">
          <div className="ev-fundraising-info">
            <strong>{money(raised)} raised</strong>
            <span>Goal: {money(goal)}</span>
          </div>

          <div
            className="bar-track"
            role="progressbar"
            aria-label="Pads for Her fundraising progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
          >
            <div className="bar-fill" style={{ width: `${pct}%` }} />
          </div>

          <p className="meta">{pct}% of our goal reached.</p>
        </div>
      )}

      {paymentRequest ? (
        <div className="ok" role="status">
          <strong>Thank you for supporting Pads for Her!</strong>
          <p>
            An M-Pesa payment request for {money(amount)} has been sent
            to {phone}.
          </p>
          <p>Enter your M-Pesa PIN to complete your donation.</p>
          <p><strong>Payment status:</strong> Awaiting confirmation</p>
          <p className="meta">
            Your donation will only count towards the campaign total
            after Safaricom confirms the payment.
          </p>
        </div>
      ) : !isLoggedIn() ? (
        <LoginPrompt what="support Pads for Her" />
      ) : (
        <form onSubmit={submit}>
          <label>Choose an amount</label>

          <div className="amounts" role="group" aria-label="Donation amount">
            {PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                className={`chip ${custom === "" && choice === n ? "on" : ""}`}
                aria-pressed={custom === "" && choice === n}
                onClick={() => {
                  setChoice(n);
                  setCustom("");
                }}
              >
                {money(n)}
              </button>
            ))}
          </div>

          <label htmlFor="pads-custom-amount">Or enter another amount</label>
          <input
            id="pads-custom-amount"
            type="number"
            min={MIN_DONATION}
            step="1"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="Enter amount in KES"
          />

          <label htmlFor="pads-donation-phone">M-Pesa phone number</label>
          <input
            id="pads-donation-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0712345678"
            autoComplete="tel"
            required
          />

          <div className="check">
            <input
              id="pads-anonymous"
              type="checkbox"
              checked={anon}
              onChange={(e) => setAnon(e.target.checked)}
            />
            <label htmlFor="pads-anonymous" style={{ fontWeight: 400 }}>
              Give anonymously
            </label>
          </div>

          {error && <p className="error" role="alert">{error}</p>}

          <button className="btn" type="submit" disabled={busy}>
            {busy
              ? "Processing…"
              : `Donate with M-Pesa ${amount >= MIN_DONATION ? money(amount) : ""}`}
          </button>
        </form>
      )}
    </div>
  );
}


/* EVENT CARD */

function EventCard({ event, onChange }) {
  const [open, setOpen] = useState(false);

  const d = new Date(event.starts);
  const when = d.toLocaleString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <article className="ev-card">
      <div className="ev-card-top">
        <div className="ev-date">
          <span className="ev-date-month">
            {d.toLocaleDateString("en-GB", { month: "short" })}
          </span>
          <strong>{d.getDate()}</strong>
        </div>

        <div className="ev-card-content">
          <div className="ev-tags">
            <span className="tag">{typeLabel(event.category)}</span>
            {event.is_internal && <span className="tag anon">Her Space event</span>}
          </div>

          <h2>{event.title}</h2>

          <div className="ev-details">
            <span><span aria-hidden="true">◷</span> {when}</span>
            {event.venue && <span><span aria-hidden="true">⌖</span> {event.venue}</span>}
          </div>

          <p className="ev-description">{event.description}</p>

          <div className="ev-actions">
            {event.is_internal ? (
              <>
                <button
                  type="button"
                  className="btn small"
                  aria-expanded={open}
                  aria-controls={`panel-${event.id}`}
                  onClick={() => setOpen(!open)}
                >
                  {open ? "Close details" : "Get tickets"}
                  <span aria-hidden="true">{open ? " ↑" : " →"}</span>
                </button>

                <span className="ev-price">
                  {event.ticket_price === 0
                    ? "Free entry"
                    : `From ${money(event.ticket_price)}`}
                </span>
              </>
            ) : (
              <>
                {event.external_url && (
                  <a
                    className="btn ghost small"
                    href={event.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Visit organiser’s site ↗
                  </a>
                )}
                <span className="ev-note">Tickets are handled by the organiser.</span>
              </>
            )}
          </div>
        </div>
      </div>

      {open && event.is_internal && (
        <div className="ev-panel" id={`panel-${event.id}`}>
          <TicketBox event={event} onChange={onChange} />
        </div>
      )}
    </article>
  );
}


/* EVENTS PAGE */

export default function Events() {
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("");

  const [campaign, setCampaign] = useState(null);
  const [campaignStatus, setCampaignStatus] = useState("loading");
  const [campaignMessage, setCampaignMessage] = useState("");

  const [donationOpen, setDonationOpen] = useState(false);

  const load = useCallback(() => {
    setStatus("loading");

    api("/events/")
      .then((data) => {
        setEvents(Array.isArray(data) ? data : data.results || []);
        setStatus("ready");
      })
      .catch((err) => {
        setMessage(errorText(err));
        setStatus("error");
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api("/donation-campaign/")
      .then((data) => {
        setCampaign(data);
        setCampaignStatus("ready");
      })
      .catch((err) => {
        setCampaignMessage(errorText(err));
        setCampaignStatus("error");
      });
  }, []);

  const updateEvent = (fresh) =>
    setEvents((list) => list.map((e) => (e.id === fresh.id ? fresh : e)));

  const shown = events
    .filter((e) => type === "" || e.category === type)
    .sort((a, b) => new Date(a.starts) - new Date(b.starts));

  return (
    <div className="events-page">
      <section className="events-hero">
        <div className="events-hero-inner">
          <span className="events-eyebrow">Connect, learn, grow</span>
          <h1>
            Make room for <span>something meaningful.</span>
          </h1>
          <p>
            Discover gatherings, workshops and opportunities to connect.
            There is always something happening in the Her Space community.
          </p>
          <div className="events-hero-note">
            <span aria-hidden="true">♡</span>
            <span>Find your people. Share experiences. Make memories.</span>
          </div>
        </div>
      </section>

      <section className="events-main">
        <div className="events-section-heading">
          <div>
            <span className="events-eyebrow">What’s happening</span>
            <h2>Upcoming events</h2>
            <p>Find something that inspires you.</p>
          </div>

          {status === "ready" && (
            <span className="events-count">
              {shown.length} {shown.length === 1 ? "event" : "events"}
            </span>
          )}
        </div>

        <div className="events-filter">
          <span className="events-filter-label">Explore by category</span>
          <div className="chips-row" role="group" aria-label="Filter by type">
            <button
              type="button"
              className={`chip ${type === "" ? "on" : ""}`}
              aria-pressed={type === ""}
              onClick={() => setType("")}
            >
              All events
            </button>

            {EVENT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                className={`chip ${type === t.value ? "on" : ""}`}
                aria-pressed={type === t.value}
                onClick={() => setType(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="events-layout">
          <div className="events-list-column">
            <div className="ev-list">
              {status === "loading" ? (
                <p className="meta" role="status">Loading events…</p>
              ) : status === "error" ? (
                <div className="events-empty">
                  <h3>We couldn’t load the events</h3>
                  <p>{message}</p>
                  <button type="button" className="btn ghost small" onClick={load}>
                    Try again
                  </button>
                </div>
              ) : shown.length === 0 ? (
                <div className="events-empty">
                  <span aria-hidden="true">♡</span>
                  <h3>No upcoming events in this category</h3>
                  <p>
                    There aren’t any events to show right now. Try another
                    category or check back soon.
                  </p>
                  {type !== "" && (
                    <button
                      type="button"
                      className="btn ghost small"
                      onClick={() => setType("")}
                    >
                      View all events
                    </button>
                  )}
                </div>
              ) : (
                shown.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onChange={updateEvent}
                  />
                ))
              )}
            </div>
          </div>

          <div className="events-sidebar">
            {campaignStatus === "loading" ? (
              <div className="ev-box ev-donation-box">
                <p className="meta" role="status">Loading Pads for Her…</p>
              </div>
            ) : campaignStatus === "error" ? (
              <div className="ev-box ev-donation-box">
                <h3>We couldn’t load the donation campaign</h3>
                <p>{campaignMessage}</p>
              </div>
            ) : campaign ? (
              <div className={`ev-donation-dropdown ${donationOpen ? "is-open" : ""}`}>
                <button
                  type="button"
                  className="ev-donation-summary"
                  aria-expanded={donationOpen}
                  aria-controls="pads-donation-content"
                  onClick={() => setDonationOpen((prev) => !prev)}
                >
                  <div className="ev-donation-summary-content">
                    <span className="ev-donation-heart" aria-hidden="true">♡</span>
                    <div>
                      <h3>Support Pads for Her 🩷</h3>
                      <p>Help us provide sanitary pads to girls in schools. Every donation counts!</p>
                    </div>
                  </div>

                  <span className="ev-donation-chevron" aria-hidden="true">
                    ⌄
                  </span>
                </button>

                {donationOpen && (
                  <div
                    className="ev-donation-dropdown-content"
                    id="pads-donation-content"
                  >
                    <DonateBox campaign={campaign} />
                  </div>
                )}
              </div>
            ) : (
              <div className="ev-box ev-donation-box">
                <p className="meta">
                  There is currently no active donation campaign.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
