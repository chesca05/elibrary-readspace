# ReadSpace (E-Library AI) – Phase 2 Technical Documentation

**Course:** IPT102 Final Practical Examination · **Phase:** 2 (functional development)
**Product name:** ReadSpace

> Honesty note: automated backend and web tests are the evidence for API and website behaviour. The Android APK and cloud deployment are **not** claimed until they have been built or hosted with real credentials.

## Completed in Phase 2

| Area | Status |
|---|---|
| Shared 200-book catalog | Implemented (unique title+author, Open Library covers, Project Gutenberg legal downloads only) |
| Auth (register, login, logout, Guest Mode) | Implemented (Phase 1 preserved) |
| Book search/filter (title, author, category) | Web + Android + `GET /api/books` query params |
| Book details | Web dialog + Android dialog |
| Administrator dashboard | Web only; `requireAdmin`; add/edit/delete books; download stats |
| My Library + favorites | REST + web + Android save |
| Backend download tracking | Implemented (limits enforced in Phase 3 tests as well) |
| Embedded AI assistant | `POST /api/ai/chat` with catalog tools; confirm-before-save |

## Architecture (unchanged split of responsibility)

Website and Android call the **same** Express API and PostgreSQL schema. Clients never store passwords or talk to the database. Administrator functions check `users.is_admin` on the server.

### New API endpoints

| Method & path | Who | Result |
|---|---|---|
| `GET /api/books?q=&category=&author=` | Guest or user | Catalog, optional filters |
| `GET /api/books/:id` | Guest or user | One book |
| `GET/POST/PATCH/DELETE /api/library` | Registered user | My Library and favorites |
| `GET /api/downloads/status` | Guest or user | Remaining allowance |
| `POST /api/downloads/:bookId` | Guest or user | Records a download if a legal URL exists and the limit is not exhausted |
| `GET/POST/PATCH/DELETE /api/admin/*` | Admin | Stats and catalog management |
| `POST /api/ai/chat` | Guest or user | Tool-using assistant over the real catalog |
| `POST /api/ai/actions/:id/confirm` | Registered user | Saves a proposed book after confirmation |

## AI tools

`search_books`, `get_book_details`, `compare_books`, `recommend_books`, `propose_save_to_library`.

The assistant **cannot** insert into `user_library` by itself. It writes `ai_pending_actions`; the app sends confirm. Guests cannot confirm.

If `GROQ_API_KEY` or `OPENAI_API_KEY` is unset, a catalog heuristic agent still runs those tools. **Do not invent API keys.**

## Admin bootstrap

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters) in `backend/.env`. On startup the account is created or upgraded with `is_admin = true`. Never commit those values.

## Legal downloads

Only titles mapped in `backend/src/db/seedCatalog.js` to official Project Gutenberg ebook pages receive `resource_url`. Modern copyrighted works remain metadata-only.

## Testing (Phase 2)

Run `cd backend && npm test` and `cd web && npm test`. Record pass/fail in `PHASE3_DOCUMENTATION.md` after the Phase 3 test run.

Android UI is written against the same APIs. Building the APK requires Android Studio on this machine.

## Presentation

Exactly five slides: `docs/slides/phase2.html` (print or open in PowerPoint).
