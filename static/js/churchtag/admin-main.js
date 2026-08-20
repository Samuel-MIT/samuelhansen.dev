// static/js/churchtag/admin-main.js
//
// Entry point for the admin page. Manages state, wires up events,
// and coordinates between the API and rendering modules.
//
// The admin page has two "modes":
//
//   idle     — default. Clicking a player cycles their team color.
//              All buttons are active.
//
//   removing — entered by pressing "Remove". All players go faded,
//              clicking toggles selection, "Confirm" removes the
//              selected players. "Cancel" exits without removing.

import {
  fetchQueueData,
  updateSettings,
  makeTeams,
  removePlayers,
  startMatch,
  setPlayerTeam,
} from "./admin-api.js";

import {
  renderSettings,
  renderTimer,
  renderActions,
  renderQueue,
  renderMessage,
} from "./admin-render.js";

import { startPolling } from "./polling.js";

// ============================================================
// STATE
// ============================================================
//
// These variables are the admin page's "memory." They persist
// for the lifetime of the page.
//
// Python equivalent:
//   mode = "idle"
//   selected_ids = set()
//   latest_data = None

let mode = "idle";
let selectedIds = new Set();
let latestData = null;
let timerInterval = null;

// ============================================================
// DOM REFERENCES
// ============================================================

const timerBox = document.getElementById("admin-timer");
const settingsBox = document.getElementById("admin-settings");
const actionsBox = document.getElementById("admin-actions");
const messageBox = document.getElementById("admin-message");
const queueBox = document.getElementById("admin-queue");

// ============================================================
// REFRESH
// ============================================================
//
// Re-renders the parts of the page that change on every update:
// buttons, queue list, and timer. Does NOT re-render settings —
// those are drawn once and left alone so the inputs keep focus.

function refresh() {
  if (!latestData) return;
  renderActions(mode, latestData, actionsBox);
  renderQueue(latestData, mode, selectedIds, queueBox);
  renderTimer(latestData, timerBox);
}

// Called by polling and after every admin action.
function onDataUpdate(data) {
  latestData = data;
  refresh();
}

// ============================================================
// STATUS MESSAGES
// ============================================================

function showMessage(text, type) {
  renderMessage(text, type, messageBox);
  setTimeout(() => {
    messageBox.hidden = true;
  }, 4000);
}

// ============================================================
// BUTTON HANDLERS
// ============================================================

// ---- Remove / Cancel ----
// Pressing "Remove" enters remove mode. Pressing it again
// (now labeled "Cancel") exits without removing anyone.
function onRemoveClick() {
  if (mode === "removing") {
    mode = "idle";
    selectedIds.clear();
  } else {
    mode = "removing";
    selectedIds.clear();
  }
  refresh();
}

// ---- Confirm ----
// Removes the selected players from the queue, then exits
// remove mode. If nothing is selected, just exits.
async function onConfirmClick() {
  if (selectedIds.size === 0) {
    mode = "idle";
    refresh();
    return;
  }

  const ids = [...selectedIds];

  try {
    const data = await removePlayers(ids);
    mode = "idle";
    selectedIds.clear();
    onDataUpdate(data);
    showMessage(`Removed ${ids.length} player(s).`, "success");
  } catch (error) {
    showMessage(error.message, "error");
    // Don't clear selection — let them retry
  }
}

// ---- Make Teams ----
// Calls the server to auto-assign the top players to teams.
// The queue re-renders with team colors immediately.
async function onMakeTeamsClick() {
  try {
    const data = await makeTeams();
    onDataUpdate(data);
  } catch (error) {
    showMessage(error.message, "error");
  }
}

// ---- Start Match ----
// Moves assigned players out of the queue and starts the timer.
async function onStartMatchClick() {
  try {
    const data = await startMatch();
    onDataUpdate(data);
    showMessage("Match started!", "success");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

// ============================================================
// PLAYER CLICK HANDLER
// ============================================================
//
// What happens when you click a player depends on the mode:
//
//   removing — toggle whether this player is selected for removal
//   idle     — cycle their team color through the available teams
//
// The team cycle order (for 2 teams):
//   no team → red → yellow → no team
// For 3 teams:
//   no team → red → yellow → blue → no team
// For 4 teams:
//   no team → red → yellow → blue → green → no team

async function onPlayerClick(playerId) {
  // ---- Remove mode: toggle selection ----
  if (mode === "removing") {
    if (selectedIds.has(playerId)) {
      selectedIds.delete(playerId);
    } else {
      selectedIds.add(playerId);
    }
    refresh();
    return;
  }

  // ---- Idle mode: cycle team color ----
  const player = latestData.queue.find((p) => p.id === playerId);
  if (!player) return;

  const teamCount = latestData.match.teamCount;
  const colors = ["red", "yellow", "blue", "green"].slice(0, teamCount);

  // Figure out the next team in the cycle.
  //
  // The cycle is: null → red → yellow → ... → null
  //
  // Python equivalent:
  //   if player.team is None:
  //       next_team = colors[0]
  //   elif player.team == colors[-1]:
  //       next_team = None
  //   else:
  //       idx = colors.index(player.team)
  //       next_team = colors[idx + 1]
  let nextTeam;

  if (player.team === null) {
    nextTeam = colors[0];
  } else {
    const currentIndex = colors.indexOf(player.team);
    if (currentIndex === -1 || currentIndex === colors.length - 1) {
      nextTeam = null;
    } else {
      nextTeam = colors[currentIndex + 1];
    }
  }

  try {
    const data = await setPlayerTeam(playerId, nextTeam);
    onDataUpdate(data);
  } catch (error) {
    showMessage(error.message, "error");
  }
}

// ============================================================
// SETTINGS CHANGE
// ============================================================

async function onSettingsChange(settings) {
  try {
    const data = await updateSettings(settings);
    onDataUpdate(data);
  } catch (error) {
    showMessage(error.message, "error");
  }
}

// ============================================================
// TIMER
// ============================================================
//
// Updates the countdown display every second. Separate from the
// 5-second polling interval because a countdown that updates
// once every 5 seconds looks broken.

function startTimer() {
  timerInterval = setInterval(() => {
    if (latestData) {
      renderTimer(latestData, timerBox);
    }
  }, 1000);
}

// ============================================================
// STARTUP
// ============================================================

async function start() {
  if (!timerBox || !settingsBox || !actionsBox || !queueBox) {
    console.error("admin-main.js: missing container elements.");
    return;
  }

  try {
    const data = await fetchQueueData();
    latestData = data;

    // Render settings ONCE — polling never touches this panel.
    renderSettings(data, settingsBox, onSettingsChange);

    // Render the rest (queue, buttons, timer).
    refresh();

    // Start the 5-second polling for queue updates.
    startPolling(onDataUpdate);

    // Start the 1-second timer updates.
    startTimer();

    // ---- Event delegation for buttons ----
    //
    // Instead of attaching a listener to each button, we listen
    // on the container and check which button was clicked using
    // its data-action attribute. This way, re-rendering the
    // buttons HTML doesn't break the listener.
    //
    // Python analogy: like a dispatcher that routes by name:
    //   handlers = {"remove": on_remove, "make-teams": on_make_teams, ...}
    //   handlers[action]()
    actionsBox.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;

      switch (button.dataset.action) {
        case "remove":
          onRemoveClick();
          break;
        case "make-teams":
          onMakeTeamsClick();
          break;
        case "confirm":
          onConfirmClick();
          break;
        case "start-match":
          onStartMatchClick();
          break;
      }
    });

    // ---- Event delegation for player clicks ----
    //
    // Same pattern: listen on the queue container, find the
    // closest <li> with a data-player-id attribute.
    queueBox.addEventListener("click", (event) => {
      const row = event.target.closest("[data-player-id]");
      if (row) {
        onPlayerClick(Number(row.dataset.playerId));
      }
    });
  } catch (error) {
    queueBox.innerHTML = `<p class="admin-error">${error.message}</p>`;
    console.error("Admin startup failed:", error);
  }
}

start();
