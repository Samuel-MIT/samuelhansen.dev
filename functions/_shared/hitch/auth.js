// functions/_shared/hitch/auth.js
//
// ONE JOB: decide whether a request is allowed to change Hitch data.
//
// The browser on /hitchcontrols sends the admin key in a request
// header called X-Hitch-Admin-Key. The real key is a Cloudflare
// secret named HITCH_ADMIN_KEY (locally it comes from .dev.vars),
// which the code reads from context.env. It never appears in this
// public repo.
//
// Usage at the top of every admin endpoint:
//
//   const denied = requireAdmin(context);
//   if (denied) return denied;     // stop here, send the error
//
// Python analogy: a Flask decorator that aborts with 401, written
// as a plain function call instead.

const KEY_HEADER = "X-Hitch-Admin-Key";

// Returns null when the key is right, or an error Response when not.
export function requireAdmin(context) {
  const expected = context.env.HITCH_ADMIN_KEY;

  // Fail closed: if the secret was never set, nobody gets in.
  if (!expected) {
    return Response.json({ error: "Admin key is not set up on the server." }, { status: 500 });
  }

  const given = context.request.headers.get(KEY_HEADER) || "";

  if (!sameText(given, expected)) {
    return Response.json({ error: "Wrong admin key." }, { status: 401 });
  }

  return null;
}

// Compares two strings without stopping at the first difference,
// so an attacker can't guess the key one letter at a time by timing
// how fast "wrong" comes back. Python: hmac.compare_digest(a, b).
function sameText(a, b) {
  if (a.length !== b.length) return false;

  let difference = 0;
  for (let i = 0; i < a.length; i++) {
    // ^ is XOR: 0 when the two characters match, non-zero otherwise.
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return difference === 0;
}
