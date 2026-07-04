// London Bus Board — app logic
// Fetches live arrivals (unauthenticated TfL API) for every configured stop,
// shows ALL routes at each stop (no filtering), and lets the user pin favorites.

const REFRESH_MS = 45000;
const MAX_ARRIVALS_PER_STOP = 8;
const FAVORITES_KEY = "busboard:favorites";

const state = {
  view: "all", // "all" | "favorites"
  favorites: loadFavorites(),
  arrivalsByStop: {}, // stopId -> array of arrivals
  prevMinutesByArrivalKey: {}, // for flap-digit diffing
  errorByStop: {},
};

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites]));
  } catch {
    // localStorage unavailable (private browsing, etc.) — favorites just won't persist
  }
}

function starIcon(filled) {
  return filled
    ? `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6.6 7.1.7-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.8l7.1-.7L12 2.5z"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2.5l2.9 6.6 7.1.7-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.8l7.1-.7L12 2.5z"/></svg>`;
}

function buildStopCard(stop) {
  const card = document.createElement("section");
  card.className = "stop-card";
  card.id = `stop-${stop.id}`;

  const isFav = state.favorites.has(stop.id);
  if (isFav) card.classList.add("is-favorite");

  card.innerHTML = `
    <div class="stop-card-header">
      <div class="stop-name-block">
        <div class="stop-name">${escapeHtml(stop.name)}</div>
        ${stop.subtitle ? `<div class="stop-subtitle">${escapeHtml(stop.subtitle)}</div>` : ""}
      </div>
      <button class="star-btn ${isFav ? "active" : ""}" data-stop-id="${stop.id}" aria-label="Toggle favorite">
        ${starIcon(isFav)}
      </button>
    </div>
    <div class="arrivals" data-arrivals-for="${stop.id}">
      <div class="stop-status">Loading arrivals…</div>
    </div>
  `;

  card.querySelector(".star-btn").addEventListener("click", () => toggleFavorite(stop.id));
  return card;
}

function toggleFavorite(stopId) {
  if (state.favorites.has(stopId)) {
    state.favorites.delete(stopId);
  } else {
    state.favorites.add(stopId);
  }
  saveFavorites();
  renderAll();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function flapDigitHtml(key, digitIndex, digitChar) {
  return `<span class="flap-digit" data-key="${key}" data-digit-index="${digitIndex}">
    <span class="face old">${digitChar}</span>
    <span class="face new">${digitChar}</span>
  </span>`;
}

function renderFlapTime(key, minutes) {
  const due = minutes <= 0;
  const label = due ? "DUE" : String(Math.min(minutes, 99)).padStart(2, "0");
  const digits = label.split("");
  const digitHtml = digits
    .map((d, i) => flapDigitHtml(key, i, d))
    .join("");
  return `
    <span class="flap-time ${due ? "due" : ""}" data-flap-key="${key}">
      <span class="flap-digit-group">${digitHtml}</span>
      ${due ? "" : `<span class="unit">min</span>`}
    </span>
  `;
}

function updateFlapDigits(container, key, minutes) {
  const due = minutes <= 0;
  const label = due ? "DUE" : String(Math.min(minutes, 99)).padStart(2, "0");
  const prevLabel = state.prevMinutesByArrivalKey[key];
  state.prevMinutesByArrivalKey[key] = label;

  const wrap = container.querySelector(`[data-flap-key="${CSS.escape(key)}"]`);
  if (!wrap) return;

  const digitEls = wrap.querySelectorAll(".flap-digit");
  digitEls.forEach((el, i) => {
    const newChar = label[i];
    const oldFace = el.querySelector(".face.old");
    const newFace = el.querySelector(".face.new");
    const currentChar = newFace.textContent;

    if (prevLabel === undefined || currentChar === newChar) {
      // first render or no change — just make sure both faces match, no animation
      oldFace.textContent = newChar;
      newFace.textContent = newChar;
      el.classList.remove("flipping");
      return;
    }

    oldFace.textContent = currentChar;
    newFace.textContent = newChar;
    el.classList.remove("flipping");
    // force reflow so the animation restarts cleanly
    void el.offsetWidth;
    el.classList.add("flipping");
  });
}

async function fetchArrivals(stop) {
  const url = `https://api.tfl.gov.uk/StopPoint/${encodeURIComponent(stop.naptanId)}/Arrivals`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TfL API returned ${res.status}`);
  const data = await res.json();

  return data
    .map((a) => ({
      key: a.id || `${a.lineName}-${a.destinationName}-${a.vehicleId}-${a.expectedArrival}`,
      lineName: a.lineName || "?",
      destinationName: a.destinationName || "Unknown",
      minutes: Math.round((a.timeToStation ?? 0) / 60),
    }))
    .sort((a, b) => a.minutes - b.minutes)
    .slice(0, MAX_ARRIVALS_PER_STOP);
}

async function refreshStop(stop) {
  const container = document.querySelector(`[data-arrivals-for="${stop.id}"]`);
  try {
    const arrivals = await fetchArrivals(stop);
    state.errorByStop[stop.id] = null;

    if (arrivals.length === 0) {
      if (container) {
        container.innerHTML = `<div class="stop-status">No arrivals currently reported.</div>`;
      }
      return;
    }

    if (container) {
      const existingKeys = new Set(
        [...container.querySelectorAll(".arrival-row")].map((r) => r.dataset.key)
      );
      const sameShape =
        existingKeys.size === arrivals.length &&
        arrivals.every((a) => existingKeys.has(a.key));

      if (!sameShape) {
        container.innerHTML = arrivals
          .map(
            (a) => `
            <div class="arrival-row" data-key="${a.key}">
              <span class="route-badge">${escapeHtml(a.lineName)}</span>
              <span class="destination">${escapeHtml(a.destinationName)}</span>
              ${renderFlapTime(`${stop.id}:${a.key}`, a.minutes)}
            </div>`
          )
          .join("");
        arrivals.forEach((a) =>
          updateFlapDigits(container, `${stop.id}:${a.key}`, a.minutes)
        );
      } else {
        arrivals.forEach((a) =>
          updateFlapDigits(container, `${stop.id}:${a.key}`, a.minutes)
        );
      }
    }
  } catch (err) {
    state.errorByStop[stop.id] = err.message || "Unknown error";
    if (container) {
      container.innerHTML = `<div class="stop-status error">Couldn't load arrivals. Retrying shortly…</div>`;
    }
  }
}

function visibleStops() {
  if (state.view === "favorites") {
    return STOPS.filter((s) => state.favorites.has(s.id));
  }
  return STOPS;
}

function renderAll() {
  const list = document.getElementById("stop-list");
  const stopsToShow = visibleStops();

  updateTabs();

  if (stopsToShow.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="big">No favorites yet</div>
        Tap the star on any stop in "All Stops" to pin it here.
      </div>`;
    return;
  }

  list.innerHTML = "";
  stopsToShow.forEach((stop) => list.appendChild(buildStopCard(stop)));
  stopsToShow.forEach((stop) => refreshStop(stop));
}

function updateTabs() {
  const allCount = STOPS.length;
  const favCount = state.favorites.size;
  document.getElementById("tab-all").innerHTML = `All Stops <span class="count">${allCount}</span>`;
  document.getElementById("tab-favorites").innerHTML = `Favorites <span class="count">${favCount}</span>`;
  document.getElementById("tab-all").classList.toggle("active", state.view === "all");
  document.getElementById("tab-favorites").classList.toggle("active", state.view === "favorites");
}

function setView(view) {
  state.view = view;
  renderAll();
}

function startPolling() {
  setInterval(() => {
    visibleStops().forEach((stop) => refreshStop(stop));
  }, REFRESH_MS);
}

function init() {
  document.getElementById("tab-all").addEventListener("click", () => setView("all"));
  document.getElementById("tab-favorites").addEventListener("click", () => setView("favorites"));
  renderAll();
  startPolling();
}

document.addEventListener("DOMContentLoaded", init);
