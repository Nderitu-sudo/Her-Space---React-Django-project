
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "../pages.css";

const STORAGE_KEY = "herspace_cycle_entries";

const today = () => {
  const d = new Date();
  return dateKey(d);
};

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftDate(date, amount) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
}

function readEntries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

const SYMPTOMS = [
  "Cramps",
  "Headache",
  "Bloating",
  "Fatigue",
  "Back pain",
  "Acne",
  "Tender breasts",
];

const MOODS = [
  "Happy",
  "Calm",
  "Anxious",
  "Irritable",
  "Sad",
  "Tired",
  "Emotional",
];

export default function CycleCalendar() {
  const [entries, setEntries] = useState(readEntries);
  const [selectedDate, setSelectedDate] = useState(today);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const selectedEntry = entries[selectedDate] || {
    period: false,
    flow: "",
    mood: "",
    symptoms: [],
  };

  const updateEntry = (changes) => {
    const updated = {
      ...selectedEntry,
      ...changes,
    };

    const next = { ...entries };

    const isEmpty =
      !updated.period &&
      !updated.flow &&
      !updated.mood &&
      updated.symptoms.length === 0;

    if (isEmpty) {
      delete next[selectedDate];
    } else {
      next[selectedDate] = updated;
    }

    setEntries(next);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      alert("Unable to save your entries in this browser.");
    }
  };

  const firstDay = new Date(
    month.getFullYear(),
    month.getMonth(),
    1
  );

  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate();

  const calendarDays = [];

  for (let i = 0; i < firstDay.getDay(); i++) {
    calendarDays.push(null);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(
      dateKey(new Date(month.getFullYear(), month.getMonth(), day))
    );
  }

  const cycleStarts = useMemo(() => {
    const periodDays = Object.keys(entries)
      .filter((key) => entries[key].period)
      .sort();

    return periodDays.filter((key, index) => {
      if (index === 0) return true;

      const previous = new Date(`${periodDays[index - 1]}T12:00:00`);
      const current = new Date(`${key}T12:00:00`);

      return Math.round(
        (current - previous) / 86400000
      ) > 1;
    });
  }, [entries]);

  const averageCycle = useMemo(() => {
    if (cycleStarts.length < 3) return null;

    const intervals = [];

    for (let i = 1; i < cycleStarts.length; i++) {
      const previous = new Date(`${cycleStarts[i - 1]}T12:00:00`);
      const current = new Date(`${cycleStarts[i]}T12:00:00`);

      const difference = Math.round(
        (current - previous) / 86400000
      );

      if (difference >= 15 && difference <= 60) {
        intervals.push(difference);
      }
    }

    if (intervals.length < 2) return null;

    return Math.round(
      intervals.reduce((sum, value) => sum + value, 0) /
      intervals.length
    );
  }, [cycleStarts]);

  const prediction = useMemo(() => {
    if (!averageCycle || !cycleStarts.length) return null;

    const lastStart = new Date(
      `${cycleStarts[cycleStarts.length - 1]}T12:00:00`
    );

    const nextStart = shiftDate(lastStart, averageCycle);

    return {
      start: dateKey(shiftDate(nextStart, -2)),
      end: dateKey(shiftDate(nextStart, 2)),
    };
  }, [averageCycle, cycleStarts]);

  const formatDate = (key) =>
    new Date(`${key}T12:00:00`).toLocaleDateString(
      "en",
      { day: "numeric", month: "long", year: "numeric" }
    );

  const changeMonth = (amount) => {
    setMonth((current) =>
      new Date(
        current.getFullYear(),
        current.getMonth() + amount,
        1
      )
    );
  };

  const isPredicted = (key) =>
    prediction &&
    key >= prediction.start &&
    key <= prediction.end;

  const toggleSymptom = (symptom) => {
    const current = selectedEntry.symptoms || [];

    updateEntry({
      symptoms: current.includes(symptom)
        ? current.filter((item) => item !== symptom)
        : [...current, symptom],
    });
  };

  const clearAll = () => {
    if (!window.confirm(
      "Are you sure you want to delete all your cycle records?"
    )) return;

    localStorage.removeItem(STORAGE_KEY);
    setEntries({});
  };

  return (
    <main className="cycle-page">

      <section className="cycle-hero">
        <span className="cycle-eyebrow">
          YOUR BODY, YOUR JOURNEY
        </span>

        <h1>My <span>Cycle</span> ♡</h1>

        <p>
          A gentle space to understand your body,
          notice patterns and take care of yourself.
        </p>

        <Link to="/profile" className="cycle-back">
          ← Back to my profile
        </Link>
      </section>

      <section className="cycle-content">

        <div className="cycle-privacy">
          <span>♡</span>
          <div>
            <strong>Your cycle is personal.</strong>
            <p>
              These entries are stored in this browser on this device.
              They are not uploaded to Her Space.
            </p>
          </div>
        </div>

        <div className="cycle-stats">

          <article>
            <span>Cycle length</span>
            <strong>
              {averageCycle ? `${averageCycle} days` : "Not enough data"}
            </strong>
            <small>Estimated average</small>
          </article>

          <article>
            <span>Period days logged</span>
            <strong>
              {Object.values(entries).filter(
                (entry) => entry.period
              ).length}
            </strong>
            <small>Your recorded history</small>
          </article>

          <article>
            <span>Next period</span>
            <strong>
              {prediction
                ? `${formatDate(prediction.start)} – ${formatDate(prediction.end)}`
                : "Not available"}
            </strong>
            <small>Estimated window</small>
          </article>

        </div>

        <section className="cycle-calendar-card">

          <div className="cycle-calendar-heading">
            <div>
              <span className="cycle-eyebrow">YOUR CALENDAR</span>
              <h2>Track your days</h2>
            </div>

            <div className="cycle-month-controls">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                ‹
              </button>

              <strong>
                {month.toLocaleDateString("en", {
                  month: "long",
                  year: "numeric",
                })}
              </strong>

              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                ›
              </button>
            </div>
          </div>

          <div className="cycle-legend">
            <span><i className="period-dot" /> Period</span>
            <span><i className="selected-dot" /> Selected day</span>
            <span><i className="predicted-dot" /> Estimated period</span>
          </div>

          <div className="cycle-grid">

            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
              (day) => (
                <div className="cycle-weekday" key={day}>
                  {day}
                </div>
              )
            )}

            {calendarDays.map((key, index) => {
              if (!key) {
                return <div key={`empty-${index}`} />;
              }

              const entry = entries[key];
              const isSelected = selectedDate === key;
              const isToday = today() === key;

              return (
                <button
                  type="button"
                  key={key}
                  className={[
                    "cycle-day",
                    entry?.period ? "period-day" : "",
                    isPredicted(key) ? "predicted-day" : "",
                    isSelected ? "selected-day" : "",
                    isToday ? "today-day" : "",
                  ].join(" ")}
                  onClick={() => setSelectedDate(key)}
                >
                  {Number(key.slice(-2))}
                </button>
              );
            })}

          </div>

          <p className="cycle-calendar-hint">
            Select a date to record or update your information.
          </p>

        </section>

        <section className="cycle-log-card">

          <div className="cycle-log-heading">
            <div>
              <span className="cycle-eyebrow">DAILY CHECK-IN</span>
              <h2>{formatDate(selectedDate)}</h2>
            </div>

            <span className="cycle-heart">♡</span>
          </div>

          <div className="cycle-period-toggle">
            <div>
              <strong>Period day?</strong>
              <p>Mark this date if you experienced your period.</p>
            </div>

            <button
              type="button"
              className={selectedEntry.period ? "cycle-toggle active" : "cycle-toggle"}
              aria-pressed={selectedEntry.period}
              onClick={() => updateEntry({
                period: !selectedEntry.period,
              })}
            >
              {selectedEntry.period ? "Yes ✓" : "No"}
            </button>
          </div>

          <div className="cycle-field">
            <label htmlFor="cycle-flow">Flow intensity</label>

            <select
              id="cycle-flow"
              value={selectedEntry.flow}
              onChange={(e) => updateEntry({ flow: e.target.value })}
            >
              <option value="">Select flow</option>
              <option value="Light">Light</option>
              <option value="Medium">Medium</option>
              <option value="Heavy">Heavy</option>
              <option value="Spotting">Spotting</option>
            </select>
          </div>

          <div className="cycle-field">
            <label htmlFor="cycle-mood">How are you feeling?</label>

            <select
              id="cycle-mood"
              value={selectedEntry.mood}
              onChange={(e) => updateEntry({ mood: e.target.value })}
            >
              <option value="">Select your mood</option>

              {MOODS.map((mood) => (
                <option value={mood} key={mood}>
                  {mood}
                </option>
              ))}
            </select>
          </div>

          <div className="cycle-field">
            <label>Symptoms</label>

            <div className="cycle-symptoms">
              {SYMPTOMS.map((symptom) => (
                <button
                  type="button"
                  key={symptom}
                  className={
                    selectedEntry.symptoms.includes(symptom)
                      ? "selected"
                      : ""
                  }
                  aria-pressed={selectedEntry.symptoms.includes(symptom)}
                  onClick={() => toggleSymptom(symptom)}
                >
                  {symptom}
                </button>
              ))}
            </div>
          </div>

          <div className="cycle-log-footer">
            <span>♡ Your entries save automatically.</span>

            <button
              type="button"
              onClick={() => updateEntry({
                period: false,
                flow: "",
                mood: "",
                symptoms: [],
              })}
            >
              Clear this day
            </button>
          </div>

        </section>

        <section className="cycle-history">
          <div>
            <span className="cycle-eyebrow">YOUR JOURNEY</span>
            <h2>Period history</h2>
            <p>
              Your recorded period start dates.
            </p>
          </div>

          {cycleStarts.length > 0 ? (
            <div className="cycle-history-list">
              {[...cycleStarts].reverse().map((date) => (
                <div key={date}>
                  <span>♡</span>
                  <strong>{formatDate(date)}</strong>
                  <small>Period started</small>
                </div>
              ))}
            </div>
          ) : (
            <p className="cycle-empty">
              Your period history will appear here once you
              start recording your days.
            </p>
          )}

          <button
            type="button"
            className="cycle-delete-all"
            onClick={clearAll}
            disabled={Object.keys(entries).length === 0}
          >
            Delete all cycle records
          </button>
        </section>

        <div className="cycle-disclaimer">
          <strong>A gentle reminder</strong>
          <p>
            Cycle estimates are not medical predictions.
            They cannot determine ovulation, fertility or safe
            days for contraception. Menstrual cycles can vary.
            Speak to a qualified healthcare professional if
            you have concerns about your cycle.
          </p>
        </div>

      </section>
    </main>
  );
}
