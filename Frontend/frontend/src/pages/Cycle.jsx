import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { api, errorText, isLoggedIn } from "../api.js";
import "../cycle.css";

/* ---------- small date helpers (all local time, dates as "YYYY-MM-DD") ---------- */
const DAY_MS = 86400000;
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY_MS);
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const nice = (s, opts = { day: "numeric", month: "long" }) => parse(s).toLocaleDateString("en-GB", opts);

const FLOWS = [["light", "Light"], ["medium", "Medium"], ["heavy", "Heavy"]];
const MOODS = ["Happy", "Calm", "Tired", "Low", "Irritable", "Anxious"];
const SYMPTOMS = ["Cramps", "Headache", "Bloating", "Back pain", "Nausea", "Tender breasts", "Acne", "Cravings"];
const EMPTY = { is_period: false, flow: "", mood: "", symptoms: [] };

const MIN_CYCLE = 21;
const MAX_CYCLE = 35;

/* ---------- work out cycle length and an estimate from the logged period days ---------- */
function analyse(entries, usual) {
  const days = entries.filter((e) => e.is_period).map((e) => e.date).sort();
  const periods = [];
  for (const d of days) {
    const last = periods[periods.length - 1];
    if (last && diffDays(last.end, d) <= 2) last.end = d; // allows one missed day inside a period
    else periods.push({ start: d, end: d });
  }
  const lengths = [];
  for (let i = 1; i < periods.length; i++) {
    const len = diffDays(periods[i - 1].start, periods[i].start);
    if (len >= 15 && len <= 60) lengths.push(len); // ignore gaps that are probably a missed log
  }
  const avgPeriod = periods.length ? Math.round(periods.reduce((s, p) => s + diffDays(p.start, p.end) + 1, 0) / periods.length) : null;
  const result = { periods: periods.length, cycles: lengths.length, avgPeriod, avgCycle: null, windowStart: null, windowEnd: null, source: null };
  if (periods.length === 0) return result;

  const lastStart = periods[periods.length - 1].start;
  if (lengths.length >= 2) {
    // Enough of her own history: use it.
    const avg = Math.round(lengths.reduce((s, n) => s + n, 0) / lengths.length);
    const lo = Math.min(Math.min(...lengths), avg - 2); // always at least a few days either side
    const hi = Math.max(Math.max(...lengths), avg + 2);
    result.avgCycle = avg;
    result.windowStart = addDays(lastStart, lo);
    result.windowEnd = addDays(lastStart, hi);
    result.source = "logged";
  } else if (usual) {
    // Not enough history yet: use the usual length she chose, with a few days either side.
    result.avgCycle = usual;
    result.windowStart = addDays(lastStart, usual - 2);
    result.windowEnd = addDays(lastStart, usual + 2);
    result.source = "usual";
  }
  return result;
}

export default function Cycle() {
    const [username, setUsername] = useState("");
  const loggedIn = isLoggedIn();
  const today = iso(new Date());
  const lastAllowed = addDays(today, 1);

  const [entries, setEntries] = useState([]);
  const [usual, setUsual] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState(today);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmErase, setConfirmErase] = useState(false);

 useEffect(() => {
  if (!loggedIn) return;

  let stale = false;

  api("/me/", { auth: true })
    .then((data) => {
      if (!stale) {
        setUsername(data.username || data.user?.username || "");
      }
    })
    
    .catch(() => {
      if (!stale) setUsername("");
    });

  return () => {
    stale = true;
  };
}, [loggedIn]);

useEffect(() => {
  if (!loggedIn) return;

  let stale = false;

  Promise.all([
    api("/cycle/", { auth: true }),
    api("/cycle/settings/", { auth: true })
  ])
    .then(([d, settings]) => {
      if (stale) return;

      setEntries(Array.isArray(d) ? d : []);
      setUsual(settings.usual_length || null);
      setStatus("ready");
    })
    .catch(() => {
      if (!stale) {
        setStatus("error");
      }
    });

  return () => {
    stale = true;
  };
}, [loggedIn]);
  const byDate = useMemo(() => Object.fromEntries(entries.map((e) => [e.date, e])), [entries]);
  const stats = useMemo(() => analyse(entries, usual), [entries, usual]);
  const existing = byDate[selected];

  useEffect(() => {
    const e = byDate[selected];
    setForm(e ? { is_period: e.is_period, flow: e.flow || "", mood: e.mood || "", symptoms: e.symptoms ? e.symptoms.split(",").filter(Boolean) : [] } : EMPTY);
    setMsg("");
  }, [selected, byDate]);

  useEffect(() => { setSaved(""); }, [selected]);

  if (!loggedIn) {
    return (
      <div className="cy">
        <h1>My cycle</h1>
        <p>Log in to keep a private record of your cycle. Only you can see it.</p>
        <Link className="btn" to="/login">Log in</Link>
      </div>
    );
  }
  if (status === "loading") return <p className="empty" role="status">Loading…</p>;
  if (status === "error") return <p className="error" role="alert">We couldn’t load your cycle. Is Django running?</p>;

  const empty = !form.is_period && !form.mood && form.symptoms.length === 0;

  const clearDay = async () => {
    setMsg("");
    try {
      await api(`/cycle/${existing.id}/`, { method: "DELETE", auth: true });
      setEntries(entries.filter((e) => e.id !== existing.id));
      setSaved("Cleared.");
    } catch (err) { setMsg(errorText(err)); }
  };

  const save = async () => {
    if (empty) return existing ? clearDay() : setMsg("Choose something to log first.");
    setSaving(true);
    setMsg("");
    try {
      const body = { date: selected, is_period: form.is_period, flow: form.is_period ? form.flow : "", mood: form.mood, symptoms: form.symptoms.join(",") };
      const entry = await api("/cycle/", { method: "POST", auth: true, body });
      setEntries([...entries.filter((e) => e.date !== entry.date), entry].sort((a, b) => a.date.localeCompare(b.date)));
      setSaved("Saved.");
    } catch (err) { setMsg(errorText(err)); }
    finally { setSaving(false); }
  };

  const saveUsual = async (value) => {
    setMsg("");
    try {
      const r = await api("/cycle/settings/", { method: "POST", auth: true, body: { usual_length: value || null } });
      setUsual(r.usual_length);
    } catch (err) { setMsg(errorText(err)); }
  };

  const eraseAll = async () => {
    setMsg("");
    try {
      await api("/cycle/all/", { method: "DELETE", auth: true });
      setEntries([]);
      setUsual(null);
      setConfirmErase(false);
    } catch (err) { setMsg(errorText(err)); }
  };

  const exportCsv = () => {
    const rows = [["date", "period", "flow", "mood", "symptoms"], ...entries.map((e) => [e.date, e.is_period ? "yes" : "no", e.flow, e.mood, e.symptoms])];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-cycle.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSymptom = (s) =>
    setForm({ ...form, symptoms: form.symptoms.includes(s) ? form.symptoms.filter((x) => x !== s) : [...form.symptoms, s] });

  const y = month.getFullYear();
  const m = month.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7; // weeks start on Monday
  const count = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => iso(new Date(y, m, i + 1)))];
  const showWindow = stats.windowStart && stats.windowEnd >= today;

  return (
     <div className="cy">

    <section className="cy-welcome">
      <span className="cy-welcome-label">YOUR PERSONAL CYCLE SPACE</span>
      <h2>Hi, {username || "there"}! 🌸</h2>
      <p>
        Welcome back. Take a moment to check in with yourself
        and see how you're feeling today.
      </p>
    </section>

    <h1>My cycle</h1>

    <p className="cy-private">
        <strong>This page is private.</strong>{" "}
      Only you can see these entries. They never appear on your
      profile, in search, or to other members, and moderators
      have no screen for them.
    </p>

      <section className="cy-summary" aria-label="Your cycle summary">
        {stats.windowStart ? (
          <>
            <div><span className="cy-num">{stats.avgCycle}</span><span>{stats.source === "logged" ? "days, average cycle" : "days, your usual cycle"}</span></div>
            {stats.avgPeriod && <div><span className="cy-num">{stats.avgPeriod}</span><span>days, average period</span></div>}
            <div className="cy-next">
              <span className="cy-next-label">Next period, estimated</span>
              <strong>{nice(stats.windowStart)} to {nice(stats.windowEnd)}</strong>
            </div>
          </>
        ) : (
          <p style={{ margin: 0 }}>
            {stats.periods === 0
              ? "Log the first day of your last period to get started. Then choose your usual cycle length below, or keep logging and we’ll work it out for you."
              : "Choose your usual cycle length below to see an estimate now. After a few logged cycles, we’ll use your own numbers instead."}
          </p>
        )}
      </section>

      <div className="cy-usual">
        <label htmlFor="cy-usual-len">Usual days between periods</label>
        <select id="cy-usual-len" value={usual || ""} onChange={(e) => saveUsual(e.target.value)}>
          <option value="">Not sure</option>
          {Array.from({ length: MAX_CYCLE - MIN_CYCLE + 1 }, (_, i) => MIN_CYCLE + i).map((n) => <option key={n} value={n}>{n} days</option>)}
        </select>
        <p className="meta" style={{ margin: "6px 0 0" }}>
          Count from the first day of one period to the first day of the next.
          {stats.source === "logged" && " You’ve logged enough cycles, so we’re using your own average instead."}
        </p>
      </div>

      {stats.windowStart && <p className="meta cy-caution">This is only an estimate, and cycles vary. Don’t use it to avoid or plan a pregnancy. If your periods are very irregular, or you’re worried, talk to a doctor.</p>}
      {stats.windowStart && stats.windowEnd < today && <p className="meta cy-caution">This window has passed. If your period has started, log its first day to update the estimate.</p>}

      <div className="cy-layout">
        <section aria-label="Calendar">
          <div className="cy-month">
            <button type="button" className="chip" onClick={() => setMonth(new Date(y, m - 1, 1))} aria-label="Previous month">←</button>
            <h2>{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h2>
            <button type="button" className="chip" onClick={() => setMonth(new Date(y, m + 1, 1))} aria-label="Next month">→</button>
          </div>

          <div className="cy-grid">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => <div key={w} className="cy-dow" aria-hidden="true">{w}</div>)}
            {cells.map((day, i) => {
              if (!day) return <div key={`b${i}`} />;
              const e = byDate[day];
              const predicted = showWindow && !e?.is_period && day >= stats.windowStart && day <= stats.windowEnd;
              const label = [
                nice(day, { weekday: "long", day: "numeric", month: "long" }),
                e?.is_period ? `period${e.flow ? `, ${e.flow} flow` : ""}` : "",
                e && (e.mood || e.symptoms) ? "has notes" : "",
                predicted ? "in your estimated period window" : "",
              ].filter(Boolean).join(", ");
              return (
                <button key={day} type="button" aria-label={label} aria-pressed={day === selected} disabled={day > lastAllowed}
                  className={`cy-day${e?.is_period ? " period" : ""}${predicted ? " predicted" : ""}${day === today ? " today" : ""}${day === selected ? " sel" : ""}`}
                  onClick={() => setSelected(day)}>
                  {Number(day.slice(8))}
                  {e && (e.mood || e.symptoms) && <span className="cy-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <ul className="cy-key">
            <li><span className="cy-swatch period" /> Period</li>
            <li><span className="cy-swatch predicted" /> Estimated window</li>
            <li><span className="cy-dot inline" /> Notes</li>
          </ul>
        </section>

        <section className="cy-editor" aria-label="Log a day">
          <h2>{nice(selected, { weekday: "long", day: "numeric", month: "long" })}</h2>

          <div className="check">
            <input id="cy-period" type="checkbox" checked={form.is_period} onChange={(e) => setForm({ ...form, is_period: e.target.checked })} />
            <label htmlFor="cy-period" style={{ fontWeight: 400 }}><strong>Period day</strong></label>
          </div>

          {form.is_period && (
            <div role="group" aria-label="Flow" className="cy-chips">
              {FLOWS.map(([v, l]) => (
                <button key={v} type="button" className={`chip ${form.flow === v ? "on" : ""}`} aria-pressed={form.flow === v}
                  onClick={() => setForm({ ...form, flow: form.flow === v ? "" : v })}>{l}</button>
              ))}
            </div>
          )}

          <label htmlFor="cy-mood">Mood</label>
          <select id="cy-mood" value={form.mood} onChange={(e) => setForm({ ...form, mood: e.target.value })}>
            <option value="">Not logged</option>
            {MOODS.map((x) => <option key={x}>{x}</option>)}
          </select>

          <p className="cy-sub" id="cy-sym">Symptoms</p>
          <div role="group" aria-labelledby="cy-sym" className="cy-chips">
            {SYMPTOMS.map((s) => (
              <button key={s} type="button" className={`chip ${form.symptoms.includes(s) ? "on" : ""}`} aria-pressed={form.symptoms.includes(s)} onClick={() => toggleSymptom(s)}>{s}</button>
            ))}
          </div>

          {msg && <p className="error" role="alert">{msg}</p>}
          {saved && <p className="meta" role="status">{saved}</p>}

          <p style={{ marginTop: 16 }}>
            <button type="button" className="btn small" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</button>{" "}
            {existing && <button type="button" className="btn ghost small" onClick={clearDay}>Clear this day</button>}
          </p>
        </section>
      </div>

      <section className="cy-data">
        <h2>Your data</h2>
        <p className="meta">It’s yours. Download it any time, or delete everything for good.</p>
        <p>
          <button type="button" className="btn ghost small" onClick={exportCsv} disabled={entries.length === 0}>Download my data (CSV)</button>{" "}
          {confirmErase ? (
            <span className="cy-confirm">
              Delete all entries for good?{" "}
              <button type="button" className="linkbtn cy-danger" onClick={eraseAll}>Yes, delete everything</button>{" "}
              <button type="button" className="linkbtn" onClick={() => setConfirmErase(false)}>Keep them</button>
            </span>
          ) : (
            <button type="button" className="linkbtn cy-danger" onClick={() => setConfirmErase(true)} disabled={entries.length === 0}>Delete all my cycle data</button>
          )}
        </p>
      </section>
    </div>
  );
}
