// functions/api/queue.js
//
// Served at:  https://samuelhansen.dev/api/queue
//
// Stage 2: reads the queue out of the database and returns it as JSON.
// Stage 3 adds onRequestPost to this same file so people can join.

export async function onRequestGet(context) {
  // ============================================================
  // THE BINDING
  // ============================================================
  //
  // context.env.DB is your database. Notice what's missing: no
  // filename, no hostname, no username, no password. Nothing in
  // this file says WHICH database.
  //
  // Compare to Python:
  //     conn = sqlite3.connect("queue.db")   # location in the code
  //
  // Here, the name "DB" is wired to an actual database in the
  // Cloudflare dashboard, outside your repo. Two consequences:
  //
  //   1. No credentials in your source code. Your repo is public.
  //   2. You can point "DB" at a test database while developing
  //      and the real one in production, without editing code.
  //
  // If you forget the dashboard step, context.env.DB is undefined
  // and the next line throws a confusing error. So we check first
  // and say something useful instead.
  if (!context.env.DB) {
    return Response.json(
      {
        error:
          "No database is bound to this project. In the Cloudflare " +
          "dashboard, add a D1 binding with the variable name DB, " +
          "then redeploy.",
      },
      { status: 500 }
    );
  }

  try {
    // ============================================================
    // THE QUERY
    // ============================================================
    //
    // Three chained calls:
    //
    //   .prepare(sql)  — hand SQLite the query
    //   .all()         — run it and collect every matching row
    //
    // .all() returns an object with several fields; we want
    // "results", which is an array of rows. Each row is a plain
    // JavaScript object whose keys are the column names:
    //
    //   { id: 3, name: "Ethan", game_mode: "free-for-all", joined_at: 1755... }
    //
    // Python equivalent: a list of dicts from a DictCursor.
    //
    // The curly braces on the left are "destructuring" — it pulls
    // the results field out into its own variable. Same idea as
    // Python's:  results = response["results"]
    const { results } = await context.env.DB.prepare(
      `SELECT id, name, game_mode, joined_at
         FROM queue
        WHERE status = 'waiting'
        ORDER BY joined_at ASC`
    ).all();

    // Two notes on that SQL:
    //
    // WHERE status = 'waiting' — people who've already played are
    //   still in the table, just filtered out. That's the soft
    //   delete paying off.
    //
    // ORDER BY joined_at ASC — ascending, so the oldest timestamp
    //   comes first. First to sign up, first in line. This single
    //   line IS the queue; there's no separate position column to
    //   keep in sync, which means there's nothing to get out of
    //   sync. Worth appreciating.

    return Response.json({
      queue: results,

      // The count is trivially results.length in the browser, but
      // sending it makes the response self-describing — useful
      // when you're eyeballing raw JSON in a browser tab.
      count: results.length,
    });
  } catch (error) {
    // Returning the actual database error message is convenient
    // while building. In a system holding anything sensitive you'd
    // log it server-side and return something generic instead,
    // since error text can reveal your schema to an attacker.
    // For a laser tag queue, convenience wins.
    return Response.json(
      { error: "Database query failed", detail: error.message },
      { status: 500 }
    );
  }
}
