
import { Link } from "react-router-dom";
import "../About.css";

const GUIDELINES = [
  ["Be kind.", "Disagree gently. No hate, shaming or bullying, in posts or comments."],
  ["Share, don’t diagnose.", "Post what happened to you and what helped. Please don’t present it as medical fact."],
  ["Respect privacy.", "Never try to work out who posted anonymously, and don’t share anyone’s personal details."],
  ["Report harm.", "If something hurts or misleads, report it. A moderator will look at it."],
];

export default function About() {
  return (
    <main className="about-page">

      {/* HERO SECTION */}
      <section className="about-intro">
        <span className="about-eyebrow">
          ♡ GET TO KNOW US
        </span>

        <h1>
          Some things are hard
          <span> to ask out loud.</span>
        </h1>

        <p className="about-lead">
          Many girls and women carry questions about their bodies,
          their work and their futures, and have nowhere safe to ask.
          Her Space is a place to share what you’ve lived through
          and read what others have, without being judged.
        </p>

        <div className="about-hero-note">
          <span>♡</span>
          A community built on understanding, kindness and shared experiences.
        </div>
      </section>

      {/* WHAT WE TALK ABOUT */}
      <section className="about-sec about-topics">
        <div className="about-section-heading">
          <span className="about-eyebrow">OUR COMMUNITY</span>
          <h2>Every conversation has a place here.</h2>
        </div>

        <p>
          Menstrual health, hygiene and wellbeing, career, education,
          opinions and everyday life. Everything here is one person’s
          experience, offered to someone who might need it.
        </p>

        <div className="about-topic-grid">
          <div className="about-topic-card">
            <span>♡</span>
            <h3>Menstrual health</h3>
            <p>Periods, cycles and experiences we should talk about.</p>
          </div>

          <div className="about-topic-card">
            <span>✿</span>
            <h3>Hygiene & wellbeing</h3>
            <p>Everyday habits, self-care and feeling good.</p>
          </div>

          <div className="about-topic-card">
            <span>↗</span>
            <h3>Career</h3>
            <p>Work experiences, opportunities and finding your path.</p>
          </div>

          <div className="about-topic-card">
            <span>✎</span>
            <h3>Education</h3>
            <p>Learning, growing and navigating school or university.</p>
          </div>

          <div className="about-topic-card">
            <span>♡</span>
            <h3>Opinions</h3>
            <p>Honest thoughts, different perspectives and open conversations.</p>
          </div>

          {/* NEW GENERAL CATEGORY */}
          <div className="about-topic-card">
            <span>✧</span>
            <h3>General</h3>
            <p>
              Everyday experiences, friendships, relationships, family,
              lifestyle, celebrations and anything else you'd like to share.
            </p>
          </div>
        </div>
      </section>

      {/* ANONYMOUS POSTING */}
      <section className="about-sec about-anonymous">
        <div className="about-anon-heading">
          <span className="about-eyebrow">YOUR IDENTITY, YOUR CHOICE</span>

          <h2>
            Speak freely.
            <span> Stay in control.</span>
          </h2>

          <p>
            Turn on <strong>Post anonymously</strong> when you write,
            and your name is left off. Your post is still tied to
            your account, so that abuse can be dealt with.
          </p>
        </div>

        <div className="about-anon-grid">
          <div className="about-anon-card">
            <div className="about-anon-icon">♡</div>
            <span className="about-card-label">PUBLIC VIEW</span>
            <h3>Other members see</h3>
            <p>
              “Anonymous” in place of your name. Nothing in the
              page shows who wrote it.
            </p>
          </div>

          <div className="about-anon-card highlighted">
            <div className="about-anon-icon">✿</div>
            <span className="about-card-label">PRIVATE VIEW</span>
            <h3>You and moderators see</h3>
            <p>
              You see your own anonymous posts in your profile.
              Moderators can see the account only to remove abuse.
            </p>
          </div>
        </div>
      </section>

      {/* COMMUNITY GUIDELINES */}
      <section className="about-sec about-guidelines">
        <div className="about-section-heading">
          <span className="about-eyebrow">OUR COMMUNITY PROMISE</span>
          <h2>Let's make this a safe space for everyone.</h2>
          <p>
            A few simple guidelines help keep Her Space respectful,
            supportive and welcoming.
          </p>
        </div>

        <dl className="rules">
          {GUIDELINES.map(([lead, text], index) => (
            <div className="about-rule" key={lead}>
              <span className="rule-number">
                0{index + 1}
              </span>

              <div className="rule-content">
                <dt>{lead}</dt>
                <dd>{text}</dd>
              </div>

              <span className="rule-heart">♡</span>
            </div>
          ))}
        </dl>
      </section>

      {/* SAFETY AND LIMITATIONS */}
      <section className="about-sec about-safety">
        <div className="about-safety-icon">!</div>

        <div>
          <span className="about-eyebrow">IMPORTANT TO KNOW</span>
          <h2>Supporting you, while being honest about our limits.</h2>

          <p>
            It can’t give medical advice, and it isn’t an emergency
            service. If you’re worried about your health, talk to
            a doctor. If you’re in danger, contact your local
            emergency services.
          </p>

          <p>
            It also can’t check who signs up. This space is made
            for women, and we rely on everyone to respect that
            and to report anything that doesn’t belong.
          </p>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="about-end">
        <span className="about-end-heart">♡</span>

        <span className="about-eyebrow">THERE'S A PLACE FOR YOU HERE</span>

        <h2>
          Your story deserves
          <span> to be heard.</span>
        </h2>

        <p>
          Join a community where women listen, share and support one another.
        </p>

        <div className="about-end-actions">
          <Link className="btn" to="/register">
            Join Her Space →
          </Link>

          <Link className="btn ghost" to="/posts">
            Read posts
          </Link>
        </div>

        <Link className="about-contact" to="/contact">
          Have questions? Contact us →
        </Link>
      </section>

    </main>
  );
}
