// static/js/hitch/controls/grid.js
//
// ONE JOB: draw the grid of wedding cards plus the empty "+" card.
//
// The cards themselves come from ../card.js, the same code the public
// page uses, so both pages always match. This file only adds the
// admin parts: a delete button on each card, and the "+" card.
//
// It does not talk to the server. main.js passes in the data and two
// functions to call when something is clicked (callbacks: like
// passing a function as an argument in Python).

import { el, button } from "../dom.js";
import { weddingCard } from "../card.js";

// marriages: the list from /api/hitch, already sorted by date
// onAdd():          the "+" card was clicked
// onDelete(wedding): delete was clicked twice on a card
export function renderGrid(container, marriages, { onAdd, onDelete }) {
  const grid = el("div", "wc-grid");

  for (const wedding of marriages) {
    const card = weddingCard(wedding);
    card.append(deleteButton(wedding, onDelete));
    grid.append(card);
  }

  const addCard = button("", "hc-add", onAdd);
  addCard.setAttribute("aria-label", "Add a wedding");
  addCard.append(el("span", "hc-plus", "+"));
  grid.append(addCard);

  container.replaceChildren(grid);
}

// Delete takes two clicks: the first turns the button red and asks
// "Delete?", the second deletes. After 3 seconds it resets.
function deleteButton(wedding, onDelete) {
  const b = button("×", "hc-delete", () => {
    if (b.classList.contains("hc-armed")) {
      b.disabled = true;
      onDelete(wedding);
      return;
    }
    b.classList.add("hc-armed");
    b.textContent = "Delete?";
    setTimeout(() => {
      b.classList.remove("hc-armed");
      b.textContent = "×";
    }, 3000);
  });
  b.title = `Delete ${wedding.friend_name}'s wedding`;
  return b;
}
