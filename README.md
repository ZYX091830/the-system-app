# The System — Android APK Build Package (v2.1.1)

Everything here is already wired up so GitHub Actions builds your Android APK automatically.

## Quick Steps
1. Create a new repository on GitHub (public or private).
2. Upload all files and folders from this zip to the root of your repo (make sure `.github/workflows/build-apk.yml` is included).
3. Also copy your `manifest.webmanifest`, `icon-192.png`, and `icon-512.png` into the `www/` folder if you want your custom app icon.
4. Go to your repo's **Actions** tab, open the **Build Android APK** run, and download **`the-system-apk`** under **Artifacts**.
5. Unzip it and install `app-debug.apk` on your Android phone. Tap **Allow** for notifications on first launch.

## Important
- Edit `appId` in `capacitor.config.json` once before your first install, then keep it the same forever so updates keep your saved data.
- Your offline AI/naming engines run inside the app automatically. To use an external Oracle server (Ollama or OpenAI-compatible API), configure it in the app's Oracle settings.
