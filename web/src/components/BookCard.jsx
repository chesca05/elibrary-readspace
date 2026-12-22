import BookCover from './BookCover.jsx';

export default function BookCard({ book, onSelect }) {
  return (
    <article className="book-card">
      <button type="button" className="book-card-btn" onClick={() => onSelect?.(book)}>
        <BookCover book={book} />
        <div className="book-info">
          <h3>{book.title}</h3>
          <p className="muted">{book.author}</p>
          <span className="tag">{book.category}</span>
        </div>
      </button>
    </article>
  );
}
