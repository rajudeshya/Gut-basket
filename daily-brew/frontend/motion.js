// motion.js: the scroll motion on every page. No library.
//
//   1. Entrances: each [data-reveal] block gets the class "is-in" the first time
//      it scrolls into view, and style.css animates it in once.
//      [data-reveal="words"] headlines are split into words first, so they rise word by word.
//   2. The held "Cold brew in three steps" section (home page, wide screens):
//      while it sticks on screen, the active step and photograph follow the scroll.
//   3. The cart count gives a small bump whenever its number changes.
//   4. The header: turns solid after the hero, hides while scrolling down.
//   5. The phone menu button opens and closes the full-screen menu.
//
// Photograph parallax and the fade between pages are pure CSS (style.css).
// Every part checks that its markup exists first, so any page can load this file.
// Without the "js-motion" class (set by motion-start.js) nothing here hides
// or moves anything: people who prefer less motion see every block at rest.

window.motionStarted = true;
const motionOn = document.documentElement.classList.contains("js-motion");

// ---------- 1. Entrances ----------

// "Cold brew coffee" -> <span class="word"><span>Cold</span></span> <span class="word">...
// Each word is numbered (--w) so the CSS can start them one after another.
function splitWords(heading) {
  const words = heading.textContent.trim().split(/\s+/);
  heading.replaceChildren();
  words.forEach((word, index) => {
    const mask = document.createElement("span");
    mask.className = "word";
    mask.style.setProperty("--w", index);
    const inner = document.createElement("span");
    inner.textContent = word;
    mask.appendChild(inner);
    heading.append(mask, " ");  // the space keeps normal line wrapping
  });
}

function setupReveals() {
  const blocks = document.querySelectorAll("[data-reveal]");
  if (!motionOn || !("IntersectionObserver" in window)) return;

  document.querySelectorAll('[data-reveal="words"]').forEach(splitWords);

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);  // once a visit, never again on the way back
    }
  }, { rootMargin: "0px 0px -8% 0px" });

  blocks.forEach((block) => observer.observe(block));
}

// ---------- 2. The held "three steps" section ----------

function setupChapters() {
  const section = document.querySelector("[data-chapters]");
  if (!section || !motionOn) return;

  const steps = [...section.querySelectorAll(".chapter")];
  const frames = [...section.querySelectorAll(".chapters__frame")];
  const wide = window.matchMedia("(min-width: 960px)");
  let waiting = false;

  function show(index) {
    steps.forEach((step, i) => step.classList.toggle("is-active", i === index));
    frames.forEach((frame, i) => frame.classList.toggle("is-active", i === index));
  }

  // How far through the held section are we? 0 at its top, 1 when it lets go.
  function update() {
    waiting = false;
    if (!wide.matches) return show(0);  // phones: a plain list, nothing held
    const box = section.getBoundingClientRect();
    const travel = box.height - window.innerHeight;
    const progress = Math.min(1, Math.max(0, -box.top / travel));
    section.style.setProperty("--progress", progress.toFixed(3));
    show(Math.min(steps.length - 1, Math.floor(progress * steps.length)));
  }

  // Read the scroll at most once per frame.
  window.addEventListener("scroll", () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(update);
  }, { passive: true });
  wide.addEventListener("change", update);
  update();
}

// ---------- 3. Cart count bump ----------

function setupCartBump() {
  const count = document.getElementById("cart-count");
  if (!count || !motionOn) return;

  let last = count.textContent;
  new MutationObserver(() => {
    if (count.textContent === last) return;
    last = count.textContent;
    count.classList.remove("is-bumped");
    void count.offsetWidth;  // restart the animation if it is still running
    count.classList.add("is-bumped");
  }).observe(count, { childList: true, characterData: true, subtree: true });
}

// ---------- 4. Header state ----------

// .site-header--over (transparent over a dark hero) gets .is-solid once the hero is scrolled past.
// Every header gets .is-hidden while the visitor scrolls down, and loses it when they scroll up.
function setupHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  const over = header.classList.contains("site-header--over");
  const hero = document.querySelector("[data-hero]") || document.querySelector(".hero");
  const cart = document.getElementById("cart");
  let lastY = window.scrollY;
  let waiting = false;

  function menuOrCartOpen() {
    return document.documentElement.classList.contains("is-menu-open") || (cart && cart.open);
  }

  function update() {
    waiting = false;
    const y = window.scrollY;

    if (over) {
      // solid once we are past (hero height - header height); 40px if there is no hero
      const solidAt = hero ? hero.offsetHeight - header.offsetHeight : 40;
      header.classList.toggle("is-solid", y > Math.max(solidAt, 40));
    }

    // hide on the way down past 200px, show on the way up (ignore tiny jitters)
    if (menuOrCartOpen() || y < 200) {
      header.classList.remove("is-hidden");
    } else if (y > lastY + 4) {
      header.classList.add("is-hidden");
    } else if (y < lastY - 4) {
      header.classList.remove("is-hidden");
    }
    lastY = y;
  }

  // Read the scroll at most once per frame.
  window.addEventListener("scroll", () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(update);
  }, { passive: true });
  update();
}

// ---------- 5. Phone menu ----------

function setupMenu() {
  const button = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".switcher");
  if (!button || !menu) return;

  function setOpen(open) {
    menu.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
    document.documentElement.classList.toggle("is-menu-open", open);  // locks page scroll (style.css)
    if (open) document.querySelector(".site-header")?.classList.remove("is-hidden");
  }

  button.addEventListener("click", () => setOpen(button.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);  // a link was chosen
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) {
      setOpen(false);
      button.focus();
    }
  });
  // growing the window to desktop width closes the phone menu
  window.matchMedia("(min-width: 860px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

setupReveals();
setupChapters();
setupCartBump();
setupHeader();
setupMenu();
