// static/js/hitch/controls/main.js
//
// Entry point for /hitchcontrols (loaded by extend_head.html).
// It only wires the other files together:
//
//   key.js    the "type your admin key" box
//   api.js    every request to the server
//   grid.js   the wedding cards and the "+" card
//   popup.js  the add-a-wedding popup (uses cropper.js)
//
// Flow:
//   no saved key, or a saved key that stopped working -> key box
//   key OK -> load /api/hitch -> draw the grid
//   save or delete -> send it -> reload and redraw the grid

import {
  getSavedKey,
  forgetKey,
  isKeyRight,
  fetchHitchData,
  addMarriage,
  deleteMarriage,
  WrongKeyError,
} from "./api.js";
import { showKeyForm } from "./key.js";
import { renderGrid } from "./grid.js";
import { openPopup } from "./popup.js";

const keyBox = document.getElementById("hitch-key");
const gridBox = document.getElementById("hitch-grid");
const messageBox = document.getElementById("hitch-message");

function showMessage(text) {
  messageBox.textContent = text;
  messageBox.hidden = !text;
}

// Hide the grid and ask for the key again.
function lock(message = "") {
  forgetKey();
  gridBox.replaceChildren();
  showMessage(message);
  showKeyForm(keyBox, start);
}

// Anything that goes wrong outside the popup ends up here.
function handleError(error) {
  if (error instanceof WrongKeyError) {
    lock("The saved key no longer works. Type it again.");
  } else {
    showMessage(error.message);
    console.error(error);
  }
}

// Fetch the data and (re)draw the grid.
async function refresh() {
  const data = await fetchHitchData();

  // Friends who can still be picked in the popup.
  // Python: married = {m["friend_name"] for m in data["marriages"]}
  const married = new Set(data.marriages.map((m) => m.friend_name));
  const unmarried = data.names.filter((name) => !married.has(name));

  renderGrid(gridBox, data.marriages, {
    onAdd() {
      if (unmarried.length === 0) {
        showMessage("Everyone on the sheet is already married.");
        return;
      }
      openPopup({
        names: unmarried,
        async onSave(wedding) {
          try {
            await addMarriage(wedding);
          } catch (error) {
            if (error instanceof WrongKeyError) lock("The key was not accepted. Type it again.");
            throw error; // the popup shows the message
          }
          showMessage("");
          await refresh();
        },
      });
    },

    async onDelete(wedding) {
      try {
        await deleteMarriage(wedding.id);
        showMessage("");
        await refresh();
      } catch (error) {
        handleError(error);
      }
    },
  });
}

async function start() {
  showMessage("");
  try {
    await refresh();
  } catch (error) {
    handleError(error);
  }
}

// ---- Page load ----
// If a key is saved, make sure it still works before showing anything.
async function init() {
  const saved = getSavedKey();
  try {
    if (saved && (await isKeyRight(saved))) {
      start();
    } else {
      lock(saved ? "The saved key no longer works. Type it again." : "");
    }
  } catch (error) {
    handleError(error);
  }
}

init();
