
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api";
import "./Intelligence.css";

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
  allow_ai_matching: false,
  allow_ai_post_processing: false,
};

function toList(value) {
  return Array.isArray(value) ? value.join(", ") : "";
}

function fromList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getMatchLabel(score) {
  const value = Number(score) || 0;

  if (value >= 70) return "Strong match";
  if (value >= 40) return "Good match";
  if (value > 0) return "Potential match";

  return "Explore";
}

function MatchReasons({ reasons = [] }) {
  if (!Array.isArray(reasons) || reasons.length === 0) {
    return null;
  }

  return (
    <div className="recommendation-reasons">
      <strong>Why this matches you</strong>
      <ul>
        {reasons.map((reason, index) => (
          <li key={`${reason}-${index}`}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}

function RecommendationCard({ recommendation }) {
  if (!recommendation?.details) return null;

  const record = recommendation.details;
  const isEvent = recommendation.kind === "event";

  const title = record.title || "Untitled";
  const description = record.description || "";
  const date = isEvent ? record.starts : record.deadline;
  const location = isEvent ? record.venue : "";
  const externalLink = isEvent
    ? record.external_url
    : record.url;

  const isInternalEvent = isEvent && record.is_internal;

  return (
    <article className="intelligence-recommendation">
      <div className="recommendation-topline">
        <span className="recommendation-type">
          {isEvent
            ? "Recommended event"
            : "Recommended opportunity"}
        </span>

        <span className="match-score">
          {getMatchLabel(recommendation.match_score)}
        </span>
      </div>

      <h3>{title}</h3>

      {record.organisation && (
        <p className="recommendation-organisation">
          {record.organisation}
        </p>
      )}

      {description && (
        <p className="recommendation-description">
          {description}
        </p>
      )}

      <div className="recommendation-meta">
        {date && (
          <span>
            ◷{" "}
            {isEvent
              ? formatDate(date)
              : `Deadline: ${formatDate(date)}`}
          </span>
        )}

        {location && <span>⌖ {location}</span>}

        {!isEvent && record.type && (
          <span>{record.type}</span>
        )}

        {!isEvent && record.cost && (
          <span>{record.cost}</span>
        )}

        {isEvent && Number(record.ticket_price) > 0 && (
          <span>
            KES{" "}
            {Number(record.ticket_price).toLocaleString("en-KE")}
          </span>
        )}

        {isEvent && record.tickets_left != null && (
          <span>{record.tickets_left} tickets available</span>
        )}
      </div>

      <MatchReasons reasons={recommendation.match_reasons} />

      {isInternalEvent ? (
        <Link to="/events" className="recommendation-link">
          View event and book tickets →
        </Link>
      ) : externalLink ? (
        <a
          className="recommendation-link"
          href={externalLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          {isEvent ? "View event details" : "View opportunity"} ↗
        </a>
      ) : (
        <Link
          to={isEvent ? "/events" : "/opportunities"}
          className="recommendation-link"
        >
          Explore more →
        </Link>
      )}
    </article>
  );
}

function RelatedPostCard({ item }) {
  const post = item?.details;

  if (!post) return null;

  return (
    <article className="intelligence-post-card">
      <div className="intelligence-post-topline">
        <span className="intelligence-post-topic">
          {(post.topic || "general").replaceAll("_", " ")}
        </span>

        <span className="match-score">
          {getMatchLabel(item.match_score)}
        </span>
      </div>

      <h3>{post.title || "Community post"}</h3>

      <p className="intelligence-post-body">
        {post.body || ""}
      </p>

      <div className="intelligence-post-meta">
        <span>
          {post.is_anonymous
            ? "Anonymous member"
            : post.author || "Her Space member"}
        </span>

        {post.created && <span>{formatDate(post.created)}</span>}
      </div>

      <MatchReasons reasons={item.match_reasons} />

      <Link
        to={`/posts/${post.id}`}
        className="recommendation-link"
      >
        Join the conversation →
      </Link>
    </article>
  );
}

function RecommendationSection({
  title,
  items = [],
  emptyMessage,
}) {
  const validItems = items.filter(
    (item) => item && item.details
  );

  return (
    <div className="intelligence-category">
      <div className="intelligence-category-heading">
        <h3>{title}</h3>
        <span>{validItems.length}</span>
      </div>

      {validItems.length > 0 ? (
        <div className="intelligence-card-grid">
          {validItems.map((item) => (
            <RecommendationCard
              key={`${item.kind}-${item.details.id}`}
              recommendation={item}
            />
          ))}
        </div>
      ) : (
        <div className="intelligence-empty">
          <span className="intelligence-empty-icon">✧</span>
          <p>{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}

export default function Intelligence() {
  const [profile, setProfile] = useState(EMPTY_PROFILE);

  const [interestsText, setInterestsText] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [goalsText, setGoalsText] = useState("");
  const [typesText, setTypesText] = useState("");

  const [recommendation, setRecommendation] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [discovery, setDiscovery] = useState([]);
  const [relatedPosts, setRelatedPosts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [profileComplete, setProfileComplete] = useState(false);
  const [semanticMatching, setSemanticMatching] = useState(false);

  useEffect(() => {
    loadIntelligence();
  }, []);

  async function loadIntelligence() {
    console.log("1. LOAD INTELLIGENCE FUNCTION RAN");

    setLoading(true);
    setError("");

    try {
      console.log("2. REQUESTING PROFILE");

      const savedProfile = await api("/intelligence/profile/", {
        auth: true,
      });

      console.log("3. PROFILE RESPONSE:", savedProfile);

      const nextProfile = {
        ...EMPTY_PROFILE,
        ...savedProfile,
      };

      setProfile(nextProfile);
      setInterestsText(toList(nextProfile.interests));
      setSkillsText(toList(nextProfile.skills));
      setGoalsText(toList(nextProfile.career_goals));
      setTypesText(toList(nextProfile.preferred_opportunity_types));
    } catch (err) {
      console.error("PROFILE LOADING ERROR:", err);
      setError(`Could not load your profile: ${errorText(err)}`);
    }

    try {
      console.log("4. REQUESTING RECOMMENDATIONS");

      await loadRecommendations();
    } catch (err) {
      console.error("RECOMMENDATION LOADING ERROR:", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadRecommendations() {
    setRefreshing(true);
    setError("");

    try {
      const data = await api("/intelligence/recommendations/", {
        auth: true,
      });

      console.log("5. RECOMMENDATIONS RESPONSE:", data);
      console.log("BEST MATCH:", data?.recommendation);
      console.log("ALL RECOMMENDATIONS:", data?.recommendations);
      console.log("DISCOVERY:", data?.discovery);
      console.log("POSTS:", data?.posts);

      setRecommendation(data?.recommendation || null);

      setRecommendations(
        Array.isArray(data?.recommendations)
          ? data.recommendations
          : []
      );

      setDiscovery(
        Array.isArray(data?.discovery)
          ? data.discovery
          : []
      );

      setRelatedPosts(
        Array.isArray(data?.posts)
          ? data.posts
          : []
      );

      setProfileComplete(data?.profile_complete !== false);
      setSemanticMatching(Boolean(data?.semantic_matching));
    } catch (err) {
      console.error("RECOMMENDATIONS API ERROR:", err);
      setError(`Could not load recommendations: ${errorText(err)}`);
    } finally {
      setRefreshing(false);
    }
  }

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

      setSuccess("Your intelligence profile has been saved.");

      await loadRecommendations();
    } catch (err) {
      console.error("PROFILE SAVE ERROR:", err);
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  const additionalRecommendations = recommendations.filter(
    (item) =>
      !(
        recommendation &&
        item.kind === recommendation.kind &&
        String(item.details?.id) ===
          String(recommendation.details?.id)
      )
  );

  if (loading) {
    return (
      <div className="intelligence-page">
        <div className="intelligence-loading">
          Loading Her Space Intelligence...
        </div>
      </div>
    );
  }

  return (
    <div className="intelligence-page">
      <section className="intelligence-hero">
        <div className="intelligence-hero-content">
          <span className="intelligence-eyebrow">
            YOUR PERSONAL GROWTH SPACE
          </span>

          <h1>Her Space Intelligence</h1>

          <p>
            Discover opportunities, events and conversations
            that connect with your interests, ambitions and
            the future you are working towards.
          </p>
        </div>

        <div className="intelligence-hero-symbol" aria-hidden="true">
          ✧
        </div>
      </section>

      {error && (
        <div className="intelligence-alert error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="intelligence-alert success" role="status">
          {success}
        </div>
      )}

      <section className="intelligence-intro">
        <div>
          <span className="intelligence-section-label">
            GETTING TO KNOW YOU
          </span>

          <h2>Build your opportunity profile</h2>

          <p>
            Tell us a little about yourself. Your answers help
            Her Space identify opportunities and community
            conversations that may interest you.
          </p>
        </div>
      </section>

      <form className="intelligence-form" onSubmit={saveProfile}>
        <div className="intelligence-form-grid">
          <label className="intelligence-field">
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

          <label className="intelligence-field">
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

          <label className="intelligence-field full-width">
            <span>Your interests</span>

            <textarea
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="e.g. Technology, entrepreneurship, finance, leadership"
              rows="3"
            />

            <small>Separate each interest with a comma.</small>
          </label>

          <label className="intelligence-field full-width">
            <span>Your skills</span>

            <textarea
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="e.g. Communication, Python, public speaking"
              rows="3"
            />

            <small>Include technical and non-technical skills.</small>
          </label>

          <label className="intelligence-field full-width">
            <span>Your career goals</span>

            <textarea
              value={goalsText}
              onChange={(e) => setGoalsText(e.target.value)}
              placeholder="e.g. Become a software engineer, start a business"
              rows="3"
            />
          </label>

          <label className="intelligence-field">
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

          <label className="intelligence-field">
            <span>Opportunity types</span>

            <input
              type="text"
              value={typesText}
              onChange={(e) => setTypesText(e.target.value)}
              placeholder="training, scholarship, programme"
            />

            <small>
              Use training, scholarship or programme.
              Leave blank to include all types.
            </small>
          </label>
        </div>

        <div className="intelligence-preferences">
          <label className="intelligence-checkbox">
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

          <label className="intelligence-checkbox">
            <input
              type="checkbox"
              checked={Boolean(profile.allow_ai_matching)}
              onChange={(e) =>
                updateField("allow_ai_matching", e.target.checked)
              }
            />

            <span>
              <strong>Allow AI-powered profile matching</strong>
              <small>
                Allow Her Space to send your profile preferences,
                including interests, skills, career goals, field
                of study and preferred location, to OpenAI for
                semantic matching. You can turn this off at any
                time. Basic keyword matching will still work.
              </small>
            </span>
          </label>

          <label className="intelligence-checkbox">
            <input
              type="checkbox"
              checked={Boolean(profile.allow_ai_post_processing)}
              onChange={(e) =>
                updateField("allow_ai_post_processing", e.target.checked)
              }
            />

            <span>
              <strong>Allow AI to process my community posts</strong>
              <small>
                Allow eligible, non-anonymous posts you create
                to be processed for relevant community
                recommendations. Anonymous posts and sensitive
                menstrual or hygiene topics are excluded.
                You can withdraw this permission at any time.
              </small>
            </span>
          </label>
        </div>

        <button
          type="submit"
          className="intelligence-save-button"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save my profile"}
        </button>
      </form>

      <section className="intelligence-results">
        <div className="intelligence-results-heading">
          <div>
            <span className="intelligence-section-label">
              A LITTLE MORE PERSONAL
            </span>

            <h2>Picked for you</h2>

            <p>
              Opportunities, events and conversations selected
              using your profile and interests.
            </p>

            <small>
              {semanticMatching
                ? "AI-powered semantic matching is active."
                : "Using profile-based keyword matching."}
            </small>
          </div>

          <button
            type="button"
            className="intelligence-refresh-button"
            onClick={loadRecommendations}
            disabled={refreshing}
          >
            {refreshing ? "Updating..." : "Refresh"}
          </button>
        </div>

        {!profileComplete ? (
          <div className="intelligence-empty">
            <span className="intelligence-empty-icon">✧</span>
            <h3>Let's get to know you first</h3>
            <p>
              Add at least one interest, skill, career goal
              or field of study, then save your profile to
              start receiving recommendations.
            </p>
          </div>
        ) : (
          <>
            <RecommendationSection
              title="Your best match"
              items={recommendation ? [recommendation] : []}
              emptyMessage="We couldn't find a strong match yet. Explore the other suggestions below."
            />

            <RecommendationSection
              title="More opportunities and events for you"
              items={additionalRecommendations}
              emptyMessage="There are no additional strong matches at the moment."
            />

            <RecommendationSection
              title="Explore something new"
              items={discovery}
              emptyMessage="There are no additional discovery suggestions right now."
            />

            <div className="intelligence-category">
              <div className="intelligence-category-heading">
                <h3>Conversations you may enjoy</h3>
                <span>{relatedPosts.length}</span>
              </div>

              <p className="intelligence-category-description">
                Existing community posts connected to your
                interests and passions.
              </p>

              {relatedPosts.length > 0 ? (
                <div className="intelligence-card-grid">
                  {relatedPosts.map((item, index) => (
                    <RelatedPostCard
                      key={
                        item.details?.id ||
                        `related-post-${index}`
                      }
                      item={item}
                    />
                  ))}
                </div>
              ) : (
                <div className="intelligence-empty">
                  <span className="intelligence-empty-icon">♡</span>
                  <h3>No related conversations just yet</h3>
                  <p>
                    There aren't any existing posts matching your
                    interests at the moment. As members share more,
                    relevant conversations may appear here.
                  </p>

                  <Link
                    to="/posts"
                    className="recommendation-link"
                  >
                    Explore community posts →
                  </Link>
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <p className="intelligence-disclaimer">
        Recommendations are suggestions based on information
        in your profile and existing Her Space content. Always
        check original opportunity details and eligibility
        requirements before applying.
      </p>
    </div>
  );
}
