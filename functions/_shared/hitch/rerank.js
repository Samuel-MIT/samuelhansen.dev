// functions/_shared/hitch/rerank.js
//
// ONE JOB: turn everyone's votes into one ranked list of the friends
// who are NOT married yet.
//
// The rule (Stage 5), for EACH voter separately:
//   1. Remove married friends from that voter's list.
//   2. Re-number whoever is left:
//        new place = 1 + (how many remaining friends this voter put
//                         strictly earlier)
// Then average each friend's new places across all voters and sort,
// lowest average first (= predicted to marry soonest).
//
// Example: a voter had 1. Spencer  2. Eli  3. Ben.
// Eli marries, so for this voter: 1. Spencer  2. Ben.
// Without this, Ben would keep his old "3" even though only one
// unmarried person is ahead of him.
//
// "Strictly earlier" matters for ties: if a voter put two people at
// "Never marry" (both 14), neither is earlier than the other, so they
// get the same new place.
//
// Input:
//   votes        what getVotes() returns (see sheet.js):
//                { names: [...], voters: [ { email, placements: { "Aaron": 12, ... } } ] }
//   marriedNames a Set of friend names that are married (from D1)
//
// Output, best first:
//   [ { name: "Gabe", average: 1.9, voteCount: 9 }, ... ]
// Married friends are not in it.

export function rankUnmarried(votes, marriedNames = new Set()) {
  // Python: remaining = [n for n in names if n not in married_names]
  const remaining = votes.names.filter((name) => !marriedNames.has(name));

  // newPlaces["Gabe"] collects Gabe's re-numbered place from each voter.
  // Python: new_places = {name: [] for name in remaining}
  const newPlaces = Object.fromEntries(remaining.map((name) => [name, []]));

  for (const voter of votes.voters) {
    const placements = voter.placements;

    // The unmarried friends this voter actually ranked (a blank answer
    // has no entry in placements).
    const ranked = remaining.filter((name) => placements[name] !== undefined);

    for (const name of ranked) {
      // How many of the others did this voter put strictly earlier?
      // Python: sum(1 for other in ranked if placements[other] < placements[name])
      const earlier = ranked.filter((other) => placements[other] < placements[name]).length;
      newPlaces[name].push(1 + earlier);
    }
  }

  const ranking = [];
  for (const name of remaining) {
    const places = newPlaces[name];
    if (places.length === 0) continue; // nobody ranked this friend

    // .reduce(...) adds the list up. Python: sum(places)
    const total = places.reduce((sum, place) => sum + place, 0);
    ranking.push({ name, average: total / places.length, voteCount: places.length });
  }

  // Lowest average first; equal averages in alphabetical order so the
  // list doesn't shuffle between page loads.
  // Python: ranking.sort(key=lambda r: (r["average"], r["name"]))
  ranking.sort((a, b) => a.average - b.average || a.name.localeCompare(b.name));

  return ranking;
}
