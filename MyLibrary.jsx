import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api, ApiError } from '../api.js';
import BookCard from '../components/BookCard.jsx';
import BookDetails from '../components/BookDetails.jsx';

export default function MyLibrary() {
  const { session, isGuest, expire } = useAuth();
  const [books, setBooks] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [onlyFav, setOnlyFav] = useState(false);

  const load = useCallback(() => {
    if (isGuest) { setStatus('guest'); return; }
    setStatus('loading');
    api.library(session.token)
      .then((d) => { setBooks(d.books || []); setStatus('ready'); })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return expire();
        setError(err.message); setStatus('error');
      });
  }, [isGuest, session?.token, expire]);

  useEffect(() => { load(); }, [load]);

  const shown = onlyFav ? books.filter((b) => b.favorite) : books;

  if (isGuest) {
    return (
      <>
        <p className="eyebrow">Your shelves</p>
        <h1>My Library</h1>
        <div className="card empty">
          <h2>You are in Guest Mode</h2>
          <p className="muted">Guests will need an account to keep a library.</p>
          <p><Link to="/register">Create an account</Link></p>
        </div>
      </>
    );
  }

  return (
    <>
      <p className="eyebrow">Your shelves</p>
      <h1>My Library</h1>
      <p className="muted">Books you save here stay on this account and sync with the Android app.</p>
      <div className="chips">
        <button type="button" className={`chip ${!onlyFav ? 'chip-active' : ''}`} onClick={() => setOnlyFav(false)}>All saved</button>
        <button type="button" className={`chip ${onlyFav ? 'chip-active' : ''}`} onClick={() => setOnlyFav(true)}>Favorites</button>
      </div>
      {status === 'loading' && <p className="center-msg">Loading your library…</p>}
      {status === 'error' && <p className="alert alert-error">{error}</p>}
      {status === 'ready' && shown.length === 0 && (
        <div className="card empty">
          <h2>Nothing here yet</h2>
          <p className="muted">Save a title from Explore or ask the assistant and confirm.</p>
          <Link className="btn btn-primary" to="/app/explore">Explore Library</Link>
        </div>
      )}
      {status === 'ready' && shown.length > 0 && (
        <div className="book-grid">{shown.map((b) => <BookCard key={b.id} book={b} onSelect={setSelected} />)}</div>
      )}
      {selected && <BookDetails book={selected} onClose={() => setSelected(null)} onChanged={load} />}
    </>
  );
}
