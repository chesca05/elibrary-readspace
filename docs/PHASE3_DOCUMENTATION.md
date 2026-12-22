# ReadSpace (E-Library AI) – Phase 3 Technical Documentation

**Course:** IPT102 Final Practical Examination · **Phase:** 3 (final system)
**Product name:** ReadSpace

> Honesty note: this file records what the source implements, what automated tests cover, and what still needs **your** credentials (cloud host, GitHub remote, optional LLM key, Android SDK).

## 1. Objectives met in code

- One shared backend and database for web and Android.
- Registration, login, logout, Guest Mode.
- Catalog of **200 unique books** (`database/catalog.js`, unique title+author index).
- Search and category filtering.
- Book details including publisher, year, cover, license, legal download flag.
- Legal downloads via Project Gutenberg pages only, **backend-enforced** limits: guest **5 per session JWT**, registered user **10 per account**.
- My Library and favorites synced through `/api/library`.
- Embedded Agentic AI on web (`AIChat`) and Android (`Assistant` tab) using catalog tools and confirm-before-save.
- Administrator dashboard (protected).
- Docker files, GitHub Actions CI, technical docs, five-slide decks.
- Passwords hashed with bcrypt; JWT + server sessions; helmet, CORS allow-list, rate limits; secrets via `.env` only.

## 2. Download restriction system

`POST /api/downloads/:bookId`:

1. Book must exist and have `resource_url`.
2. Count rows in `downloads` for `user_id` or `guest_id` (JWT `sub` for guests).
3. Reject with `DOWNLOAD_LIMIT` if remaining is 0.
4. Insert a row, then return the Gutenberg URL and remaining count.

Refreshing the page or calling the API directly cannot bypass the count. A **new Guest Mode session** gets a new `guest_id` and a fresh five-download allowance (by design of session-based guests). Registered limits persist on the account.

## 3. Security

| Control | Where |
|---|---|
| Password hashing | `bcryptjs` |
| AuthZ | `requireAuth`, `requireUser`, `requireAdmin` |
| Input validation | `zod` on auth, library, admin, AI chat |
| Rate limiting | `/api/auth`, `/api/ai`, `/api/downloads` |
| Headers | `helmet` |
| CORS | allow-list; native apps have no Origin |
| Secrets | `.env` / host env; `.gitignore` ignores `.env` |
| SQL | parameterized queries |

## 4. DevOps

- `docker-compose.yml` — PostgreSQL + API + web (needs `JWT_SECRET`, `DATABASE_URL` already set in compose for local Postgres).
- `.github/workflows/ci.yml` — backend tests, web tests, web build.
- Cloud website: Firebase project id `elibrary-73e50` is recorded in `.firebaserc`. Hosting was **not live** on 2026-12-22 (`https://elibrary-73e50.web.app` returned 404). Follow `docs/DEPLOY_FIREBASE.md` to publish.

## 5. Android APK

Source is in `android/`. A debug APK was built on 2026-12-22 with Gradle (`assembleDebug`) and saved as `android/app/build/outputs/apk/debug/app-debug.apk` (version 3.0.0). Install it on a phone or emulator before the live demo. The debug build still points at `http://10.0.2.2:8080/` until `apiBaseUrl` in `android/gradle.properties` is changed.

## 6. Testing evidence

Fill after `npm test` (backend and web) in this session. Android and live cloud remain manual.

| Test | Expected | Result |
|---|---|---|
| Backend automated suite | All pass | **Pass — 17/17** (2026-12-22, `cd backend && npm test`) |
| Web automated suite | All pass | **Pass — 13/13** (2026-12-22, `cd web && npm test`) |
| Guest 5-download limit | 6th request 403 | covered in backend tests |
| User 10-download limit | 11th request 403 | covered in backend tests |
| AI search / compare / recommend | Catalog tools, real titles | covered in backend tests |
| AI save without confirm | Library empty until confirm | covered in backend tests |
| Admin CRUD | Non-admin 403 | covered in backend tests |
| Cloud deploy | Live HTTPS site | **Not live yet.** Firebase project id is `elibrary-73e50`; Hosting URL `https://elibrary-73e50.web.app` returned 404 on 2026-12-22. |
| APK build | Debug APK exists | **Built 2026-12-22** — `android/app/build/outputs/apk/debug/app-debug.apk` (version 3.0.0). Install on a phone or emulator is still a manual check. |

## 7. Limitations

- LLM tool-calling needs a real `GROQ_API_KEY` or `OPENAI_API_KEY`. Without it, the heuristic agent still queries the catalog.
- Covers come from Open Library ISBN images; some ISBNs have no cover (placeholder on error).
- Gutenberg links are ebook **pages**, not pirated files of in-copyright books.
- Wasmer Node support remains a possible exam host with the same caveats as Phase 1.

## 8. Live demonstration checklist

1. `cd backend && npm run dev` then `cd web && npm run dev`.
2. Health: `http://localhost:8080/api/health`.
3. Register, login, logout; Guest Mode.
4. Explore: 200 books, search `dracula`, chip Mystery and Thriller, open details.
5. Legal download of Pride and Prejudice; show remaining count; sixth guest download fails.
6. Sign in, save to My Library, favorite, see it on Profile remaining downloads.
7. Admin: sign in as `ADMIN_EMAIL` account; add a test book; delete it.
8. Assistant: “recommend a mystery book”, “compare Dracula and Frankenstein”, “save Dracula to my library” then Confirm.
9. Android: same account, Explore, Assistant, download remaining.
10. Show GitHub, `docker-compose.yml`, `.github/workflows/ci.yml`.
