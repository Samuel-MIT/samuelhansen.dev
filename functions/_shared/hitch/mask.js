// functions/_shared/hitch/mask.js
//
// ONE JOB: decide what name a voter is shown under on the public
// leaderboard, without revealing their whole email address.
//
//   - their nickname, if one was set on /hitchcontrols
//   - otherwise their email with only the first 4 characters kept and
//     the rest before the @ replaced by *:
//       samuelhansen@gmail.com -> samu********@gmail.com

export function maskEmail(email) {
  if (!email) return "Anonymous";

  const at = email.lastIndexOf("@");
  const local = at === -1 ? email : email.slice(0, at); // before the @
  const domain = at === -1 ? "" : email.slice(at); // "@gmail.com"

  // Keep the first 4 characters. For a very short address (4 or fewer
  // before the @), keep one fewer than its length so at least one
  // character is always hidden.
  const keep = Math.min(4, Math.max(local.length - 1, 0));
  // "*".repeat(4) is Python's "*" * 4
  return local.slice(0, keep) + "*".repeat(local.length - keep) + domain;
}

// nicknames: a Map of email -> nickname (from the hitch_nicknames table).
// A Map is JavaScript's dict; .get() returns undefined when missing.
export function displayName(email, nicknames) {
  return nicknames.get(email) || maskEmail(email);
}
