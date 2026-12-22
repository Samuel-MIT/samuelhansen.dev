-- schema-hitch.sql
--
-- Tables for the Hitch page. Like schema.sql, this file is
-- documentation plus a script you run by hand. Nothing runs it
-- automatically.
--
-- These tables live in the SAME D1 database as laser tag (the one
-- bound as "DB"). A database is like a folder of spreadsheets:
-- adding two new sheets doesn't disturb the queue sheet.


-- ============================================================
-- 1. WEDDINGS
-- ============================================================
-- One row per friend who has gotten married.

CREATE TABLE IF NOT EXISTS hitch_marriages (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,

  -- Must match a name from the Google Sheet exactly ("Eli",
  -- "Ben Mcguire"). UNIQUE means SQLite refuses a second row for
  -- the same friend, so nobody can be married twice by a double-tap.
  friend_name  TEXT NOT NULL UNIQUE,

  spouse_name  TEXT NOT NULL,

  -- Stored as text in YYYY-MM-DD form, e.g. '2027-06-12'.
  -- That format sorts correctly as plain text, which is how we
  -- work out who gets gold, silver and bronze.
  wedding_date TEXT NOT NULL,

  -- The cropped couple photo, as JPEG bytes written out in base64
  -- text. NULL until a photo is uploaded.
  photo_base64 TEXT DEFAULT NULL,

  -- Unix milliseconds, stamped by the server (same idea as
  -- joined_at in the laser tag queue).
  created_at   INTEGER NOT NULL
);


-- ============================================================
-- 2. NICKNAMES
-- ============================================================
-- Optional display names for voters. If an email has no row here,
-- the leaderboard shows the masked email instead.
-- Python equivalent: a dict of {email: nickname}.

CREATE TABLE IF NOT EXISTS hitch_nicknames (
  email    TEXT PRIMARY KEY,
  nickname TEXT NOT NULL
);
