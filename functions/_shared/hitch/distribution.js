// functions/_shared/hitch/distribution.js
//
// ONE JOB: count how many voters put each friend in each place, for
// the bar chart on /hitch.
//
// Uses the ORIGINAL votes: everyone is counted, married friends too,
// and nothing is re-numbered. (Re-numbering is only for the ranking
// list; see rerank.js.)
//
// Input: what getVotes() returns (see sheet.js).
// Output:
//   {
//     places: ["1st", "2nd", ..., "12th", "Last", "Never marry"],
//     people: [
//       { name: "Aaron", counts: [0, 0, 1, ...] },  // counts[0] = how many said 1st
//       ...
//     ]
//   }
// People stay in sheet order, like the Google Forms summary chart.

// 1 -> "1st", 2 -> "2nd", 11 -> "11th" ... (the browser's ranking.js
// has the same helper; this one is for the server.)
function ordinal(n) {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  return n + ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
}

export function placementCounts(votes) {
  // sheet.js numbers the answers 1..N, where N = number of friends:
  //   "1st".."12th" -> 1..12, "Last" -> 13 (N), "Never marry" -> 14 (N + 1)
  const n = votes.names.length;
  const placeTotal = n + 1;

  const places = [];
  for (let p = 1; p <= placeTotal; p++) {
    if (p === n) places.push("Last");
    else if (p === n + 1) places.push("Never marry");
    else places.push(ordinal(p));
  }

  const people = votes.names.map((name) => {
    // One counter per place, all starting at 0. Python: [0] * place_total
    const counts = new Array(placeTotal).fill(0);
    for (const voter of votes.voters) {
      const place = voter.placements[name];
      if (place >= 1 && place <= placeTotal) counts[place - 1] += 1;
    }
    return { name, counts };
  });

  return { places, people };
}
