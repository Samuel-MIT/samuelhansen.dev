// static/js/churchtag/signup.js
//
// The join form: builds it, handles submission, reports errors.

import { joinQueue } from "./api.js";
import { escapeHtml } from "./render.js";

// initSignup wires up the form.
//
// onJoined is a "callback" — a function passed as an argument, to be
// called later. Here it means "when someone successfully joins, hand
// the new data back to whoever set this up." That's how signup.js
// updates the queue display without importing render.js's queue
// logic or knowing anything about it.
//
// Python does this too: sorted(items, key=my_function).
export function initSignup(container, modes, onJoined) {
  // ---- Build the form ----
  //
  // The <option> tags come from the modes the SERVER sent, so the
  // dropdown can't drift out of sync with what the server accepts.
  const options = modes
    .map(
      (mode) =>
        `<option value="${escapeHtml(mode.value)}">${escapeHtml(
          mode.label
        )}</option>`
    )
    .join("");

  // A real <form> element, rather than a bare button, buys two
  // things for free: pressing Enter submits, and phone keyboards
  // show a "Go" key instead of a newline.
  //
  // The "for" on each label points at an input's id. That's not
  // decoration — it lets someone tap the label to focus the field,
  // and it's what screen readers use to announce the field.
  container.innerHTML = `
    <form id="signup-form" class="signup-form">
      <div class="signup-field">
        <label for="signup-name">Your name</label>
        <input
          type="text"
          id="signup-name"
          name="name"
          maxlength="40"
          autocomplete="off"
          placeholder="e.g. Jacob H."
          required>
      </div>

      <div class="signup-field">
        <label for="signup-mode">Game mode you want next</label>
        <select id="signup-mode" name="gameMode" required>
          ${options}
        </select>
      </div>

      <button type="submit" id="signup-button">Join the queue</button>

      <p id="signup-message" class="signup-message" hidden></p>
    </form>`;

  // ---- Grab references to the pieces we'll need ----
  const form = document.getElementById("signup-form");
  const nameInput = document.getElementById("signup-name");
  const modeSelect = document.getElementById("signup-mode");
  const button = document.getElementById("signup-button");
  const message = document.getElementById("signup-message");

  function showMessage(text, kind) {
    message.textContent = text;
    // Using textContent rather than innerHTML means the browser
    // treats this strictly as text — no escaping needed, because
    // nothing here can ever be interpreted as HTML.
    message.className = `signup-message signup-message-${kind}`;
    message.hidden = false;
  }

  // ---- Handle submission ----
  //
  // addEventListener("submit", ...) runs when the form is submitted,
  // whether by clicking the button or pressing Enter.
  form.addEventListener("submit", async (event) => {
    // A form's default behavior is to reload the page and send the
    // data the old-fashioned way. We want to handle it ourselves in
    // JavaScript, so we cancel that.
    //
    // Forget this line and the page reloads on every submit, which
    // looks like "nothing happened."
    event.preventDefault();

    const name = nameInput.value.trim();
    const gameMode = modeSelect.value;

    // Check locally first — no point in a round trip to be told the
    // name is empty. But note this is a CONVENIENCE, not security:
    // the server validates independently, because anyone can skip
    // this form entirely.
    if (name.length === 0) {
      showMessage("Please enter your name.", "error");
      nameInput.focus();
      return;
    }

    // ---- Disable the button while the request is in flight ----
    //
    // On a slow connection nothing visibly happens for a second or
    // two, and people tap again. Without this you'd get duplicate
    // requests. The server's duplicate check catches them anyway,
    // but the player would see a confusing "already in line" error
    // for their own second tap.
    button.disabled = true;
    button.textContent = "Joining...";
    message.hidden = true;

    try {
      const data = await joinQueue(name, gameMode);

      // Success. Clear the name so the next person can use the same
      // phone — likely if you're passing a tablet around — but leave
      // the mode selected, since a group of friends usually wants
      // the same thing.
      nameInput.value = "";
      showMessage(`You're in, ${name}. Watch the list below.`, "success");

      // Hand the fresh data back so the queue re-renders.
      onJoined(data);
    } catch (error) {
      // The message here came from the server — "Someone named Jacob
      // is already in line", "Please pick a game mode", and so on.
      showMessage(error.message, "error");
      console.error("Join failed:", error);
    } finally {
      // "finally" runs whether or not there was an error. Without it,
      // a failed request would leave the button stuck on "Joining..."
      // forever and the player couldn't retry.
      button.disabled = false;
      button.textContent = "Join the queue";
    }
  });
}
