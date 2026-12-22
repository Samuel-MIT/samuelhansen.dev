// functions/_shared/hitch/rerank.js
//
// ONE JOB: turn everyone's votes into one ranked list of names.
//
// STAGE 2 (now): a plain average, the same math the old browser
// script did:
//   for each friend, average the placements every voter gave them,
//   then sort lowest average first (= predicted to marry soonest).
//
// STAGE 5 (later): before averaging, each voter's list will have
// married friends removed and the rest re-numbered. That change will
// live in this file only; nothing else needs to know.
//
// Input is the object getVotes() returns (see sheet.js):
//   { names: ["Aaron", ...],
//     voters: [ { email, placements: { "Aaron": 12, ... } }, ... ] }
//
// Output is a list, best first:
//   [ { name: "Eli", average: 3.4, voteCount: 9 }, ... ]

export function averageRanking(votes) {
  const ranking = [];

  for (const name of votes.names) {
    // Every number this friend was given. A voter who left this
    // friend blank has no entry, so placements[name] is undefined
    // and gets filtered out.
    // Python: [v["placements"][name] for v in voters if name in v["placements"]]
    const placements = votes.voters
      .map((voter) => voter.placements[name])
      .filter((placement) => placement !== undefined);

    if (placements.length === 0) continue; // nobody ranked this friend

    // .reduce(...) adds the list up. Python: sum(placements)
    const total = placements.reduce((sum, placement) => sum + placement, 0);

    ranking.push({
      name,
      average: total / placements.length,
      voteCount: placements.length,
    });
  }

  // Lowest average first. Python: ranking.sort(key=lambda r: r["average"])
  // JavaScript's sort wants a function that returns a negative number
  // when a should come before b.
  ranking.sort((a, b) => a.average - b.average);

  return ranking;
}
