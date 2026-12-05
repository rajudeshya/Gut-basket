// test_script.js: checks the discount maths, rating average, offer-banner dates,
// the sign-in checks and the cart. No browser needed.
// Run from the daily-brew/ folder:  node frontend/test_script.js
const assert = require("assert");
const { discountPercent, averageRating, formatPrice, isOfferActive, chooseProduct, chooseToday } = require("./script.js");
const { validateLogin, checkCredentials, pageAfterSignIn } = require("./login.js");
const { emptyCart, addItem, changeQuantity, removeItem, itemCount, cartTotals, checkCoupon } = require("./cart.js");

// the real product files, so the cart tests use real prices
const classic = require("./data/classic.json");
const instant = require("./data/instant.json");

const offer = { start_date: "2026-11-25T00:00:00+05:30", end_date: "2026-12-31T23:59:59+05:30" };

const tests = {
  "discount: Classic 540 of 600 is 10%": () => assert.strictEqual(discountPercent(540, 600), 10),
  "discount: Hazelnut 570 of 640 is 11%": () => assert.strictEqual(discountPercent(570, 640), 11),
  "discount: no MRP or price above MRP gives 0": () => {
    assert.strictEqual(discountPercent(540, undefined), 0);
    assert.strictEqual(discountPercent(700, 600), 0);
  },
  "rating: average of 5, 4, 5 is 4.7; no reviews gives 0": () => {
    assert.strictEqual(averageRating([{ rating: 5 }, { rating: 4 }, { rating: 5 }]), 4.7);
    assert.strictEqual(averageRating([]), 0);
  },
  "price format uses Indian commas": () => assert.strictEqual(formatPrice("₹", 120000), "₹1,20,000"),
  "banner: shown inside the date range": () =>
    assert.strictEqual(isOfferActive(offer, new Date("2026-12-02T12:00:00+05:30")), true),
  "banner: shown on the very first second": () =>
    assert.strictEqual(isOfferActive(offer, new Date("2026-11-25T00:00:00+05:30")), true),
  "banner: shown on the last second (end date included)": () =>
    assert.strictEqual(isOfferActive(offer, new Date("2026-12-31T23:59:59+05:30")), true),
  "banner: hidden one second after the end": () =>
    assert.strictEqual(isOfferActive(offer, new Date("2027-01-01T00:00:00+05:30")), false),
  "banner: hidden before the start": () =>
    assert.strictEqual(isOfferActive(offer, new Date("2026-11-24T23:59:59+05:30")), false),
  "banner: hidden when dates are invalid": () =>
    assert.strictEqual(isOfferActive({ start_date: "soon", end_date: "later" }, new Date()), false),
  "product: unknown or unsafe names fall back to classic": () => {
    assert.strictEqual(chooseProduct(new URLSearchParams("product=hazelnut")), "hazelnut");
    assert.strictEqual(chooseProduct(new URLSearchParams("product=../../.env")), "classic");
    assert.strictEqual(chooseProduct(new URLSearchParams("")), "classic");
  },
  "test date: ?today= is read, junk is ignored": () => {
    assert.strictEqual(chooseToday(new URLSearchParams("today=2027-01-05")).toISOString(), "2027-01-05T06:30:00.000Z");
    const before = Date.now();
    assert.ok(chooseToday(new URLSearchParams("today=tomorrow")).getTime() >= before);
  },
  "sign-in: empty fields each get a message": () => {
    const errors = validateLogin(" ", "");
    assert.strictEqual(errors.loginId, "Enter your login ID.");
    assert.strictEqual(errors.password, "Enter your password.");
    assert.deepStrictEqual(validateLogin("demo", "anything"), {});
  },
  "sign-in: only the demo account gets in": () => {
    assert.strictEqual(checkCredentials("demo", "brew1234"), true);
    assert.strictEqual(checkCredentials("  Demo ", "brew1234"), true);   // ID ignores case and spaces
    assert.strictEqual(checkCredentials("demo", "Brew1234"), false);     // password does not
    assert.strictEqual(checkCredentials("admin", "brew1234"), false);
  },
  "sign-in: returns to the product asked for, never to another site": () => {
    assert.strictEqual(pageAfterSignIn("?product=hazelnut"), "./?product=hazelnut");
    assert.strictEqual(pageAfterSignIn(""), "./");
    assert.strictEqual(pageAfterSignIn(null), "./");
    assert.strictEqual(pageAfterSignIn("https://evil.example"), "./");
    assert.strictEqual(pageAfterSignIn("?x=//evil.example"), "./");
  },
  "cart: adding the same product twice makes quantity 2": () => {
    let cart = addItem(emptyCart(), classic);
    cart = addItem(cart, classic);
    cart = addItem(cart, instant);
    assert.strictEqual(cart.items.length, 2);
    assert.strictEqual(cart.items[0].quantity, 2);
    assert.strictEqual(itemCount(cart), 3);
  },
  "cart: quantity goes up to 10, and down to 0 removes the item": () => {
    let cart = emptyCart();
    for (let i = 0; i < 12; i++) cart = addItem(cart, classic);
    assert.strictEqual(cart.items[0].quantity, 10);
    cart = changeQuantity(addItem(emptyCart(), instant), "instant", -1);
    assert.deepStrictEqual(cart.items, []);
    assert.deepStrictEqual(removeItem(addItem(emptyCart(), classic), "classic").items, []);
  },
  "cart: totals with delivery under ₹499 and the 15% coupon": () => {
    // one Instant (₹249): below ₹499, so ₹49 delivery (kb-014)
    assert.deepStrictEqual(cartTotals(addItem(emptyCart(), instant), 0),
      { subtotal: 249, discount: 0, delivery: 49, total: 298 });
    // two Classic (₹1,080) with BREW15: 15% off = ₹162, free delivery (kb-012)
    const two = addItem(addItem(emptyCart(), classic), classic);
    assert.deepStrictEqual(cartTotals(two, 15), { subtotal: 1080, discount: 162, delivery: 0, total: 918 });
    assert.deepStrictEqual(cartTotals(emptyCart(), 0), { subtotal: 0, discount: 0, delivery: 0, total: 0 });
  },
  "cart: coupon code is checked against the offer and its dates": () => {
    const brew = { code: "BREW15", discount_percent: 15 };
    assert.strictEqual(checkCoupon(" brew15 ", brew, true).ok, true);
    assert.strictEqual(checkCoupon("BREW15", brew, false).message, "BREW15 has expired.");
    assert.strictEqual(checkCoupon("FREE100", brew, true).message, "That code isn't valid.");
    assert.strictEqual(checkCoupon("", brew, true).message, "Enter a coupon code.");
  },
};

let failed = 0;
for (const [name, test] of Object.entries(tests)) {
  try {
    test();
    console.log("ok   " + name);
  } catch (error) {
    failed++;
    console.log("FAIL " + name + "\n     " + error.message);
  }
}
console.log(`\n${Object.keys(tests).length - failed}/${Object.keys(tests).length} passed`);
process.exit(failed ? 1 : 0);
