import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function BrandLink({ to, onClick, className = '' }) {
  return (
    <Link to={to} className={`brand ${className}`.trim()} onClick={onClick}>
      <span className="brand-mark" aria-hidden="true">R</span> ReadSpace
    </Link>
  );
}

export default function AppLayout() {
  const { session, isGuest, logout, exitGuest } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  async function onLogout() { await logout(); navigate('/', { replace: true }); }
  function onExit() { exitGuest(); navigate('/', { replace: true }); }

  const nav = (
    <>
      <NavLink to="/app" end onClick={close}>Home</NavLink>
      <NavLink to="/app/explore" onClick={close}>Explore Library</NavLink>
      <NavLink to="/app/library" onClick={close}>My Library</NavLink>
      <NavLink to="/app/assistant" onClick={close}>Assistant</NavLink>
      <NavLink to="/app/profile" onClick={close}>Profile</NavLink>
      {session?.user?.isAdmin && <NavLink to="/app/admin" onClick={close}>Admin</NavLink>}
      <span className={`badge ${isGuest ? 'badge-guest' : 'badge-user'}`}>
        {isGuest ? 'Guest Mode' : session.user.fullName}
      </span>
      {isGuest
        ? <button className="btn btn-outline btn-sm" onClick={onExit}>Exit Guest Mode</button>
        : <button className="btn btn-outline btn-sm" onClick={onLogout}>Logout</button>}
    </>
  );

  return (
    <>
      <header className="topbar app-mobile-bar">
        <div className="container topbar-inner">
          <BrandLink to="/app" onClick={close} />
          <button className="menu-btn" aria-expanded={open} aria-controls="app-nav" onClick={() => setOpen(!open)}>
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </header>
      <div className="app-shell">
        <nav id="app-nav" className={`nav sidebar ${open ? 'open' : ''}`} aria-label="Dashboard">
          <BrandLink to="/app" onClick={close} className="sidebar-brand" />
          <p className="sidebar-tagline">Your Space for Endless Learning.</p>
          {nav}
        </nav>
        <main className="container page app-main"><Outlet /></main>
      </div>
    </>
  );
}
