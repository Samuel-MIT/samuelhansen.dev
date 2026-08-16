// functions/_shared/modes.js
//
// The single definition of your game modes.
//
// ============================================================
// WHY THE UNDERSCORE IN "_shared"
// ============================================================
//
// Cloudflare turns file paths under functions/ into URLs. But
// files and folders starting with an underscore are skipped —
// they're treated as private helpers rather than endpoints.
//
// So functions/api/queue.js becomes /api/queue, while this file
// becomes nothing. It exists only to be imported.
//
// ============================================================
// WHY ONE LIST INSTEAD OF TWO
// ============================================================
//
// Two places need this list: the server (to reject invalid
// submissions) and the browser (to build the dropdown).
//
// Writing it twice means that someday you add a mode, update one
// copy, forget the other, and the form offers an option the server
// rejects. Nobody finds that bug quickly.
//
// Instead: defined here, imported by queue.js, and sent to the
// browser inside the response it already makes. One definition,
// no extra network request.

export const GAME_MODES = [
  // "value" is what gets STORED in the database.
  // "label" is what the player SEES.
  //
  // Keeping them separate matters. The value is stable, safe in
  // URLs, and unaffected if you later reword the display text.
  // Rename the label to "CTF" tomorrow and every existing row
  // still lines up, because the stored value never moved.
  { value: "protect-the-president", label: "Protect the President" },
  { value: "capture-the-flag", label: "Capture the Flag" },
  { value: "team-deathmatch", label: "Team Deathmatch" },
  { value: "other", label: "Other" },
];

// A helper the POST handler uses to check submissions.
//
// .some() returns true if ANY item in the array passes the test.
// Python equivalent:  any(m["value"] == value for m in GAME_MODES)
export function isValidMode(value) {
  return GAME_MODES.some((mode) => mode.value === value);
}

// ============================================================
// CHANGING THE MODES LATER
// ============================================================
//
// Edit the array above, commit, push. Roughly two minutes.
//
// That's the trade-off you chose over storing modes in the
// database: simpler code now, but changes require a deploy.
// Fine for setting up beforehand. If you ever find yourself
// wanting to swap a mode at 8:30pm mid-event, that's the signal
// to move this list into a table — say the word and we'll do it.
