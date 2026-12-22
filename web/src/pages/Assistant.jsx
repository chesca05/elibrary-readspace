import AIChat from '../components/AIChat.jsx';

export default function Assistant() {
  return (
    <>
      <p className="eyebrow">Embedded assistant</p>
      <h1>Library Assistant</h1>
      <p className="muted">Search, compare, and recommend titles from the shared catalog. Confirm before anything is saved to My Library.</p>
      <AIChat />
    </>
  );
}
