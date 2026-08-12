// static/js/churchtag/connection-test.js
//
// This is throwaway code. Its entire job is to prove that the browser
// can reach your backend. We delete this file in Stage 2 and replace
// it with api.js + render.js.
//
// It's worth writing anyway: it isolates ONE thing (can these two
// halves talk?) so that when Stage 2 breaks, you already know the
// plumbing underneath it works.

// "async" marks a function that's allowed to pause and wait for slow
// things — like downloading from the network. Inside an async
// function you can use "await".
async function testConnection() {
  // Find the div we put in churchtag.md.
  const box = document.getElementById("churchtag-status");

  // If the div isn't there, bail out rather than crashing on the next
  // line. This happens if the id in the HTML and the id here drift
  // apart — an easy typo to make and an annoying one to track down.
  if (!box) {
    console.error(
      "connection-test.js: no element with id 'churchtag-status' " +
        "found on this page. Check content/churchtag.md."
    );
    return;
  }

  // "try" runs the risky code; "catch" handles it if something throws.
  // Same idea as Python's try/except.
  try {
    // fetch() asks the browser to make an HTTP request.
    // With no second argument, it does a GET.
    //
    // "/api/hello" starts with a slash and has no domain, which means
    // "the same site this page came from." So on your live site it
    // hits samuelhansen.dev/api/hello. You never hardcode the domain,
    // which is why this works identically in local and production.
    //
    // "await" means: pause here until the download finishes, then
    // continue. Without it you'd get a Promise object rather than the
    // response, which is a confusing early-JS trap.
    const response = await fetch("/api/hello");

    // ---- IMPORTANT GOTCHA ----
    //
    // fetch() does NOT throw an error on a 404 or a 500. It only
    // throws if the network itself failed (no wifi, DNS dead).
    //
    // That means a completely broken endpoint sails straight past the
    // catch block below unless you check response.ok yourself.
    // response.ok is true for status 200-299 and false otherwise.
    //
    // Nearly every JS beginner gets bitten by this exactly once.
    if (!response.ok) {
      throw new Error(
        `the server answered with status ${response.status}`
      );
    }

    // .json() reads the response body and parses it from JSON text
    // into a real JavaScript object.
    // Python equivalent: response.json()
    const data = await response.json();

    // Write our result into the page. innerHTML replaces everything
    // inside the div with this new HTML.
    //
    // The backticks (`) create a "template literal" — a string that
    // can span lines and can embed values with ${...}.
    // Python equivalent: an f-string.
    box.innerHTML = `
      <p><strong>Backend reachable.</strong></p>
      <p>Server said: ${data.message}</p>
      <p>Server clock: ${data.serverTime}</p>`;
  } catch (error) {
    // An error message should tell you what broke AND what to do next,
    // so this one names the likely cause rather than just apologizing.
    box.innerHTML = `
      <p><strong>No response from the backend.</strong></p>
      <p>Reason: ${error.message}</p>
      <p>
        Expected if you're running <code>hugo server</code> — it serves
        static files only and doesn't know the functions/ folder exists.
        On the live site, check <code>/api/hello</code> directly.
      </p>`;

    // console.error prints to the browser's developer console:
    // right-click anywhere on the page, choose Inspect, open the
    // Console tab. On a phone this is harder to reach, which is part
    // of why we also print the reason into the page itself above.
    console.error("Connection test failed:", error);
  }
}

// Nothing above this line has run yet — we only DEFINED the function.
// This line actually calls it.
testConnection();
