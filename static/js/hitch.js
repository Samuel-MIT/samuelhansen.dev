// hitch.js
// This script runs in the browser when someone visits the Hitch page.
// It fetches live data from Google Sheets, calculates averages, and
// displays the rankings.

// ============================================================
// CONFIGURATION
// ============================================================

// This is the published CSV URL from your Google Sheet.
// Anyone with this link can READ the data (but not edit it).
const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQJy6kb5Z6YLPEMVd1VgUy8Q_UpOPgDm_66_10QFvyiM0tSLICwq7lRJ5MtOO8kKPv_ztADqWbQsbCo/pub?gid=1955083789&single=true&output=csv";

// ============================================================
// STEP 1: Convert ranking text to a number
// ============================================================

// The form responses are strings like "1st", "5th", "Last", "Never marry".
// We need numbers to calculate an average.
// This function takes a string and returns a number.
function rankingToNumber(text) {
  // .trim() removes any extra spaces around the text
  text = text.trim();

  // Handle special cases first
  if (text === "Last" || text === "Never marry") {
    return 13;
  }

  // For everything else ("1st", "2nd", "3rd", "4th", ... "12th"),
  // parseInt pulls out just the number part.
  // parseInt("5th") → 5, parseInt("12th") → 12
  let num = parseInt(text);

  // If parseInt couldn't find a number, it returns NaN (Not a Number).
  // isNaN() checks for that.
  if (isNaN(num)) {
    return null; // null means "we don't know" — we'll skip this later
  }

  return num;
}

// ============================================================
// STEP 2: Parse the CSV text into usable data
// ============================================================

// CSV = Comma-Separated Values. Each line is a row, each comma
// separates columns. This function takes the raw CSV text and
// returns an object with the names and all their rankings.
function parseCSV(csvText) {
  // Split the text into lines. Each line is one row of the spreadsheet.
  let lines = csvText.trim().split("\n");

  // The first line is the header row with column names.
  let headers = lines[0].split(",");

  // Extract the person names from the headers.
  // Headers look like: "Predict the order of when people will be legally married [Aaron ]"
  // We want just "Aaron". So we look for text between [ and ].
  let names = [];
  let nameColumns = []; // which column index each name is in

  for (let i = 0; i < headers.length; i++) {
    // .match() uses a "regular expression" to find a pattern.
    // /\[(.+?)\]/ means: find [ then capture everything until ]
    let match = headers[i].match(/\[(.+?)\]/);
    if (match) {
      names.push(match[1].trim()); // match[1] is what's inside the brackets
      nameColumns.push(i);
    }
  }

  // Now process each response row (skip the header at index 0).
  // We'll build a dictionary: { "Aaron": [12, 5, 8, ...], "Ben": [...], ... }
  let allRankings = {};
  for (let name of names) {
    allRankings[name] = []; // start with an empty list for each person
  }

  for (let row = 1; row < lines.length; row++) {
    let columns = lines[row].split(",");

    // For each person, grab their ranking from the correct column
    for (let j = 0; j < names.length; j++) {
      let rankText = columns[nameColumns[j]];
      if (rankText) {
        let num = rankingToNumber(rankText);
        if (num !== null) {
          allRankings[names[j]].push(num);
        }
      }
    }
  }

  return allRankings;
}

// ============================================================
// STEP 3: Calculate averages and sort
// ============================================================

// Takes the rankings dictionary and returns a sorted array
// of { name, average, voteCount } objects.
function calculateAverages(allRankings) {
  let results = [];

  // Object.entries() turns { "Aaron": [12,5,8] } into
  // [ ["Aaron", [12,5,8]], ["Ben", [...]], ... ]
  for (let [name, rankings] of Object.entries(allRankings)) {
    if (rankings.length === 0) {
      continue; // skip if nobody voted for this person
    }

    // Calculate the average: sum all values, divide by count.
    // .reduce() adds up all the numbers in the array.
    let sum = rankings.reduce((total, val) => total + val, 0);
    let average = sum / rankings.length;

    results.push({
      name: name,
      average: average,
      voteCount: rankings.length,
    });
  }

  // Sort by average (lowest first = predicted to marry soonest).
  // .sort() takes a comparison function:
  //   negative = a comes first, positive = b comes first
  results.sort((a, b) => a.average - b.average);

  return results;
}

// ============================================================
// STEP 4: Display the results in the page
// ============================================================

function displayRankings(results) {
  // Find the <div id="hitch-rankings"> we created in hitch.md
  let container = document.getElementById("hitch-rankings");

  // Build the HTML for the list.
  // We're creating an unordered list (<ul>) with list items (<li>).
  let html = '<ul class="rankings-list">';

  for (let i = 0; i < results.length; i++) {
    let person = results[i];
    // .toFixed(1) rounds to 1 decimal place: 7.285714 → "7.3"
    let avgDisplay = person.average.toFixed(1);

    html += `
      <li class="ranking-item">
        <span class="ranking-position">${i + 1}.</span>
        <span class="ranking-name">${person.name}</span>
        <span class="ranking-score">${avgDisplay}</span>
      </li>`;
  }

  html += "</ul>";
  html += `<p style="opacity: 0.6; font-size: 0.85em;">Based on ${results[0].voteCount} votes</p>`;

  // Replace the "Loading..." text with our rankings
  container.innerHTML = html;
}

// ============================================================
// STEP 5: Put it all together
// ============================================================

// This is the main function that kicks everything off.
// "async" means this function can wait for slow operations
// (like fetching data from the internet).
async function loadRankings() {
  let container = document.getElementById("hitch-rankings");

  try {
    // fetch() asks the browser to go download the CSV from Google.
    // "await" means "wait here until the download finishes."
    let response = await fetch(SHEET_CSV_URL);

    // .text() reads the downloaded content as plain text.
    let csvText = await response.text();

    // Now run our parsing and calculation steps
    let allRankings = parseCSV(csvText);
    let results = calculateAverages(allRankings);
    displayRankings(results);
  } catch (error) {
    // If anything goes wrong (no internet, bad URL, etc.),
    // show an error message instead of crashing silently.
    container.innerHTML =
      '<p class="rankings-error">Could not load rankings. Try refreshing the page.</p>';
    // console.error prints to the browser's developer console
    // (right-click → Inspect → Console tab) — useful for debugging.
    console.error("Failed to load rankings:", error);
  }
}

// Run the main function when the page loads!
loadRankings();
