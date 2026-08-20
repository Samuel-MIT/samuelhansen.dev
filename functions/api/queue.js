// functions/api/queue.js
//
// Served at:  https://samuelhansen.dev/api/queue
//
//   GET   — read the current queue (players + tally + match state)
//   POST  — add someone to the queue
//
// CHANGED IN STAGE 5: getQueueState() was extracted into
// functions/_shared/queue-state.js so admin endpoints can reuse
// it. This file now imports it rather than defining it.

import { isValidMode } from "../_shared/modes.js";
import { getQueueState } from "../_shared/queue-state.js";

const MAX_NAME_LENGTH = 40;

function noDatabaseResponse() {
  return Response.json(
    {
      error:
        "No database is bound to this project. Add a D1 binding named " +
        "DB in the Cloudflare dashboard, then redeploy.",
    },
    { status: 500 }
  );
}

// ============================================================
// GET — read the queue
// ============================================================

export async function onRequestGet(context) {
  if (!context.env.DB) return noDatabaseResponse();

  try {
    const state = await getQueueState(context.env.DB);
    return Response.json(state);
  } catch (error) {
    return Response.json(
      { error: "Could not read the queue", detail: error.message },
      { status: 500 }
    );
  }
}

// ============================================================
// POST — join the queue
// ============================================================

export async function onRequestPost(context) {
  if (!context.env.DB) return noDatabaseResponse();

  // ---- Parse the body ----
  let body;
  try {
    body = await context.request.json();
  } catch {
    return Response.json(
      { error: "That request wasn't formatted correctly." },
      { status: 400 }
    );
  }

  // ---- Validate the name ----
  const name = String(body.name ?? "").trim();

  if (name.length === 0) {
    return Response.json(
      { error: "Please enter a name." },
      { status: 400 }
    );
  }

  if (name.length > MAX_NAME_LENGTH) {
    return Response.json(
      { error: `Names need to be under ${MAX_NAME_LENGTH} characters.` },
      { status: 400 }
    );
  }

  // ---- Validate the game mode ----
  const gameMode = String(body.gameMode ?? "").trim();

  if (!isValidMode(gameMode)) {
    return Response.json(
      { error: "Please pick a game mode." },
      { status: 400 }
    );
  }

  try {
    // ---- Check for duplicate ----
    const existing = await context.env.DB.prepare(
      `SELECT id FROM queue
        WHERE status = 'waiting'
          AND name = ? COLLATE NOCASE`
    )
      .bind(name)
      .first();

    if (existing) {
      return Response.json(
        { error: `Someone named ${name} is already in line.` },
        { status: 409 }
      );
    }

    // ---- Insert ----
    const joinedAt = Date.now();

    await context.env.DB.prepare(
      `INSERT INTO queue (name, game_mode, joined_at)
       VALUES (?, ?, ?)`
    )
      .bind(name, gameMode, joinedAt)
      .run();

    // ---- Return updated queue ----
    const state = await getQueueState(context.env.DB);
    return Response.json(state, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: "Could not join the queue", detail: error.message },
      { status: 500 }
    );
  }
}
