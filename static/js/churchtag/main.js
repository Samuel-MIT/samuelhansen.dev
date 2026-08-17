// static/js/churchtag/main.js
//
// The entry point — the only file the page loads directly. It pulls
// in the others and connects them.
//
// CHANGED IN STAGE 4: imports startPolling and wires it up so the
// queue refreshes every 5 seconds automatically.

import { fetchQueueData } from "./api.js";
import { renderQueue, renderError } from "./render.js";
import { initSignup } from "./signup.js";
import { startPolling } from "./polling.js";

async function start() {
  const signupBox = document.getElementById("churchtag-signup");
  const queueBox = document.getElementById("churchtag-queue");

  if (!signupBox || !queueBox) {
    console.error(
      "main.js: expected #churchtag-signup and #churchtag-queue on the page."
    );
    document.body.insertAdjacentHTML(
      "beforeend",
      `<p class="queue-error">
         Page setup problem: a container is missing from churchtag.md.
       </p>`
    );
    return;
  }

  try {
    // One request gets everything: the queue, the list of game
    // modes for the dropdown, AND now the vote tally.
    const data = await fetchQueueData();

    renderQueue(data, queueBox);

    // The third argument is the callback. When someone successfully
    // joins, signup.js hands the fresh data here and the queue
    // redraws immediately.
    //
    // Notice signup.js has no idea how the queue is displayed, and
    // render.js has no idea a form exists. Each file does one thing;
    // main.js is the only place that knows they're related. That's
    // what lets these files stay short.
    initSignup(signupBox, data.modes, (updatedData) => {
      renderQueue(updatedData, queueBox);
    });

    // ---- NEW IN STAGE 4: start polling ----
    //
    // After the initial load, start fetching fresh data every 5
    // seconds. The callback re-renders the QUEUE ONLY — it never
    // touches signupBox, so it can't wipe out a name someone is
    // mid-way through typing.
    //
    // This is the same renderQueue call the signup callback uses.
    // One rendering path for every source of new data — polling,
    // form submission, whatever comes next.
    startPolling((freshData) => {
      renderQueue(freshData, queueBox);
    });
  } catch (error) {
    renderError(error.message, queueBox);
    console.error("Startup failed:", error);
  }
}

// No DOMContentLoaded wrapper needed: type="module" scripts are
// deferred automatically, so the HTML is fully parsed by the time
// this runs.
start();
