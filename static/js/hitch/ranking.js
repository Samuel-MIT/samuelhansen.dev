// static/js/hitch/ranking.js
//
// ONE JOB: draw the ranked list into the page.
//
// It does no math beyond rounding for display. It gets the finished
// list from the server and turns it into HTML. Since Stage 5 the list
// only holds friends who are not married yet, and
// static/css/hitch.css draws it small.

// The sentence above the list that says what the numbers mean.
const EXPLAINER =
  "This list is the average of everyone's predictions of the order that the guys will get married. " +
  "The number on the right is each person's average predicted place.";

// 1 -> "1st", 2 -> "2nd", 3 -> "3rd", 4 -> "4th", 11 -> "11th",
// 12 -> "12th", 13 -> "13th", 21 -> "21st", 22 -> "22nd" ...
// 11, 12 and 13 are the odd ones out: they end in 1, 2, 3 but take "th".
// (% is the remainder, same as Python: 22 % 10 == 2)
export function ordinal(n) {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

// container:  the <div id="hitch-rankings"> from content/hitch.md
// ranking:    [ { name, average, voteCount }, ... ] best first
// voterCount: how many people filled in the form
export function renderRanking(container, ranking, voterCount) {
  if (ranking.length === 0) {
    // Either nobody has voted, or every friend is married.
    container.innerHTML =
      voterCount === 0 ? "<p>No votes yet.</p>" : "<p>Everyone on the list is married!</p>";
    return;
  }

  let html = `<p class="rankings-explainer">${EXPLAINER}</p>`;
  html += '<ul class="rankings-list">';

  // No 1. 2. 3. column on the left: the rounded place on the right is
  // the number that matters, and two numbers per row looked contradictory
  // ("1. Eli ... 2nd"). The list is still in order, best first.
  for (const person of ranking) {
    // Math.round: 1.5 -> 2, 10.6 -> 11, 2.4 -> 2 (halves round up).
    // Hovering the place shows the exact average, e.g. "Average: 2.43".
    const place = ordinal(Math.round(person.average));
    html += `
      <li class="ranking-item">
        <span class="ranking-name">${person.name}</span>
        <span class="ranking-score" title="Average: ${person.average.toFixed(2)}">${place}</span>
      </li>`;
  }

  html += "</ul>";
  html += `<p style="opacity: 0.6; font-size: 0.85em;">Based on ${voterCount} votes</p>`;

  container.innerHTML = html;
}
