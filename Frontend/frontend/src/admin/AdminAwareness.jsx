
import { useEffect, useState } from "react";
import { api } from "../api.js";

const empty = {
  title: "",
  slug: "",
  summary: "",
  body: "",
  warning_signs: "",
  when_to_seek_help: "",
  sources: "",
  search_term: "",
  reviewed_by: "",
  last_reviewed: "",
  published: false,
};

export default function AdminAwareness() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const data = await api("/admin/awareness-articles/", { auth: true });
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch {
      setError("Could not load awareness articles.");
    }
  };

  useEffect(() => { load(); }, []);

  const change = e => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const save = async e => {
    e.preventDefault();
    setError("");

    try {
      await api(
        editing
          ? `/admin/awareness-articles/${editing}/`
          : "/admin/awareness-articles/",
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
      setError(err.detail || "Could not save article. Check required review details.");
    }
  };

  const edit = item => {
    setEditing(item.id);
    setForm({
      title: item.title,
      slug: item.slug,
      summary: item.summary,
      body: item.body,
      warning_signs: item.warning_signs || "",
      when_to_seek_help: item.when_to_seek_help || "",
      sources: item.sources,
      search_term: item.search_term || "",
      reviewed_by: item.reviewed_by,
      last_reviewed: item.last_reviewed || "",
      published: item.published,
    });
  };

  const remove = async id => {
    if (!window.confirm("Delete this article?")) return;
    try {
      await api(`/admin/awareness-articles/${id}/`, {
        method: "DELETE",
        auth: true,
      });
      await load();
    } catch {
      setError("Could not delete article.");
    }
  };

  return (
    <div className="admin-resource">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">REVIEWED CONTENT</p>
          <h1>Awareness articles</h1>
          <span>Manage reviewed educational and health articles.</span>
        </div>
      </div>

      {error && <div className="admin-alert">{error}</div>}

      <form className="admin-editor" onSubmit={save}>
        <h2>{editing ? "Edit article" : "Create awareness article"}</h2>

        <input name="title" placeholder="Article title" value={form.title} onChange={change} required />
        <input name="slug" placeholder="URL slug e.g. endometriosis" value={form.slug} onChange={change} required />
        <input name="summary" placeholder="Article summary" value={form.summary} onChange={change} required />

        <textarea name="body" placeholder="Article content" value={form.body} onChange={change} required rows={8} />
        <textarea name="warning_signs" placeholder="Warning signs (one per line)" value={form.warning_signs} onChange={change} rows={4} />
        <textarea name="when_to_seek_help" placeholder="When to seek help" value={form.when_to_seek_help} onChange={change} rows={4} />
        <textarea name="sources" placeholder="Sources, one per line: Organisation | https://..." value={form.sources} onChange={change} required rows={4} />

        <input name="search_term" placeholder="Search term" value={form.search_term} onChange={change} />
        <input name="reviewed_by" placeholder="Reviewed by (name and role)" value={form.reviewed_by} onChange={change} required />
        <label>Review date</label>
        <input type="date" name="last_reviewed" value={form.last_reviewed} onChange={change} required />

        <label>
          <input type="checkbox" name="published" checked={form.published} onChange={change} />
          Publish article
        </label>

        <button className="admin-primary-button" type="submit">
          {editing ? "Save changes" : "Create article"}
        </button>

        {editing && (
          <button type="button" onClick={() => { setEditing(null); setForm(empty); }}>
            Cancel editing
          </button>
        )}
      </form>

      <div className="admin-table-card">
        <h2>Existing articles</h2>
        {items.map(item => (
          <div className="admin-item-row" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <p>{item.published ? "Published" : "Draft"}</p>
            </div>
            <button onClick={() => edit(item)}>Edit</button>
            <button onClick={() => remove(item.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}
