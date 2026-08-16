// static/js/churchtag/render.js
//
// Turns queue data into HTML on the page. This file knows nothing
// about fetch, URLs, or the database — hand it an array and it draws.
//
// That separation is why the files stay small: api.js gets data,
// render.js displays data, main.js connects the two.

// ============================================================
// ESCAPING — read this one, it matters
// ============================================================
//
// In Stage 3, players type their own names. Suppose someone enters:
//
//     <script>alert("hacked")</script>
//
// If we drop that straight into innerHTML, the browser doesn't
// display it as text — it RUNS it. That's called cross-site
// scripting (XSS), and it's one of the most common web vulnerabilities
// in existence.
//
// At a church laser tag night the realistic worst case is one clever
// teenager making everyone's page flash. But the habit is what
// matters: never put user-supplied text into HTML without escaping it.
//
// This function swaps the five characters that carry meaning in HTML
// for their harmless text equivalents. "<" becomes "&lt;", which the
// browser DISPLAYS as "<" but does not interpret as a tag.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")   // must be first, or it double-escapes the others
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ============================================================
// TIME FORMATTING
// ============================================================
//
// The database gives us a number like 1755031448200. Nobody wants
// to read that.
//
// new Date(ms) turns it into a date object; toLocaleTimeString()
// formats it using the VIEWER's own locale and timezone settings.
// So this displays correctly on every phone without us doing any
// timezone work — which is exactly why we stored a plain number
// rather than a pre-formatted string.
function formatTime(milliseconds) {
  return new Date(milliseconds).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

// ============================================================
// THE MAIN RENDER FUNCTION
// ============================================================

export function renderQueue(players, container) {
  // An empty queue isn't an error, and it shouldn't look like one.
  // It's the normal state before anyone signs up, so it gets a
  // message that says what happens next rather than just "no data."
  if (players.length === 0) {
    container.innerHTML = `
      <p class="queue-empty">Nobody in line yet. You'd be first.</p>`;
    return;
  }

  // ---- Building the HTML ----
  //
  // .map() transforms every item in an array and returns a new array.
  // Python equivalent: a list comprehension.
  //
  //     rows = [f"<li>{p['name']}</li>" for p in players]
  //
  // Then .join("") glues the array of strings into one big string.
  // Python: "".join(rows)
  //
  // This replaces the "html += ..." loop you wrote in hitch.js. Both
  // work; this one reads a bit more like a description of the result
  // rather than a set of instructions for building it.
  const rows = players
    .map((player, index) => {
      return `
      <li class="queue-item">
        <span class="queue-position">${index + 1}</span>
        <span class="queue-name">${escapeHtml(player.name)}</span>
        <span class="queue-mode">${escapeHtml(player.game_mode)}</span>
        <span class="queue-time">${formatTime(player.joined_at)}</span>
      </li>`;
    })
    .join("");

  // Note the position number comes from the array index, not from
  // the database. There's no "position" column, and there shouldn't
  // be — position is derived from join order every time we render.
  // Nothing to update when someone leaves, nothing to get out of sync.

  container.innerHTML = `
    <ol class="queue-list">${rows}</ol>
    <p class="queue-count">${players.length} waiting</p>`;
}

// ============================================================
// ERROR DISPLAY
// ============================================================
//
// An error message should say what happened AND what to do about it.
// "Something went wrong" tells the reader nothing they can act on.
export function renderError(message, container) {
  container.innerHTML = `
    <p class="queue-error">
      <strong>Couldn't load the queue.</strong><br>
      ${escapeHtml(message)}
    </p>
    <p class="queue-error-hint">Refreshing the page usually fixes it.</p>`;
}
