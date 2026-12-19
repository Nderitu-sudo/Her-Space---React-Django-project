
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { logout } from "../api.js";
import "./Admin.css";

export default function AdminLayout() {
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span>♡</span> Her Space
          <small>Administration</small>
        </div>

        <nav className="admin-navigation">
          <NavLink to="/admin" end>Dashboard</NavLink>
          <NavLink to="/admin/members">
  <span>♙</span>
  <span>Members</span>
</NavLink>
          <NavLink to="/admin/posts">
  ✎      <span>Community posts</span>
          </NavLink>
          <NavLink to="/admin/events">Events</NavLink>
          <NavLink to="/admin/opportunities">Opportunities</NavLink>
          <NavLink to="/admin/bookings">Ticket bookings</NavLink>
          <NavLink to="/admin/donations">Donations</NavLink>
          <NavLink to="/admin/payments">Payments</NavLink>
          <NavLink to="/admin/lessons">
          <NavLink to="/admin/reports">
  <span>⚑</span>
  <span>Reports</span>
</NavLink>

<NavLink to="/admin/comments">
  <span>☰</span>
  <span>Comments</span>
</NavLink>
          
  ✎ <span>Learning lessons</span>
</NavLink>

<NavLink to="/admin/awareness">
  ♡ <span>Awareness articles</span>
</NavLink>
        </nav>

        <div className="admin-sidebar-bottom">
          <NavLink to="/">← View Her Space</NavLink>
          <button onClick={handleLogout}>Log out</button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span>HER SPACE</span>
            <h2>Administration</h2>
          </div>
          <span className="admin-status">Administrator</span>
        </header>

        <section className="admin-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
