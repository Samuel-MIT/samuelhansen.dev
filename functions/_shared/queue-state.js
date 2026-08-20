// functions/_shared/queue-state.js
//
// The shared function that builds the response both the player
// page and the admin page receive. Extracted from queue.js so
// that every endpoint returns the same shape — whether it's a
// GET (read the queue), POST (join), PATCH (change team), or
// POST (start match).
//
// Python equivalent of extracting this:
//
//     # Before: get_queue_state() lived inside routes.py
//     # After:  moved to helpers.py, imported by both
//     #         routes.py and admin_routes.py
//
// Same function, now reachable from anywhere under functions/.

import { GAME_MODES } from "./modes.js";

// How many players make up one round.
export const ROUND_SIZE = 10;

export async function getQueueState(db) {
  // ---- The waiting queue ----
  // Now includes the "team" column added in Stage 5.
  const { results } = await db
    .prepare(
      `SELECT id, name, game_mode, joined_at, team
         FROM queue
        WHERE status = 'waiting'
        ORDER BY joined_at ASC`
    )
    .all();

  // ---- Vote tally (from Stage 4) ----
  const { results: tally } = await db
    .prepare(
      `SELECT game_mode, COUNT(*) AS votes
       FROM (
         SELECT game_mode FROM queue
         WHERE status = 'waiting'
         ORDER BY joined_at ASC
         LIMIT ?
       )
       GROUP BY game_mode
       ORDER BY votes DESC`
    )
    .bind(ROUND_SIZE)
    .all();

  // ---- Match state (new in Stage 5) ----
  //
  // .first() returns one row or null. Since match_state always
  // has exactly one row (enforced by CHECK), this should never
  // be null — but we fall back to defaults just in case.
  //
  // The column names come back in snake_case from SQLite. We
  // convert to camelCase here so the JavaScript on both pages
  // uses consistent naming.
  const row = await db
    .prepare(
      "SELECT game_duration_minutes, team_count, match_end_at FROM match_state WHERE id = 1"
    )
    .first();

  const match = row
    ? {
        gameDurationMinutes: row.game_duration_minutes,
        teamCount: row.team_count,
        matchEndAt: row.match_end_at,
      }
    : { gameDurationMinutes: 15, teamCount: 2, matchEndAt: null };

  return {
    queue: results,
    modes: GAME_MODES,
    count: results.length,
    tally,
    roundSize: ROUND_SIZE,
    match,
  };
}
