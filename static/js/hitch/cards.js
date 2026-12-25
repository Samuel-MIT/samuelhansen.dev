// static/js/hitch/cards.js
//
// ONE JOB: draw the wedding cards at the top of /hitch.
//
// marriages arrive from the server already sorted by wedding date,
// with "medal" already set, so this just builds one card each, under
// the section title "leaderboard". With no weddings yet, the whole
// section (title included) stays hidden.

import { el } from "./dom.js";
import { weddingCard } from "./card.js";

export function renderCards(container, marriages) {
  if (marriages.length === 0) {
    container.hidden = true;
    return;
  }

  const grid = el("div", "wc-grid");
  for (const wedding of marriages) {
    grid.append(weddingCard(wedding));
  }

  container.replaceChildren(el("h3", "hitch-section-title", "leaderboard"), grid);
  container.hidden = false;
}
