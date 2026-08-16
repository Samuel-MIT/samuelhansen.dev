// static/js/churchtag/main.js
//
// The entry point. This is the only file the page loads directly;
// it pulls in the others.

// ============================================================
// IMPORTS
// ============================================================
//
// This should look familiar:
//
//     from .api import fetch_queue                 (Python)
//     import { fetchQueue } from "./api.js";       (JavaScript)
//
// Two differences to watch for:
//
//   1. The curly braces are required. They mean "pull these
//      specific named things out of that file."
//
//   2. The ".js" extension is required, and so is the "./".
//      Unlike Python, the browser is fetching a URL here — it
//      has no module search path to guess with. Leave off the
//      ".js" and you get a 404.

import { fetchQueue } from "./api.js";
import { renderQueue, renderError } from "./render.js";

// ============================================================
// STARTUP
// ============================================================

async function start() {
  const container = document.getElementById("churchtag-queue");

  // If the container is missing, say so ON THE PAGE, not just in
  // the console. The Stage 1 script only logged this case, which
  // left the page sitting on "Loading..." with no explanation of
  // why — an error you can't see is barely an error message.
  if (!container) {
    console.error(
      "main.js: no element with id 'churchtag-queue' found. " +
        "Check content/churchtag.md."
    );
    document.body.insertAdjacentHTML(
      "beforeend",
      `<p class="queue-error">
         Page setup problem: the queue container is missing from
         churchtag.md.
       </p>`
    );
    return;
  }

  try {
    const players = await fetchQueue();
    renderQueue(players, container);
  } catch (error) {
    renderError(error.message, container);
    console.error("Failed to load queue:", error);
  }
}

// ============================================================
// WHY THERE'S NO "wait for the page to load" WRAPPER
// ============================================================
//
// Scripts loaded with type="module" are deferred automatically:
// the browser waits until the HTML is fully parsed before running
// them. So by the time this line executes, the container div
// definitely exists.
//
// Older non-module scripts run the instant they're reached, which
// is why you often see DOMContentLoaded listeners wrapped around
// code like this. Your hitch.js gets away without one only because
// its script tag sits at the very bottom of the page.

start();
