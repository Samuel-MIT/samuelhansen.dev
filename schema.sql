-- schema.sql
--
-- Run this ONCE in the Cloudflare D1 console (see README).
-- This file lives in your repo as documentation — it is not
-- executed automatically by anything.


-- ============================================================
-- THE TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS queue (
  -- INTEGER PRIMARY KEY AUTOINCREMENT means SQLite assigns a
  -- unique number to every row automatically: 1, 2, 3...
  -- We never set this ourselves. It's how we'll refer to a
  -- specific player later ("mark player 7 as played").
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  -- NOT NULL means the database itself rejects a row missing
  -- this value. That's a second line of defense: our function
  -- validates input too, but if a bug slips past the code,
  -- the database still refuses to store garbage.
  name TEXT NOT NULL,

  game_mode TEXT NOT NULL,

  -- Unix milliseconds — the number of ms since Jan 1 1970.
  -- Stored as a plain integer, NOT as a formatted date string.
  --
  -- Why: SQLite has no real date type. If we stored "7:42 PM"
  -- we couldn't sort it correctly, and "9:00 AM" would sort
  -- before "10:00 AM" alphabetically even though it's later.
  -- Numbers sort correctly with no special handling.
  --
  -- We convert to a readable time in the browser, at the last
  -- possible moment. That also means it displays in each
  -- player's own timezone for free.
  joined_at INTEGER NOT NULL,

  -- 'waiting' or 'played'.
  --
  -- When someone plays, we UPDATE this instead of DELETEing
  -- the row. That's called a "soft delete." It costs nothing
  -- and buys you two things: undo when you tap the wrong name,
  -- and a complete record of the night afterward.
  --
  -- DEFAULT means we can leave it out when inserting and
  -- SQLite fills in 'waiting' for us.
  status TEXT NOT NULL DEFAULT 'waiting'
);


-- ============================================================
-- THE INDEX
-- ============================================================
--
-- An index is a lookup structure that makes a specific query
-- shape fast. This one matches our main query exactly:
-- filter on status, sort by joined_at.
--
-- Full honesty: at 100 rows this does almost nothing. SQLite
-- would scan the whole table faster than you can blink. I'm
-- including it because it's free, and because the habit of
-- indexing what you filter and sort on matters at 100,000 rows
-- where it's the difference between instant and unusable.

CREATE INDEX IF NOT EXISTS idx_queue_waiting
  ON queue(status, joined_at);


-- ============================================================
-- SEED DATA (temporary — for testing Stage 2)
-- ============================================================
--
-- Five fake players so the page has something to display before
-- the signup form exists. Delete them once Stage 3 works:
--
--     DELETE FROM queue;
--
-- The game_mode values here are placeholders. Tell me your real
-- game modes and we'll lock them in during Stage 3.
--
-- About the timestamp expression:
--   strftime('%s','now')  gives seconds since 1970 as text
--   CAST(... AS INTEGER)  turns that text into a number
--   - 600                 subtracts 600 seconds (10 minutes)
--   * 1000                converts seconds to milliseconds
--
-- Each player is staggered a few minutes apart so you can see
-- the sort order actually working rather than five identical
-- timestamps.

INSERT INTO queue (name, game_mode, joined_at) VALUES
  ('Jacob',  'elimination',      (CAST(strftime('%s','now') AS INTEGER) - 600) * 1000),
  ('Maria',  'capture-the-flag', (CAST(strftime('%s','now') AS INTEGER) - 480) * 1000),
  ('Ethan',  'free-for-all',     (CAST(strftime('%s','now') AS INTEGER) - 300) * 1000),
  ('Priya',  'capture-the-flag', (CAST(strftime('%s','now') AS INTEGER) - 120) * 1000),
  ('Marcus', 'elimination',      (CAST(strftime('%s','now') AS INTEGER) -  30) * 1000);
