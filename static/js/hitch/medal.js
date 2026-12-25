// static/js/hitch/medal.js
//
// ONE JOB: draw a gold, silver or bronze medal as an inline SVG.
//
// SVG is a picture written as text (shapes with coordinates), so it
// stays sharp at any size and needs no image files. The server decides
// who gets which medal (functions/api/hitch.js); this only draws it.

// [light, middle, dark] shades for the shiny gradient and the outline.
const COLORS = {
  gold: ["#fbe8a6", "#d4a017", "#8a6500"],
  silver: ["#ffffff", "#b9bcc2", "#6e7178"],
  bronze: ["#f6c79b", "#c0712f", "#7a4116"],
};

const PLACE = { gold: "1", silver: "2", bronze: "3" };
const LABEL = { gold: "Gold medal: first to marry", silver: "Silver medal: second to marry", bronze: "Bronze medal: third to marry" };

// Returns a <span class="wc-medal"> holding the SVG, or null when
// kind is null (4th wedding onwards get no medal).
export function medalElement(kind) {
  if (!COLORS[kind]) return null;
  const [light, mid, dark] = COLORS[kind];

  const span = document.createElement("span");
  span.className = "wc-medal";
  span.setAttribute("role", "img");
  span.setAttribute("aria-label", LABEL[kind]);
  span.title = LABEL[kind];

  // Safe to use innerHTML here: everything in this string is fixed
  // text from this file, never anything a person typed.
  span.innerHTML = `
    <svg viewBox="0 0 40 54" width="46" height="62" aria-hidden="true">
      <defs>
        <radialGradient id="medal-${kind}" cx="35%" cy="35%" r="75%">
          <stop offset="0" stop-color="${light}"/>
          <stop offset="0.55" stop-color="${mid}"/>
          <stop offset="1" stop-color="${dark}"/>
        </radialGradient>
      </defs>
      <!-- two ribbon tails -->
      <path d="M7 0h10l7 21H14z" fill="#b03a48"/>
      <path d="M33 0H23l-7 21h10z" fill="#2f4f8f"/>
      <!-- the medal -->
      <circle cx="20" cy="35" r="16" fill="url(#medal-${kind})" stroke="${dark}" stroke-width="1.5"/>
      <circle cx="20" cy="35" r="11.5" fill="none" stroke="${light}" stroke-opacity="0.8"/>
      <!-- dominant-baseline="central" centres the digit on y=35 (the
           disc's centre). lining-nums: Cormorant's default "old-style"
           digits drop 3, 4, 5, 7 and 9 below the line, like the tail of
           a "g"; lining digits all sit at the same height. -->
      <text x="20" y="35.5" text-anchor="middle" dominant-baseline="central"
            font-family="Cormorant Garamond, Georgia, serif" font-size="16" font-weight="700"
            style="font-variant-numeric: lining-nums; font-feature-settings: 'lnum' 1"
            fill="${dark}">${PLACE[kind]}</text>
    </svg>`;
  return span;
}
