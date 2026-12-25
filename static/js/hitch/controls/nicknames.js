// static/js/hitch/controls/nicknames.js
//
// ONE JOB: the nickname editor under the wedding cards on /hitchcontrols.
//
// One row per voter: their full email, a text box, and a Save button.
// A nickname replaces the masked email on the public leaderboard;
// saving an empty box removes it again.
//
// It does not talk to the server itself. main.js passes in onSave,
// an async function that sends one nickname (see api.js).

import { el } from "../dom.js";

// voters: [ { email, nickname }, ... ]
export function renderNicknames(container, voters, onSave) {
  const rows = voters.map((voter) => nicknameRow(voter, onSave));

  container.replaceChildren(
    el("h3", "hc-section-title", "Leaderboard nicknames"),
    el(
      "p",
      "hc-hint",
      "Shown on the public leaderboard instead of the masked email. Leave a box empty to show the masked email."
    ),
    ...rows
  );
}

function nicknameRow(voter, onSave) {
  // A <form> per row, so pressing Enter in the box saves that row.
  const form = el("form", "hc-nick-row");
  const email = el("span", "hc-nick-email", voter.email);
  const input = el("input");
  input.value = voter.nickname;
  input.maxLength = 30;
  input.placeholder = "No nickname";
  const save = el("button", "hc-button", "Save");
  const status = el("span", "hc-nick-status");

  form.append(email, input, save, status);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    save.disabled = true;
    status.textContent = "";
    status.classList.remove("hc-nick-error");
    try {
      await onSave(voter.email, input.value.trim());
      status.textContent = "Saved ✓";
    } catch (error) {
      status.textContent = error.message;
      status.classList.add("hc-nick-error");
    } finally {
      save.disabled = false;
    }
  });

  return form;
}
