// login.js: checks the sign-in form and remembers who signed in.
//
// Demo only: there is no account server. The one demo account below lives in
// this file, so anyone can read it. That is fine for a demo and never for a
// real site, where the password is checked on a server.
// Only the login ID is stored, in this browser. The password is never saved.

const DEMO_ACCOUNT = { loginId: "demo", password: "brew1234" };

// Where the signed-in login ID, or the "guest" choice, is kept (script.js reads the same keys).
const USER_KEY = "dailybrew.user";
const GUEST_KEY = "dailybrew.guest";

// Where to go after signing in: the shop, with the product the visitor asked for.
// ?next= only ever holds a query string like "?product=hazelnut". Anything else
// (e.g. "https://evil.example") is ignored, so this link can't send people to another site.
function pageAfterSignIn(next) {
  const safe = typeof next === "string" && /^\?[\w=&-]*$/.test(next);
  return "./" + (safe ? next : "");
}

// Returns a message for each empty field, e.g. { password: "Enter your password." }.
// An empty object means both fields are filled in.
function validateLogin(loginId, password) {
  const errors = {};
  if (!loginId.trim()) errors.loginId = "Enter your login ID.";
  if (!password) errors.password = "Enter your password.";
  return errors;
}

// Is this the demo account? The login ID ignores case and spaces; the password doesn't.
function checkCredentials(loginId, password) {
  return loginId.trim().toLowerCase() === DEMO_ACCOUNT.loginId && password === DEMO_ACCOUNT.password;
}

// Show (or clear) the message under one field and mark the field for screen readers.
function showFieldError(fieldId, message) {
  document.getElementById(fieldId + "-error").textContent = message || "";
  document.getElementById(fieldId).setAttribute("aria-invalid", message ? "true" : "false");
}

function start() {
  const form = document.getElementById("login-form");
  const loginId = document.getElementById("login-id");
  const password = document.getElementById("password");
  const toggle = document.getElementById("toggle-password");
  const nextPage = pageAfterSignIn(new URLSearchParams(window.location.search).get("next"));

  document.getElementById("guest-link").addEventListener("click", (event) => {
    event.preventDefault();
    sessionStorage.setItem(GUEST_KEY, "yes");  // until this browser tab is closed
    window.location.href = nextPage;
  });

  toggle.addEventListener("click", () => {
    const showing = password.type === "text";
    password.type = showing ? "password" : "text";
    toggle.textContent = showing ? "Show" : "Hide";
    toggle.setAttribute("aria-pressed", String(!showing));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const errors = validateLogin(loginId.value, password.value);
    showFieldError("login-id", errors.loginId);
    showFieldError("password", errors.password);
    if (errors.loginId) return loginId.focus();
    if (errors.password) return password.focus();

    if (!checkCredentials(loginId.value, password.value)) {
      showFieldError("password", "Login ID or password is incorrect.");
      password.select();
      return;
    }

    // "Keep me signed in" survives closing the browser; otherwise only this tab session.
    const storage = document.getElementById("remember").checked ? localStorage : sessionStorage;
    storage.setItem(USER_KEY, loginId.value.trim().toLowerCase());
    window.location.href = nextPage;
  });
}

// Run in the browser; in Node (tests) just export the pure helpers.
if (typeof window !== "undefined") {
  start();
} else {
  module.exports = { validateLogin, checkCredentials, pageAfterSignIn };
}
