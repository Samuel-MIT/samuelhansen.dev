// static/js/hitch/ranking.js
//
// ONE JOB: draw the ranked list into the page.
//
// It does no math. It gets the finished list from the server and
// turns it into HTML. The HTML (and CSS class names) are exactly what
// the old static/js/hitch.js produced, so the page looks the same.

// container:  the <div id="hitch-rankings"> from content/hitch.md
// ranking:    [ { name, average, voteCount }, ... ] best first
// voterCount: how many people filled in the form
export function renderRanking(container, ranking, voterCount) {
  if (ranking.length === 0) {
    container.innerHTML = "<p>No votes yet.</p>";
    return;
  }

  let html = '<ul class="rankings-list">';

  // .forEach((item, i) => ...) is Python's: for i, item in enumerate(ranking)
  ranking.forEach((person, i) => {
    html += `
      <li class="ranking-item">
        <span class="ranking-position">${i + 1}.</span>
        <span class="ranking-name">${person.name}</span>
        <span class="ranking-score">${person.average.toFixed(1)}</span>
      </li>`;
  });

  html += "</ul>";
  html += `<p style="opacity: 0.6; font-size: 0.85em;">Based on ${voterCount} votes</p>`;

  container.innerHTML = html;
}
