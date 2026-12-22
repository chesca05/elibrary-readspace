import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand" onClick={close}>
            <span className="brand-mark" aria-hidden="true">R</span> ReadSpace
          </Link>
          <button className="menu-btn" aria-expanded={open} aria-controls="public-nav" onClick={() => setOpen(!open)}>
            {open ? 'Close' : 'Menu'}
          </button>
          <nav id="public-nav" className={`nav ${open ? 'open' : ''}`} aria-label="Main">
            <NavLink to="/" end onClick={close}>Home</NavLink>
            <NavLink to="/app/explore" onClick={close}>Explore</NavLink>
            <NavLink to="/about" onClick={close}>About</NavLink>
            <NavLink to="/login" onClick={close}>Login</NavLink>
          </nav>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="footer">
        <div className="container">ReadSpace · Your Space for Endless Learning.</div>
      </footer>
    </>
  );
}
