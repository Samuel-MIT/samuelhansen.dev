// static/js/hitch/chart.js
//
// ONE JOB: draw the "raw votes per person" bar chart on /hitch.
//
// The drawing is done by Chart.js, a library loaded from a CDN in
// layouts/_partials/extend_head.html. Like Cropper.js on the controls
// page, it is an old-style script, so we use the global name "Chart"
// it creates instead of importing it.
//
// The chart works like the Google Forms summary chart:
//   - along the bottom: each friend
//   - for each friend, a group of bars, one per place (1st ... Never marry)
//   - bar height: how many voters put that friend in that place
//   - hover a bar to see its count; click a legend entry to hide it
//
// distribution comes from the server (see distribution.js):
//   { places: ["1st", ...], people: [ { name, counts: [...] }, ... ] }

import { el } from "./dom.js";

// Colours for the places: 1st is gold, later places shift through
// green and blue to purple, so the order reads at a glance.
// "Never marry" (the last one) is grey.
// hsl(hue, saturation, lightness): hue 45 = gold, 265 = purple.
function placeColor(index, total) {
  if (index === total - 1) return "#9e9e9e";
  const fraction = index / Math.max(total - 2, 1); // 0 for 1st, 1 for Last
  const hue = 45 + fraction * (265 - 45);
  return `hsl(${hue}, 70%, 55%)`;
}

// Names along the bottom of the chart use lowercase first names only,
// so "Ben Mcguire" shows as "ben" and the labels stay short. If two
// people ever share a first name, both keep their full names so they
// can be told apart. The hover box always shows the full name.
function shortNames(names) {
  names = names.map((name) => name.toLowerCase());
  const first = names.map((name) => name.split(" ")[0]);
  // Python: [f if first.count(f) == 1 else n for f, n in zip(first, names)]
  return first.map((f, i) => (first.filter((x) => x === f).length === 1 ? f : names[i]));
}

export function renderChart(container, distribution) {
  if (!distribution || distribution.people.length === 0) {
    container.hidden = true;
    return;
  }

  // Use the theme's own colours so the chart suits light and dark mode.
  const style = getComputedStyle(document.body);
  const textColor = style.getPropertyValue("--secondary").trim() || "#888";
  const gridColor = style.getPropertyValue("--border").trim() || "#ddd";

  // A heading, then the chart. The chart sits in a box that scrolls
  // sideways on phones instead of squashing 180+ bars onto one screen
  // (the widths are in static/css/hitch.css).
  const scroller = el("div", "hitch-chart-scroll");
  const inner = el("div", "hitch-chart-inner");
  const canvas = el("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Bar chart of how many people put each friend in each place");
  inner.append(canvas);
  scroller.append(inner);
  container.replaceChildren(el("h3", "hitch-section-title", "raw votes per person (tap a column to see total)"), scroller);
  container.hidden = false;

  const { places, people } = distribution;

  new Chart(canvas, {
    type: "bar",
    data: {
      labels: shortNames(people.map((person) => person.name)),
      // One "dataset" per place. Each holds that place's count for every
      // friend, in the same order as labels.
      // Python: [{"label": place, "data": [p["counts"][i] for p in people]} for i, place in enumerate(places)]
      datasets: places.map((place, i) => ({
        label: place.toLowerCase(), // "Last" -> "last", "Never marry" -> "never marry"
        data: people.map((person) => person.counts[i]),
        backgroundColor: placeColor(i, places.length),
        borderRadius: 2,
        categoryPercentage: 0.85, // how much of each friend's slot the group fills
        barPercentage: 0.95, // how much of its share each bar fills
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false, // fill the box's height (set in hitch.css)
      interaction: { mode: "nearest", intersect: true },
      plugins: {
        legend: {
          position: "top",
          labels: { color: textColor, boxWidth: 12, font: { size: 11 } },
        },
        tooltip: {
          callbacks: {
            title: (items) => people[items[0].dataIndex].name.toLowerCase(), // full name
            label: (item) => {
              const votes = item.parsed.y;
              return `${item.dataset.label}: ${votes} ${votes === 1 ? "vote" : "votes"}`;
            },
          },
        },
      },
      scales: {
        x: { ticks: { color: textColor }, grid: { display: false } },
        y: {
          beginAtZero: true,
          ticks: { color: textColor, precision: 0 }, // whole numbers only
          grid: { color: gridColor },
          title: { display: true, text: "votes", color: textColor },
        },
      },
    },
  });
}
