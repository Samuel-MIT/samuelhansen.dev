// static/js/churchtag/admin-api.js
//
// API calls for the admin page. Each function hits one endpoint
// and returns the updated queue state (same shape as GET /api/queue).
//
// This is separate from api.js because the admin endpoints live
// at /api/admin/* and use different HTTP methods. The player page
// never imports this file.

// Re-export fetchQueueData so admin-main.js can import everything
// from one place for the initial load and polling.
export { fetchQueueData } from "./api.js";

// ---- Shared response handler ----
//
// Same idea as readResponse in api.js — parse JSON, check for
// errors, throw with the server's message if something went wrong.
async function adminRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Server error (${response.status})`);
  }

  if (!response.ok) {
    throw new Error(
      data.error || `Something went wrong (${response.status})`
    );
  }

  return data;
}

// ---- Admin actions ----

// Update game duration and/or team count.
// Pass whichever fields you want to change:
//   { gameDurationMinutes: 20 }
//   { teamCount: 3 }
//   { gameDurationMinutes: 10, teamCount: 2 }
export function updateSettings(settings) {
  return adminRequest("/api/admin/settings", {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
}

// Auto-assign the top players to teams using round-robin.
export function makeTeams() {
  return adminRequest("/api/admin/make-teams", {
    method: "POST",
  });
}

// Remove players from the queue by ID.
// ids is an array like [3, 7, 12].
export function removePlayers(ids) {
  return adminRequest("/api/admin/remove", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
}

// Start the match — marks assigned players as played,
// starts the countdown timer.
export function startMatch() {
  return adminRequest("/api/admin/start-match", {
    method: "POST",
  });
}

// Change one player's team assignment.
// team is "red", "yellow", "blue", "green", or null (unassign).
export function setPlayerTeam(id, team) {
  return adminRequest(`/api/admin/player/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ team }),
  });
}
