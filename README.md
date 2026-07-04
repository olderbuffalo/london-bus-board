# London Bus Board

A mobile-friendly live bus arrivals board for your frequent London stops. Shows every
route at each stop (no filtering), and lets you pin favorites. Runs entirely in the
browser — no backend, no build step, no API key.

## How it works

- Static HTML/CSS/JS, hosted on GitHub Pages.
- On load (and every 45 seconds after), the browser fetches live arrivals directly
  from the **unauthenticated TfL API** for each configured stop.
- Favorites are stored in the browser's `localStorage`, so they're per-device and
  don't need an account.
- Nothing runs when the tab is closed — this is a "check it when you open it" app,
  not a background service.

## Deploying to GitHub Pages

1. Push this folder to a GitHub repo (as the repo root, or a subfolder — adjust
   Pages settings accordingly).
2. In the repo, go to **Settings → Pages**.
3. Under "Build and deployment", set **Source** to "Deploy from a branch", pick your
   branch (e.g. `main`) and the folder (`/` or `/docs`), then save.
4. GitHub gives you a URL like `https://yourusername.github.io/repo-name/` — that's
   your live app. Changes pushed to that branch redeploy automatically within a
   minute or two.

No secrets, environment variables, or build configuration needed.

## Adding or editing stops

All stop configuration lives in `js/stops.js`. Each entry looks like:

```js
{
  id: "york-gardens-d",       // unique, used internally (favorites, DOM ids)
  name: "York Gardens",       // display name
  subtitle: "Stop D",         // optional — shown under the name
  naptanId: "490009262E"      // the TfL/NaPTAN stop code
}
```

To add a stop:

1. Find its Naptan ID. The easiest ways:
   - Search `bustimes.org` for the stop name — the ID is in the URL
     (`bustimes.org/stops/<NAPTAN_ID>`).
   - Or search `tfl.gov.uk/bus/stop/<NAPTAN_ID>/...` directly.
2. Add a new object to the `STOPS` array in `js/stops.js` with a unique `id`.
3. Commit and push. No other file needs to change — the app reads whatever is in
   this array.

To remove a stop, delete its entry. If it was someone's favorite, that favorite
simply won't appear anymore (no cleanup needed).

## Notes on the current stop list

- **Hope Street / Plantation Wharf Pier — Stop C** (`490011065E`) was identified with
  slightly lower confidence than the others (its counterpart, Stop P, was already
  verified via the Pi departure board). If its arrivals look like they're going the
  wrong direction, that's the one to double check.
- All stops show **every route** that serves them — arrivals aren't filtered, unlike
  the Pi board's fixed 2-per-stop display.

## Local preview

No build step is required. Just open `index.html` in a browser, or serve the folder
with any static file server, e.g.:

```bash
python3 -m http.server 8000
```

then visit `http://localhost:8000`.
