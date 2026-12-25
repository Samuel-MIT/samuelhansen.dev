// static/js/hitch/main.js
//
// The entry point for the /hitch page, like if __name__ == "__main__":
// in Python. layouts/_partials/extend_head.html loads this file with
// type="module", which is what allows the "import" lines below.
//
// It wires the pieces together and does nothing else:
//   api.js     -> get the data from our server
//   cards.js   -> draw the wedding cards (with medals)
//   ranking.js -> draw the list
// Later stages add chart.js and leaderboard.js here.

import { fetchHitchData } from "./api.js";
import { renderCards } from "./cards.js";
import { renderRanking } from "./ranking.js";

async function main() {
  const cardsBox = document.getElementById("hitch-cards");
  const rankingBox = document.getElementById("hitch-rankings");

  try {
    const data = await fetchHitchData();
    renderCards(cardsBox, data.marriages);
    renderRanking(rankingBox, data.ranking, data.voterCount);
  } catch (error) {
    rankingBox.innerHTML =
      '<p class="rankings-error">Could not load rankings. Try refreshing the page.</p>';
    // Visible in the browser: right-click -> Inspect -> Console.
    console.error("Failed to load Hitch data:", error);
  }
}

main();
