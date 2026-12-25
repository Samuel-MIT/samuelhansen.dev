// static/js/hitch/controls/grid.js
//
// ONE JOB: draw the grid of wedding cards plus the empty "+" card.
//
// It does not talk to the server. main.js passes in the data and two
// functions to call when something is clicked (callbacks: like
// passing a function as an argument in Python).

import { el, button } from "./dom.js";

// "2027-06-12" -> "06/12/2027". Plain text shuffling, no Date object,
// so time zones can never shift it by a day.
// Python: y, m, d = text.split("-"); f"{m}/{d}/{y}"
export function formatDate(text) {
  const [year, month, day] = text.split("-");
  return `${month}/${day}/${year}`;
}

// marriages: the list from /api/hitch, already sorted by date
// onAdd():          the "+" card was clicked
// onDelete(wedding): delete was clicked twice on a card
export function renderGrid(container, marriages, { onAdd, onDelete }) {
  const grid = el("div", "hc-grid");

  for (const wedding of marriages) {
    grid.append(weddingCard(wedding, onDelete));
  }

  const addCard = button("", "hc-add", onAdd);
  addCard.setAttribute("aria-label", "Add a wedding");
  addCard.append(el("span", "hc-plus", "+"));
  grid.append(addCard);

  container.replaceChildren(grid);
}

// The photo fills the whole card; the names and date sit on top of
// it at the bottom, over a dark fade so the white text stays readable.
function weddingCard(wedding, onDelete) {
  const card = el("div", "hc-card");

  const photo = el("div", "hc-photo");
  if (wedding.has_photo) {
    const img = el("img");
    img.src = `/api/hitch/photo/${wedding.id}`;
    img.alt = `${wedding.friend_name} and ${wedding.spouse_name}`;
    photo.append(img);
  } else {
    photo.append(el("span", "hc-nophoto", "No photo"));
  }

  // Delete takes two clicks: the first turns the button red and asks
  // "Delete?", the second deletes. After 3 seconds it resets.
  const deleteButton = button("×", "hc-delete", () => {
    if (deleteButton.classList.contains("hc-armed")) {
      deleteButton.disabled = true;
      onDelete(wedding);
      return;
    }
    deleteButton.classList.add("hc-armed");
    deleteButton.textContent = "Delete?";
    setTimeout(() => {
      deleteButton.classList.remove("hc-armed");
      deleteButton.textContent = "×";
    }, 3000);
  });
  deleteButton.title = `Delete ${wedding.friend_name}'s wedding`;

  const caption = el("div", "hc-caption");
  caption.append(
    el("div", "hc-name", wedding.friend_name),
    el("div", "hc-spouse", `& ${wedding.spouse_name}`),
    el("div", "hc-date", formatDate(wedding.wedding_date))
  );

  card.append(photo, caption, deleteButton);
  return card;
}
