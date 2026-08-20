-- schema-v2.sql
--
-- Run these TWO statements in your local D1 to upgrade from Stage 4.
-- This file lives in your repo as documentation — it is not
-- executed automatically.
--
-- What's new:
--
--   1. A "team" column on the queue table. Null means unassigned.
--      When the admin clicks "Make Teams", each player gets a color
--      like 'red', 'yellow', 'blue', or 'green'.
--
--   2. A match_state table with exactly one row. It holds the admin's
--      settings (game duration, team count) and the countdown timer
--      (match_end_at). Every phone reads this to show "time remaining."
--
--      The CHECK (id = 1) constraint means SQLite will refuse to
--      insert a second row — there's only ever one set of settings.
--      Python equivalent: a module-level global, but persistent.


-- ============================================================
-- 1. ADD TEAM COLUMN TO QUEUE
-- ============================================================

ALTER TABLE queue ADD COLUMN team TEXT DEFAULT NULL;


-- ============================================================
-- 2. CREATE MATCH STATE TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS match_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),

  -- How many minutes each game lasts. The admin sets this.
  -- Used to calculate wait times AND to start the countdown.
  game_duration_minutes INTEGER NOT NULL DEFAULT 15,

  -- How many teams (1–4). Determines which colors are used
  -- when auto-assigning teams.
  --   1 team  = free-for-all (red only)
  --   2 teams = red, yellow
  --   3 teams = red, yellow, blue
  --   4 teams = red, yellow, blue, green
  team_count INTEGER NOT NULL DEFAULT 2,

  -- Unix milliseconds when the current match ends.
  -- NULL means no match is running.
  -- The browser calculates "time remaining" by subtracting
  -- Date.now() from this value — so every phone agrees on
  -- the same countdown without syncing clocks.
  match_end_at INTEGER DEFAULT NULL
);

-- INSERT OR IGNORE creates the single settings row if it
-- doesn't exist yet, and does nothing if it already does.
-- Safe to run multiple times.
INSERT OR IGNORE INTO match_state (id, game_duration_minutes, team_count, match_end_at)
  VALUES (1, 15, 2, NULL);
