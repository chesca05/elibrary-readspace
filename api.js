// All communication with the shared backend lives in this one file.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;   // 0 means the server could not be reached
    this.code = code;
    this.details = details; // field-level messages, e.g. { email: '...' }
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      signal: controller.signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your internet connection and try again.');
  } finally {
    clearTimeout(timer);
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(res.status, e?.code || 'ERROR', e?.message || 'Something went wrong. Please try again.', e?.details);
  }
  return data;
}

export const api = {
  register: (body) => request('/api/auth/register', { method: 'POST', body }),
  login: (body) => request('/api/auth/login', { method: 'POST', body }),
  guest: () => request('/api/auth/guest', { method: 'POST' }),
  logout: (token) => request('/api/auth/logout', { method: 'POST', token }),
  me: (token) => request('/api/users/me', { token }),
  books: (token) => request('/api/books', { token }),
  book: (token, id) => request(`/api/books/${id}`, { token }),
  library: (token) => request('/api/library', { token }),
  saveToLibrary: (token, bookId, favorite) => request('/api/library', { method: 'POST', token, body: { bookId, favorite } }),
  setFavorite: (token, bookId, favorite) => request(`/api/library/${bookId}`, { method: 'PATCH', token, body: { favorite } }),
  removeFromLibrary: (token, bookId) => request(`/api/library/${bookId}`, { method: 'DELETE', token }),
  downloadStatus: (token) => request('/api/downloads/status', { token }),
  downloadBook: (token, bookId) => request(`/api/downloads/${bookId}`, { method: 'POST', token }),
  aiChat: (token, body) => request('/api/ai/chat', { method: 'POST', token, body }),
  aiConfirm: (token, id) => request(`/api/ai/actions/${id}/confirm`, { method: 'POST', token }),
  aiCancel: (token, id) => request(`/api/ai/actions/${id}/cancel`, { method: 'POST', token }),
  adminStats: (token) => request('/api/admin/stats', { token }),
  adminBooks: (token) => request('/api/admin/books', { token }),
  adminAddBook: (token, body) => request('/api/admin/books', { method: 'POST', token, body }),
  adminUpdateBook: (token, id, body) => request(`/api/admin/books/${id}`, { method: 'PATCH', token, body }),
  adminDeleteBook: (token, id) => request(`/api/admin/books/${id}`, { method: 'DELETE', token }),
};
