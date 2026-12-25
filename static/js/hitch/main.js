// static/js/hitch/main.js
//
// The entry point for the /hitch page, like if __name__ == "__main__":
// in Python. layouts/_partials/extend_head.html loads this file with
// type="module", which is what allows the "import" lines below.
//
// It wires the pieces together and does nothing else:
//   api.js         -> get the data from our server
//   cards.js       -> draw the wedding cards (with medals)
//   ranking.js     -> draw the list
//   chart.js       -> draw the "raw votes per person" bar chart
//   leaderboard.js -> draw the "prediction leaderboard" (points)

import { fetchHitchData } from "./api.js";
import { renderCards } from "./cards.js";
import { renderRanking } from "./ranking.js";
import { renderChart } from "./chart.js";
import { renderLeaderboard } from "./leaderboard.js";

async function main() {
  const cardsBox = document.getElementById("hitch-cards");
  const rankingBox = document.getElementById("hitch-rankings");
  const chartBox = document.getElementById("hitch-chart");
  const leaderboardBox = document.getElementById("hitch-leaderboard");

  let data;
  try {
    data = await fetchHitchData();
    renderCards(cardsBox, data.marriages);
    renderRanking(rankingBox, data.ranking, data.voterCount);
    renderLeaderboard(leaderboardBox, data.leaderboard);
  } catch (error) {
    rankingBox.innerHTML =
      '<p class="rankings-error">could not load rankings. try refreshing the page.</p>';
    // Visible in the browser: right-click -> Inspect -> Console.
    console.error("Failed to load Hitch data:", error);
    return;
  }

  // The chart depends on Chart.js from a CDN. If that fails to load,
  // hide the chart but keep everything else on the page working.
  try {
    renderChart(chartBox, data.distribution);
  } catch (error) {
    chartBox.hidden = true;
    console.error("Failed to draw the chart:", error);
  }
}

main();
