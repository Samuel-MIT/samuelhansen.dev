// static/js/hitch/dom.js   (used by /hitch and /hitchcontrols)
//
// ONE JOB: a tiny helper for building page elements.
//
//   el("div", "hc-name", "Eli")
// makes   <div class="hc-name">Eli</div>
//
// The text goes in as .textContent, never as HTML, so a spouse name
// like "<b>Jo</b>" shows up as those literal characters instead of
// being run as HTML. That is why the controls page builds elements
// this way rather than gluing HTML strings together.

export function el(tag, className = "", text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

// A <button type="button"> (the type stops it from submitting a form).
export function button(text, className, onClick) {
  const b = el("button", className, text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}
