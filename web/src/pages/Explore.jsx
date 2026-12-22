import { useEffect, useMemo, useState, useCallback } from 'react';
import { api, ApiError } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import BookCard from '../components/BookCard.jsx';
import BookDetails from '../components/BookDetails.jsx';

export default function Explore() {
  const { session, expire } = useAuth();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState(null);

  const load = useCallback(() => {
    setStatus('loading');
    api.books(session.token)
      .then((d) => { setData(d); setStatus('ready'); })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return expire(); // session ended -> back to login
        setError(err.message); setStatus('error');
      });
  }, [session.token, expire]);

  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.books.filter((b) =>
      (category === 'All' || b.category === category) &&
      (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.category.toLowerCase().includes(q)));
  }, [data, query, category]);

  return (
    <>
      <p className="eyebrow">Catalog</p>
      <h1>Explore Library</h1>
      <p className="muted">Two hundred titles across many categories. Search by title or author, or filter by category.</p>

      <div className="searchbar">
        <label htmlFor="search" className="sr-only">Search by title or author</label>
        <input id="search" type="search" placeholder="Search by title or author" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {status === 'loading' && <p role="status" className="center-msg">Loading books…</p>}
      {status === 'error' && (
        <div className="alert alert-error" role="alert">
          {error} <button className="link-btn" onClick={load}>Try again</button>
        </div>
      )}
      {status === 'ready' && (
        <>
          <div className="chips" role="group" aria-label="Categories">
            {['All', ...data.categories].map((c) => (
              <button key={c} className={`chip ${c === category ? 'chip-active' : ''}`} aria-pressed={c === category} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </div>
          <p className="muted" role="status">{shown.length} {shown.length === 1 ? 'book' : 'books'} shown</p>
          {shown.length === 0
            ? <p className="card">No books match your search.</p>
            : <div className="book-grid">{shown.map((b) => <BookCard key={b.id} book={b} onSelect={setSelected} />)}</div>}
        </>
      )}
      {selected && <BookDetails book={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
