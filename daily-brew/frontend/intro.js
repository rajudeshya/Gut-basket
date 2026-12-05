// intro.js: the first-visit splash on the home page.
//
// The splash is the first phase of the hero, not a second video. The hero's own
// roast ground shows first, then the video (already playing underneath) is
// revealed by a circle that bursts up from the bottom centre.
//
//   0.0 s  roast screen, the circles of the mark draw in, the name fades up (CSS)
//   0.6 s  "is-intro-reveal": the video bursts open, the mark fades
//   1.3 s  "is-intro-text":   the headline words rise, then the buttons and facts
//   2.2 s  the intro ends: scroll unlocks, every intro class is removed
//
// All the looks live in home.css. This file only switches classes on <html>.
// The head of home.html set "is-intro" before the first paint (so nothing flashes).
// It never plays with reduced motion, data saver, or a second visit in the same session.
// Click, tap, Escape or any key jumps straight to the end state.

(function () {
  const root = document.documentElement;
  if (!root.classList.contains("is-intro")) return;  // not this visit

  window.introStarted = true;  // tells the 3-second safety timer in the head that we are running
  try { sessionStorage.setItem("dailybrew.introSeen", "yes"); } catch (error) { /* private mode: it just plays again next time */ }

  const timers = [];

  // The end state: remove every intro class. The page scroll unlocks at once.
  function endIntro() {
    timers.forEach(clearTimeout);
    root.classList.remove("is-intro", "is-intro-reveal", "is-intro-text");
    window.removeEventListener("pointerdown", endIntro);
    window.removeEventListener("keydown", endIntro);
  }

  timers.push(setTimeout(() => root.classList.add("is-intro-reveal"), 600));
  timers.push(setTimeout(() => root.classList.add("is-intro-text"), 1300));
  timers.push(setTimeout(endIntro, 2200));
  timers.push(setTimeout(endIntro, 3000));  // safety net: never lock the page longer than 3 s

  // Skip: click, tap, or any key (Escape included)
  window.addEventListener("pointerdown", endIntro);
  window.addEventListener("keydown", endIntro);
})();
