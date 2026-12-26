// functions/_shared/hitch/scoring.js
//
// ONE JOB: work out each voter's points for the leaderboard.
//
// Uses the ORIGINAL votes (nothing re-numbered). For every friend who
// has married, each voter earns:
//
//     points = 10 - |their guess - actual wedding order|
//
// Example: a voter guessed 1. Spencer  2. Eli  3. Ben.
// Ben marries first (actual 1), then Spencer (actual 2):
//     Ben:     10 - |3 - 1| = 8
//     Spencer: 10 - |1 - 2| = 9      total 17
//
// A guess more than 10 places off goes negative (e.g. "Never marry",
// which counts as 14, for someone who marries 1st: 10 - 13 = -3).
// A voter who left a married friend blank gets 0 for that friend.
//
// Only weddings AFTER the voter's response count: the wedding date
// must be later than the day they submitted (or last edited) the form.
// A wedding on that same day doesn't count. The "actual order" is
// still the overall order (if you joined after the 1st wedding, the
// 2nd wedding still counts as 2nd).

// votes:     what getVotes() returns (see sheet.js)
// marriages: the hitch_marriages rows, ALREADY SORTED by wedding date,
//            so position 0 married 1st, position 1 married 2nd, ...
// Returns one entry per voter (same order as the sheet):
//   [ { email: "...", points: 17 }, ... ]
// Voters whose weddings all came too early still appear, with 0 points.
export function scoreVoters(votes, marriages) {
  return votes.voters.map((voter) => {
    let points = 0;
    marriages.forEach((marriage, index) => {
      const actual = index + 1;

      // Both are "YYYY-MM-DD" text, which sorts like the dates it holds,
      // so <= means "on or before". If the timestamp couldn't be read
      // (submittedOn is null), the wedding counts, as it did before.
      if (voter.submittedOn && marriage.wedding_date <= voter.submittedOn) return;

      const guess = voter.placements[marriage.friend_name];
      if (guess === undefined) return; // left blank: no points either way
      // Math.abs is Python's abs()
      points += 10 - Math.abs(guess - actual);
    });
    return { email: voter.email, points };
  });
}

// Sorts a leaderboard, most points first, and numbers it. Equal points
// share a rank and the next rank is skipped ("1, 1, 3"), like sports
// standings. Equal points are listed alphabetically.
//
// entries: [ { name, points }, ... ]
// Returns: [ { rank, name, points }, ... ]
export function rankLeaderboard(entries) {
  // [...entries] copies the list first, so the caller's list isn't
  // reordered. Python: sorted(entries, key=lambda e: (-e["points"], e["name"]))
  const sorted = [...entries].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

  const ranked = [];
  sorted.forEach((entry, i) => {
    // Same points as the row above? Share its rank. Otherwise the rank
    // is just the position (so after two people tied for 1st comes 3rd).
    const sameAsAbove = i > 0 && entry.points === sorted[i - 1].points;
    ranked.push({ ...entry, rank: sameAsAbove ? ranked[i - 1].rank : i + 1 });
  });
  return ranked;
}
