// functions/_shared/hitch/sheet.js
//
// ONE JOB: download the Google Sheet and turn it into clean data.
//
// Nothing in here knows about weddings, points or charts. Other
// files import getVotes() and do their own math with the result.
//
// The folder name starts with "_", so Cloudflare does NOT turn
// this file into a URL. It is a helper module, like a .py file
// you import from but never run directly.

// The published CSV link (same one the old hitch.js used).
const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQJy6kb5Z6YLPEMVd1VgUy8Q_UpOPgDm_66_10QFvyiM0tSLICwq7lRJ5MtOO8kKPv_ztADqWbQsbCo/pub?gid=1955083789&single=true&output=csv";

// The sheet has TWO question groups whose headers both look like
// "Some question [Name]":
//
//   Predict the order of when people will be legally married [Eli]
//   Predict the age at which people will be married [Eli]
//
// We only want the first group. The old hitch.js matched anything
// in [brackets], so it would have mixed age answers into the
// rankings. Checking the start of the header fixes that.
const ORDER_QUESTION_PREFIX = "Predict the order";

const EMAIL_HEADER = "Email Address";

// Google Forms fills this in when someone submits, and updates it when
// they edit their response. Looks like "7/26/2026 13:49:28"
// (month/day/year, in the spreadsheet's time zone).
const TIMESTAMP_HEADER = "Timestamp";

// ============================================================
// CSV PARSING
// ============================================================

// Splits ONE line of CSV into its cells.
//
// Why not just line.split(",")? Because a cell that contains a
// comma is wrapped in quotes:   a,"Hansen, Sam",c
// A plain split would cut that into 4 pieces instead of 3.
// (Python's csv module does this for you; JavaScript has no
// built-in equivalent, so here is a small one.)
function splitCsvLine(line) {
  const cells = [];
  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];

    if (insideQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        // Two quotes in a row inside a quoted cell mean one
        // literal quote character.
        current += '"';
        i++;
      } else if (ch === '"') {
        insideQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      insideQuotes = true;
    } else if (ch === ",") {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }

  cells.push(current);
  return cells;
}

// ============================================================
// TURNING "3rd" INTO 3
// ============================================================

// peopleCount is how many friends are on the form (13 today).
//
//   "1st" ... "12th"  ->  1 ... 12
//   "Last"            ->  13   (peopleCount)
//   "Never marry"     ->  14   (peopleCount + 1, worse than Last)
//
// Returns null for a blank or unrecognised answer.
function placementToNumber(text, peopleCount) {
  text = (text || "").trim();

  if (text === "Last") return peopleCount;
  if (text === "Never marry") return peopleCount + 1;

  const num = parseInt(text, 10); // parseInt("12th") -> 12
  return Number.isNaN(num) ? null : num;
}

// ============================================================
// TURNING "7/26/2026 13:49:28" INTO "2026-07-26"
// ============================================================

// Only the DAY matters for scoring, and wedding dates are stored as
// "YYYY-MM-DD", so we turn the timestamp into the same form. Then two
// dates can be compared as plain text, with no time zones involved.
// Returns null if the text doesn't look like a timestamp.
function timestampToDay(text) {
  const match = (text || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!match) return null;
  const [, month, day, year] = match;
  // padStart(2, "0") turns "7" into "07". Python: f"{int(month):02d}"
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

// ============================================================
// PARSE THE WHOLE SHEET
// ============================================================

// Takes the raw CSV text. Returns:
//
//   {
//     names:  ["Aaron", "Ben Mcguire", "Eli", ...],
//     voters: [
//       { email: "someone@gmail.com",
//         submittedOn: "2026-07-26",   // day of their latest submit/edit
//         placements: { "Aaron": 12, "Ben Mcguire": 13, "Eli": 1 } },
//       ...
//     ]
//   }
//
// Exported so it can be tested without touching the network.
export function parseSheet(csvText) {
  // Split into lines, dropping "\r" (Windows line endings) and
  // completely empty lines.
  const lines = csvText
    .split("\n")
    .map((line) => line.replace(/\r$/, ""))
    .filter((line) => line.trim() !== "");

  const headers = splitCsvLine(lines[0]);

  // ---- Find the columns we care about ----
  const emailColumn = headers.findIndex((h) => h.trim() === EMAIL_HEADER);
  const timestampColumn = headers.findIndex((h) => h.trim() === TIMESTAMP_HEADER);

  const names = [];
  const nameColumns = []; // nameColumns[j] is the column of names[j]

  headers.forEach((header, columnIndex) => {
    if (!header.trim().startsWith(ORDER_QUESTION_PREFIX)) return;

    // Capture the text between [ and ].
    const match = header.match(/\[(.+?)\]/);
    if (match) {
      names.push(match[1].trim()); // "Aaron " -> "Aaron"
      nameColumns.push(columnIndex);
    }
  });

  // ---- Read each response row ----
  const voters = [];

  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line);
    const placements = {};

    names.forEach((name, j) => {
      const number = placementToNumber(cells[nameColumns[j]], names.length);
      if (number !== null) placements[name] = number;
    });

    // Skip rows where the ranking question was left blank.
    if (Object.keys(placements).length === 0) continue;

    voters.push({
      email: emailColumn === -1 ? "" : (cells[emailColumn] || "").trim().toLowerCase(),
      submittedOn: timestampColumn === -1 ? null : timestampToDay(cells[timestampColumn]),
      placements,
    });
  }

  return { names, voters };
}

// ============================================================
// THE ONE FUNCTION OTHER FILES CALL
// ============================================================

// Downloads the sheet and parses it. "async" because the download
// takes time; callers write:  const votes = await getVotes();
export async function getVotes() {
  const response = await fetch(SHEET_CSV_URL);

  if (!response.ok) {
    throw new Error(`Google Sheet returned status ${response.status}`);
  }

  return parseSheet(await response.text());
}
