// functions/api/hitch/admin/check.js
//
// Served at:  GET /api/hitch/admin/check
//
// Lets /hitchcontrols test a key the moment it is typed in, before
// anything is saved. Answers 204 (OK, no content) for the right key
// and 401 for a wrong one. It reveals nothing else.

import { requireAdmin } from "../../../_shared/hitch/auth.js";

export function onRequestGet(context) {
  return requireAdmin(context) || new Response(null, { status: 204 });
}
