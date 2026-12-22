import { catalog } from '../../../database/catalog.js';

function coverUrl(isbn) {
  if (!isbn) return null;
  return `https://covers.openlibrary.org/b/isbn/${String(isbn).replace(/-/g, '')}-M.jpg`;
}

// Official Project Gutenberg ebook pages only (public-domain works). Modern titles stay metadata-only.
const GUTENBERG = {
  'Pride and Prejudice': 1342,
  Frankenstein: 84,
  "Alice's Adventures in Wonderland": 11,
  Dracula: 345,
  'Moby-Dick': 2701,
  'The Adventures of Sherlock Holmes': 1661,
  'On the Origin of Species': 1228,
  Walden: 205,
  'The Republic': 1497,
  'The Art of War': 132,
  'Jane Eyre': 1260,
  'Wuthering Heights': 768,
  'The Woman in White': 583,
  'The Great Gatsby': 64317,
  'Heart of Darkness': 219,
  'The Scarlet Letter': 33,
  'The Picture of Dorian Gray': 174,
  'Madame Bovary': 2413,
  'Don Quixote': 996,
  Hamlet: 1524,
  'Crime and Punishment': 2554,
  'War and Peace': 2600,
  'Great Expectations': 1400,
  'Leaves of Grass': 1322,
  'The Waste Land': 1321,
  'Paradise Lost': 20,
  'The Odyssey': 1727,
  'The Iliad': 6130,
  'The Divine Comedy': 8800,
  Meditations: 2680,
  'The Prince': 1232,
  'The Wealth of Nations': 3300,
  'The Secret Garden': 113,
};

function legalDownload(title) {
  const id = GUTENBERG[title];
  if (!id) {
    return {
      resourceUrl: null,
      licenseNote: 'Catalog metadata only. No authorized full-text download in ReadSpace.',
    };
  }
  return {
    resourceUrl: `https://www.gutenberg.org/ebooks/${id}`,
    licenseNote: 'Public domain. Authorized digital edition via Project Gutenberg.',
  };
}

// Inserts catalog rows that are not already present (matched by title + author).
export async function seedCatalog(db) {
  let inserted = 0;
  const seenIsbn = new Set();
  const seenKey = new Set();

  for (const b of catalog) {
    const key = `${b.title.trim().toLowerCase()}::${b.author.trim().toLowerCase()}`;
    if (seenKey.has(key)) throw new Error(`Duplicate catalog entry: ${b.title} / ${b.author}`);
    seenKey.add(key);
    if (b.isbn) {
      const isbn = String(b.isbn).replace(/-/g, '');
      if (seenIsbn.has(isbn)) throw new Error(`Duplicate ISBN in catalog: ${b.isbn}`);
      seenIsbn.add(isbn);
    }
  }
  if (catalog.length !== 200) {
    throw new Error(`Catalog must contain 200 unique books, found ${catalog.length}`);
  }

  for (const b of catalog) {
    const existing = await db.query(
      'SELECT id FROM books WHERE lower(title) = lower($1) AND lower(author) = lower($2) LIMIT 1',
      [b.title, b.author],
    );
    const legal = legalDownload(b.title);
    if (existing.rows.length) {
      await db.query(
        'UPDATE books SET resource_url = $2, license_note = $3 WHERE id = $1',
        [existing.rows[0].id, legal.resourceUrl, legal.licenseNote],
      );
      continue;
    }
    await db.query(
      `INSERT INTO books (title, author, category, description, cover_url, resource_url, published_year, publisher, isbn, license_note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        b.title,
        b.author,
        b.category,
        b.description,
        coverUrl(b.isbn),
        legal.resourceUrl,
        b.publishedYear ?? null,
        b.publisher ?? null,
        b.isbn ? String(b.isbn).replace(/-/g, '') : null,
        legal.licenseNote,
      ],
    );
    inserted += 1;
  }
  return { total: catalog.length, inserted };
}
