// functions/api/queue.js
//
// Served at:  https://samuelhansen.dev/api/queue
//
//   GET   — read the current queue
//   POST  — add someone to it
//
// Two handlers, one file. Cloudflare picks based on the HTTP method.
// Flask equivalent:
//     @app.route("/api/queue", methods=["GET", "POST"])
//     with an  if request.method == "POST"  inside.

import { GAME_MODES, isValidMode } from "../_shared/modes.js";

// ============================================================
// LIMITS
// ============================================================
//
// Named constants rather than numbers buried in the code below.
// When you want to allow longer names, there's exactly one place
// to look.
const MAX_NAME_LENGTH = 40;

// How many players make up one round. The vote tally only counts
// preferences from this many people at the front of the line.
//
// Python equivalent: ROUND_SIZE = 10  at the top of the file,
// then using ROUND_SIZE everywhere instead of the bare number 10.
// If you decide rounds should be 8 or 12, change it here and
// every query updates automatically.
const ROUND_SIZE = 10;

// ============================================================
// SHARED HELPERS
// ============================================================

// Both handlers need the queue, and both should return the same
// shape, so the browser can treat every response identically.
//
// CHANGED IN STAGE 4: now also runs a vote tally query and
// includes the results in the response. The tally counts mode
// preferences among only the first ROUND_SIZE people in line —
// not everyone waiting. That's the group whose votes decide
// what game gets played next.
async function getQueueState(db) {
  // ---- The queue itself (unchanged from Stage 3) ----
  const { results } = await db
    .prepare(
      `SELECT id, name, game_mode, joined_at
         FROM queue
        WHERE status = 'waiting'
        ORDER BY joined_at ASC`
    )
    .all();

  // ---- The vote tally (new in Stage 4) ----
  //
  // This query has two layers — a subquery inside an outer query.
  // Reading from the inside out:
  //
  //   Inner (the subquery in parentheses):
  //     "Give me the game_mode for the first ROUND_SIZE waiting
  //      players, sorted by who joined earliest."
  //     This is the group that's up next.
  //
  //   Outer:
  //     "Now count how many of those picked each mode, and sort
  //      so the most popular mode is first."
  //
  // Python equivalent of the logic:
  //
  //     up_next = sorted_queue[:ROUND_SIZE]
  //     counts = Counter(p["game_mode"] for p in up_next)
  //     tally = sorted(counts.items(), key=lambda x: -x[1])
  //
  // The ? placeholder gets the ROUND_SIZE value safely, same way
  // the name gets bound in the POST handler — SQLite receives the
  // number separately from the SQL text.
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

  return {
    queue: results,
    modes: GAME_MODES,
    count: results.length,
    // New fields for Stage 4:
    tally: tally,           // array of { game_mode, votes } objects
    roundSize: ROUND_SIZE,  // so the browser can say "of the next 10"
  };
}

function noDatabaseResponse() {
  return Response.json(
    {
      error:
        "No database is bound to this project. Add a D1 binding named " +
        "DB in the Cloudflare dashboard, then redeploy.",
    },
    { status: 500 }
  );
}

// ============================================================
// GET — read the queue
// ============================================================

export async function onRequestGet(context) {
  if (!context.env.DB) {
    return noDatabaseResponse();
  }

  try {
    const state = await getQueueState(context.env.DB);
    return Response.json(state);
  } catch (error) {
    return Response.json(
      { error: "Could not read the queue", detail: error.message },
      { status: 500 }
    );
  }
}

// ============================================================
// POST — join the queue
// ============================================================
//
// This is the first code you've written that CHANGES data. Reading
// is forgiving; writing is where you have to be careful, because
// every request arrives from a stranger's phone and nothing stops
// them sending whatever they like.
//
// The rule: never trust anything in the request. Anyone can open
// developer tools and POST hand-written JSON straight to this URL.
// The form's dropdown restricts what a normal player can pick, but
// it is decoration — the only thing actually enforcing your rules
// is the code below.

export async function onRequestPost(context) {
  if (!context.env.DB) {
    return noDatabaseResponse();
  }

  // ---- Step 1: parse the body ----
  //
  // .json() throws if the body isn't valid JSON. That happens with
  // a malformed request, so we catch it and say something clearer
  // than a raw parse error.
  let body;
  try {
    body = await context.request.json();
  } catch {
    return Response.json(
      { error: "That request wasn't formatted correctly." },
      { status: 400 }
    );
  }

  // ---- Step 2: validate the name ----
  //
  // Status 400 means "Bad Request" — the client sent something
  // wrong. Distinct from 500, which means the server broke. Worth
  // getting right: 400 tells the player to fix their input, 500
  // tells them to find you.

  // The ?? is "nullish coalescing": use the left side unless it's
  // null or undefined, in which case use "". Without it, a missing
  // name field would crash on .trim().
  const name = String(body.name ?? "").trim();

  if (name.length === 0) {
    return Response.json(
      { error: "Please enter a name." },
      { status: 400 }
    );
  }

  if (name.length > MAX_NAME_LENGTH) {
    return Response.json(
      { error: `Names need to be under ${MAX_NAME_LENGTH} characters.` },
      { status: 400 }
    );
  }

  // ---- Step 3: validate the game mode ----
  //
  // Checked against the shared list rather than trusting whatever
  // arrived. A hand-crafted request could claim any mode it wants;
  // this is what stops "banana" ending up in your vote tally.
  const gameMode = String(body.gameMode ?? "").trim();

  if (!isValidMode(gameMode)) {
    return Response.json(
      { error: "Please pick a game mode." },
      { status: 400 }
    );
  }

  try {
    // ---- Step 4: check for a duplicate ----
    //
    // Mostly this catches double-taps — a slow connection, nothing
    // seems to happen, the player presses Join again.
    //
    // COLLATE NOCASE makes the comparison case-insensitive, so
    // "jacob" and "Jacob" count as the same person.
    //
    // The ? is a "bound parameter": SQLite receives the query and
    // the value separately, so the value can never be interpreted
    // as SQL. This is what prevents SQL injection — someone naming
    // themselves  '; DROP TABLE queue; --  just gets a player with
    // a strange name. NEVER build SQL by gluing strings together.
    const existing = await context.env.DB.prepare(
      `SELECT id FROM queue
        WHERE status = 'waiting'
          AND name = ? COLLATE NOCASE`
    )
      .bind(name)
      .first();

    // .first() returns the first matching row, or null if none.

    if (existing) {
      // 409 Conflict — the request was well-formed but clashes with
      // what's already there.
      //
      // This does block two genuinely different people with the same
      // first name, which is why the message suggests the fix rather
      // than just refusing. At a church event, a second Jacob is
      // likelier than a double-tap, so the wording has to work for
      // both readings.
      return Response.json(
        {
          error: `Someone named ${name} is already in line.`,
        },
        { status: 409 }
      );
    }

    // ---- Step 5: stamp the time ON THE SERVER ----
    //
    // The single most important line in this file.
    //
    // The browser never sends a timestamp. If it did, phone clocks
    // would disagree by minutes, and anyone who can open devtools
    // could backdate themselves to the front of the line.
    //
    // This clock is the only one all 100 phones share, and it's the
    // one nobody can edit.
    const joinedAt = Date.now();

    // ---- Step 6: insert ----
    //
    // .run() executes a statement that changes data, as opposed to
    // .all() / .first() which read it.
    //
    // status isn't listed — the column's DEFAULT fills in 'waiting'.
    await context.env.DB.prepare(
      `INSERT INTO queue (name, game_mode, joined_at)
       VALUES (?, ?, ?)`
    )
      .bind(name, gameMode, joinedAt)
      .run();

    // ---- Step 7: return the updated queue ----
    //
    // Same shape as GET, so the browser re-renders with one code
    // path and one round trip instead of posting and then asking
    // again.
    //
    // 201 Created is the conventional status for "your POST made
    // a new thing."
    const state = await getQueueState(context.env.DB);
    return Response.json(state, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: "Could not join the queue", detail: error.message },
      { status: 500 }
    );
  }
}

// ============================================================
// WHAT THIS DELIBERATELY DOESN'T DO
// ============================================================
//
// No rate limiting. Someone could script thousands of signups and
// flood the table. At a church event with people you know, that's
// not worth defending against — and the fix (DELETE FROM queue)
// takes five seconds. Worth knowing the hole is there rather than
// imagining it isn't.
