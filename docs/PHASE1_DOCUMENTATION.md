# E-Library AI – Phase 1 Technical Documentation

**Course:** IPT102 Final Practical Examination · **Phase:** 1 (foundation)
**Project:** E-Library AI – an integrated web and Android digital library with an embedded agentic AI assistant.

> Honesty note: this document separates **Implemented**, **Written but not yet verified**, and **Planned** work.
> Every test result below is a result that was actually obtained. Anything not listed under "Tested" has **not** been tested.

---

## 1. Project overview
E-Library AI lets people discover books and keep a personal library from a **website** and an **Android app**. Both apps talk to **one backend and one database**, so an account created on one works on the other. Visitors can also use **Guest Mode** without an account. A future **AI assistant** will understand natural-language requests, search the real library, compare and recommend books.

## 2. Project objectives
1. Build one shared backend and database used by both the web and Android apps.
2. Provide secure registration, login, logout and profile retrieval.
3. Provide guest access that needs no account.
4. Provide a dashboard with navigation and a basic Explore Library interface.
5. Plan (not yet build) an agentic AI assistant that works on both platforms.
6. Grow to a catalog of at least **200 books** using only public-domain or properly licensed material (a later phase).

## 3. Target users
- **Students** who need free access to reading material.
- **General readers** who want to browse and keep a personal list.
- **Guests** who want to look around before registering.
- *(Later phases)* **Administrators** who manage the catalog.

## 4. Functional scope for Phase 1
| Area | Phase 1 scope | Status |
|---|---|---|
| Web app | Landing, Register, Login, Guest Mode, Dashboard (Home, Explore Library, My Library placeholder, Profile), About | **Implemented**, automated tests pass |
| Android app | Splash, Welcome, Register, Login, Guest Mode, Dashboard with navigation, Explore | **Written, not yet built or run** |
| Backend | register, login, logout, guest, `GET /users/me`, `GET /books` (samples) | **Implemented**, automated tests pass |
| Database | users, books, user_library, sessions | **Implemented** (tested on embedded PostgreSQL) |
| Explore Library | search box, category chips, book cards, **10 sample books** | **Implemented** (basic local filtering only) |
| AI assistant | Architecture plan + disabled placeholder card | **Planned** (plan in `AI_AGENT_PLAN.md`) |

**Not in Phase 1 (do not claim):** the 200-book catalog, advanced search, downloads and download limits, favorites/My Library functionality, admin dashboard, working AI, Docker, GitHub Actions, production deployment, final security/performance testing.

## 5. Technology stack and justification
| Layer | Choice | Why it fits |
|---|---|---|
| Web | React + Vite (JavaScript, plain CSS, React Router) | Component-based, fast to run and demo, no heavy framework |
| Android | Kotlin + Jetpack Compose (Retrofit, DataStore, Navigation) | Current official Android approach; Android Studio builds the APK |
| Backend | Node.js + Express | Same language as the web app; small and easy to explain |
| Authentication | Own email/password, `bcryptjs` hashing, JWT (HS256) + server-side sessions | One system for both platforms; no paid provider |
| Database | PostgreSQL (free hosted tier planned). Embedded PGlite for development and tests only | Relational data (users ↔ books ↔ library); one shared database |
| Validation / safety | `zod`, `helmet`, `cors`, `express-rate-limit` | Input checks, secure headers, CORS allow-list, brute-force slowing |
| Planned AI approach | LLM with tool/function calling through the backend (provider chosen later) | Lets the AI query the real database instead of guessing |
| Tools | Git/GitHub, VS Code, Android Studio, Postman/curl | |
| Planned hosting | Wasmer (backend) | Required by exam instructions; see limitation below |

**Wasmer limitation (checked during planning):** Node.js support on Wasmer Edge is a **beta**. At the time of checking, only Node.js 24.x was supported, the JavaScript engine was QuickJS, and some Node modules may need compatibility work. Therefore the backend avoids native-compiled packages (`bcryptjs` instead of `bcrypt`), and the database must be external (Wasmer does not host PostgreSQL). **Deployment to Wasmer has not been attempted or verified.** If it fails, a fallback host will be used and the reason documented.

## 6. System architecture
```mermaid
flowchart TD
    W["Website<br/>React + Vite"] -->|"HTTPS · REST · JSON"| API
    A["Android app<br/>Kotlin + Compose"] -->|"HTTPS · REST · JSON"| API
    subgraph API["Shared backend – Node.js + Express"]
        AUTH["Auth<br/>register · login · logout · guest"]
        USERS["Users<br/>profile"]
        BOOKS["Books<br/>sample list"]
        AI["AI agent module<br/>PLANNED"]
    end
    AUTH --> DB[("PostgreSQL<br/>shared database")]
    USERS --> DB
    BOOKS --> DB
    AI -.->|"planned tools call the same book APIs"| BOOKS
    AI -.-> LLM["LLM provider<br/>PLANNED"]
```
**Responsibilities**
- **Website / Android app:** draw screens, validate input for quick feedback, send requests, keep the login token. They contain **no secrets** and never touch the database.
- **Backend:** the only component that checks passwords, creates tokens and sessions, validates input again, and reads/writes the database.
- **Database:** single source of truth for users, books, library and sessions.
- **AI agent (planned):** a backend module so both apps get the same assistant.

**API endpoints**
| Method & path | Who | Result |
|---|---|---|
| `GET /api/health` | anyone | `{status: "ok"}` if the DB answers |
| `POST /api/auth/register` | anyone | 201 created · 400 validation · 409 email taken |
| `POST /api/auth/login` | anyone | 200 token · 401 invalid credentials |
| `POST /api/auth/guest` | anyone | short-lived guest token (no account created) |
| `POST /api/auth/logout` | signed-in user | session deleted · guest gets 403 |
| `GET /api/users/me` | signed-in user | profile · guest gets 403 · no token 401 |
| `GET /api/books` | user or guest | sample books + categories |

## 7. Initial database design
```mermaid
erDiagram
    USERS ||--o{ USER_LIBRARY : saves
    BOOKS ||--o{ USER_LIBRARY : "is saved in"
    USERS ||--o{ SESSIONS : has
    USERS {
        int id PK
        string full_name
        string email UK
        string password_hash
        timestamptz created_at
    }
    BOOKS {
        int id PK
        string title
        string author
        string category
        text description
        text cover_url
        text resource_url
        int published_year
        string publisher
        string license_note
    }
    USER_LIBRARY {
        int id PK
        int user_id FK
        int book_id FK
        timestamptz added_at
    }
    SESSIONS {
        string id PK
        int user_id FK
        timestamptz expires_at
    }
```
- **users:** registered accounts only (guests are never stored). `password_hash` is a bcrypt hash. Email is unique regardless of upper/lower case.
- **books:** the catalog structure. Phase 1 holds **10 sample public-domain titles** with placeholder covers and no download links. This is **not** the 200-book catalog.
- **user_library:** links a user to a saved book (unique per pair). The table exists; the feature is a later phase.
- **sessions (extra table):** a login token is only accepted while its session row exists, so **logout really ends the session on the server**. Without it, logout would only delete the token on the device.

## 8. Authentication workflow
```mermaid
sequenceDiagram
    participant C as Web / Android
    participant S as Backend
    participant D as Database
    C->>S: POST /auth/register (name, email, password, confirm)
    S->>S: validate, hash password (bcrypt)
    S->>D: insert user
    S-->>C: 201 "Account created"
    C->>S: POST /auth/login (email, password)
    S->>D: find user, compare hash
    S->>D: create session
    S-->>C: token (JWT with session id)
    C->>S: GET /users/me  (Authorization: Bearer token)
    S->>D: session still valid?
    S-->>C: profile
    C->>S: POST /auth/logout
    S->>D: delete session
    S-->>C: 200 (old token now rejected, 401)
```
**Guest:** `POST /auth/guest` returns a signed token valid for 4 hours with no database row. Guests can read `/books` but get **403** on `/users/me` and `/auth/logout`.
**Login errors:** wrong password and unknown email give the **same** message ("Invalid email or password.") so attackers cannot learn which emails exist.
**Defaults:** user sessions last 7 days; auth routes allow 30 requests per 15 minutes per IP (configurable in `.env`).

## 9. Interface screenshots
No screenshots could be captured during development (no display available). Capture them yourself using the list in **`DEMO_AND_SCREENSHOTS.md`** and place them in `docs/screenshots/`.

## 10. Current implementation status
| Item | Status |
|---|---|
| Backend API, validation, error handling, env config, CORS | Implemented, tested (automated) |
| Database schema + sample data | Implemented, tested on embedded PostgreSQL (PGlite) |
| Web app (all required screens) | Implemented, tested (automated); **not yet checked in a real browser** |
| Android app (all required screens) | Code written; syntax-checked and validation logic run; **not built, not run on a device/emulator** |
| APK | **Not produced yet** – build it in Android Studio (see `android/README.md`) |
| GitHub repository | Files prepared; **repository not yet created** (see README) |
| Wasmer deployment | **Not attempted** |
| AI assistant | **Planned only** |

## 11. Development challenges and solutions
| Challenge | Solution |
|---|---|
| Android SDK/build tools were not available in the environment where the code was written | Code written carefully against pinned, verified versions; checked for syntax; you build and test it in Android Studio |
| Exit Guest Mode / Logout sent users to the login page instead of home (found by an automated test) | The route guard now knows when a sign-out was intentional and sends the user home |
| JWTs alone cannot be revoked, so "logout" would not truly log out | Added a `sessions` table checked on every protected request |
| Wasmer Node.js support is beta (QuickJS, limited modules) | Pure-JavaScript libraries, external PostgreSQL, documented fallback host |
| Same account must work on web and Android | One backend, one auth system, one database; both clients use the same endpoints and error format |
| Placeholder covers instead of copyrighted artwork | Covers are drawn from category colors using the same formula on both platforms (verified identical) |

## 12. Testing results (actual)
**Backend – 12 automated tests, 12 passed** (`cd backend && npm test`, real HTTP server + embedded PostgreSQL):
health check · registration validation errors · successful registration (password stored as bcrypt hash, no secrets returned) · duplicate email rejected (case-insensitive) · wrong password and unknown email give the same error · empty login fields rejected · login → profile → logout → old token rejected · missing/garbage/tampered tokens rejected · guest mode (no account created, books readable, profile and logout refused) · books after login · CORS allows the web origin and omits headers for others · malformed JSON, unknown route and SQL-injection-style input handled.

**Web – 13 automated tests, 13 passed** (`cd web && npm test`, real React app in a simulated browser against the real backend):
landing page and navigation · register validation (required, email format, mismatch) · register → login → dashboard with name → logout · duplicate email message · wrong-password message · empty login validation · protected pages redirect to login · guest mode (label, no logout, profile prompt, books load, exit) · category and search filtering · dashboard navigation (Home, Explore Library, My Library, Profile) · saved login restored and invalid saved token cleared · logout ends the session on the server · network failure shows a friendly message.

**Also done:** one manual smoke test with curl against the running server (health, guest + books, register, bad login, good login, profile). Production build of the web app succeeds.

**Android – not tested.** Kotlin syntax of all files was checked and the validation logic was compiled and run (9/9 checks), and the cover-color formula was verified identical to the web version. Build, screens, and device behavior are **untested**. Use the 8-step checklist in `android/README.md`.

**Not tested at all:** real PostgreSQL through the `pg` driver (only PGlite was used), rate limiting, IPv6, a real browser (visual design, mobile menu, real CORS preflight), Wasmer, deployment, security/penetration testing, performance. The system must **not** be described as "fully secure".

## 13. Planned Phase 2 improvements (plan only)
Expand to the 200-book catalog with legal sources · full book management · advanced search and filters · downloads with the exam's limits for guests and registered users · favorites and a real My Library synced across web and Android · admin dashboard · the AI agent per `AI_AGENT_PLAN.md` · Docker and CI · production deployment · final security and performance testing. *(The exam document decides exactly which items belong to Phase 2 vs Phase 3.)*
