import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';
import Field from '../components/Field.jsx';

const empty = { title: '', author: '', category: '', description: '', publisher: '', isbn: '', publishedYear: '', resourceUrl: '', licenseNote: '' };

export default function Admin() {
  const { session, isGuest } = useAuth();
  const isAdmin = Boolean(session?.user?.isAdmin);
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  if (isGuest || !isAdmin) return <Navigate to="/app" replace />;

  async function refresh() {
    const [s, b] = await Promise.all([api.adminStats(session.token), api.adminBooks(session.token)]);
    setStats(s);
    setBooks(b.books || []);
  }

  useEffect(() => { refresh().catch((e) => setError(e.message)); }, [session.token]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setError(''); setMsg('');
    const body = {
      title: form.title,
      author: form.author,
      category: form.category,
      description: form.description || null,
      publisher: form.publisher || null,
      isbn: form.isbn || null,
      publishedYear: form.publishedYear ? Number(form.publishedYear) : null,
      resourceUrl: form.resourceUrl || null,
      licenseNote: form.licenseNote || null,
    };
    try {
      if (editing) await api.adminUpdateBook(session.token, editing, body);
      else await api.adminAddBook(session.token, body);
      setForm(empty); setEditing(null);
      setMsg(editing ? 'Book updated.' : 'Book added.');
      await refresh();
    } catch (err) { setError(err.message); }
  }

  async function onDelete(id) {
    if (!window.confirm('Delete this book from the shared catalog?')) return;
    try { await api.adminDeleteBook(session.token, id); await refresh(); }
    catch (err) { setError(err.message); }
  }

  return (
    <>
      <p className="eyebrow">Administration</p>
      <h1>Admin dashboard</h1>
      {stats && (
        <>
          <div className="grid-cards">
            <div className="card"><h2>{stats.books}</h2><p className="muted">Books</p></div>
            <div className="card"><h2>{stats.users}</h2><p className="muted">Registered users</p></div>
            <div className="card"><h2>{stats.downloads}</h2><p className="muted">Downloads tracked</p></div>
          </div>
          {stats.topDownloads?.length > 0 && (
            <div className="card">
              <h2>Top downloads</h2>
              <ol>
                {stats.topDownloads.slice(0, 5).map((b) => (
                  <li key={b.id}>{b.title} — {b.downloads}</li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {msg && <p className="alert alert-success" role="status">{msg}</p>}

      <form className="card" onSubmit={onSubmit} style={{ marginBottom: '1.5rem' }}>
        <h2>{editing ? 'Edit book' : 'Add book'}</h2>
        <Field id="t" label="Title" value={form.title} onChange={set('title')} />
        <Field id="a" label="Author" value={form.author} onChange={set('author')} />
        <Field id="c" label="Category" value={form.category} onChange={set('category')} />
        <Field id="d" label="Description" value={form.description} onChange={set('description')} />
        <Field id="p" label="Publisher" value={form.publisher} onChange={set('publisher')} />
        <Field id="y" label="Publication year" value={form.publishedYear} onChange={set('publishedYear')} />
        <Field id="i" label="ISBN" value={form.isbn} onChange={set('isbn')} />
        <Field id="u" label="Legal download URL" value={form.resourceUrl} onChange={set('resourceUrl')} />
        <Field id="l" label="License note" value={form.licenseNote} onChange={set('licenseNote')} />
        <button className="btn btn-primary" type="submit">{editing ? 'Save changes' : 'Add to catalog'}</button>
        {editing && <button type="button" className="btn btn-light" onClick={() => { setEditing(null); setForm(empty); }}>Cancel</button>}
      </form>

      <div className="card" style={{ overflowX: 'auto' }}>
        <h2>Collection</h2>
        <table className="admin-table">
          <thead><tr><th>Title</th><th>Author</th><th>Category</th><th></th></tr></thead>
          <tbody>
            {books.map((b) => (
              <tr key={b.id}>
                <td>{b.title}</td>
                <td>{b.author}</td>
                <td>{b.category}</td>
                <td>
                  <button type="button" className="link-btn" onClick={() => { setEditing(b.id); setForm({
                    title: b.title, author: b.author, category: b.category, description: b.description || '',
                    publisher: b.publisher || '', isbn: b.isbn || '', publishedYear: b.publishedYear || '',
                    resourceUrl: b.resourceUrl || '', licenseNote: b.licenseNote || '',
                  }); }}>Edit</button>
                  {' · '}
                  <button type="button" className="link-btn" onClick={() => onDelete(b.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
