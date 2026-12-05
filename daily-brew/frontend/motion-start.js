// motion-start.js: loaded in <head>, before the page is drawn.
//
// It marks the page with the class "js-motion" so style.css can hide the blocks
// that motion.js will bring in as they scroll into view. Visitors who asked their
// system for less motion never get the class, so for them everything simply shows.

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("js-motion");

  // Safety net: if motion.js never runs (blocked or failed to load),
  // take the class off again so no content stays hidden.
  setTimeout(() => {
    if (!window.motionStarted) document.documentElement.classList.remove("js-motion");
  }, 3000);
}
