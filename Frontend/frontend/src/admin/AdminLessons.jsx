
import { useEffect, useState } from "react";
import { api } from "../api.js";

const empty = {
  title: "",
  summary: "",
  body: "",
  key_points: "",
  topic: "health",
  publish_date: new Date().toISOString().slice(0, 10),
  source_name: "",
  source_url: "",
  is_published: true,
};

const topics = [
  "health", "body", "wellbeing", "money",
  "safety", "study", "career"
];

export default function AdminLessons() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const data = await api("/admin/lessons/", { auth: true });
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch {
      setError("Could not load lessons.");
    }
  };

  useEffect(() => { load(); }, []);

  const change = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await api(
        editing ? `/admin/lessons/${editing}/` : "/admin/lessons/",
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
      setError(err.detail || "Could not save lesson. Check the fields.");
    }
  };

  const edit = (item) => {
    setEditing(item.id);
    setForm({
      title: item.title,
      summary: item.summary,
      body: item.body,
      key_points: item.key_points || "",
      topic: item.topic,
      publish_date: item.publish_date,
      source_name: item.source_name || "",
      source_url: item.source_url || "",
      is_published: item.is_published,
    });
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this lesson?")) return;
    try {
      await api(`/admin/lessons/${id}/`, {
        method: "DELETE",
        auth: true,
      });
      await load();
    } catch {
      setError("Could not delete lesson.");
    }
  };

  return (
    <div className="admin-resource">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">LEARN CONTENT</p>
          <h1>Learning lessons</h1>
          <span>Create and manage lessons shown in Learn.</span>
        </div>
      </div>

      {error && <div className="admin-alert">{error}</div>}

      <form className="admin-editor" onSubmit={save}>
        <h2>{editing ? "Edit lesson" : "Create a lesson"}</h2>

        <input name="title" placeholder="Lesson title" value={form.title} onChange={change} required />
        <input name="summary" placeholder="Short summary" value={form.summary} onChange={change} required />

        <select name="topic" value={form.topic} onChange={change}>
          {topics.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <label>Publish date</label>
        <input type="date" name="publish_date" value={form.publish_date} onChange={change} required />

        <textarea name="body" placeholder="Full lesson content" value={form.body} onChange={change} required rows={8} />
        <textarea name="key_points" placeholder="Key points (one per line)" value={form.key_points} onChange={change} rows={4} />

        <input name="source_name" placeholder="Source name" value={form.source_name} onChange={change} />
        <input name="source_url" placeholder="Source URL" value={form.source_url} onChange={change} />

        <label>
          <input type="checkbox" name="is_published" checked={form.is_published} onChange={change} />
          Published
        </label>

        <button className="admin-primary-button" type="submit">
          {editing ? "Save changes" : "Create lesson"}
        </button>

        {editing && (
          <button type="button" onClick={() => { setEditing(null); setForm(empty); }}>
            Cancel editing
          </button>
        )}
      </form>

      <div className="admin-table-card">
        <h2>Existing lessons</h2>
        {items.map(item => (
          <div className="admin-item-row" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <p>{item.topic} · {item.is_published ? "Published" : "Unpublished"}</p>
            </div>
            <button onClick={() => edit(item)}>Edit</button>
            <button onClick={() => remove(item.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
