// static/js/hitch/api.js
//
// ONE JOB: ask our own server for the Hitch data.
//
// Runs in the visitor's browser. It no longer talks to Google at
// all; it calls /api/hitch (functions/api/hitch.js), which does the
// downloading and the math and sends back finished JSON.

export async function fetchHitchData() {
  // fetch() is like requests.get() in Python, but you must "await" it.
  const response = await fetch("/api/hitch");

  if (!response.ok) {
    throw new Error(`/api/hitch returned status ${response.status}`);
  }

  // .json() is like response.json() in requests: text -> object.
  return response.json();
}
