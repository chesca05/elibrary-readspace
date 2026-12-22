# Deploy ReadSpace on Google Firebase

Firebase Hosting can publish the **website**. It cannot run this Express API or PostgreSQL by itself.

Use this split:

| Piece | Where it runs |
|---|---|
| React website | **Firebase Hosting** (`web/dist`) |
| Express API | **Cloud Run** (Google Cloud, same Google account) |
| Database | **Cloud SQL for PostgreSQL** (or Neon/Supabase if you prefer) |

You need a Google account, a billed Google Cloud project (Cloud Run and Cloud SQL are not free at useful size; the Firebase Spark plan is not enough for the API). Do not put secrets in GitHub.

Replace `YOUR-FIREBASE-PROJECT-ID` in `.firebaserc` with the real project id.

## 1. Create the Firebase / Google Cloud project

1. Open [https://console.firebase.google.com](https://console.firebase.google.com) and **Add project**.
2. Enable **Google Analytics** only if you want it (not required).
3. In Project settings, copy the **Project ID**.
4. Open [Google Cloud Console](https://console.cloud.google.com) for that same project. Enable APIs: **Cloud Run**, **Cloud SQL Admin**, **Artifact Registry**, **Cloud Build**.

## 2. PostgreSQL

**Option A — Cloud SQL (all on Google)**

1. Cloud SQL → Create instance → PostgreSQL.
2. Create database `elibrary` and a user with a strong password.
3. Note the instance connection name: `PROJECT:REGION:INSTANCE`.

**Option B — Neon or Supabase (often easier for the exam)**

Create a free Postgres database and copy the connection string. That string is `DATABASE_URL`.

## 3. Deploy the API on Cloud Run

From the repo root, after [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) is installed:

```bash
gcloud auth login
gcloud config set project YOUR-FIREBASE-PROJECT-ID
```

Generate a JWT secret locally (keep it off GitHub):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Build the API image (repo root, because the image needs both `backend/` and `database/`):

```bash
gcloud builds submit --config cloudbuild.yaml
gcloud run deploy readspace-api --image gcr.io/YOUR-FIREBASE-PROJECT-ID/readspace-api --region us-central1 --allow-unauthenticated --port 8080
```

Then in Cloud Run → the service → **Edit & deploy new revision** → Variables:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `PORT` | `8080` (Cloud Run sets this; the app already reads `PORT`) |
| `JWT_SECRET` | 32+ random characters |
| `DATABASE_URL` | Postgres URL |
| `DATABASE_SSL` | `true` (Cloud SQL / Neon / Supabase) |
| `CORS_ORIGINS` | `https://YOUR-FIREBASE-PROJECT-ID.web.app` (add a custom domain later if you use one) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | optional admin bootstrap |

After the first deploy, Cloud Run prints a URL such as `https://readspace-api-xxxxx-uc.a.run.app`. Open `https://THAT-URL/api/health` — it should return `{"status":"ok"}`.

If you use Cloud SQL, attach the instance on the Cloud Run service (Connections → Cloud SQL) and use a Unix-socket URL as Google documents for Node.

## 4. Point Firebase Hosting at Cloud Run

`firebase.json` already rewrites `/api/**` to Cloud Run service `readspace-api` in `us-central1`. The service **name and region must match** what you deployed.

Install tools once:

```bash
npm install -g firebase-tools
firebase login
firebase use YOUR-FIREBASE-PROJECT-ID
```

Build the website so it calls your **Hosting origin** (rewrites send `/api` to Cloud Run):

```bash
cd web
npm ci
set VITE_API_URL=https://YOUR-FIREBASE-PROJECT-ID.web.app
npm run build
cd ..
firebase deploy --only hosting
```

On PowerShell:

```powershell
cd web
npm ci
$env:VITE_API_URL="https://YOUR-FIREBASE-PROJECT-ID.web.app"
npm run build
cd ..
firebase deploy --only hosting
```

The live site is:

`https://YOUR-FIREBASE-PROJECT-ID.web.app`

## 5. Android

In `android/gradle.properties` set:

```
apiBaseUrl=https://YOUR-FIREBASE-PROJECT-ID.web.app/
```

(must end with `/`). Rebuild the app. That uses the same API through Hosting rewrites.

## 6. Checklist after deploy

- Browser: landing page loads.
- `https://YOUR-FIREBASE-PROJECT-ID.web.app/api/health` → `{"status":"ok"}`.
- Register, login, Guest Mode, Explore shows 200 books.
- Admin: sign in with `ADMIN_EMAIL`.
- If the browser blocks API calls, `CORS_ORIGINS` does not include the exact Hosting URL (including `https://`).

## What I cannot do from this computer

Sign in to your Google account, create a Firebase project, or spend Cloud credits. After you have a project id, I can help fill `.firebaserc` and the exact `gcloud` / `firebase` commands with that id.
