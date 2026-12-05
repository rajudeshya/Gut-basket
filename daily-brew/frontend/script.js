// script.js: builds the product page from JSON and shows the offer banner by date.
//
// URL options:
//   ?product=hazelnut          show another product (same template, different JSON)
//   ?today=2027-01-05          pretend today is this date, to test the banner
//
// All text from the JSON is inserted with textContent, never innerHTML,
// so nothing in the data can run as HTML or script.

// Only these products can be loaded. This stops ?product=../something from
// fetching any other file.
const PRODUCTS = ["classic", "hazelnut", "beans", "instant"];
const DEFAULT_PRODUCT = "classic";

// Where login.js remembers who signed in, or that this visitor chose
// "Continue as guest" (same keys in both files).
const USER_KEY = "dailybrew.user";
const GUEST_KEY = "dailybrew.guest";

// ---------- Pure helpers (no page access, easy to test) ----------

// Discount is calculated from the prices, never typed in by hand.
function discountPercent(price, mrp) {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

// Average star rating, rounded to 1 decimal: [5, 4, 5] -> 4.7
function averageRating(reviews) {
  if (!reviews.length) return 0;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return Math.round((total / reviews.length) * 10) / 10;
}

// Indian number format: 1200 -> "1,200"
function formatPrice(currency, amount) {
  return currency + amount.toLocaleString("en-IN");
}

// The banner is shown from start_date to end_date, both included.
// The dates in offer.json carry a timezone (+05:30), so every visitor
// sees the same start and end moment.
function isOfferActive(offer, now) {
  const start = new Date(offer.start_date);
  const end = new Date(offer.end_date);
  if (isNaN(start) || isNaN(end)) return false; // bad dates: stay hidden
  return now >= start && now <= end;
}

// Which product to show: from ?product=..., or the default.
function chooseProduct(params) {
  const requested = params.get("product");
  return PRODUCTS.includes(requested) ? requested : DEFAULT_PRODUCT;
}

// "Today", or the test date from ?today=YYYY-MM-DD (noon India time).
function chooseToday(params) {
  const testDate = params.get("today");
  if (testDate && /^\d{4}-\d{2}-\d{2}$/.test(testDate)) {
    return new Date(testDate + "T12:00:00+05:30");
  }
  return new Date();
}

// ---------- Page building ----------

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

// Fill a <ul> or <ol> with one <li> per string.
function fillList(id, items) {
  const list = document.getElementById(id);
  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  }
}

// FAQs are a definition list: question (<dt>) followed by its answer (<dd>).
// Only 4 questions, so all answers stay visible instead of hiding in accordions.
function renderFaqs(faqs) {
  const list = document.getElementById("product-faqs");
  for (const faq of faqs) {
    const item = document.createElement("div");
    item.className = "faq__item";
    const question = document.createElement("dt");
    question.textContent = faq.question;
    const answer = document.createElement("dd");
    answer.textContent = faq.answer;
    item.append(question, answer);
    list.appendChild(item);
  }
}

function renderReviews(reviews) {
  const average = averageRating(reviews);
  setText("reviews-summary", average + " out of 5, from " + reviews.length + " reviews");

  const list = document.getElementById("product-reviews");
  reviews.forEach((review, index) => {
    const li = document.createElement("li");
    // The first review is set large as a pull-quote; the rest sit in a row below it.
    li.className = index === 0 ? "review review--lead" : "review";

    const stars = document.createElement("p");
    stars.className = "review__stars";
    stars.textContent = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
    stars.setAttribute("aria-label", review.rating + " out of 5 stars");

    const text = document.createElement("p");
    text.className = "review__text";
    text.textContent = review.text;

    const name = document.createElement("p");
    name.className = "review__name";
    name.textContent = review.name;

    li.append(stars, text, name);
    list.appendChild(li);
  });
}

function renderProduct(product) {
  document.title = product.name;
  // The brand is already in the header and logo, so the big heading drops it:
  // "Daily Brew Classic Cold Brew" is shown as "Classic Cold Brew".
  setText("product-name", product.name.replace(/^Daily Brew\s+/, ""));
  setText("product-tagline", product.tagline);
  setText("product-pack", product.pack);
  setText("product-price", formatPrice(product.currency, product.price));

  const discount = discountPercent(product.price, product.mrp);
  if (discount > 0) {
    setText("product-mrp", formatPrice(product.currency, product.mrp));
    setText("product-discount", discount + "% off");
  }

  fillList("product-benefits", product.benefits);
  setText("product-ingredients", product.ingredients);
  renderPhoto(product.photo);
  fillList("product-serve", product.how_to_serve);
  renderFaqs(product.faqs);
  renderReviews(product.reviews);

  renderHero(product);

  // Mark the current product in the switcher.
  for (const link of document.querySelectorAll(".switcher a")) {
    if (link.dataset.product === product.id) link.setAttribute("aria-current", "page");
  }

  document.getElementById("product").setAttribute("aria-busy", "false");
}

// The big photograph in the hero, from "hero" in the product's JSON.
// The view-transition-name matches the same product's image on the home page,
// so the browser glides the photo from one page to the other.
function renderHero(product) {
  const hero = product.hero;
  if (!hero) return;
  const img = document.getElementById("product-hero-img");
  img.src = hero.src;
  img.srcset = hero.srcset || "";
  img.width = hero.width;
  img.height = hero.height;
  img.alt = hero.alt;
  img.style.viewTransitionName = "product-" + product.id;
}

// The photograph beside "How to serve", from "photo" in the product's JSON.
// A product without one keeps the photograph already in index.html.
function renderPhoto(photo) {
  if (!photo) return;
  const img = document.getElementById("product-photo");
  img.src = photo.src;
  img.srcset = photo.srcset || "";
  img.width = photo.width;
  img.height = photo.height;
  img.alt = photo.alt;
}

function signedInEmail() {
  return localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
}

// The shop opens on the sign-in page first, unless this visitor has signed in
// or chose "Continue as guest". The current ?product=... goes along as ?next=,
// so the visitor comes back to the same product afterwards.
function needsSignIn() {
  return !signedInEmail() && !sessionStorage.getItem(GUEST_KEY);
}

// Header account link. Demo sign-in only (see login.js): the email is kept in
// this browser, so "signing out" just forgets it.
function renderAccount() {
  const email = signedInEmail();
  if (!email) return;  // guests keep the "Sign in" link

  setText("account-greeting", "Hi, " + email.split("@")[0]);
  const link = document.getElementById("account-link");
  link.textContent = "Sign out";
  link.href = "./";
  // Phones show a second "Sign in" link inside the menu; it is not needed once signed in.
  for (const extra of document.querySelectorAll(".switcher__signin")) extra.hidden = true;
  link.addEventListener("click", (event) => {
    event.preventDefault();
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    window.location.reload();  // back to the sign-in page
  });
}

function renderOffer(offer, today) {
  if (!isOfferActive(offer, today)) return; // banner stays hidden
  setText("offer-text", offer.text);
  setText("offer-code", offer.code);
  setText("offer-note", offer.note);
  const banner = document.getElementById("offer-banner");
  banner.hidden = false;
  // The hero is as tall as the screen minus the ribbon, so tell the CSS how tall it is.
  document.documentElement.style.setProperty("--ribbon", banner.offsetHeight + "px");
}

function showError(message) {
  const box = document.getElementById("load-error");
  box.textContent = message;
  box.hidden = false;
  document.getElementById("product").hidden = true;
}

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path + " returned " + response.status);
  return response.json();
}

async function start() {
  if (needsSignIn()) {
    window.location.replace("login.html?next=" + encodeURIComponent(window.location.search));
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const productId = chooseProduct(params);
  renderAccount();
  setupCart();  // from cart.js

  let product;
  try {
    product = await loadJson("data/" + productId + ".json");
    renderProduct(product);
  } catch (error) {
    console.error(error);
    showError("This product could not be loaded. If you opened the file directly, " +
              "start a local server instead: python -m http.server 8000");
    return;
  }

  const addButton = document.getElementById("add-to-cart");
  const addLabel = addButton.querySelector(".btn__label");
  let restoreTimer;
  addButton.addEventListener("click", () => {
    updateCart(addItem(cart, product));  // from cart.js
    setText("cart-status", "Added to cart");
    openCart();

    // Say "Added ✓" on the button for 1.5 seconds, then put the old label back.
    // data-label is the copy the hover slide uses, so it changes with the text.
    addLabel.textContent = "Added ✓";
    addLabel.dataset.label = "Added ✓";
    clearTimeout(restoreTimer);
    restoreTimer = setTimeout(() => {
      addLabel.textContent = "Add to cart";
      addLabel.dataset.label = "Add to cart";
    }, 1500);
  });

  // The banner is optional: if offer.json fails, the product page still works.
  try {
    const offer = await loadJson("data/offer.json");
    const today = chooseToday(params);
    renderOffer(offer, today);
    setCartOffer(offer, isOfferActive(offer, today));  // so the cart can accept the code
  } catch (error) {
    console.error("Offer not loaded:", error);
  }
}

// Run in the browser; in Node (tests) just export the pure helpers.
// home.html also loads this file for its helpers, but has no product to show.
if (typeof window !== "undefined") {
  if (document.getElementById("product")) start();
} else {
  module.exports = { discountPercent, averageRating, formatPrice, isOfferActive, chooseProduct, chooseToday };
}
