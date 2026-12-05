// home.js: the home page (home.html).
//
// Uses helpers that already exist:
//   script.js: PRODUCTS, loadJson, formatPrice, discountPercent, isOfferActive,
//              chooseToday, setText, signedInEmail, renderAccount
//   cart.js:   setupCart, updateCart, addItem, openCart, setCartOffer, cart
// Everything here is built from data/*.json and inserted with textContent, never innerHTML.

// ---------- Product photographs ----------

// One <img> for a product, from the "hero" photo in its JSON (4:5 portrait).
// "sizes" tells the browser how wide the picture is shown, so it picks a sharp file.
function productImage(product, sizes) {
  const img = document.createElement("img");
  img.src = product.hero.src;
  img.srcset = product.hero.srcset;
  img.sizes = sizes;
  img.width = product.hero.width;
  img.height = product.hero.height;
  img.alt = product.hero.alt;
  img.loading = "lazy";
  img.decoding = "async";
  return img;
}

// ---------- Welcome line ----------

function renderWelcome(offerIsLive) {
  const email = signedInEmail();
  if (!email) return;  // guests keep "Welcome to Daily Brew" + "Sign in"

  setText("welcome-title", "Welcome back, " + email.split("@")[0] + ".");
  setText("welcome-text", offerIsLive
    ? "Your code BREW15 takes 15% off your first order."
    : "Good to see you again.");
  const link = document.getElementById("welcome-link");
  link.textContent = "Shop cold brew";
  link.href = "./?product=classic";
}

// ---------- The range: one row per product, with Add to cart ----------

// "₹540 ₹600 10% off" (the old price and the discount only when there is one)
function priceLine(product) {
  const price = document.createElement("p");
  price.className = "item__price";
  const now = document.createElement("strong");
  now.textContent = formatPrice(product.currency, product.price);
  price.appendChild(now);

  const discount = discountPercent(product.price, product.mrp);
  if (discount > 0) {
    const mrp = document.createElement("s");
    mrp.textContent = formatPrice(product.currency, product.mrp);
    const off = document.createElement("span");
    off.className = "item__off";
    off.textContent = discount + "% off";
    price.append(mrp, off);
  }
  return price;
}

function productRow(product, index) {
  const li = document.createElement("li");
  li.className = "item";
  li.dataset.product = product.id;

  // The row's own photo, shown on phones only (wide screens use the big sticky photo).
  // --vt is the shared-element name for the page transition (see home.css).
  const photo = document.createElement("figure");
  photo.className = "item__photo";
  photo.style.setProperty("--vt", "product-" + product.id);
  photo.appendChild(productImage(product, "(min-width: 860px) 1px, 100vw"));

  const number = document.createElement("span");
  number.className = "item__index";
  number.setAttribute("aria-hidden", "true");
  number.textContent = String(index + 1).padStart(2, "0");

  // The product's name is the link to its page
  const main = document.createElement("div");
  const name = document.createElement("h3");
  name.className = "item__name";
  const link = document.createElement("a");
  link.href = "./?product=" + product.id;
  const linkText = document.createElement("span");
  linkText.textContent = product.name.replace("Daily Brew ", "");
  link.append(linkText, arrowIcon());
  name.appendChild(link);

  const tagline = document.createElement("p");
  tagline.className = "item__tagline";
  tagline.textContent = product.tagline;
  const pack = document.createElement("p");
  pack.className = "item__pack";
  pack.textContent = product.pack;
  main.append(name, tagline, pack);

  const add = document.createElement("button");
  add.className = "btn btn--secondary";
  add.type = "button";
  add.textContent = "Add to cart";
  add.setAttribute("aria-label", "Add " + product.short_name + " to cart");
  add.addEventListener("click", () => {
    updateCart(addItem(cart, product));  // from cart.js
    setText("home-status", product.short_name + " added to cart");
    openCart();
  });

  const buy = document.createElement("div");
  buy.className = "item__buy";
  buy.append(priceLine(product), add);

  // Pointer or keyboard on a row shows that product in the big picture
  li.addEventListener("mouseenter", () => showPreview(product.id));
  li.addEventListener("focusin", () => showPreview(product.id));

  li.append(photo, number, main, buy);
  return li;
}

// The drawn arrow used after a link (same drawing as in the HTML buttons)
function arrowIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "arrow");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M2 8h11M9 4l4 4-4 4");
  svg.appendChild(path);
  return svg;
}

function renderRange(products) {
  const list = document.getElementById("recommended-list");
  products.forEach((product, index) => list.appendChild(productRow(product, index)));

  // One big photo per product, stacked; showPreview() fades the right one in.
  const stage = document.getElementById("range-preview");
  for (const product of products) {
    const shot = document.createElement("div");
    shot.className = "range__shot";
    shot.dataset.product = product.id;
    shot.style.setProperty("--vt", "product-" + product.id);
    shot.appendChild(productImage(product, "(min-width: 860px) 38vw, 1px"));
    stage.appendChild(shot);
  }
  if (products.length) showPreview(products[0].id);
}

function showPreview(productId) {
  for (const shot of document.querySelectorAll(".range__shot")) {
    shot.classList.toggle("is-active", shot.dataset.product === productId);
  }
  for (const row of document.querySelectorAll(".item")) {
    row.classList.toggle("is-active", row.dataset.product === productId);
  }
}

// ---------- The offer band ----------

function renderOfferBand(offer) {
  setText("offer-title", offer.text);
  setText("offer-note", offer.note);
  setText("offer-code", offer.code);
  document.getElementById("offers").hidden = false;
  document.getElementById("nav-offers").hidden = false;

  // "Copy code" puts the code on the clipboard and says so for 2 seconds
  const copy = document.getElementById("copy-code");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(offer.code);
      copy.textContent = "Copied";
      copy.classList.add("is-copied");
      setTimeout(() => {
        copy.textContent = "Copy code";
        copy.classList.remove("is-copied");
      }, 2000);
    } catch (error) {
      copy.textContent = "Select the code to copy it";  // clipboard blocked (e.g. not https)
    }
  });
}

// ---------- Start ----------

async function startHome() {
  renderAccount();  // "Sign in", or "Hi, name" + "Sign out"
  setupCart();

  let products = [];
  try {
    products = await Promise.all(PRODUCTS.map((id) => loadJson("data/" + id + ".json")));
  } catch (error) {
    console.error(error);
    setText("home-status", "Products could not be loaded. Start the site with: python backend/server.py");
  }
  renderRange(products);

  // The offer is optional: without offer.json the page still works.
  let offerIsLive = false;
  try {
    const offer = await loadJson("data/offer.json");
    offerIsLive = isOfferActive(offer, chooseToday(new URLSearchParams(window.location.search)));
    if (offerIsLive) renderOfferBand(offer);
    setCartOffer(offer, offerIsLive);  // so the cart accepts the code
  } catch (error) {
    console.error("Offer not loaded:", error);
  }

  renderWelcome(offerIsLive);
}

startHome();
