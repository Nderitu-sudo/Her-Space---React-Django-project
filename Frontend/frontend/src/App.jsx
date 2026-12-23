import { useState, useEffect } from "react";
import { Link, NavLink, Outlet, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import "./App.css";
import "./search.css";
import { isLoggedIn, logout } from "./api.js";

import Home from "./pages/Home.jsx";
import Register from "./pages/Register.jsx";
import Login from "./pages/Login.jsx";
import Posts from "./pages/Posts.jsx";
import PostDetail from "./pages/PostDetail.jsx";
import CreatePost from "./pages/CreatePost.jsx";
import Events from "./pages/Events.jsx";
import Opportunities from "./pages/Opportunities.jsx";
import Profile from "./pages/Profile.jsx";
import Share from "./pages/Share.jsx";
import Learn, { LearnArticle } from "./pages/Learn.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import NotFound from "./pages/Error.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import Search from "./pages/Search.jsx";
import Cycle from "./pages/Cycle.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import PublicProfile from "./pages/PublicProfile.jsx";
import AdminRoute from "./admin/AdminRoute.jsx";
import AdminLayout from "./admin/AdminLayout.jsx";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import AdminEvents from "./admin/AdminEvents.jsx";
import AdminOpportunities from "./admin/AdminOpportunities.jsx";
import AdminBookings from "./admin/AdminBookings.jsx";
import AdminDonations from "./admin/AdminDonations.jsx";
import AdminPayments from "./admin/AdminPayments.jsx";
import AdminLessons from "./admin/AdminLessons.jsx";
import AdminAwareness from "./admin/AdminAwareness.jsx";
import AdminPosts from "./admin/AdminPosts.jsx";
import AdminMembers from "./admin/AdminMembers.jsx";
import AdminReports from "./admin/AdminReports.jsx";
import AdminComments from "./admin/AdminComments.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import VerifyLogin from "./pages/VerifyLogin.jsx";



function Layout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [term, setTerm] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [bottomExploreOpen, setBottomExploreOpen] = useState(false);

  const loggedIn = isLoggedIn();
  const exploreActive =
    location.pathname.startsWith("/events") || location.pathname.startsWith("/opportunities");

  const cls = ({ isActive }) => (isActive ? "nav-active" : "");

  const closeMenu = () => {
    setMenuOpen(false);
    setExploreOpen(false);
    setBottomExploreOpen(false);
  };

  // Close every menu whenever the user changes page.
  useEffect(() => {
    setMenuOpen(false);
    setExploreOpen(false);
    setBottomExploreOpen(false);
  }, [location.pathname]);

  // Escape closes the bottom Explore pop-up.
  useEffect(() => {
    if (!bottomExploreOpen) return;
    const onKey = (e) => e.key === "Escape" && setBottomExploreOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bottomExploreOpen]);

  const goSearch = (e) => {
    e.preventDefault();
    const t = term.trim();
    if (t) {
      navigate(`/search?q=${encodeURIComponent(t)}`);
      setTerm("");
      closeMenu();
    }
  };

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate("/");
  };

  const navigationLinks = (
    <>
      <NavLink className={cls} to="/" onClick={closeMenu}>Home</NavLink>
      <NavLink className={cls} to="/about" onClick={closeMenu}>About</NavLink>
      <NavLink className={cls} to="/posts" onClick={closeMenu}>Posts</NavLink>
      <NavLink className={cls} to="/learn" onClick={closeMenu}>Learn</NavLink>
      

      {/* EXPLORE DROPDOWN */}
      <div className={`explore-nav ${exploreOpen ? "explore-open" : ""}`}>
        <button
          type="button"
          className="explore-trigger"
          onClick={() => setExploreOpen((open) => !open)}
          aria-expanded={exploreOpen}
          aria-haspopup="true"
        >
          Explore
          <span className="explore-arrow"></span>
        </button>

        {exploreOpen && (
          <div className="explore-dropdown">
            <NavLink to="/events" className={cls} onClick={closeMenu}>
              <span className="explore-item-icon">♡</span>
              <span>
                <strong>Events</strong>
                <small>Discover upcoming events</small>
              </span>
            </NavLink>

            <NavLink to="/opportunities" className={cls} onClick={closeMenu}>
              <span className="explore-item-icon">✧</span>
              <span>
                <strong>Opportunities</strong>
                <small>Explore opportunities for growth</small>
              </span>
            </NavLink>
          </div>
        )}
      </div>

      

      <NavLink className={cls} to="/share" onClick={closeMenu}>Share</NavLink>

      {loggedIn && (
        <>
          <NavLink className={cls} to="/profile" onClick={closeMenu}>Profile</NavLink>
          <NavLink className={cls} to="/cycle" onClick={closeMenu}>My Cycle</NavLink>
        </>
      )}

      <NavLink className={cls} to="/contact" onClick={closeMenu}>Contact</NavLink>

      {loggedIn ? (
        <button type="button" className="btn small" onClick={handleLogout}>Log out</button>
      ) : (
        <>
          <NavLink className={cls} to="/login" onClick={closeMenu}>Log in</NavLink>
          <Link className="btn small" to="/register" onClick={closeMenu}>Join</Link>
        </>
      )}
    </>
  );

  return (
    <div className="app-layout">
      <header className="site-header">
        <div className="wrap bar">
          <Link className="logo" to="/" onClick={closeMenu}>
            <span className="logo-icon">♡</span>
            <span>Her Space</span>
          </Link>

          {/* Desktop navigation */}
          <nav className="main-nav desktop-nav">
            <form className="nav-search" role="search" onSubmit={goSearch}>
              <label htmlFor="nav-q" className="sr-only">Search Her Space</label>
              <input
                id="nav-q"
                type="search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search"
              />
            </form>

            {navigationLinks}
          </nav>

          {/* Mobile menu button */}
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>

        {/* Mobile dropdown menu */}
        {menuOpen && (
          <div className="mobile-menu" id="mobile-navigation">
            <form className="nav-search mobile-search" role="search" onSubmit={goSearch}>
              <label htmlFor="mobile-nav-q" className="sr-only">Search Her Space</label>
              <input
                id="mobile-nav-q"
                type="search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search Her Space..."
              />
              <button type="submit" className="btn small">Search</button>
            </form>

            <nav className="mobile-menu-links">{navigationLinks}</nav>
          </div>
        )}
      </header>

      <main className="wrap main-content">
        <Outlet />
      </main>

      {/* Explore pop-up for the mobile bottom bar */}
      {bottomExploreOpen && (
        <>
          <button
            type="button"
            className="bottom-sheet-backdrop"
            aria-label="Close explore menu"
            onClick={() => setBottomExploreOpen(false)}
          />
          <div className="bottom-sheet" id="bottom-explore">
            <NavLink to="/events" className={cls}>
              <span className="explore-item-icon" aria-hidden="true">♡</span>
              <span>
                <strong>Events</strong>
                <small>Discover upcoming events</small>
              </span>
            </NavLink>

            <NavLink to="/opportunities" className={cls}>
              <span className="explore-item-icon" aria-hidden="true">✧</span>
              <span>
                <strong>Opportunities</strong>
                <small>Explore opportunities for growth</small>
              </span>
            </NavLink>
          </div>
        </>
      )}

      {/* Mobile bottom navigation */}
      <nav className="mobile-bottom-nav" aria-label="Main mobile navigation">
        <NavLink to="/" end className={cls}>
          <span className="bottom-nav-icon" aria-hidden="true">⌂</span>
          <span>Home</span>
        </NavLink>

        <NavLink to="/posts" className={cls}>
          <span className="bottom-nav-icon" aria-hidden="true">♡</span>
          <span>Posts</span>
        </NavLink>

        <NavLink to="/learn" className={cls}>
          <span className="bottom-nav-icon" aria-hidden="true">✿</span>
          <span>Learn</span>
        </NavLink>

        <button
          type="button"
          className={`bottom-nav-btn ${exploreActive || bottomExploreOpen ? "nav-active" : ""}`}
          onClick={() => setBottomExploreOpen((open) => !open)}
          aria-expanded={bottomExploreOpen}
          aria-haspopup="true"
          aria-controls="bottom-explore"
        >
          <span className="bottom-nav-icon" aria-hidden="true">◎</span>
          <span>Explore</span>
        </button>

        <NavLink to="/share" className={cls}>
          <span className="bottom-nav-icon" aria-hidden="true">⇧</span>
          <span>Share</span>
        </NavLink>

        {loggedIn ? (
          <NavLink to="/profile" className={cls}>
            <span className="bottom-nav-icon" aria-hidden="true">○</span>
            <span>Profile</span>
          </NavLink>
        ) : (
          <NavLink to="/login" className={cls}>
            <span className="bottom-nav-icon" aria-hidden="true">↗</span>
            <span>Log in</span>
          </NavLink>
        )}
      </nav>

      <footer className="site-footer">
        <div className="wrap footer-content">
          <div>
            <Link className="footer-logo" to="/">♡ Her Space</Link>
            <p>
              A community where women can share their stories,
              experiences and thoughts without judgment.
            </p>
          </div>

          <div className="footer-links">
            <Link to="/about">About us</Link>
            <Link to="/posts">Explore posts</Link>
            <Link to="/search">Search</Link>
            <Link to="/contact">Contact</Link>
          </div>

          <div className="footer-bottom">
            Her Space is a peer-support community.
            Posts are shared experiences, not medical advice.
            <br />
            <Link to="/about">Read our community guidelines</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<AdminRoute />}>
  <Route path="/admin" element={<AdminLayout />}>
    <Route index element={<AdminDashboard />} />
    <Route path="members" element={<AdminMembers />} />
    <Route path="events" element={<AdminEvents />} />
    <Route path="opportunities" element={<AdminOpportunities />} />
    <Route path="bookings" element={<AdminBookings />} />
    <Route path="donations" element={<AdminDonations />} />
    <Route path="payments" element={<AdminPayments />} />
    <Route path="lessons" element={<AdminLessons />} />
<Route path="awareness" element={<AdminAwareness />} />
<Route path="posts" element={<AdminPosts />} />
<Route path="reports" element={<AdminReports />} />
<Route path="comments" element={<AdminComments />} />
  </Route>
    </Route>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/verify-login" element={<VerifyLogin />} />
        <Route path="/login" element={<Login />} />
        <Route path="/posts" element={<Posts />} />
        <Route path="/events" element={<Events />} />
        <Route path="/opportunities" element={<Opportunities />} />
        <Route path="/posts/:id" element={<PostDetail />} />
        <Route path="/create" element={<CreatePost />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/share" element={<Share />} />
        <Route path="/search" element={<Search />} />
        <Route path="/cycle" element={<Cycle />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/learn/:slug" element={<LearnArticle />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
        <Route path="/members/:username" element={<PublicProfile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
