// static/js/hitch/cards.js
//
// ONE JOB: draw the wedding cards at the top of /hitch.
//
// marriages arrive from the server already sorted by wedding date,
// with "medal" already set, so this just builds one card each.
// With no weddings yet, the section stays hidden.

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

  container.replaceChildren(grid);
  container.hidden = false;
}
