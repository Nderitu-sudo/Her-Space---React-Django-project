
import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const [bookingData, paymentData] = await Promise.all([
        api("/admin/bookings/", { auth: true }),
        api("/admin/payments/", { auth: true }),
      ]);

      setBookings(Array.isArray(bookingData) ? bookingData : bookingData.results || []);
      setPayments(Array.isArray(paymentData) ? paymentData : paymentData.results || []);
    } catch {
      setError("Could not load bookings or payment records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const paymentFor = (bookingId) =>
    payments.find((payment) => payment.booking === bookingId);

  const confirmBooking = async (booking) => {
    const payment = paymentFor(booking.id);

    if (
      booking.amount > 0 &&
      (!payment || payment.status !== "success")
    ) {
      setError("This booking cannot be confirmed without successful payment.");
      return;
    }

    if (!window.confirm(`Confirm booking #${booking.id}?`)) return;

    try {
      await api(`/admin/bookings/${booking.id}/confirm/`, {
        method: "POST",
        auth: true,
      });

      await load();
    } catch (err) {
      setError(err.detail || "Could not confirm this booking.");
    }
  };

  return (
    <div className="admin-resource">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">TICKET MANAGEMENT</p>
          <h1>Ticket bookings</h1>
          <span>Review reservations and their payment status.</span>
        </div>

        <button className="admin-secondary-button" onClick={load}>
          ↻ Refresh
        </button>
      </div>

      {error && <div className="admin-alert">{error}</div>}

      <div className="admin-table-card">
        {loading ? (
          <div className="admin-empty">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="admin-empty">No ticket bookings found.</div>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Member</th>
                  <th>Event</th>
                  <th>Tickets</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Booking status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => {
                  const payment = paymentFor(booking.id);
                  const paid = payment?.status === "success";
                  const canConfirm =
                    booking.status === "pending" &&
                    (Number(booking.amount) === 0 || paid);

                  return (
                    <tr key={booking.id}>
                      <td>#{booking.id}</td>
                      <td>{booking.username}</td>
                      <td>{booking.event_title}</td>
                      <td>{booking.quantity}</td>
                      <td>KES {booking.amount}</td>
                      <td>{Number(booking.amount) === 0 ? "Free" : payment?.status || "Not found"}</td>
                      <td>{booking.status}</td>
                      <td>
                        {canConfirm ? (
                          <button
                            className="admin-primary-button"
                            onClick={() => confirmBooking(booking)}
                          >
                            Confirm
                          </button>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
