// static/js/churchtag/polling.js
//
// Fetches the queue every few seconds so the page stays current
// without anyone pressing refresh.
//
// This file does ONE thing: call a function on a timer, with three
// safety rails the handoff document specifically called out.
//
// Python equivalent of the core idea:
//
//     import time
//     while True:
//         new_data = fetch_queue()
//         render(new_data)
//         time.sleep(5)
//
// The browser version is trickier because:
//   1. There's no sleep() — you use setInterval, which fires a
//      callback every N milliseconds in the background.
//   2. The tab can be hidden (phone locked, user switched apps),
//      and we should stop polling when that happens.
//   3. A slow network can mean the previous fetch hasn't finished
//      when the next interval fires, so we need a flag to skip it.

import { fetchQueueData } from "./api.js";

// ============================================================
// CONFIGURATION
// ============================================================

// How often to poll, in milliseconds. 5000ms = 5 seconds.
// At ~5KB per response, this is about 60KB/minute — nothing,
// even on a weak church wifi connection.
const POLL_INTERVAL_MS = 5000;

// ============================================================
// STATE
// ============================================================
//
// These variables live outside any function so they persist for
// the lifetime of the page. They're this file's "memory."

// The ID returned by setInterval. We need it to stop the timer.
// null means "not currently polling."
let intervalId = null;

// True while a fetch is in flight. Prevents stacking — if the
// previous request hasn't come back yet when the timer fires
// again, we skip rather than sending a second one.
//
// Why this matters: on a slow connection, requests pile up and
// responses arrive out of order. The queue would flicker between
// old and new states. One-at-a-time avoids that entirely.
let isFetching = false;

// The function main.js gives us to call with fresh data.
// Stored here so the interval callback can reach it.
let onUpdate = null;

// ============================================================
// THE POLL FUNCTION
// ============================================================

async function poll() {
  // Guard: if the last request is still in flight, do nothing.
  // The next interval will try again.
  if (isFetching) {
    return;
  }

  isFetching = true;

  try {
    const data = await fetchQueueData();

    // Hand the fresh data to whoever set up polling (main.js).
    // They decide what to re-render.
    if (onUpdate) {
      onUpdate(data);
    }
  } catch (error) {
    // A failed poll is NOT an emergency. The user still sees the
    // last successful data. Logging it is enough — the next tick
    // will try again, and transient network hiccups fix themselves.
    //
    // The handoff doc was specific about this: "A transient failed
    // poll should not replace the queue with an error message."
    console.warn("Poll failed (will retry):", error.message);
  } finally {
    // "finally" runs whether the fetch succeeded or failed.
    // Either way, we're no longer fetching.
    isFetching = false;
  }
}

// ============================================================
// START / STOP
// ============================================================

function startInterval() {
  // Don't start a second interval if one is already running.
  if (intervalId !== null) {
    return;
  }

  // setInterval(fn, ms) calls fn every ms milliseconds.
  // It returns a numeric ID you can pass to clearInterval to stop it.
  //
  // Python equivalent (roughly):
  //     timer = threading.Timer(5.0, poll)
  //     timer.start()
  // ...except setInterval repeats automatically.
  intervalId = setInterval(poll, POLL_INTERVAL_MS);
}

function stopInterval() {
  if (intervalId !== null) {
    // clearInterval stops the repeating timer.
    clearInterval(intervalId);
    intervalId = null;
  }
}

// ============================================================
// VISIBILITY HANDLING
// ============================================================
//
// When the user switches to another tab, locks their phone, or
// opens a different app, the browser fires a "visibilitychange"
// event. We listen for it and pause polling, because:
//
//   1. Nobody's looking — the requests are wasted.
//   2. Phones background tabs aggressively. The requests might
//      not even go through, and if they do, iOS may kill the
//      tab's JS context for using resources in the background.
//
// When the tab comes back into view, we resume immediately AND
// do one poll right away so the data is fresh the instant they
// look at the screen.

function handleVisibilityChange() {
  if (document.hidden) {
    // Tab is now hidden — stop polling.
    stopInterval();
  } else {
    // Tab is visible again — poll once immediately, then resume
    // the regular interval.
    poll();
    startInterval();
  }
}

// ============================================================
// PUBLIC API
// ============================================================
//
// main.js calls startPolling(callback) once, after the initial
// load. The callback receives fresh data on every successful poll.

export function startPolling(updateCallback) {
  onUpdate = updateCallback;

  // Start the repeating timer.
  startInterval();

  // Listen for tab visibility changes.
  // addEventListener is like Flask's @app.before_request — you're
  // saying "when this event happens, run this function."
  document.addEventListener("visibilitychange", handleVisibilityChange);
}

// stopPolling exists for completeness — nothing calls it today,
// but if you ever need to tear down polling (say, when navigating
// away), it's here.
export function stopPolling() {
  stopInterval();
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  onUpdate = null;
}
