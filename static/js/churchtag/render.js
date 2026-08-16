// static/js/churchtag/render.js
//
// Turns queue data into HTML. Knows nothing about fetch or the
// database — hand it an array and it draws.
//
// CHANGED THIS STAGE: escapeHtml is now exported, because signup.js
// needs it too. It also finally matters — players type their own
// names now.

// ============================================================
// ESCAPING
// ============================================================
//
// As of this stage, strangers put text into your database and that
// text gets rendered on everyone else's screen. Suppose someone
// enters:
//
//     <script>alert("hacked")</script>
//
// Dropped straight into innerHTML, the browser doesn't display that
// as text — it RUNS it. That's cross-site scripting (XSS), one of
// the most common web vulnerabilities there is.
//
// This function swaps the five characters that carry meaning in
// HTML for harmless equivalents. "<" becomes "&lt;", which the
// browser DISPLAYS as "<" but never interprets as a tag.
//
// Realistic worst case at your event: one clever teenager makes
// everyone's page flash. The habit is what matters.
export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")   // first, or it double-escapes the rest
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// The database gives us a number like 1786843475000. Nobody reads
// that. toLocaleTimeString formats it in the VIEWER's own timezone
// and locale — which is exactly why we stored a plain number rather
// than a pre-formatted string.
function formatTime(milliseconds) {
  return new Date(milliseconds).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

// Turn a stored value back into its display label.
// "capture-the-flag" → "Capture the Flag"
//
// .find() returns the first matching item, or undefined if there's
// no match. The ?. after it is "optional chaining" — read .label
// only if something was found, otherwise give undefined. Without it,
// an unrecognized mode would crash the whole render.
//
// The || falls back to the raw value, so a mode you removed from the
// list still displays something sensible for people already queued
// under it.
function modeLabel(value, modes) {
  return modes.find((mode) => mode.value === value)?.label || value;
}

export function renderQueue(data, container) {
  const players = data.queue;

  // An empty queue isn't an error and shouldn't look like one — it's
  // the normal state before anyone signs up. So it says what happens
  // next rather than reporting an absence.
  if (players.length === 0) {
    container.innerHTML = `
      <p class="queue-empty">Nobody in line yet. Be the first.</p>`;
    return;
  }

  const rows = players
    .map((player, index) => {
      // The first 10 are up next, so they get marked. This is also
      // the group whose votes will decide the mode in Stage 4 —
      // showing the line now means the tally won't come as a
      // surprise later.
      const upNext = index < 10 ? " queue-item-next" : "";

      return `
      <li class="queue-item${upNext}">
        <span class="queue-position">${index + 1}</span>
        <span class="queue-name">${escapeHtml(player.name)}</span>
        <span class="queue-mode">${escapeHtml(
          modeLabel(player.game_mode, data.modes)
        )}</span>
        <span class="queue-time">${formatTime(player.joined_at)}</span>
      </li>`;
    })
    .join("");

  // Position numbers come from the array index, not the database.
  // There's no "position" column and there shouldn't be — position
  // is derived from join order on every render, so there's nothing
  // to update when someone leaves and nothing to get out of sync.

  const waitingNote =
    players.length > 10
      ? `<p class="queue-count">${players.length} waiting — first 10 are up next</p>`
      : `<p class="queue-count">${players.length} waiting</p>`;

  container.innerHTML = `<ol class="queue-list">${rows}</ol>${waitingNote}`;
}

export function renderError(message, container) {
  container.innerHTML = `
    <p class="queue-error">
      <strong>Couldn't load the queue.</strong><br>
      ${escapeHtml(message)}
    </p>
    <p class="queue-error-hint">Refreshing the page usually fixes it.</p>`;
}
