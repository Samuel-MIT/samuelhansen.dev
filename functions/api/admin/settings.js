// functions/api/admin/settings.js
//
// Served at:  PATCH /api/admin/settings
//
// Updates the game duration and/or team count.
//
// You can send one or both fields:
//   { "gameDurationMinutes": 15 }
//   { "teamCount": 3 }
//   { "gameDurationMinutes": 20, "teamCount": 2 }
//
// Returns the full queue state so the admin page re-renders.

import { getQueueState } from "../../_shared/queue-state.js";

export async function onRequestPatch(context) {
  if (!context.env.DB) {
    return Response.json({ error: "No database." }, { status: 500 });
  }

  // ---- Parse the body ----
  let body;
  try {
    body = await context.request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    // ---- Update game duration if provided ----
    if (body.gameDurationMinutes !== undefined) {
      const dur = Number(body.gameDurationMinutes);
      if (!Number.isInteger(dur) || dur < 1 || dur > 120) {
        return Response.json(
          { error: "Game duration must be between 1 and 120 minutes." },
          { status: 400 }
        );
      }
      await context.env.DB.prepare(
        "UPDATE match_state SET game_duration_minutes = ? WHERE id = 1"
      )
        .bind(dur)
        .run();
    }

    // ---- Update team count if provided ----
    if (body.teamCount !== undefined) {
      const tc = Number(body.teamCount);
      if (!Number.isInteger(tc) || tc < 1 || tc > 4) {
        return Response.json(
          { error: "Team count must be between 1 and 4." },
          { status: 400 }
        );
      }
      await context.env.DB.prepare(
        "UPDATE match_state SET team_count = ? WHERE id = 1"
      )
        .bind(tc)
        .run();
    }

    // ---- Return the updated state ----
    const state = await getQueueState(context.env.DB);
    return Response.json(state);
  } catch (error) {
    return Response.json(
      { error: "Could not update settings.", detail: error.message },
      { status: 500 }
    );
  }
}
