import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import BookCard from './BookCard.jsx';
import BookDetails from './BookDetails.jsx';

export default function AIChat() {
  const { session, isGuest } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const [books, setBooks] = useState([]);
  const [selected, setSelected] = useState(null);
  const [lastBookIds, setLastBookIds] = useState([]);

  async function send(e) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setBusy(true);
    setError('');
    try {
      const r = await api.aiChat(session.token, { messages: next, lastBookIds });
      setMessages([...next, { role: 'assistant', content: r.reply }]);
      setBooks(r.books || []);
      setLastBookIds((r.books || []).map((b) => b.id));
      setPending(r.pendingAction || null);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    try {
      const r = await api.aiConfirm(session.token, pending.id);
      setMessages((m) => [...m, { role: 'assistant', content: r.message }]);
      setPending(null);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  async function cancel() {
    if (!pending) return;
    try { await api.aiCancel(session.token, pending.id); } catch { /* ignore */ }
    setPending(null);
  }

  return (
    <section className="card ai-card" aria-labelledby="ai-title">
      <div className="ai-head">
        <h2 id="ai-title">AI Library Assistant</h2>
        <span className="badge badge-planned">Catalog tools</span>
      </div>
      <p className="muted">Ask in plain language. Answers use the real ReadSpace catalog. Saving to My Library requires your confirmation{isGuest ? ' and a registered account' : ''}.</p>
      <div className="ai-log" aria-live="polite">
        {messages.map((m, i) => (
          <p key={i} className={m.role === 'user' ? 'ai-user' : 'ai-bot'}><strong>{m.role === 'user' ? 'You' : 'Assistant'}:</strong> {m.content}</p>
        ))}
      </div>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {pending && (
        <div className="alert alert-info">
          <p>{pending.prompt}</p>
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={confirm}>Confirm save</button>
          {' '}
          <button type="button" className="btn btn-light btn-sm" onClick={cancel}>Cancel</button>
        </div>
      )}
      {books.length > 0 && (
        <div className="book-grid" style={{ margin: '1rem 0' }}>
          {books.map((b) => <BookCard key={b.id} book={b} onSelect={setSelected} />)}
        </div>
      )}
      <form className="ai-input" onSubmit={send}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Ask the AI assistant"
          placeholder='e.g. “Recommend a mystery book for the weekend”'
          disabled={busy}
        />
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Thinking…' : 'Ask'}</button>
      </form>
      {selected && <BookDetails book={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
