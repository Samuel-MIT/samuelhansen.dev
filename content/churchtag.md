---
title: "Church Tag"
summary: "Laser tag queue"
type: "churchtag"
---

<!-- Stats bar: wait time and match timer. JS updates the values
     every second. The boxes are visible immediately with placeholder
     text so there's no layout shift when JS loads. -->
<div id="ct-stats" class="ct-stats">
  <div class="ct-stat-box">
    <span class="ct-stat-label">New Player Wait Time</span>
    <span class="ct-stat-value" id="ct-wait">--</span>
  </div>
  <div class="ct-stat-box">
    <span class="ct-stat-label">Match timer</span>
    <span class="ct-stat-value" id="ct-match-timer">--</span>
  </div>
</div>

<!-- Floor plan and rules. Tapping the image opens it full-size
     in a new tab — useful on a phone where pinch-zoom doesn't
     work well inside a scrollable page. -->
<div class="ct-info">
  <a href="/files/Floor_plans.png" target="_blank" class="ct-rules-btn">🗺️ Floor Plans</a>
  <a href="/files/Rules.pdf" target="_blank" class="ct-rules-btn">📋 View Rules</a>
</div>

<!-- Signup form — JS fills this in -->
<div id="churchtag-signup">
  <p>Loading...</p>
</div>

<!-- Queue list — JS fills this in -->
<div id="churchtag-queue">
  <p>Loading the queue...</p>
</div>
