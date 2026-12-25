// functions/api/hitch/photo/[id].js
//
// Served at:  GET /api/hitch/photo/5   (any number)
//
// The square brackets in the FILE NAME make it a URL pattern:
// Cloudflare puts the "5" in context.params.id. Like a Flask route
// written as @app.route("/api/hitch/photo/<id>").
//
// Photos are stored in D1 as base64 text. This turns that back into
// JPEG bytes so an <img src="/api/hitch/photo/5"> just works. It is
// public, like the page; no key needed to look at a photo.

export async function onRequestGet(context) {
  const notFound = new Response("Not found", { status: 404 });

  const id = Number(context.params.id);
  if (!Number.isInteger(id) || id < 1) return notFound;

  const db = context.env.DB;
  if (!db) return new Response("No database.", { status: 500 });

  // .first() returns one row as an object, or null if there is none.
  const row = await db
    .prepare("SELECT photo_base64 FROM hitch_marriages WHERE id = ?")
    .bind(id)
    .first();

  if (!row || !row.photo_base64) return notFound;

  // atob() decodes base64 into a "binary string" (one character per
  // byte); Uint8Array.from turns that into real bytes.
  // Python: base64.b64decode(text)
  const binary = atob(row.photo_base64);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));

  return new Response(bytes, {
    headers: {
      "Content-Type": "image/jpeg",
      // Safe to cache for a day: ids are never reused (AUTOINCREMENT),
      // so a replaced photo always gets a new URL.
      "Cache-Control": "public, max-age=86400",
    },
  });
}
