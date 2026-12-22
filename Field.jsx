// A labelled input with an error message that screen readers can announce.
export default function Field({ id, label, error, type = 'text', ...props }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} aria-invalid={error ? 'true' : 'false'} aria-describedby={error ? `${id}-err` : undefined} {...props} />
      {error && <p id={`${id}-err`} className="field-error">{error}</p>}
    </div>
  );
}
