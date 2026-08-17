// static/js/churchtag/render.js
//
// Turns queue data into HTML. Knows nothing about fetch or the
// database — hand it an array and it draws.
//
// CHANGED IN STAGE 4: added renderTally(), called inside
// renderQueue() so the vote tally displays above the queue list.
// escapeHtml is still exported for signup.js.

// ============================================================
// ESCAPING
// ============================================================
//
// As of Stage 3, strangers put text into your database and that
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

// ============================================================
// VOTE TALLY (new in Stage 4)
// ============================================================
//
// Builds the HTML for the "what game is next?" section. This
// shows how the first ROUND_SIZE people in line voted, so
// Samuel knows what to set up.
//
// data.tally is an array like:
//   [ { game_mode: "capture-the-flag", votes: 4 },
//     { game_mode: "team-deathmatch",  votes: 3 }, ... ]
//
// Already sorted by the server with most votes first.
//
// Python equivalent of what this does:
//
//     for entry in tally:
//         label = mode_labels[entry["game_mode"]]
//         print(f"  {label}: {entry['votes']} votes")

function renderTally(data) {
  // If nobody is in line, there's nothing to tally.
  if (!data.tally || data.tally.length === 0) {
    return "";
  }

  // Build one row per mode that got votes.
  const rows = data.tally
    .map((entry) => {
      const label = escapeHtml(modeLabel(entry.game_mode, data.modes));
      const votes = entry.votes;

      // A simple bar whose width is proportional to the vote count.
      // The max possible is roundSize (if everyone picked the same
      // mode), so we scale against that.
      //
      // Math.round((4 / 10) * 100) → 40, so the bar is 40% wide.
      const barWidth = Math.round((votes / data.roundSize) * 100);

      return `
        <li class="tally-row">
          <span class="tally-label">${label}</span>
          <span class="tally-bar-track">
            <span class="tally-bar-fill" style="width: ${barWidth}%"></span>
          </span>
          <span class="tally-votes">${votes}</span>
        </li>`;
    })
    .join("");

  // The heading says "Next 10" (or whatever ROUND_SIZE is) so
  // players understand whose votes count.
  return `
    <div class="tally-section">
      <h3 class="tally-heading">Next up — top ${data.roundSize} votes</h3>
      <ul class="tally-list">${rows}</ul>
    </div>`;
}

// ============================================================
// QUEUE LIST
// ============================================================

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
      // The first ROUND_SIZE are up next, so they get marked.
      // This is the same group whose votes the tally counts.
      const upNext = index < data.roundSize ? " queue-item-next" : "";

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

  const waitingNote =
    players.length > data.roundSize
      ? `<p class="queue-count">${players.length} waiting — first ${data.roundSize} are up next</p>`
      : `<p class="queue-count">${players.length} waiting</p>`;

  // ---- CHANGED IN STAGE 4 ----
  // Tally goes ABOVE the queue list. It's the more interesting
  // information — "what game is next" matters more than "who's
  // 47th in line."
  const tallyHtml = renderTally(data);

  container.innerHTML = `${tallyHtml}<ol class="queue-list">${rows}</ol>${waitingNote}`;
}

export function renderError(message, container) {
  container.innerHTML = `
    <p class="queue-error">
      <strong>Couldn't load the queue.</strong><br>
      ${escapeHtml(message)}
    </p>
    <p class="queue-error-hint">Refreshing the page usually fixes it.</p>`;
}
