// functions/api/hitch.js
//
// Served at:  GET /api/hitch
//
// The single endpoint the Hitch page reads. Over the coming stages
// it will return the wedding cards, the ranking, the chart counts
// and the leaderboard, all in one JSON response.
//
// STAGE 1 proved the plumbing works:
//   1. the server can download and parse the Google Sheet
//   2. the server can read the new hitch_marriages table
//
// STAGE 2 adds "ranking": the averaged list the page used to
// work out for itself in the browser.
//
// STAGE 4 adds "medal" to each wedding: gold, silver, bronze for the
// first three by date, null after that.
//
// STAGE 5: "ranking" leaves married friends out, after re-numbering
// each voter's list without them (see rerank.js).
//
// STAGE 6 adds "distribution": how many voters put each friend in each
// place, from the original votes, for the bar chart.
//
// STAGE 7 adds "leaderboard": each voter's points (scoring.js) under
// their nickname or masked email (mask.js). Empty until someone marries.
// Still no emails and no individual guesses in the response.
//
// Notice what is NOT in the response: email addresses. The sheet
// data stays on the server; the browser only gets what we choose
// to send.

import { getVotes } from "../_shared/hitch/sheet.js";
import { rankUnmarried } from "../_shared/hitch/rerank.js";
import { placementCounts } from "../_shared/hitch/distribution.js";
import { scoreVoters, rankLeaderboard } from "../_shared/hitch/scoring.js";
import { displayName } from "../_shared/hitch/mask.js";

// Weddings arrive sorted by date (ORDER BY below), so position 0 is
// the first wedding. Ties on the same date go to whoever was entered
// first (id ASC).
const MEDALS = ["gold", "silver", "bronze"];

export async function onRequestGet(context) {
  if (!context.env.DB) {
    return Response.json({ error: "No database." }, { status: 500 });
  }

  try {
    const votes = await getVotes();

    // .all() runs the query and returns { results: [row, row, ...] }.
    // The photo itself is left out (it is big); has_photo is 1 or 0 so
    // the page knows whether to ask /api/hitch/photo/<id> for it.
    const marriages = await context.env.DB.prepare(
      `SELECT id, friend_name, spouse_name, wedding_date,
              (photo_base64 IS NOT NULL) AS has_photo
         FROM hitch_marriages
        ORDER BY wedding_date ASC, id ASC`
    ).all();

    // Python: married = {m["friend_name"] for m in marriages}
    const married = new Set(marriages.results.map((m) => m.friend_name));

    // Nicknames as a Map (dict) of email -> nickname.
    const nicknameRows = await context.env.DB.prepare(
      "SELECT email, nickname FROM hitch_nicknames"
    ).all();
    const nicknames = new Map(nicknameRows.results.map((r) => [r.email, r.nickname]));

    // marriages.results is sorted by date, which scoreVoters relies on.
    const leaderboard =
      marriages.results.length === 0
        ? []
        : rankLeaderboard(
            scoreVoters(votes, marriages.results).map((score) => ({
              name: displayName(score.email, nicknames),
              points: score.points,
            }))
          );

    return Response.json({
      names: votes.names,
      voterCount: votes.voters.length,
      // { ...m, medal } copies m and adds one field.
      // Python: {**m, "medal": MEDALS[i] if i < 3 else None}
      marriages: marriages.results.map((m, i) => ({ ...m, medal: MEDALS[i] ?? null })),
      ranking: rankUnmarried(votes, married),
      distribution: placementCounts(votes),
      leaderboard,
    });
  } catch (error) {
    // Shows up in the terminal running wrangler, and in the
    // Cloudflare dashboard logs in production.
    console.error("GET /api/hitch failed:", error);
    return Response.json({ error: "Could not load Hitch data." }, { status: 500 });
  }
}
