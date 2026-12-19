
import { useEffect, useState } from "react";
import { api } from "../api.js";

const empty = {
  title: "",
  category: "herspace",
  description: "",
  starts: "",
  venue: "",
  external_url: "",
  ticket_price: 0,
  capacity: "",
  donation_goal: "",
  donation_purpose: "",
};

export default function AdminEvents() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const data = await api("/admin/events/", { auth: true });
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch {
      setError("Could not load events.");
    }
  };

  useEffect(() => { load(); }, []);

  const change = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const save = async e => {
    e.preventDefault();
    setError("");

    try {
      const payload = {
        ...form,
        starts: new Date(form.starts).toISOString(),
        ticket_price: Number(form.ticket_price),
        capacity: form.capacity === "" ? null : Number(form.capacity),
        donation_goal: form.donation_goal === "" ? null : Number(form.donation_goal),
      };

      await api(
        editing ? `/admin/events/${editing}/` : "/admin/events/",
        {
          method: editing ? "PUT" : "POST",
          body: payload,
          auth: true,
        }
      );

      setForm(empty);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.detail || "Could not save event.");
    }
  };

  const edit = item => {
    setEditing(item.id);
    setForm({
      ...empty,
      ...item,
      starts: item.starts ? item.starts.slice(0, 16) : "",
      capacity: item.capacity ?? "",
      donation_goal: item.donation_goal ?? "",
    });
  };

  const remove = async id => {
    if (!window.confirm("Delete this event and its associated bookings?")) return;
    try {
      await api(`/admin/events/${id}/`, { method: "DELETE", auth: true });
      await load();
    } catch {
      setError("Could not delete event.");
    }
  };

  return (
    <div className="admin-resource">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">EVENT MANAGEMENT</p>
          <h1>Events</h1>
          <span>Create and manage community events.</span>
        </div>
      </div>

      {error && <div className="admin-alert">{error}</div>}

      <form className="admin-editor" onSubmit={save}>
        <h2>{editing ? "Edit event" : "Add an event"}</h2>

        <input name="title" placeholder="Event title" value={form.title} onChange={change} required />

        <select name="category" value={form.category} onChange={change}>
          <option value="herspace">Her Space</option>
          <option value="tech">Tech</option>
          <option value="concert">Concert</option>
          <option value="forum">Forum</option>
        </select>

        <textarea name="description" placeholder="Event description" value={form.description} onChange={change} required />

        <label>Start date and time</label>
        <input type="datetime-local" name="starts" value={form.starts} onChange={change} required />

        <input name="venue" placeholder="Venue" value={form.venue} onChange={change} />
        <input name="external_url" type="url" placeholder="External registration URL (if applicable)" value={form.external_url} onChange={change} />

        <label>Ticket price (KES)</label>
        <input type="number" min="0" name="ticket_price" value={form.ticket_price} onChange={change} />

        <label>Capacity (leave blank for unlimited)</label>
        <input type="number" min="0" name="capacity" value={form.capacity} onChange={change} />

        <label>Donation goal (KES)</label>
        <input type="number" min="0" name="donation_goal" value={form.donation_goal} onChange={change} />

        <input name="donation_purpose" placeholder="Donation purpose" value={form.donation_purpose} onChange={change} />

        <button className="admin-primary-button" type="submit">
          {editing ? "Save changes" : "Create event"}
        </button>

        {editing && (
          <button type="button" onClick={() => { setEditing(null); setForm(empty); }}>
            Cancel editing
          </button>
        )}
      </form>

      <div className="admin-table-card">
        <h2>Existing events</h2>
        {items.map(item => (
          <div className="admin-item-row" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <p>{new Date(item.starts).toLocaleString()}</p>
            </div>
            <button onClick={() => edit(item)}>Edit</button>
            <button onClick={() => remove(item.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
