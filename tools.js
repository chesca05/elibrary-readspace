import { query } from '../db/index.js';

const BOOK_SELECT = `id, title, author, category, description, cover_url, resource_url,
  published_year, publisher, isbn, license_note`;

export function mapBook(b) {
  if (!b) return null;
  return {
    id: b.id,
    title: b.title,
    author: b.author,
    category: b.category,
    description: b.description,
    coverUrl: b.cover_url,
    resourceUrl: b.resource_url,
    publishedYear: b.published_year,
    publisher: b.publisher,
    isbn: b.isbn,
    licenseNote: b.license_note,
    downloadAvailable: Boolean(b.resource_url),
  };
}

export async function searchBooks({ q = '', category = '', author = '', limit = 8 } = {}) {
  const take = Math.min(Math.max(Number(limit) || 8, 1), 20);
  const clauses = [];
  const params = [];
  if (q.trim()) {
    params.push(`%${q.trim()}%`);
    clauses.push(`(title ILIKE $${params.length} OR author ILIKE $${params.length} OR description ILIKE $${params.length} OR category ILIKE $${params.length})`);
  }
  if (category.trim() && category.trim().toLowerCase() !== 'all') {
    params.push(category.trim());
    clauses.push(`category ILIKE $${params.length}`);
  }
  if (author.trim()) {
    params.push(`%${author.trim()}%`);
    clauses.push(`author ILIKE $${params.length}`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  params.push(take);
  const { rows } = await query(
    `SELECT ${BOOK_SELECT} FROM books ${where} ORDER BY title LIMIT $${params.length}`,
    params,
  );
  return rows.map(mapBook);
}

export async function getBookDetails(bookId) {
  const id = Number(bookId);
  if (!Number.isInteger(id) || id < 1) return null;
  const { rows } = await query(`SELECT ${BOOK_SELECT} FROM books WHERE id = $1`, [id]);
  return mapBook(rows[0]);
}

export async function compareBooks(ids = []) {
  const clean = [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 4);
  if (clean.length < 2) return [];
  const { rows } = await query(
    `SELECT ${BOOK_SELECT} FROM books WHERE id = ANY($1::int[]) ORDER BY title`,
    [clean],
  );
  return rows.map(mapBook);
}

export async function recommendBooks({ q = '', category = '', limit = 5 } = {}) {
  const found = await searchBooks({ q, category, limit: Math.max(limit, 8) });
  if (found.length) return found.slice(0, limit);
  if (category) {
    const byCat = await searchBooks({ category, limit });
    if (byCat.length) return byCat;
  }
  const { rows } = await query(
    `SELECT ${BOOK_SELECT} FROM books ORDER BY title LIMIT $1`,
    [limit],
  );
  return rows.map(mapBook);
}

export const toolDefinitions = [
  {
    type: 'function',
    function: {
      name: 'search_books',
      description: 'Search the ReadSpace catalog by free text, category, and/or author. Returns real library records only.',
      parameters: {
        type: 'object',
        properties: {
          q: { type: 'string', description: 'Keywords from the reader request' },
          category: { type: 'string' },
          author: { type: 'string' },
          limit: { type: 'integer' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_book_details',
      description: 'Get one catalog book by numeric id.',
      parameters: {
        type: 'object',
        properties: { book_id: { type: 'integer' } },
        required: ['book_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'compare_books',
      description: 'Compare two to four catalog books by id.',
      parameters: {
        type: 'object',
        properties: { book_ids: { type: 'array', items: { type: 'integer' } } },
        required: ['book_ids'],
      },
    },
  },
    {
      type: 'function',
      function: {
        name: 'recommend_books',
        description: 'Recommend catalog books matching a topic or category.',
        parameters: {
          type: 'object',
          properties: {
            q: { type: 'string' },
            category: { type: 'string' },
            limit: { type: 'integer' },
          },
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'propose_save_to_library',
        description: 'Propose saving a catalog book. Does not save. The user must confirm in the app.',
        parameters: {
          type: 'object',
          properties: { book_id: { type: 'integer' } },
          required: ['book_id'],
        },
      },
    },
  ];

export async function executeTool(name, args = {}) {
  switch (name) {
    case 'search_books':
      return searchBooks(args);
    case 'get_book_details':
      return getBookDetails(args.book_id ?? args.bookId);
    case 'compare_books':
      return compareBooks(args.book_ids || args.bookIds || []);
    case 'recommend_books':
      return recommendBooks(args);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}
