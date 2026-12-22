import { useState } from 'react';
import { Link } from 'react-router-dom';
import BookCover from './BookCover.jsx';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function BookDetails({ book, onClose, onChanged }) {
  const { session, isGuest } = useAuth();
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(favorite = false) {
    setErr(''); setMsg('');
    if (isGuest) { setErr('Guests cannot save books. Create an account first.'); return; }
    setBusy(true);
    try {
      await api.saveToLibrary(session.token, book.id, favorite);
      setMsg(favorite ? 'Saved and marked as a favorite.' : 'Saved to My Library.');
      onChanged?.();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  async function download() {
    setErr(''); setMsg('');
    setBusy(true);
    try {
      const r = await api.downloadBook(session.token, book.id);
      setMsg(`${r.remaining} download${r.remaining === 1 ? '' : 's'} remaining.`);
      window.open(r.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  return (
    <div className="dialog-backdrop" role="presentation" onClick={onClose}>
      <div className="card dialog" role="dialog" aria-modal="true" aria-labelledby="book-dialog-title" onClick={(e) => e.stopPropagation()}>
        <BookCover book={book} />
        <h2 id="book-dialog-title">{book.title}</h2>
        <p className="muted">{book.author}{book.publishedYear ? ` · ${book.publishedYear}` : ''}{book.publisher ? ` · ${book.publisher}` : ''}</p>
        <span className="tag">{book.category}</span>
        {book.isbn && <p className="muted">ISBN {book.isbn}</p>}
        {book.description && <p>{book.description}</p>}
        <p className="muted">{book.licenseNote}</p>
        {err && <p className="alert alert-error" role="alert">{err}</p>}
        {msg && <p className="alert alert-success" role="status">{msg}</p>}
        <div className="actions" style={{ marginTop: '1rem' }}>
          {book.downloadAvailable || book.resourceUrl
            ? <button type="button" className="btn btn-secondary" disabled={busy} onClick={download}>Legal download</button>
            : <span className="muted">No authorized download</span>}
          {isGuest
            ? <Link className="btn btn-primary" to="/register">Create account to save</Link>
            : (
              <>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save(false)}>Save to My Library</button>
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => save(true)}>Favorite</button>
              </>
            )}
          <button type="button" className="btn btn-light" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
