// static/js/hitch/controls/key.js
//
// ONE JOB: the "type your admin key" box.
//
// Shown when the browser has no saved key, or the saved one stopped
// working. When a correct key is typed it is saved (see api.js) and
// onAccepted() is called so main.js can load the cards.

import { el } from "../dom.js";
import { isKeyRight, saveKey } from "./api.js";

export function showKeyForm(container, onAccepted) {
  const form = el("form", "hc-key-form");
  const input = el("input");
  input.type = "password";
  input.placeholder = "Admin key";
  input.autocomplete = "off";
  input.required = true;
  const submit = el("button", "hc-button hc-button-main", "Unlock");
  const status = el("p", "hc-popup-error");

  form.append(input, submit);
  container.replaceChildren(form, status);
  input.focus();

  // "submit" fires on Enter or on clicking Unlock.
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); // stop the browser reloading the page
    submit.disabled = true;
    status.textContent = "";

    try {
      const key = input.value.trim();
      if (await isKeyRight(key)) {
        saveKey(key);
        container.replaceChildren(); // remove the box
        onAccepted();
      } else {
        status.textContent = "That key is wrong.";
      }
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });
}
