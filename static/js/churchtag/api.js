// static/js/churchtag/api.js
//
// Every conversation with the backend happens in this file, and
// nowhere else. When Stage 3 adds "join the queue" and Stage 5 adds
// "mark as played", those functions go here too.
//
// Why isolate it: if the API ever changes shape, you edit one file.
// The rendering code never knows or cares where the data came from.

// ============================================================
// ABOUT "export"
// ============================================================
//
// "export" makes something available to other files. Without it,
// this function is private to api.js.
//
// Python equivalent: everything in a .py file is importable by
// default. JavaScript makes you opt in, one name at a time.

export async function fetchQueue() {
  const response = await fetch("/api/queue");

  // The gotcha from Stage 1, still true: fetch() does NOT throw on
  // a 404 or 500. It only throws when the network itself fails.
  // A completely broken endpoint returns a perfectly ordinary
  // response object with .ok set to false.
  if (!response.ok) {
    // Try to pull the error message our function sent. If the
    // response isn't even valid JSON, fall back to the status code.
    let detail = `status ${response.status}`;
    try {
      const body = await response.json();
      if (body.error) {
        detail = body.error;
      }
    } catch {
      // Response body wasn't JSON. Keep the status-code fallback.
      // An empty catch is normally a smell, but here "couldn't
      // parse the error" genuinely isn't worth reacting to —
      // we already have something useful to report.
    }
    throw new Error(detail);
  }

  const data = await response.json();

  // Return just the array. The caller doesn't need the wrapper
  // object — this function's job is "give me the queue."
  return data.queue;
}
