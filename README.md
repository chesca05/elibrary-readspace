# ReadSpace (E-Library AI)

Integrated **web + Android digital library** with an embedded agentic AI assistant.
IPT102 Final Practical Examination — Phases 1–3.

Both clients use **one Express API and one PostgreSQL database**. Brand: ReadSpace.

## Status
| Part | Status |
|---|---|
| Backend API + schema + 200-book catalog | Implemented (automated tests) |
| Web app (auth, catalog, library, admin, AI) | Implemented (automated tests) |
| Android app | Source complete; **build APK in Android Studio** |
| Agentic AI (catalog tools + confirm-save) | Implemented; LLM keys optional |
| Download limits (guest 5 / user 10) | Backend-enforced |
| Docker + GitHub Actions | Config present |
| Cloud website | Needs your hosting account — not claimed until you deploy |

## Folder structure
```
elibrary-ai/
├── backend/         Express REST API
├── web/             React + Vite
├── android/         Kotlin + Compose
├── database/        schema.sql + catalog.js (200 books)
├── docker/          Dockerfiles
├── docs/            Phase 2/3 docs and 5-slide HTML decks
└── .github/workflows/ci.yml
```

## Quick start (Node.js 22+)
```bash
cd backend
npm install
copy .env.example .env
# set JWT_SECRET (32+ characters)
npm run dev

cd web
npm install
copy .env.example .env
npm run dev
```

Empty `DATABASE_URL` uses embedded PGlite (data is lost on restart). For PostgreSQL, set `DATABASE_URL` and run `npm run db:init`.

**Tests**
```bash
cd backend && npm test
cd web && npm test
```

**Android:** `android/README.md`.  
**Docker:** `docker compose up --build` after setting `JWT_SECRET` (and optionally `POSTGRES_PASSWORD`).  
**Firebase (website) + Cloud Run (API):** `docs/DEPLOY_FIREBASE.md`.  
**Slides:** `docs/slides/phase2.html` and `phase3.html` (exactly five slides each; open in a browser or PowerPoint).

## Environment (`backend/.env`)
Never commit real `.env` files.

| Name | Purpose |
|---|---|
| `JWT_SECRET` | Required, 32+ characters |
| `DATABASE_URL` | PostgreSQL; empty = PGlite |
| `CORS_ORIGINS` | Web origins |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Optional admin bootstrap |
| `GROQ_API_KEY` / `OPENAI_API_KEY` | Optional LLM; otherwise catalog heuristic agent |
| `GUEST_DOWNLOAD_LIMIT` / `USER_DOWNLOAD_LIMIT` | Defaults 5 and 10 |

Web: `VITE_API_URL`. Android: `apiBaseUrl` in `android/gradle.properties`.

## API (shared)
Auth: `POST /api/auth/register|login|guest|logout` · `GET /api/users/me`  
Catalog: `GET /api/books`, `GET /api/books/:id`  
Library: `GET/POST /api/library`, `PATCH/DELETE /api/library/:bookId`  
Downloads: `GET /api/downloads/status`, `POST /api/downloads/:bookId`  
Admin: `/api/admin/stats`, `/api/admin/books`  
AI: `POST /api/ai/chat`, `POST /api/ai/actions/:id/confirm`

Legal full-text links are **Project Gutenberg ebook pages** for public-domain titles only.
