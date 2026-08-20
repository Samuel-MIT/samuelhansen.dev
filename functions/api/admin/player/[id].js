// functions/api/admin/player/[id].js
//
// Served at:  PATCH /api/admin/player/:id
//
// Updates a single player's team assignment. The [id] in the
// filename is a dynamic segment — Cloudflare reads it from the
// URL and puts it in context.params.id.
//
//     /api/admin/player/7  →  context.params.id = "7"
//
// Python equivalent:
//     @app.route("/api/admin/player/<int:id>", methods=["PATCH"])
//
// The admin page calls this when clicking a player to cycle
// their team color. The body is simply:
//
//   { "team": "red" }     — assign to red team
//   { "team": "yellow" }  — assign to yellow
//   { "team": null }      — unassign (deselect)

import { isValidTeam } from "../../../_shared/teams.js";
import { getQueueState } from "../../../_shared/queue-state.js";

export async function onRequestPatch(context) {
  if (!context.env.DB) {
    return Response.json({ error: "No database." }, { status: 500 });
  }

  // ---- Validate the player ID ----
  //
  // context.params.id arrives as a string. We convert and check.
  const id = Number(context.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return Response.json(
      { error: "Invalid player ID." },
      { status: 400 }
    );
  }

  // ---- Parse the body ----
  let body;
  try {
    body = await context.request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    // ---- Check the player exists and is still waiting ----
    const player = await context.env.DB.prepare(
      "SELECT id FROM queue WHERE id = ? AND status = 'waiting'"
    )
      .bind(id)
      .first();

    if (!player) {
      return Response.json(
        { error: "Player not found in the queue." },
        { status: 404 }
      );
    }

    // ---- Update team if provided ----
    if ("team" in body) {
      // body.team can be "red", "yellow", "blue", "green", or null.
      // null means "unassign from any team."
      const team = body.team;

      if (!isValidTeam(team)) {
        return Response.json(
          { error: "Invalid team. Use red, yellow, blue, green, or null." },
          { status: 400 }
        );
      }

      await context.env.DB.prepare(
        "UPDATE queue SET team = ? WHERE id = ?"
      )
        .bind(team, id)
        .run();
    }

    const state = await getQueueState(context.env.DB);
    return Response.json(state);
  } catch (error) {
    return Response.json(
      { error: "Could not update player.", detail: error.message },
      { status: 500 }
    );
  }
}
