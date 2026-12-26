// static/js/hitch/leaderboard.js
//
// ONE JOB: draw the "prediction leaderboard" at the bottom of /hitch.
// (The wedding cards at the top are titled "leaderboard"; this one
// ranks the voters by how good their predictions were.)
//
// The server has already done the scoring and the ranking (see
// functions/_shared/hitch/scoring.js), and chosen each name (nickname
// or masked email). This only draws it. Hidden until someone marries.

import { el } from "./dom.js";

// The short explanation of the points, shown above the list.
const EXPLAINER =
  "when someone gets married, people receive points based on how close their prediction was. " +
  "you get 10 points minus how far off you were. " +
  "for instance if you guessed spencer would get married 3rd, you were off by two spots and would get 10 - 2 = 8 points. " +
  "you will only score points for weddings that happened after you've submitted/updated your google forms.";

// leaderboard: [ { rank, name, points }, ... ] best first
export function renderLeaderboard(container, leaderboard) {
  if (!leaderboard || leaderboard.length === 0) {
    container.hidden = true;
    return;
  }

  // Built with el() (text, never HTML) because nicknames are typed by a
  // person on /hitchcontrols.
  const list = el("ul", "rankings-list");
  for (const entry of leaderboard) {
    const row = el("li", "ranking-item");
    const points = `${entry.points} ${Math.abs(entry.points) === 1 ? "pt" : "pts"}`;
    row.append(
      el("span", "lb-rank", String(entry.rank)),
      el("span", "ranking-name", entry.name),
      el("span", "ranking-score", points)
    );
    list.append(row);
  }

  container.replaceChildren(
    el("h3", "hitch-section-title", "prediction leaderboard"),
    el("p", "rankings-explainer", EXPLAINER),
    list
  );
  container.hidden = false;
}
