
import { useEffect, useState } from "react";
import { api } from "../api.js";

const empty = {
  title: "",
  organisation: "",
  type: "training",
  description: "",
  cost: "Check the organiser’s site",
  deadline: "",
  url: "",
};

export default function AdminOpportunities() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const data = await api("/admin/opportunities/", { auth: true });
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch {
      setError("Could not load opportunities.");
    }
  };

  useEffect(() => { load(); }, []);

  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async e => {
    e.preventDefault();
    setError("");

    try {
      await api(
        editing ? `/admin/opportunities/${editing}/` : "/admin/opportunities/",
        {
          method: editing ? "PUT" : "POST",
          body: form,
          auth: true,
        }
      );
      setForm(empty);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.detail || "Could not save opportunity.");
    }
  };

  const edit = item => {
    setEditing(item.id);
    setForm({
      title: item.title,
      organisation: item.organisation,
      type: item.type,
      description: item.description,
      cost: item.cost,
      deadline: item.deadline,
      url: item.url,
    });
  };

  const remove = async id => {
    if (!window.confirm("Delete this opportunity?")) return;
    try {
      await api(`/admin/opportunities/${id}/`, { method: "DELETE", auth: true });
      await load();
    } catch {
      setError("Could not delete opportunity.");
    }
  };

  return (
    <div className="admin-resource">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">OPPORTUNITY MANAGEMENT</p>
          <h1>Opportunities</h1>
          <span>Manage scholarships, training and programmes.</span>
        </div>
      </div>

      {error && <div className="admin-alert">{error}</div>}

      <form className="admin-editor" onSubmit={save}>
        <h2>{editing ? "Edit opportunity" : "Add opportunity"}</h2>

        <input name="title" placeholder="Opportunity title" value={form.title} onChange={change} required />
        <input name="organisation" placeholder="Organisation" value={form.organisation} onChange={change} required />

        <select name="type" value={form.type} onChange={change}>
          <option value="training">Training</option>
          <option value="scholarship">Scholarship</option>
          <option value="programme">Programme</option>
        </select>

        <textarea name="description" placeholder="Description" value={form.description} onChange={change} required />
        <input name="cost" placeholder="Cost" value={form.cost} onChange={change} />

        <label>Application deadline</label>
        <input type="date" name="deadline" value={form.deadline} onChange={change} required />

        <input type="url" name="url" placeholder="Application URL" value={form.url} onChange={change} required />

        <button className="admin-primary-button" type="submit">
          {editing ? "Save changes" : "Create opportunity"}
        </button>

        {editing && (
          <button type="button" onClick={() => { setEditing(null); setForm(empty); }}>
            Cancel editing
          </button>
        )}
      </form>

      <div className="admin-table-card">
        <h2>Existing opportunities</h2>
        {items.map(item => (
          <div className="admin-item-row" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <p>{item.organisation} · {item.type}</p>
            </div>
            <button onClick={() => edit(item)}>Edit</button>
            <button onClick={() => remove(item.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
