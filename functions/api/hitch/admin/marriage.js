// functions/api/hitch/admin/marriage.js
//
// Served at:
//   POST   /api/hitch/admin/marriage          add a wedding
//   DELETE /api/hitch/admin/marriage?id=5     remove wedding 5
//
// Both need the admin key (see auth.js). Any other method (a GET,
// say) gets a 404 from Cloudflare, because we only export these two.
//
// The POST body is JSON:
//   { "friend_name":  "Eli",           must be a name on the sheet
//     "spouse_name":  "Jane Doe",
//     "wedding_date": "2027-06-12",    YYYY-MM-DD
//     "photo_base64": "/9j/4AAQ..." }  optional; the cropped JPEG

import { requireAdmin } from "../../../_shared/hitch/auth.js";
import { getVotes } from "../../../_shared/hitch/sheet.js";

// A 600x600 JPEG is usually 50-150 KB, about 70-200 KB as base64.
// 1.5 MB leaves lots of room while staying under D1's 2 MB per value.
const MAX_PHOTO_CHARS = 1_500_000;

// Small helper so every "you sent something wrong" reply looks alike.
function badRequest(message) {
  return Response.json({ error: message }, { status: 400 });
}

// True for a real calendar date like 2027-06-12 (not 2027-02-30).
function isValidDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(text + "T00:00:00Z");
  // Round-trip check: an impossible date rolls over to a different day.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

// ------------------------------------------------------------
// POST: add a wedding
// ------------------------------------------------------------
export async function onRequestPost(context) {
  const denied = requireAdmin(context);
  if (denied) return denied;

  const db = context.env.DB;
  if (!db) return Response.json({ error: "No database." }, { status: 500 });

  let body;
  try {
    body = await context.request.json();
  } catch {
    return badRequest("Body must be JSON.");
  }

  // String(x ?? "") turns a missing value into "" instead of "undefined".
  const friendName = String(body.friend_name ?? "").trim();
  const spouseName = String(body.spouse_name ?? "").trim();
  const weddingDate = String(body.wedding_date ?? "").trim();
  const photo = body.photo_base64 ?? null;

  if (!spouseName || spouseName.length > 100) {
    return badRequest("Spouse name must be 1-100 characters.");
  }
  if (!isValidDate(weddingDate)) {
    return badRequest("Wedding date must be a real date in YYYY-MM-DD form.");
  }
  if (photo !== null) {
    // Every JPEG file starts with the bytes FF D8 FF, which in base64
    // always begins "/9j/". The character check rejects anything that
    // isn't plain base64 (for example a full "data:image/..." URL).
    if (
      typeof photo !== "string" ||
      photo.length > MAX_PHOTO_CHARS ||
      !photo.startsWith("/9j/") ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(photo)
    ) {
      return badRequest("Photo must be a base64 JPEG under about 1 MB.");
    }
  }

  try {
    // The friend must be one of the names on the sheet, spelled exactly.
    const { names } = await getVotes();
    if (!names.includes(friendName)) {
      return badRequest(`"${friendName}" is not a name on the sheet.`);
    }

    // The ? marks are filled in by .bind(...), in order. Never paste
    // values into SQL text yourself (that is how SQL injection happens).
    // Python sqlite3 does the same: cursor.execute("... ?", (value,)).
    const result = await db
      .prepare(
        `INSERT INTO hitch_marriages
           (friend_name, spouse_name, wedding_date, photo_base64, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(friendName, spouseName, weddingDate, photo, Date.now())
      .run();

    // 201 = "Created". last_row_id is the new row's id.
    return Response.json({ id: result.meta.last_row_id }, { status: 201 });
  } catch (error) {
    // friend_name is UNIQUE in the table, so a second wedding for the
    // same friend lands here. 409 = "Conflict".
    if (String(error.message).includes("UNIQUE")) {
      return Response.json({ error: `${friendName} is already married.` }, { status: 409 });
    }
    console.error("POST /api/hitch/admin/marriage failed:", error);
    return Response.json({ error: "Could not save the wedding." }, { status: 500 });
  }
}

// ------------------------------------------------------------
// DELETE: remove a wedding
// ------------------------------------------------------------
export async function onRequestDelete(context) {
  const denied = requireAdmin(context);
  if (denied) return denied;

  const db = context.env.DB;
  if (!db) return Response.json({ error: "No database." }, { status: 500 });

  // ?id=5 at the end of the URL. Python: request.args.get("id")
  const id = Number(new URL(context.request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) {
    return badRequest("Add ?id=<number> to the URL.");
  }

  try {
    const result = await db.prepare("DELETE FROM hitch_marriages WHERE id = ?").bind(id).run();

    // meta.changes = how many rows were deleted (0 or 1 here).
    if (result.meta.changes === 0) {
      return Response.json({ error: "No wedding with that id." }, { status: 404 });
    }
    return Response.json({ deleted: id });
  } catch (error) {
    console.error("DELETE /api/hitch/admin/marriage failed:", error);
    return Response.json({ error: "Could not delete the wedding." }, { status: 500 });
  }
}
