// static/js/churchtag/render.js
//
// Draws the queue, tally, and header stats.
//
// CHANGED IN STAGE 5c:
//   - Added renderStats() for the header wait/timer boxes
//   - Queue rows show group colors (outline) by position
//   - Team colors (solid fill) when admin assigns teams
//   - Wait time per group using x_i = i*P + R formula

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function modeLabel(value, modes) {
  return modes.find((mode) => mode.value === value)?.label || value;
}

// Group CSS classes by position in the queue.
// Group 0 = first 10 (up next), group 1 = next 10, etc.
const GROUP_CLASSES = [
  "queue-group-next",
  "queue-group-green",
  "queue-group-yellow",
  "queue-group-orange",
  "queue-group-red",
  "queue-group-purple",
  "queue-group-blue",
];

// Minutes between games for teams to swap out and set up.
// Change this if 2 minutes turns out to be too short or long.
const TRANSITION_MINUTES = 2;

// Wait time formula: x_i = i * (P + T) + R
//   i = group index (0 for first group, 1 for second, etc.)
//   P = game duration in minutes
//   T = transition time between games
//   R = time remaining in the current match
//
// Group 0 waits only R (they're walking in next).
// Group 1 waits R + P + T (current match ends, transition, one game).
// Group 2 waits R + 2*(P + T) (two full game slots after current).
function groupWaitMinutes(groupIndex, gameDurationMinutes, matchEndAt) {
  const P = gameDurationMinutes;
  const T = TRANSITION_MINUTES;
  const R = matchEndAt
    ? Math.max(0, (matchEndAt - Date.now()) / 60000)
    : 0;
  return Math.ceil(groupIndex * (P + T) + R);
}

// Format the wait time into player-friendly text.
//   0 minutes     → "Up next"
//   under 10 min  → "<8 mins, go check in!"
//   10+ minutes   → "Wait time is ~15 mins"
function formatWaitText(waitMin) {
  if (waitMin <= 0) return "Up next";
  if (waitMin < 10) return "<" + waitMin + " mins, go check in!";
  return "Wait time is ~" + waitMin + " mins";
}

// ============================================================
// HEADER STATS (called every second)
// ============================================================

export function renderStats(data) {
  const waitEl = document.getElementById("ct-wait");
  const timerEl = document.getElementById("ct-match-timer");
  if (!waitEl || !timerEl) return;

  const P = data.match.gameDurationMinutes;
  const endAt = data.match.matchEndAt;

  // Wait: which group would the next person to join be in?
  const nextGroup = Math.floor(data.count / data.roundSize);
  const waitMin = groupWaitMinutes(nextGroup, P, endAt);
  waitEl.textContent = formatWaitText(waitMin);

  // Match timer
  if (!endAt) {
    timerEl.textContent = "No match";
    timerEl.className = "ct-stat-value";
  } else {
    const remaining = Math.max(0, endAt - Date.now());
    if (remaining <= 0) {
      timerEl.textContent = "Match over";
      timerEl.className = "ct-stat-value ct-stat-done";
    } else {
      const min = Math.floor(remaining / 60000);
      const sec = Math.floor((remaining % 60000) / 1000);
      timerEl.textContent = min + ":" + String(sec).padStart(2, "0");
      timerEl.className = "ct-stat-value ct-stat-active";
    }
  }
}

// ============================================================
// VOTE TALLY
// ============================================================

function renderTally(data) {
  if (!data.tally || data.tally.length === 0) return "";

  const rows = data.tally
    .map((entry) => {
      const label = escapeHtml(modeLabel(entry.game_mode, data.modes));
      const barWidth = Math.round((entry.votes / data.roundSize) * 100);
      return '<li class="tally-row">'
        + '<span class="tally-label">' + label + '</span>'
        + '<span class="tally-bar-track">'
        + '<span class="tally-bar-fill" style="width: ' + barWidth + '%"></span>'
        + '</span>'
        + '<span class="tally-votes">' + entry.votes + '</span>'
        + '</li>';
    })
    .join("");

  return '<div class="tally-section">'
    + '<h3 class="tally-heading">Next up \u2014 top ' + data.roundSize + ' votes</h3>'
    + '<ul class="tally-list">' + rows + '</ul>'
    + '</div>';
}

// ============================================================
// QUEUE LIST
// ============================================================

export function renderQueue(data, container) {
  const players = data.queue;

  if (players.length === 0) {
    container.innerHTML = '<p class="queue-empty">Nobody in line yet. Be the first.</p>';
    return;
  }

  const P = data.match.gameDurationMinutes;
  const endAt = data.match.matchEndAt;

  const rows = players
    .map((player, index) => {
      const groupIndex = Math.floor(index / data.roundSize);
      const groupClass =
        GROUP_CLASSES[Math.min(groupIndex, GROUP_CLASSES.length - 1)];

      const waitMin = groupWaitMinutes(groupIndex, P, endAt);
      const waitText = formatWaitText(waitMin);

      const teamClass = player.team ? " queue-team-" + player.team : "";

      return '<li class="queue-item ' + groupClass + teamClass + '">'
        + '<span class="queue-position">' + (index + 1) + '</span>'
        + '<span class="queue-name">' + escapeHtml(player.name) + '</span>'
        + '<span class="queue-mode">' + escapeHtml(modeLabel(player.game_mode, data.modes)) + '</span>'
        + '<span class="queue-wait">' + waitText + '</span>'
        + '</li>';
    })
    .join("");

  const waitingNote = '<p class="queue-count">' + players.length + ' in queue</p>';
  const tallyHtml = renderTally(data);

  container.innerHTML = tallyHtml + '<ol class="queue-list">' + rows + '</ol>' + waitingNote;
}

export function renderError(message, container) {
  container.innerHTML = '<p class="queue-error">'
    + '<strong>Couldn\'t load the queue.</strong><br>'
    + escapeHtml(message)
    + '</p>'
    + '<p class="queue-error-hint">Refreshing the page usually fixes it.</p>';
}
