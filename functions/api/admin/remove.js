// functions/api/admin/remove.js
//
// Served at:  POST /api/admin/remove
//
// Removes players the admin selected during "Remove" mode.
// The admin page sends an array of player IDs:
//
//   { "ids": [3, 7, 12] }
//
// This is a soft delete — status changes to 'removed' rather
// than deleting the row. The player disappears from the waiting
// queue but the record stays in the database for the night's log.

import { getQueueState } from "../../_shared/queue-state.js";

export async function onRequestPost(context) {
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

  const ids = body.ids;

  // ---- Validate ----
  if (!Array.isArray(ids) || ids.length === 0) {
    return Response.json(
      { error: "Send an array of player IDs to remove." },
      { status: 400 }
    );
  }

  for (const id of ids) {
    if (!Number.isInteger(id) || id < 1) {
      return Response.json(
        { error: `Invalid player ID: ${id}` },
        { status: 400 }
      );
    }
  }

  try {
    // ---- Soft-delete: mark as 'removed' ----
    //
    // We build a WHERE IN clause with one ? per ID.
    //   ids = [3, 7, 12]  →  "WHERE id IN (?, ?, ?)"
    //
    // .bind(...ids) spreads the array so each ? gets one value.
    //
    // Python equivalent:
    //   placeholders = ", ".join(["?"] * len(ids))
    //   cursor.execute(
    //     f"UPDATE queue SET status='removed' WHERE id IN ({placeholders})",
    //     ids
    //   )
    const placeholders = ids.map(() => "?").join(", ");

    await context.env.DB.prepare(
      `UPDATE queue SET status = 'removed', team = NULL
       WHERE id IN (${placeholders}) AND status = 'waiting'`
    )
      .bind(...ids)
      .run();

    const state = await getQueueState(context.env.DB);
    return Response.json(state);
  } catch (error) {
    return Response.json(
      { error: "Could not remove players.", detail: error.message },
      { status: 500 }
    );
  }
}
