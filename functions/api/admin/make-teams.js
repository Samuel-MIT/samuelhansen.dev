// functions/api/admin/make-teams.js
//
// Served at:  POST /api/admin/make-teams
//
// Auto-assigns the top ROUND_SIZE waiting players to teams
// using round-robin distribution. With 2 teams:
//
//   Player 1 → Red
//   Player 2 → Yellow
//   Player 3 → Red
//   Player 4 → Yellow
//   ...
//
// The admin can then click individual players to reassign them
// before starting the match.
//
// This also clears any existing team assignments first, so
// pressing "Make Teams" again gives a fresh assignment.

import { getQueueState, ROUND_SIZE } from "../../_shared/queue-state.js";
import { TEAM_COLORS } from "../../_shared/teams.js";

export async function onRequestPost(context) {
  if (!context.env.DB) {
    return Response.json({ error: "No database." }, { status: 500 });
  }

  try {
    // ---- Get the team count setting ----
    const settings = await context.env.DB.prepare(
      "SELECT team_count FROM match_state WHERE id = 1"
    ).first();
    const teamCount = settings?.team_count ?? 2;

    // ---- Get top waiting players ----
    const { results: players } = await context.env.DB.prepare(
      `SELECT id FROM queue
       WHERE status = 'waiting'
       ORDER BY joined_at ASC
       LIMIT ?`
    )
      .bind(ROUND_SIZE)
      .all();

    if (players.length === 0) {
      return Response.json(
        { error: "No players in the queue." },
        { status: 400 }
      );
    }

    // ---- Clear all existing team assignments ----
    // This makes "Make Teams" idempotent — pressing it twice
    // gives the same result as pressing it once.
    const clearStmt = context.env.DB.prepare(
      "UPDATE queue SET team = NULL WHERE status = 'waiting'"
    );

    // ---- Assign teams round-robin ----
    //
    // .slice(0, teamCount) picks only the colors we need.
    //   teamCount = 2 → ["red", "yellow"]
    //   teamCount = 3 → ["red", "yellow", "blue"]
    //
    // The % (modulo) operator wraps around:
    //   i=0 → 0%2=0 → "red"
    //   i=1 → 1%2=1 → "yellow"
    //   i=2 → 2%2=0 → "red"    (wraps back)
    //
    // Python equivalent:
    //   colors = TEAM_COLORS[:team_count]
    //   for i, player in enumerate(players):
    //       player.team = colors[i % len(colors)]
    const colors = TEAM_COLORS.slice(0, teamCount);

    const assignStmts = players.map((player, i) => {
      const team = colors[i % colors.length];
      return context.env.DB.prepare(
        "UPDATE queue SET team = ? WHERE id = ?"
      ).bind(team, player.id);
    });

    // ---- Run all updates in one batch ----
    //
    // db.batch() sends multiple statements to the database in a
    // single round trip. Much faster than sending them one by one,
    // and they all succeed or all fail together (a transaction).
    //
    // Python equivalent: cursor.executemany()
    await context.env.DB.batch([clearStmt, ...assignStmts]);

    const state = await getQueueState(context.env.DB);
    return Response.json(state);
  } catch (error) {
    return Response.json(
      { error: "Could not assign teams.", detail: error.message },
      { status: 500 }
    );
  }
}
