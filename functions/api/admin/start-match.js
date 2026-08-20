// functions/api/admin/start-match.js
//
// Served at:  POST /api/admin/start-match
//
// The big button. When the admin presses "Start Match":
//
//   1. All team-assigned players are marked 'played' (removed
//      from the waiting queue).
//   2. Any remaining team assignments are cleared (so the next
//      "Make Teams" starts fresh).
//   3. The countdown starts: match_end_at is set to
//      now + game_duration_minutes.
//
// After this, every phone's polling picks up the new match_end_at
// and shows the countdown timer. The queue shifts forward and is
// ready for the next round of team assignments.

import { getQueueState } from "../../_shared/queue-state.js";

export async function onRequestPost(context) {
  if (!context.env.DB) {
    return Response.json({ error: "No database." }, { status: 500 });
  }

  try {
    // ---- Find all players assigned to a team ----
    const { results: assigned } = await context.env.DB.prepare(
      `SELECT id FROM queue
       WHERE status = 'waiting' AND team IS NOT NULL`
    ).all();

    if (assigned.length === 0) {
      return Response.json(
        { error: "No players are assigned to teams. Press 'Make Teams' first." },
        { status: 400 }
      );
    }

    // ---- Enforce the 10-player maximum ----
    if (assigned.length > 10) {
      return Response.json(
        {
          error:
            `${assigned.length} players are assigned — the max is 10. ` +
            `Remove some from their teams before starting.`,
        },
        { status: 400 }
      );
    }

    // ---- Calculate match end time ----
    const settings = await context.env.DB.prepare(
      "SELECT game_duration_minutes FROM match_state WHERE id = 1"
    ).first();

    const durationMs =
      (settings?.game_duration_minutes ?? 15) * 60 * 1000;
    const matchEndAt = Date.now() + durationMs;

    // ---- Execute all changes in one batch ----
    //
    // Three things happen atomically (all-or-nothing):
    //   1. Assigned players → status 'played', team cleared
    //   2. Any lingering team assignments on other players → cleared
    //   3. Match countdown → started
    const ids = assigned.map((p) => p.id);
    const placeholders = ids.map(() => "?").join(", ");

    await context.env.DB.batch([
      // 1. Mark assigned players as played
      context.env.DB.prepare(
        `UPDATE queue SET status = 'played', team = NULL
         WHERE id IN (${placeholders})`
      ).bind(...ids),

      // 2. Clear remaining team assignments
      context.env.DB.prepare(
        "UPDATE queue SET team = NULL WHERE status = 'waiting'"
      ),

      // 3. Start the countdown
      context.env.DB.prepare(
        "UPDATE match_state SET match_end_at = ? WHERE id = 1"
      ).bind(matchEndAt),
    ]);

    const state = await getQueueState(context.env.DB);
    return Response.json(state);
  } catch (error) {
    return Response.json(
      { error: "Could not start the match.", detail: error.message },
      { status: 500 }
    );
  }
}
