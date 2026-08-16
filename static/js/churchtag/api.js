// static/js/churchtag/api.js
//
// Every conversation with the backend lives here.
//
// CHANGED THIS STAGE: fetchQueueData now returns the whole response
// object ({ queue, modes, count }) rather than just the array,
// because the browser needs the modes list to build the dropdown.

// Both functions return the same shape, so this shared helper reads
// a response and throws a useful error when something went wrong.
async function readResponse(response) {
  // Parse the body first. Our function returns JSON for errors too,
  // so the message is in there either way.
  let data;
  try {
    data = await response.json();
  } catch {
    // Not JSON at all — usually a Cloudflare error page rather than
    // our code. All we can report is the status code.
    throw new Error(`Server error (status ${response.status})`);
  }

  // The gotcha, one more time: fetch() does NOT throw on 400 or 500.
  // Only a network failure throws. We check .ok ourselves.
  if (!response.ok) {
    // data.error is the message our function wrote — things like
    // "Please enter a name." Showing that to the player is the
    // whole point of having written it.
    throw new Error(data.error || `Something went wrong (${response.status})`);
  }

  return data;
}

export async function fetchQueueData() {
  const response = await fetch("/api/queue");
  return readResponse(response);
}

export async function joinQueue(name, gameMode) {
  // A POST needs three things a GET doesn't:
  //
  //   method  — otherwise it's a GET
  //   headers — tells the server the body is JSON
  //   body    — the actual data, as a STRING
  //
  // JSON.stringify turns a JavaScript object into JSON text.
  // Python equivalent: json.dumps()
  //
  // Note what's NOT here: a timestamp. The server does that.
  const response = await fetch("/api/queue", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, gameMode }),
  });

  return readResponse(response);
}
