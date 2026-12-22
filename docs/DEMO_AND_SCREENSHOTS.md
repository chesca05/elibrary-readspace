# Demo checklist, screenshots, and submission checklist

## A. Screenshots to capture (save into `docs/screenshots/`)
Capture after you have run the apps yourself. Use real screens only.

**Web (browser at http://localhost:5173)**
1. `web-01-landing.png` – landing page with nav bar and the three buttons
2. `web-02-register-errors.png` – register form showing validation errors
3. `web-03-register-success.png` – login page showing "Account created successfully"
4. `web-04-login-error.png` – wrong password error
5. `web-05-dashboard-user.png` – dashboard with your name and Logout
6. `web-06-dashboard-guest.png` – dashboard with "Guest Mode" badge and Exit Guest Mode
7. `web-07-explore.png` – Explore Library with search, chips and book cards
8. `web-08-mobile-width.png` – same page in a narrow window (menu button visible)

**Android (emulator or phone)**
9. `android-01-splash.png` · 10. `android-02-welcome.png` · 11. `android-03-register.png` · 12. `android-04-login.png`
13. `android-05-dashboard-user.png` · 14. `android-06-guest.png` · 15. `android-07-explore.png` · 16. `android-08-profile.png`

**Proof of shared backend (optional but strong):** terminal showing the backend running while both apps are used.

## B. Live demonstration plan (about 5 minutes)
1. **Start:** backend running (`npm run dev`), web open, Android emulator or phone ready. Show `GET /api/health` in the browser.
2. **Register** on the web with a new email. Point out validation messages, then success.
3. **Duplicate email:** register again with the same email → error message.
4. **Login:** wrong password first (generic error), then correct → dashboard shows your name.
5. **Navigate:** Home → Explore Library (search, category chip, 200 books) → details → legal download / save → My Library → Assistant → Profile remaining downloads.
6. **Logout** → back at home. Try opening `/app` directly → redirected to login (protected page).
7. **Guest Mode:** Continue as Guest → "Guest Mode" label; five downloads then blocked; Exit Guest Mode.
8. **Android:** same account; Explore, Assistant, My Library.
9. **AI:** recommend, compare two catalog titles, save with **Confirm**.
10. **Admin** (admin account): add/edit/delete a book; show stats.
11. **Show GitHub**, Docker files, CI workflow, and `npm test` output.

## C. Questions you should be ready to answer
- Why one backend for both apps? (one account, one database, no duplicated logic)
- How are passwords stored? (bcrypt hash, never plaintext)
- How does logout work if tokens are stateless? (sessions table checked on every request)
- How do guests work? (signed short-lived token, no database row, limited access)
- What is NOT done yet? (200 books, downloads, favorites, admin, AI, deployment)
- Why PostgreSQL / Express / Kotlin Compose? (see stack table in `PHASE1_DOCUMENTATION.md`)

## D. Submission checklist
- [ ] Backend and web run on your computer from a fresh clone (`README.md` steps)
- [ ] `npm test` run in `backend` and `web` – write down **your** results
- [ ] Android app built in Android Studio; the 8-step device checklist done; results recorded
- [ ] APK created (`app-debug.apk`) and installed on a phone or emulator
- [ ] Screenshots captured and inserted into the slides (slides 4 and 5 have marked spots)
- [ ] GitHub repository created and pushed; `git ls-files | grep .env` shows nothing
- [ ] Repo link and APK (GitHub Release) added to slide 5
- [ ] Exactly **five** slides; no Phase 2/3 feature shown as finished
- [ ] You can explain every file you will demonstrate
