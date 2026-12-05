// cart.js: the shopping cart. It is kept in this browser (localStorage), so it is
// shared by every product page and survives a reload.
//
// Loaded before script.js. The page parts use setText() and formatPrice() from
// script.js; the pure helpers at the top need nothing and are tested in Node.
//
// Prices and delivery follow the knowledge base (kb/knowledge.json):
//   kb-012  free delivery on orders above ₹499, one coupon per order
//   kb-014  ₹49 delivery for orders below ₹499

const CART_KEY = "dailybrew.cart";
const MAX_QUANTITY = 10;          // per product, so a slip of the finger can't order 99
const FREE_DELIVERY_FROM = 499;   // cart value (before the coupon) that gets free delivery
const DELIVERY_FEE = 49;

// ---------- Pure helpers (no page access, easy to test) ----------

// A cart is { items: [{ id, name, pack, price, currency, quantity }], coupon: "BREW15" or null }.
function emptyCart() {
  return { items: [], coupon: null };
}

// Add one of a product. Returns a new cart; the old one is not changed.
function addItem(cart, product) {
  const items = cart.items.map((item) => ({ ...item }));
  const existing = items.find((item) => item.id === product.id);
  if (existing) {
    existing.quantity = Math.min(existing.quantity + 1, MAX_QUANTITY);
  } else {
    items.push({
      id: product.id,
      name: product.name,
      pack: product.pack,
      price: product.price,
      currency: product.currency,
      quantity: 1,
    });
  }
  return { ...cart, items };
}

// Change a quantity by +1 or -1. Dropping to 0 removes the product.
function changeQuantity(cart, id, change) {
  const items = cart.items
    .map((item) => item.id === id
      ? { ...item, quantity: Math.min(item.quantity + change, MAX_QUANTITY) }
      : item)
    .filter((item) => item.quantity > 0);
  return { ...cart, items };
}

function removeItem(cart, id) {
  return { ...cart, items: cart.items.filter((item) => item.id !== id) };
}

// How many things are in the cart: 2 Classic + 1 Instant = 3.
function itemCount(cart) {
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

// The money: subtotal, coupon discount, delivery and what the customer pays.
function cartTotals(cart, couponPercent) {
  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = Math.round((subtotal * couponPercent) / 100);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery };
}

// Check a typed coupon code against the offer in data/offer.json.
// offerActive says whether today is inside the offer's dates.
function checkCoupon(code, offer, offerActive) {
  const typed = code.trim().toUpperCase();
  if (!typed) return { ok: false, message: "Enter a coupon code." };
  if (!offer || typed !== offer.code.toUpperCase()) return { ok: false, message: "That code isn't valid." };
  if (!offerActive) return { ok: false, message: offer.code + " has expired." };
  return { ok: true, message: offer.code + " applied: " + offer.discount_percent + "% off." };
}

// ---------- The cart panel on the page ----------

let cart = emptyCart();
let cartOffer = null;        // data/offer.json, once script.js has loaded it
let cartOfferActive = false;

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    if (saved && Array.isArray(saved.items)) return saved;
  } catch (error) {
    // a broken saved cart is not worth an error page: start empty
  }
  return emptyCart();
}

// The coupon only counts while it matches a live offer.
function couponPercent() {
  const live = cartOffer && cartOfferActive && cart.coupon === cartOffer.code;
  return live ? cartOffer.discount_percent : 0;
}

function updateCart(newCart) {
  cart = newCart;
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderCart();
}

function money(amount) {
  const currency = cart.items.length ? cart.items[0].currency : "₹";
  return formatPrice(currency, amount);
}

// One product row: name, pack, line total, then − 2 + and Remove.
function cartRow(item) {
  const li = document.createElement("li");
  li.className = "cart-item";

  const name = document.createElement("p");
  name.className = "cart-item__name";
  name.textContent = item.name;

  const total = document.createElement("p");
  total.className = "cart-item__total";
  total.textContent = formatPrice(item.currency, item.price * item.quantity);

  const meta = document.createElement("p");
  meta.className = "cart-item__meta";
  meta.textContent = item.pack + " · " + formatPrice(item.currency, item.price) + " each";

  const controls = document.createElement("div");
  controls.className = "cart-item__controls";

  const qty = document.createElement("div");
  qty.className = "qty";
  const less = document.createElement("button");
  less.type = "button";
  less.textContent = "−";
  less.setAttribute("aria-label", "One less " + item.name);
  less.addEventListener("click", () => updateCart(changeQuantity(cart, item.id, -1)));
  const value = document.createElement("span");
  value.className = "qty__value";
  value.textContent = item.quantity;
  const more = document.createElement("button");
  more.type = "button";
  more.textContent = "+";
  more.setAttribute("aria-label", "One more " + item.name);
  more.disabled = item.quantity >= MAX_QUANTITY;
  more.addEventListener("click", () => updateCart(changeQuantity(cart, item.id, 1)));
  qty.append(less, value, more);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "cart-item__remove";
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", "Remove " + item.name);
  remove.addEventListener("click", () => updateCart(removeItem(cart, item.id)));

  controls.append(qty, remove);
  li.append(name, total, meta, controls);
  return li;
}

function renderCart() {
  const count = itemCount(cart);
  setText("cart-count", count);
  document.getElementById("cart-open")
    .setAttribute("aria-label", "Cart, " + count + (count === 1 ? " item" : " items"));

  const list = document.getElementById("cart-items");
  list.replaceChildren(...cart.items.map(cartRow));

  const isEmpty = cart.items.length === 0;
  document.getElementById("cart-empty").hidden = !isEmpty;
  document.getElementById("cart-summary").hidden = isEmpty;
  if (isEmpty) return;

  const totals = cartTotals(cart, couponPercent());
  setText("cart-subtotal", money(totals.subtotal));
  document.getElementById("cart-discount-row").hidden = totals.discount === 0;
  setText("cart-discount-label", "Coupon " + (cart.coupon || ""));
  setText("cart-discount", "−" + money(totals.discount));
  setText("cart-delivery", totals.delivery === 0 ? "Free" : money(totals.delivery));
  setText("cart-total", money(totals.total));
  setText("cart-delivery-hint", totals.delivery === 0
    ? ""
    : "Add " + money(FREE_DELIVERY_FROM - totals.subtotal) + " more for free delivery.");
}

function openCart() {
  setText("cart-message", "");
  document.getElementById("cart").showModal();
}

function showCouponStatus(result) {
  const status = document.getElementById("coupon-status");
  status.textContent = result.message;
  status.className = "coupon__status " + (result.ok ? "is-ok" : "is-error");
}

// Called by script.js once offer.json is loaded, so the coupon can be checked.
function setCartOffer(offer, isActive) {
  cartOffer = offer;
  cartOfferActive = isActive;
  renderCart();
}

// Called once by script.js when the page starts.
function setupCart() {
  cart = loadCart();
  renderCart();

  const panel = document.getElementById("cart");
  document.getElementById("cart-open").addEventListener("click", openCart);
  document.getElementById("cart-close").addEventListener("click", () => panel.close());
  document.getElementById("cart-keep-shopping").addEventListener("click", () => panel.close());
  // a click on the dark area outside the panel closes it too
  panel.addEventListener("click", (event) => {
    if (event.target === panel) panel.close();
  });

  document.getElementById("coupon-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = checkCoupon(document.getElementById("coupon-code").value, cartOffer, cartOfferActive);
    showCouponStatus(result);
    if (result.ok) updateCart({ ...cart, coupon: cartOffer.code });
  });

  document.getElementById("place-order").addEventListener("click", () => {
    updateCart(emptyCart());
    showCouponStatus({ ok: true, message: "" });
    document.getElementById("coupon-code").value = "";
    setText("cart-message", "Order placed. This is a demo, so no payment was taken and nothing will ship.");
  });
}

// In Node (tests) export the pure helpers; in the browser script.js calls setupCart().
if (typeof window === "undefined") {
  module.exports = { emptyCart, addItem, changeQuantity, removeItem, itemCount, cartTotals, checkCoupon };
}
