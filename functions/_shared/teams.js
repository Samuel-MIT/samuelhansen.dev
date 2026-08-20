// functions/_shared/teams.js
//
// Team color definitions, used by the admin endpoints.
//
// The order matters: when auto-assigning teams, players are
// distributed round-robin through this array. With 2 teams,
// only the first 2 colors are used; with 3, the first 3; etc.
//
// This is separate from modes.js because game modes and team
// colors are different concepts — modes are what the PLAYERS
// vote on, teams are what the ADMIN assigns.

export const TEAM_COLORS = ["red", "yellow", "blue", "green"];

// Check whether a value is a valid team assignment.
// null is valid — it means "not assigned to any team."
//
// Python equivalent:
//   def is_valid_team(value):
//       return value is None or value in TEAM_COLORS
export function isValidTeam(value) {
  if (value === null) return true;
  return TEAM_COLORS.includes(value);
}
