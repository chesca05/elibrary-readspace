import { useState } from 'react';

// Placeholder covers are drawn when no image is available (or the image fails to load).
// The Android app uses the same colour list and hash so both platforms look alike.
export const COVER_COLORS = ['#49352A', '#8B5E3C', '#6B4F32', '#6F6E4E', '#5C3D2E', '#7C4A2A', '#4A3B2A', '#8A6240'];
export function coverColor(category) {
  let h = 0;
  for (const ch of category) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVER_COLORS[h % COVER_COLORS.length];
}

export default function BookCover({ book }) {
  const [broken, setBroken] = useState(false);
  if (book.coverUrl && !broken) {
    return (
      <img
        className="cover"
        src={book.coverUrl}
        alt={`Cover of ${book.title}`}
        loading="lazy"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <div className="cover cover-placeholder" style={{ background: coverColor(book.category) }} aria-hidden="true">
      <span className="cover-title">{book.title}</span>
      <span className="cover-author">{book.author}</span>
    </div>
  );
}
