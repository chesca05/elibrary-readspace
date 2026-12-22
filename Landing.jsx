import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Landing() {
  const { continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onGuest() {
    setBusy(true); setError('');
    try { await continueAsGuest(); navigate('/app'); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <p className="eyebrow">A cozy digital library</p>
          <h1>ReadSpace</h1>
          <p className="hero-tagline">Your Space for Endless Learning.</p>
          <p className="lead">
            Discover books across many categories and build your own personal library, on the web and on your Android phone.
            Ask the embedded assistant for recommendations from the real catalog.
          </p>
          <div className="actions">
            <Link to="/login" className="btn btn-light">Sign In</Link>
            <Link to="/register" className="btn btn-accent">Create Account</Link>
            <button className="btn btn-outline-light" onClick={onGuest} disabled={busy}>
              {busy ? 'Starting…' : 'Continue as Guest'}
            </button>
          </div>
          {error && <p className="alert alert-error" role="alert">{error}</p>}
        </div>
      </section>
      <section className="container features" aria-label="Features">
        <div className="card"><h2>Discover</h2><p className="muted">Browse the library by category and find books by title or author.</p></div>
        <div className="card"><h2>Your personal library</h2><p className="muted">Create a free account to keep your own collection. Guests can browse without signing up.</p></div>
        <div className="card"><h2>AI assistant</h2><p className="muted">Search, compare, and get recommendations from the real library catalog.</p></div>
      </section>
    </>
  );
}
