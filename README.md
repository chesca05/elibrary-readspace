# ReadSpace – Android app

Kotlin + Jetpack Compose. It calls the **same backend** as the website (`/api/auth/*`, `/api/users/me`, `/api/books`).

**Status:** the code was written without access to the Android SDK, so it has **not been compiled or run on a device by its author**.
What was checked: Kotlin syntax of all files, and the validation logic (compiled and run separately). You must build and test it in Android Studio.

## 1. What you need
- A recent **Android Studio** (it bundles the JDK 17 this project uses).
- The backend running on your computer (see the main README): `cd backend && npm run dev`.

## 2. Open and build
1. Android Studio → **Open** → choose the `android` folder (not the repository root).
2. Wait for **Gradle sync** (first time downloads a lot; needs internet). If it asks to install **Android SDK Platform 36**, accept.
   - If SDK 36 cannot be installed: in `app/build.gradle.kts` change `compileSdk` and `targetSdk` from `36` to `35`.
3. If Studio offers to upgrade the Android Gradle Plugin, you may **decline** (the project is pinned to AGP 8.13.2 / Kotlin 2.2.21 / Compose BOM 2025.08.00 on purpose).

## 3. Tell the app where the backend is
Edit `android/gradle.properties`:

| Where the app runs | `apiBaseUrl` |
|---|---|
| Android **emulator** (default) | `http://10.0.2.2:8080/` |
| **Real phone** on the same Wi-Fi as your computer | `http://<your computer's IP>:8080/` e.g. `http://192.168.1.10:8080/` |
| Deployed backend | `https://your-backend-address/` |

The address **must end with `/`**. After changing it, rebuild the app (it is built into the app).
Real phone: the computer's firewall must allow port 8080, and `CORS_ORIGINS` is not needed for the app (only browsers use it).

## 4. Run and create the APK
- **Run:** pick an emulator or a USB-connected phone (USB debugging on) and press ▶.
- **APK for submission:** menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Studio shows a "locate" link; the file is
  `android/app/build/outputs/apk/debug/app-debug.apk`.
- Install on a phone by copying the APK over and opening it (allow "install unknown apps"), or `adb install app-debug.apk`.
- The debug APK allows plain `http://` so it works with a local backend. A release build requires `https://`.

## 5. Screens
Splash → Welcome (Sign In / Create Account / Continue as Guest) → Register / Login → Dashboard with bottom navigation
(Home, Explore, My Library, Assistant, Profile) and a ⋮ menu (Logout, or Exit Guest Mode for guests). The Assistant talks to `/api/ai/chat` on the shared backend.

## 6. Test it on your device (do this and note the real results)
1. Register with a new email → "Account created" appears on the Login screen.
2. Register the same email again → "already exists" error.
3. Sign in with a wrong password → "Invalid email or password."
4. Sign in correctly → dashboard says "Welcome back, <your name>".
5. Close and reopen the app → still signed in. ⋮ → Logout → back to Welcome.
6. Continue as Guest → "Guest Mode" badge, no Logout; Profile shows the guest message; Explore shows books.
7. Turn the backend off → sign in → "Cannot reach the server…" (no crash). Explore → error with "Try again".
8. Sign in on the website and the app with the same account (proves one shared backend).

## 7. If something fails
| Problem | Try |
|---|---|
| Gradle sync error about JDK | File → Settings → Build Tools → Gradle → Gradle JDK = 17 |
| "Cannot reach the server" | Is the backend running? Right `apiBaseUrl`? Phone: same Wi-Fi, firewall? |
| Build errors you cannot fix | Send me the exact message from the **Build** tab and I will fix it |
| Sync keeps failing | Plan B: create a new *Empty Activity (Compose)* project named E-Library AI with package `com.elibraryai.app`, then copy the `app/src/main/java/...` and `res/` files in and add the dependencies from `app/build.gradle.kts` |

## 8. Security notes
The login token is stored in the app's private storage (DataStore). Passwords are never stored on the phone.
Logout also deletes the server-side session. This has not been security-tested.
