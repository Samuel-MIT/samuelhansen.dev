// static/js/churchtag/main.js
//
// Entry point for the player page. Loads the queue, sets up the
// signup form, starts polling, and runs a 1-second timer for the
// header stats (wait time + match countdown).
//
// CHANGED IN STAGE 5c: added renderStats calls and a 1-second
// timer interval so the match countdown updates live.

import { fetchQueueData } from "./api.js";
import { renderQueue, renderError, renderStats } from "./render.js";
import { initSignup } from "./signup.js";
import { startPolling } from "./polling.js";

// Store the latest data so the timer can read it every second
// without re-fetching.
let latestData = null;

async function start() {
  const signupBox = document.getElementById("churchtag-signup");
  const queueBox = document.getElementById("churchtag-queue");

  if (!signupBox || !queueBox) {
    console.error(
      "main.js: expected #churchtag-signup and #churchtag-queue on the page."
    );
    return;
  }

  try {
    const data = await fetchQueueData();
    latestData = data;

    renderQueue(data, queueBox);
    renderStats(data);

    initSignup(signupBox, data.modes, (updatedData) => {
      latestData = updatedData;
      renderQueue(updatedData, queueBox);
      renderStats(updatedData);
    });

    // Poll every 5 seconds for queue changes.
    startPolling((freshData) => {
      latestData = freshData;
      renderQueue(freshData, queueBox);
      renderStats(freshData);
    });

    // Update the header stats every second so the match countdown
    // ticks smoothly. The polling only runs every 5 seconds, which
    // would make the timer look frozen between updates.
    setInterval(() => {
      if (latestData) {
        renderStats(latestData);
      }
    }, 1000);
  } catch (error) {
    renderError(error.message, queueBox);
    console.error("Startup failed:", error);
  }
}

start();
