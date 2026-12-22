// NON-FUNCTIONAL placeholder. The real agent is planned for Phase 2.
export default function AIPlaceholder() {
  return (
    <section className="card ai-card" aria-labelledby="ai-title">
      <div className="ai-head">
        <h2 id="ai-title">AI Library Assistant</h2>
        <span className="badge badge-planned">Planned feature – Phase 2</span>
      </div>
      <p className="muted">
        In a later phase you will be able to ask for books in plain language, compare titles, get recommendations
        and save a book to My Library after the assistant asks you to confirm.
      </p>
      <div className="ai-input">
        <input type="text" disabled aria-label="Ask the AI assistant (not available yet)" placeholder="e.g. “Recommend a mystery book for the weekend”" />
        <button className="btn btn-primary" disabled>Ask</button>
      </div>
    </section>
  );
}
