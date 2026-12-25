// static/js/hitch/card.js
//
// ONE JOB: build one wedding card. Used by BOTH pages:
//   /hitch          static/js/hitch/cards.js
//   /hitchcontrols  static/js/hitch/controls/grid.js (adds a delete button)
// so the two always look the same. Styles: static/css/hitch-cards.css
//
// Card layout (10 wide : 12 tall, rounded corners):
//   - the couple photo fills the whole card
//   - medal in the top-left corner for the first three weddings
//   - at the bottom, over a dark fade: friend's name in script,
//     "& spouse" and the date (MM/DD/YYYY) beneath it

import { el } from "./dom.js";
import { medalElement } from "./medal.js";

// "2027-06-12" -> "06/12/2027". Plain text shuffling, no Date object,
// so time zones can never shift it by a day.
// Python: y, m, d = text.split("-"); f"{m}/{d}/{y}"
export function formatDate(text) {
  const [year, month, day] = text.split("-");
  return `${month}/${day}/${year}`;
}

// wedding: one item of "marriages" from /api/hitch:
//   { id, friend_name, spouse_name, wedding_date, has_photo, medal }
export function weddingCard(wedding) {
  const card = el("div", "wc-card");

  const photo = el("div", "wc-photo");
  if (wedding.has_photo) {
    const img = el("img");
    img.src = `/api/hitch/photo/${wedding.id}`;
    img.alt = `${wedding.friend_name} and ${wedding.spouse_name}`;
    img.loading = "lazy"; // only download when scrolled into view
    photo.append(img);
  } else {
    photo.classList.add("wc-nophoto"); // soft coloured background instead
  }

  const caption = el("div", "wc-caption");
  caption.append(
    el("div", "wc-name", wedding.friend_name),
    el("div", "wc-spouse", `& ${wedding.spouse_name}`),
    el("div", "wc-date", formatDate(wedding.wedding_date))
  );

  card.append(photo, caption);

  const medal = medalElement(wedding.medal);
  if (medal) card.append(medal);

  return card;
}
