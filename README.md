# Tech Handbook (PWA)

A simple, free, offline-capable web app for team documentation. Share a link, or “Add to Home Screen” for an app-like install on iOS/Android.

## Edit your content
- Open `data/sites.json` and `data/projects.json` to add/edit entries.
- No build step required—just save JSON, refresh the page.

## Deploy (GitHub Pages — free)
1) Create a GitHub account (if you don’t have one).
2) Create a new public repo named `tech-handbook`.
3) Upload all files from this folder to the repo root (drag/drop in GitHub web UI).
4) In the repo settings → **Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`. Save.
5) Wait a minute. Your app will be live at `https://<your-username>.github.io/tech-handbook/`.

## Use it like an app
- iPhone/iPad (Safari): open the URL → Share → **Add to Home Screen**.
- Android (Chrome): open the URL → ⋮ menu → **Install app**.

## Optional: private-ish access
This is a static site—true authentication isn’t built-in. For sensitive data, host behind your org’s VPN, or use a private internal site. You can also host on Firebase Hosting (free tier) and limit access via Identity Platform (paid).

## Updating
- Edit JSON or any file → commit to GitHub → refresh. The service worker may cache old files—bump the `CACHE_NAME` in `service-worker.js` to force an update.
