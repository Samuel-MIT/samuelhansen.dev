// static/js/churchtag/main.js
//
// The entry point — the only file the page loads directly. It pulls
// in the others and connects them.

import { fetchQueueData } from "./api.js";
import { renderQueue, renderError } from "./render.js";
import { initSignup } from "./signup.js";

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
    // One request gets everything: the queue AND the list of game
    // modes for the dropdown. That's why the server bundles them
    // into a single response rather than making the browser ask
    // twice.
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
  } catch (error) {
    renderError(error.message, queueBox);
    console.error("Startup failed:", error);
  }
}

// No DOMContentLoaded wrapper needed: type="module" scripts are
// deferred automatically, so the HTML is fully parsed by the time
// this runs.
start();
