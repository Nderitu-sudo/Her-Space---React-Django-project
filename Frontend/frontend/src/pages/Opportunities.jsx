
import { useState, useEffect } from "react";
import { api, errorText, isLoggedIn } from "../api.js";
import "../pages.css";
import "../opportunities.css";

const OPP_TYPES = [
  { value: "training", label: "Training" },
  { value: "scholarship", label: "Scholarships" },
  { value: "programme", label: "Programmes" },
];

const EMPTY_PROFILE = {
  education_level: "",
  field_of_study: "",
  interests: [],
  skills: [],
  career_goals: [],
  preferred_opportunity_types: [],
  preferred_location: "Kenya",
  open_to_remote: true,
  activity_personalization: false,
};

const typeLabel = (value) =>
  OPP_TYPES.find((t) => t.value === value)?.label ?? value;

const DAY = 24 * 60 * 60 * 1000;

function toList(value) {
  return Array.isArray(value) ? value.join(", ") : "";
}

function fromList(value) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function normaliseRecommendations(data) {
  let results = Array.isArray(data?.recommendations)
    ? [...data.recommendations]
    : [];

  if (
    data?.recommendation &&
    !results.some(
      (item) =>
        item?.kind === data.recommendation?.kind &&
        item?.details?.id === data.recommendation?.details?.id
    )
  ) {
    results.unshift(data.recommendation);
  }

  return results.filter((item) => item && item.kind);
}

/* OPPORTUNITY CARD */

function Opportunity({ opp }) {
  const end = opp.deadline
    ? new Date(`${opp.deadline}T23:59:59`)
    : null;

  const daysLeft = end
    ? Math.ceil((end - new Date()) / DAY)
    : null;

  const soon = daysLeft !== null && daysLeft <= 14;

  const deadlineText =
    end && !Number.isNaN(end.getTime())
      ? end.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "Not specified";

  return (
    <article className="opp-card">
      <div className="opp-main">
        <div className="opp-tags">
          <span className="opp-tag">{typeLabel(opp.type)}</span>

          {soon && (
            <span className="opp-tag soon">
              {daysLeft < 0
                ? "Deadline passed"
                : `Closes in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`}
            </span>
          )}
        </div>

        <h2>{opp.title}</h2>
        <p className="opp-org">{opp.organisation}</p>
        <p className="opp-description">{opp.description}</p>

        <div className="opp-cost">
          <span>Cost</span>
          <strong>{opp.cost || "Not specified"}</strong>
        </div>
      </div>

      <div className="opp-side">
        <div className="opp-deadline">
          <span>APPLICATION DEADLINE</span>
          <strong>{deadlineText}</strong>
        </div>

        {opp.url && (
          <a
            className="opp-apply"
            href={opp.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Apply on their site <span>↗</span>
          </a>
        )}
      </div>
    </article>
  );
}

/* AI RECOMMENDATION CARD */

function RecommendationCard({ item, kind }) {
  const record =
    item?.details ||
    item?.opportunity ||
    item?.event ||
    item?.item ||
    item;

  if (!record) return null;

  const reasons = item?.match_reasons || item?.reasons || [];
  const title = record.title || "Untitled listing";
  const description = record.description || "";

  const organisation =
    record.organisation ||
    record.organization ||
    record.organizer ||
    "";

  const date = kind === "event" ? record.starts : record.deadline;

  const location = record.venue || record.location || "";

  const externalLink =
    kind === "event"
      ? record.external_url || record.url || ""
      : record.url || record.application_link || "";

  const internalEvent = kind === "event" && !externalLink;
  const matchScore = Number(item?.match_score);

  return (
    <article className="opp-ai-card">
      <div className="opp-ai-card-top">
        <span className="opp-ai-kind">
          {kind === "event" ? "EVENT" : "OPPORTUNITY"}
        </span>

        <span className="opp-ai-match">
          {Number.isFinite(matchScore)
            ? `${Math.round(matchScore)}% match`
            : "Recommended for you"}
        </span>
      </div>

      <h3>{title}</h3>

      {organisation && (
        <p className="opp-ai-organisation">{organisation}</p>
      )}

      {description && (
        <p className="opp-ai-description">{description}</p>
      )}

      <div className="opp-ai-meta">
        {date && (
          <span>
            ◷{" "}
            {kind === "event"
              ? formatDate(date)
              : `Deadline: ${formatDate(date)}`}
          </span>
        )}

        {location && <span>⌖ {location}</span>}
      </div>

      {reasons.length > 0 && (
        <div className="opp-ai-reasons">
          <strong>Why we picked this for you</strong>
          <ul>
            {reasons.map((reason, index) => (
              <li key={`${reason}-${index}`}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {externalLink ? (
        <a
          className="opp-ai-link"
          href={externalLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          {kind === "event" ? "View event details" : "View opportunity"} ↗
        </a>
      ) : internalEvent ? (
        <a className="opp-ai-link" href="/events">
          Explore this event →
        </a>
      ) : null}
    </article>
  );
}

/* OPTIONAL AI INTELLIGENCE SECTION */

function PersonalisedSection() {
  const [expanded, setExpanded] = useState(false);

  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [interestsText, setInterestsText] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [goalsText, setGoalsText] = useState("");
  const [typesText, setTypesText] = useState("");

  const [recommendedOpportunity, setRecommendedOpportunity] = useState(null);
  const [recommendedEvent, setRecommendedEvent] = useState(null);
  const [profileComplete, setProfileComplete] = useState(false);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadRecommendations() {
    setRefreshing(true);
    setError("");

    try {
      const data = await api("/intelligence/recommendations/", {
        auth: true,
      });

      const results = normaliseRecommendations(data);

      const opportunities = results.filter(
        (item) => String(item.kind).toLowerCase() === "opportunity"
      );

      const events = results.filter(
        (item) => String(item.kind).toLowerCase() === "event"
      );

      setRecommendedOpportunity(opportunities[0] || null);
      setRecommendedEvent(events[0] || null);
      setProfileComplete(data.profile_complete === true);
    } catch (err) {
      console.error("FAILED TO LOAD INTELLIGENCE:", err);
      setError(errorText(err));
    } finally {
      setRefreshing(false);
    }
  }

  async function loadIntelligence() {
    setLoading(true);
    setError("");

    const [profileResult] = await Promise.allSettled([
      api("/intelligence/profile/", { auth: true }),
      loadRecommendations(),
    ]);

    if (profileResult.status === "fulfilled") {
      const savedProfile = profileResult.value;

      const nextProfile = {
        ...EMPTY_PROFILE,
        ...savedProfile,
      };

      setProfile(nextProfile);
      setInterestsText(toList(nextProfile.interests));
      setSkillsText(toList(nextProfile.skills));
      setGoalsText(toList(nextProfile.career_goals));
      setTypesText(toList(nextProfile.preferred_opportunity_types));
    } else {
      console.error("FAILED TO LOAD PROFILE:", profileResult.reason);
      setError(errorText(profileResult.reason));
    }

    setLoading(false);
    setLoaded(true);
  }

  useEffect(() => {
    if (expanded && isLoggedIn() && !loaded && !loading) {
      loadIntelligence();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded]);

  function updateField(field, value) {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function saveProfile(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...profile,
      interests: fromList(interestsText),
      skills: fromList(skillsText),
      career_goals: fromList(goalsText),
      preferred_opportunity_types: fromList(typesText),
    };

    try {
      const saved = await api("/intelligence/profile/", {
        method: "PATCH",
        auth: true,
        body: payload,
      });

      const nextProfile = {
        ...EMPTY_PROFILE,
        ...saved,
      };

      setProfile(nextProfile);
      setInterestsText(toList(nextProfile.interests));
      setSkillsText(toList(nextProfile.skills));
      setGoalsText(toList(nextProfile.career_goals));
      setTypesText(toList(nextProfile.preferred_opportunity_types));

      setSuccess("Your preferences have been saved.");
      await loadRecommendations();
    } catch (err) {
      console.error("FAILED TO SAVE PROFILE:", err);
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={`opp-ai-section ${expanded ? "is-expanded" : ""}`}>
      {/* ALWAYS VISIBLE AI INVITATION */}

      <button
        type="button"
        className="opp-ai-toggle"
        aria-expanded={expanded}
        onClick={() => setExpanded((current) => !current)}
      >
        <span className="opp-ai-toggle-icon" aria-hidden="true">
          ✧
        </span>

        <span className="opp-ai-toggle-content">
          <span className="opp-ai-eyebrow">
            OPTIONAL • PERSONALised DISCOVERY
          </span>

          <strong>Find opportunities that match you</strong>

          <small>
            Use Her Space Intelligence to discover opportunities and
            events based on your interests, skills and goals.
          </small>

          <span className="opp-ai-toggle-action">
            {expanded ? "Close AI recommendations" : "Explore with AI"}
          </span>
        </span>

        <span className="opp-ai-toggle-arrow" aria-hidden="true">
          {expanded ? "⌃" : "⌄"}
        </span>
      </button>

      {/* EXPANDABLE AI CONTENT */}

      {expanded && (
        <div className="opp-ai-expanded-content">
          {!isLoggedIn() ? (
            <div className="opp-ai-empty">
              <h3>Discover what matches your goals</h3>
              <p>
                Log in and complete your preferences to receive
                personalised opportunity and event suggestions.
              </p>
              <a href="/login" className="opp-ai-login">
                Log in to get started
              </a>
            </div>
          ) : (
            <>
              <div className="opp-ai-heading">
                <div>
                  <span className="opp-ai-eyebrow">
                    A LITTLE MORE PERSONAL
                  </span>
                  <h2>Her Space Intelligence</h2>
                  <p>
                    Discover opportunities and events that fit what
                    you're working towards.
                  </p>
                </div>

                <button
                  type="button"
                  className="opp-ai-refresh"
                  onClick={loadRecommendations}
                  disabled={refreshing || loading}
                >
                  {refreshing ? "Updating..." : "Refresh suggestions"}
                </button>
              </div>

              {error && (
                <div className="opp-ai-alert" role="alert">
                  {error}
                </div>
              )}

              {success && (
                <div className="opp-ai-success" role="status">
                  {success}
                </div>
              )}

              <details className="opp-ai-profile">
                <summary>
                  <span>
                    <strong>My interests and goals</strong>
                    <small>
                      Update your preferences to improve your suggestions.
                    </small>
                  </span>
                  <span className="opp-ai-edit-label">Edit profile</span>
                </summary>

                {loading ? (
                  <p className="opp-ai-loading">Loading your profile...</p>
                ) : (
                  <form className="opp-ai-form" onSubmit={saveProfile}>
                    <div className="opp-ai-form-grid">
                      <label className="opp-ai-field">
                        <span>Education level</span>
                        <select
                          value={profile.education_level || ""}
                          onChange={(e) =>
                            updateField("education_level", e.target.value)
                          }
                        >
                          <option value="">Select your education level</option>
                          <option value="high_school">High school</option>
                          <option value="university">University student</option>
                          <option value="graduate">Recent graduate</option>
                          <option value="professional">Working professional</option>
                          <option value="other">Other</option>
                        </select>
                      </label>

                      <label className="opp-ai-field">
                        <span>Field of study</span>
                        <input
                          type="text"
                          value={profile.field_of_study || ""}
                          onChange={(e) =>
                            updateField("field_of_study", e.target.value)
                          }
                          placeholder="e.g. Business, Computer Science"
                        />
                      </label>

                      <label className="opp-ai-field full-width">
                        <span>Your interests</span>
                        <textarea
                          value={interestsText}
                          onChange={(e) => setInterestsText(e.target.value)}
                          placeholder="e.g. Technology, entrepreneurship, finance, leadership"
                          rows="3"
                        />
                        <small>Separate each interest with a comma.</small>
                      </label>

                      <label className="opp-ai-field full-width">
                        <span>Your skills</span>
                        <textarea
                          value={skillsText}
                          onChange={(e) => setSkillsText(e.target.value)}
                          placeholder="e.g. Communication, Python, public speaking"
                          rows="3"
                        />
                        <small>Include technical and non-technical skills.</small>
                      </label>

                      <label className="opp-ai-field full-width">
                        <span>Your career goals</span>
                        <textarea
                          value={goalsText}
                          onChange={(e) => setGoalsText(e.target.value)}
                          placeholder="e.g. Become a software engineer, start a business"
                          rows="3"
                        />
                      </label>

                      <label className="opp-ai-field">
                        <span>Preferred location</span>
                        <input
                          type="text"
                          value={profile.preferred_location || ""}
                          onChange={(e) =>
                            updateField("preferred_location", e.target.value)
                          }
                          placeholder="e.g. Kenya"
                        />
                      </label>

                      <label className="opp-ai-field">
                        <span>Opportunity types</span>
                        <input
                          type="text"
                          value={typesText}
                          onChange={(e) => setTypesText(e.target.value)}
                          placeholder="e.g. training, scholarship"
                        />
                        <small>
                          Use the opportunity types configured by Her Space.
                        </small>
                      </label>
                    </div>

                    <div className="opp-ai-preferences">
                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(profile.open_to_remote)}
                          onChange={(e) =>
                            updateField("open_to_remote", e.target.checked)
                          }
                        />
                        <span>
                          <strong>I'm open to remote opportunities</strong>
                          <small>
                            Include opportunities that can be accessed remotely.
                          </small>
                        </span>
                      </label>

                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(profile.activity_personalization)}
                          onChange={(e) =>
                            updateField(
                              "activity_personalization",
                              e.target.checked
                            )
                          }
                        />
                        <span>
                          <strong>Allow activity-based personalisation</strong>
                          <small>
                            Allow relevant activity on Her Space to inform
                            future recommendations.
                          </small>
                        </span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="opp-ai-save"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save my preferences"}
                    </button>
                  </form>
                )}
              </details>

              {loading ? (
                <div className="opp-ai-empty">
                  <p className="opp-ai-loading">
                    Finding opportunities and events for you...
                  </p>
                </div>
              ) : !profileComplete ? (
                <div className="opp-ai-empty">
                  <span className="opp-ai-empty-icon" aria-hidden="true">
                    ✧
                  </span>
                  <h3>Let's get to know you first</h3>
                  <p>
                    Add some interests, skills or career goals to your
                    profile. We'll use them to find relevant opportunities
                    and events already listed on Her Space.
                  </p>
                </div>
              ) : (
                <div className="opp-ai-recommendations">
                  <div className="opp-ai-recommendation-group">
                    <div className="opp-ai-group-heading">
                      <h3>Your opportunity match</h3>
                      <span>01</span>
                    </div>

                    {recommendedOpportunity ? (
                      <RecommendationCard
                        item={recommendedOpportunity}
                        kind="opportunity"
                      />
                    ) : (
                      <p className="opp-ai-no-match">
                        We couldn't find a matching opportunity right now.
                        Check back when new opportunities are added.
                      </p>
                    )}
                  </div>

                  <div className="opp-ai-recommendation-group">
                    <div className="opp-ai-group-heading">
                      <h3>Your event match</h3>
                      <span>01</span>
                    </div>

                    {recommendedEvent ? (
                      <RecommendationCard
                        item={recommendedEvent}
                        kind="event"
                      />
                    ) : (
                      <p className="opp-ai-no-match">
                        We couldn't find a matching event right now.
                        Check back when new events are added.
                      </p>
                    )}
                  </div>
                </div>
              )}

              <p className="opp-ai-disclaimer">
                Suggestions are based on information in your profile and
                the opportunities and events currently listed on Her Space.
                They are not guarantees of eligibility or acceptance.
                Always check the organiser's details before applying or
                registering.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/* MAIN OPPORTUNITIES PAGE */

export default function Opportunities() {
  const [type, setType] = useState("");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let stale = false;

    setItems(null);
    setError("");

    api("/opportunities/")
      .then((data) => {
        if (!stale) {
          setItems(
            Array.isArray(data)
              ? data
              : Array.isArray(data?.results)
                ? data.results
                : []
          );
        }
      })
      .catch((err) => {
        if (!stale) setError(errorText(err));
      });

    return () => {
      stale = true;
    };
  }, [tries]);

  const shown = items
    ? items.filter((opp) => type === "" || opp.type === type)
    : [];

  return (
    <main className="opportunities-page">
      <section className="opp-hero">
        <div className="opp-hero-content">
          <span className="opp-eyebrow">GROW • LEARN • ACHIEVE</span>

          <h1>
            Opportunities to help you <span>move forward.</span>
          </h1>

          <p>
            Discover training, scholarships and programmes designed to
            support your education, career and personal growth.
          </p>

          <div className="opp-hero-stats">
            <div>
              <strong>{items ? items.length : "—"}</strong>
              <span>Opportunities</span>
            </div>
            <div>
              <strong>03</strong>
              <span>Categories</span>
            </div>
            <div>
              <strong>YOU</strong>
              <span>Your next step</span>
            </div>
          </div>
        </div>

        <div className="opp-hero-decoration" aria-hidden="true">
          <span>✿</span>
          <span>✧</span>
          <span>♡</span>
        </div>
      </section>

      <section className="opp-content">
        <div className="opp-notice">
          <span className="opp-notice-icon">♡</span>
          <div>
            <strong>A little reminder before you apply</strong>
            <p>
              Her Space isn't part of these organisations and doesn't take
              applications. Always check details on the organiser's own site,
              and be careful of anyone who asks for money just to process
              an application.
            </p>
          </div>
        </div>

        {/* OPTIONAL AI FEATURE */}
        <PersonalisedSection />

        {/* NORMAL OPPORTUNITY LIST */}
        <div className="opp-section-heading">
          <div>
            <span className="opp-section-eyebrow">FIND YOUR NEXT STEP</span>
            <h2>Explore opportunities</h2>
            <p>Find something that matches your goals and interests.</p>
          </div>
        </div>

        <div className="opp-filters" role="group" aria-label="Filter by type">
          <button
            type="button"
            className={type === "" ? "active" : ""}
            aria-pressed={type === ""}
            onClick={() => setType("")}
          >
            All opportunities
          </button>

          {OPP_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              className={type === t.value ? "active" : ""}
              aria-pressed={type === t.value}
              onClick={() => setType(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="opp-results-heading">
          <h3>{type ? typeLabel(type) : "Available opportunities"}</h3>

          {items && !error && (
            <span>
              {shown.length} {shown.length === 1 ? "result" : "results"}
            </span>
          )}
        </div>

        <div className="opp-list">
          {error && (
            <div className="opp-state opp-error" role="alert">
              <span>!</span>
              <h3>Something went wrong</h3>
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setTries((current) => current + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!error && items === null && (
            <p className="opp-state" role="status">
              Loading opportunities…
            </p>
          )}

          {items && shown.length === 0 && (
            <div className="opp-state opp-empty">
              <span>♡</span>
              <h3>Nothing to see here just yet</h3>
              <p>
                Nothing open here right now. Check back soon for new
                opportunities.
              </p>

              {type && (
                <button type="button" onClick={() => setType("")}>
                  View all opportunities
                </button>
              )}
            </div>
          )}

          {shown.map((opp) => (
            <Opportunity key={opp.id} opp={opp} />
          ))}
        </div>
      </section>
    </main>
  );
}
