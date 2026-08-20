// static/js/churchtag/admin-render.js
//
// Pure rendering functions for the admin page. Each function takes
// data and a container, and fills it with HTML. None of these know
// about fetch, events, or state — they just draw.

import { escapeHtml } from "./render.js";

// ---- Helper ----
// Same as in render.js but kept local to avoid a circular dependency.
function modeLabel(value, modes) {
  return modes.find((m) => m.value === value)?.label || value;
}

// ============================================================
// SETTINGS PANEL (rendered once on page load)
// ============================================================
//
// Two controls: game duration (number input) and team count
// (dropdown). onChange is called with the changed setting.
//
// This is rendered ONCE. Polling re-renders the queue and timer,
// but never touches this panel — so the inputs keep their values
// and focus even while the queue updates behind them.

export function renderSettings(data, container, onChange) {
  const m = data.match;

  container.innerHTML = `
    <div class="admin-panel">
      <div class="admin-setting">
        <label for="admin-duration">Game length (min)</label>
        <input type="number" id="admin-duration"
               value="${m.gameDurationMinutes}" min="1" max="120">
      </div>
      <div class="admin-setting">
        <label for="admin-teams">Teams</label>
        <select id="admin-teams">
          <option value="2"${m.teamCount === 2 ? " selected" : ""}>2 — Red &amp; Yellow</option>
          <option value="3"${m.teamCount === 3 ? " selected" : ""}>3 — Red, Yellow, Blue</option>
          <option value="4"${m.teamCount === 4 ? " selected" : ""}>4 — All colors</option>
        </select>
      </div>
    </div>`;

  // Wire up change events. "change" fires when the input loses
  // focus or the user presses Enter — not on every keystroke.
  document.getElementById("admin-duration").addEventListener("change", (e) => {
    onChange({ gameDurationMinutes: Number(e.target.value) });
  });

  document.getElementById("admin-teams").addEventListener("change", (e) => {
    onChange({ teamCount: Number(e.target.value) });
  });
}

// ============================================================
// MATCH TIMER
// ============================================================
//
// Called every second by admin-main.js. Shows a countdown when a
// match is running, or a quiet "no match" message otherwise.

export function renderTimer(data, container) {
  const endAt = data.match.matchEndAt;

  if (!endAt) {
    container.innerHTML = `
      <div class="admin-timer">No match running</div>`;
    return;
  }

  const remaining = endAt - Date.now();

  if (remaining <= 0) {
    container.innerHTML = `
      <div class="admin-timer admin-timer-done">Match over!</div>`;
    return;
  }

  const min = Math.floor(remaining / 60000);
  const sec = Math.floor((remaining % 60000) / 1000);
  // padStart(2, "0") turns "5" into "05" so the clock reads 2:05.
  const display = `${min}:${String(sec).padStart(2, "0")}`;

  container.innerHTML = `
    <div class="admin-timer admin-timer-active">${display} remaining</div>`;
}

// ============================================================
// ACTION BUTTONS
// ============================================================
//
// Four buttons whose state depends on the current mode:
//
//   idle mode:    Remove, Make Teams, Start Match visible.
//                 Confirm hidden.
//   removing:     Remove shows "Cancel". Make Teams and Start Match
//                 are disabled. Confirm is visible and active.

export function renderActions(mode, data, container) {
  const removing = mode === "removing";

  container.innerHTML = `
    <div class="admin-buttons">
      <button class="admin-btn${removing ? " admin-btn-cancel" : ""}"
              data-action="remove">
        ${removing ? "Cancel" : "Remove"}
      </button>

      <button class="admin-btn"
              data-action="make-teams"
              ${removing ? "disabled" : ""}>
        Make Teams
      </button>

      <button class="admin-btn${removing ? "" : " admin-btn-hidden"}"
              data-action="confirm">
        Confirm
      </button>

      <button class="admin-btn"
              data-action="start-match"
              ${removing ? "disabled" : ""}>
        Start Match
      </button>
    </div>`;
}

// ============================================================
// QUEUE LIST
// ============================================================
//
// Renders differently based on mode:
//
//   idle:      Players show team colors (if assigned). Clicking
//              cycles their team via the API.
//   removing:  All players are faded. Clicking toggles selection
//              (selected players go solid with a highlight border).
//
// The data-player-id attribute on each <li> is how admin-main.js
// knows which player was clicked (event delegation).

export function renderQueue(data, mode, selectedIds, container) {
  if (data.queue.length === 0) {
    container.innerHTML = `<p class="admin-empty">Queue is empty.</p>`;
    return;
  }

  const removing = mode === "removing";

  const rows = data.queue
    .map((player, index) => {
      // Build the CSS class list based on mode and team
      let classes = "admin-queue-item";

      if (removing) {
        // In remove mode: selected = solid + border, others = faded
        classes += selectedIds.has(player.id)
          ? " admin-queue-selected"
          : " admin-queue-faded";
      } else if (player.team) {
        // In idle mode with a team: show team color
        classes += ` admin-team-${player.team}`;
      }

      return `
        <li class="${classes}" data-player-id="${player.id}">
          <span class="admin-queue-pos">${index + 1}</span>
          <span class="admin-queue-name">${escapeHtml(player.name)}</span>
          <span class="admin-queue-mode">${escapeHtml(
            modeLabel(player.game_mode, data.modes)
          )}</span>
        </li>`;
    })
    .join("");

  container.innerHTML = `
    <ul class="admin-queue-list">${rows}</ul>
    <p class="admin-queue-count">${data.count} in queue</p>`;
}

// ============================================================
// STATUS MESSAGE
// ============================================================
//
// Shows a success or error message below the buttons.
// admin-main.js auto-hides it after a few seconds.

export function renderMessage(text, type, container) {
  container.innerHTML = `
    <p class="admin-msg admin-msg-${type}">${escapeHtml(text)}</p>`;
  container.hidden = false;
}
