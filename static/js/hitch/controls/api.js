// static/js/hitch/controls/api.js
//
// ONE JOB: talk to the server on behalf of the controls page.
//
// It remembers the admin key in the browser's localStorage (a small
// key/value store each website gets, kept between visits; think of a
// dict saved to disk) and adds it to every admin request as the
// X-Hitch-Admin-Key header. functions/_shared/hitch/auth.js checks it.

import { fetchHitchData } from "../api.js";

// Re-export, so main.js can get everything server-related from here.
export { fetchHitchData };

const STORAGE_NAME = "hitchAdminKey";
const KEY_HEADER = "X-Hitch-Admin-Key";

export function getSavedKey() {
  return localStorage.getItem(STORAGE_NAME);
}
export function saveKey(key) {
  localStorage.setItem(STORAGE_NAME, key);
}
export function forgetKey() {
  localStorage.removeItem(STORAGE_NAME);
}

// A special kind of error, so main.js can tell "wrong key" apart from
// other problems. Python: class WrongKeyError(Exception): pass
export class WrongKeyError extends Error {}

// Asks /api/hitch/admin/check whether a key is right. true / false.
export async function isKeyRight(key) {
  const response = await fetch("/api/hitch/admin/check", {
    headers: { [KEY_HEADER]: key },
  });
  if (response.status === 204) return true;
  if (response.status === 401) return false;
  throw new Error(`Key check failed (status ${response.status}).`);
}

// Sends one admin request and returns the JSON reply.
// Throws WrongKeyError on 401, and an Error with the server's own
// message for anything else that went wrong.
async function adminRequest(method, url, body) {
  const headers = { [KEY_HEADER]: getSavedKey() || "" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 401) {
    forgetKey();
    throw new WrongKeyError("The admin key was not accepted.");
  }
  if (!response.ok) {
    let message = `Server error (status ${response.status}).`;
    try {
      message = (await response.json()).error || message;
    } catch {
      // The reply wasn't JSON; keep the generic message.
    }
    throw new Error(message);
  }
  return response.json();
}

// wedding = { friend_name, spouse_name, wedding_date, photo_base64 }
export function addMarriage(wedding) {
  return adminRequest("POST", "/api/hitch/admin/marriage", wedding);
}

export function deleteMarriage(id) {
  return adminRequest("DELETE", `/api/hitch/admin/marriage?id=${id}`);
}

// [ { email, nickname }, ... ] for every voter on the sheet (full emails).
export async function getNicknames() {
  return (await adminRequest("GET", "/api/hitch/admin/nicknames")).voters;
}

// An empty nickname clears it (the leaderboard shows the masked email).
export function setNickname(email, nickname) {
  return adminRequest("PUT", "/api/hitch/admin/nicknames", { email, nickname });
}
