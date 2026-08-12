// functions/api/hello.js
//
// ============================================================
// WHERE THIS FILE LIVES  (read this part carefully)
// ============================================================
//
// This file must sit in a "functions" folder at the TOP LEVEL of
// your repo — a sibling of content/, static/, and layouts/:
//
//     samuelhansen.dev/
//     ├── content/
//     ├── static/
//     ├── layouts/
//     ├── functions/        <-- NEW, at the same level
//     │   └── api/
//     │       └── hello.js  <-- this file
//     └── hugo.toml
//
// Do NOT put it inside static/. If you do, Hugo will copy it into
// public/ and serve it as a plain text file. Visiting the URL would
// show you this source code instead of running it. That is the most
// common way to lose an hour on this step.
//
// ============================================================
// HOW THE URL GETS CREATED
// ============================================================
//
// Cloudflare Pages turns the FILE PATH into the URL. Because this
// file is at functions/api/hello.js, it is served at:
//
//     https://samuelhansen.dev/api/hello
//
// There is no routing table to register and no app.run() to call.
// The folder structure IS the routing. Add functions/api/queue.js
// and /api/queue exists. That's the whole system.

// ============================================================
// THE HANDLER
// ============================================================
//
// "onRequestGet" is a magic name — Cloudflare looks for exactly this
// spelling and runs it when a GET request arrives at this URL.
// There are siblings we'll use later: onRequestPost (Stage 3),
// onRequestPatch (Stage 5), onRequestDelete.
//
// The Flask equivalent of the line below:
//
//     @app.route("/api/hello", methods=["GET"])
//     def hello():
//
// "export" makes the function visible outside this file — it's how
// Cloudflare is able to find it. Without it, nothing happens.
export function onRequestGet(context) {
  // "context" is a bag holding everything about this request:
  //
  //   context.request  — the incoming request (headers, body, URL)
  //   context.env      — your bindings; the database lands here in Stage 2
  //   context.params   — URL pieces like [id] from the filename
  //
  // We need none of it yet. But nearly everything you build in this
  // project will reach for one of these three, so it's worth knowing
  // the shape now.

  // Response.json() takes a plain JavaScript object and sends it back
  // as JSON, setting the Content-Type header for you.
  //
  // Flask equivalent:  return jsonify({...})
  return Response.json({
    message: "it works",

    // This is proof the code ran on Cloudflare's machine rather than
    // in the visitor's browser: it's the SERVER's clock. That matters
    // more than it looks. In Stage 3, this same clock is what stamps
    // queue entries — because it's the only clock all 100 phones
    // share, and it's the one nobody can edit to jump the line.
    serverTime: new Date().toISOString(),
  });
}
