// functions/api/hitch/admin/nicknames.js
//
// Served at:
//   GET /api/hitch/admin/nicknames   every voter's FULL email + nickname
//   PUT /api/hitch/admin/nicknames   set or clear one nickname
//
// Both need the admin key (see auth.js). This is the only place full
// emails ever leave the server, which is why it is admin-only.
//
// PUT body: { "email": "someone@gmail.com", "nickname": "Sam" }
// An empty nickname removes it, so the leaderboard goes back to the
// masked email.

import { requireAdmin } from "../../../_shared/hitch/auth.js";
import { getVotes } from "../../../_shared/hitch/sheet.js";

const MAX_NICKNAME = 30;

// The voters' emails, in sheet order, without repeats.
// Python: list(dict.fromkeys(v["email"] for v in voters if v["email"]))
async function voterEmails() {
  const { voters } = await getVotes();
  return [...new Set(voters.map((v) => v.email).filter(Boolean))];
}

export async function onRequestGet(context) {
  const denied = requireAdmin(context);
  if (denied) return denied;
  const db = context.env.DB;
  if (!db) return Response.json({ error: "No database." }, { status: 500 });

  try {
    const emails = await voterEmails();
    const rows = await db.prepare("SELECT email, nickname FROM hitch_nicknames").all();
    const nicknames = new Map(rows.results.map((r) => [r.email, r.nickname]));

    return Response.json({
      voters: emails.map((email) => ({ email, nickname: nicknames.get(email) || "" })),
    });
  } catch (error) {
    console.error("GET /api/hitch/admin/nicknames failed:", error);
    return Response.json({ error: "Could not load nicknames." }, { status: 500 });
  }
}

export async function onRequestPut(context) {
  const denied = requireAdmin(context);
  if (denied) return denied;
  const db = context.env.DB;
  if (!db) return Response.json({ error: "No database." }, { status: 500 });

  let body;
  try {
    body = await context.request.json();
  } catch {
    return Response.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const nickname = String(body.nickname ?? "").trim();

  if (nickname.length > MAX_NICKNAME) {
    return Response.json({ error: `Nicknames can be at most ${MAX_NICKNAME} characters.` }, { status: 400 });
  }

  try {
    // Only voters on the sheet can have a nickname.
    if (!(await voterEmails()).includes(email)) {
      return Response.json({ error: "That email is not on the sheet." }, { status: 400 });
    }

    if (nickname === "") {
      await db.prepare("DELETE FROM hitch_nicknames WHERE email = ?").bind(email).run();
    } else {
      // "Upsert": insert, or if this email already has a row, update it.
      // excluded.nickname means "the value we just tried to insert".
      await db
        .prepare(
          `INSERT INTO hitch_nicknames (email, nickname) VALUES (?, ?)
           ON CONFLICT(email) DO UPDATE SET nickname = excluded.nickname`
        )
        .bind(email, nickname)
        .run();
    }
    return Response.json({ email, nickname });
  } catch (error) {
    console.error("PUT /api/hitch/admin/nicknames failed:", error);
    return Response.json({ error: "Could not save the nickname." }, { status: 500 });
  }
}
