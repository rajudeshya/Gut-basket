// chat.js: the "Ask Brew Buddy" chat box on the product page.
//
// The question goes to backend/server.py (POST /api/chat). The server picks the
// relevant help notes and asks the AI model, so the API key never reaches the browser.
// If the AI is offline, the server answers with the best-matching help note instead.
// Everything shown here is inserted with textContent, never innerHTML.

const CHAT_URL = "api/chat";
const SERVER_NEEDED = "The chat needs the Daily Brew server. Start it from the daily-brew folder with: python backend/server.py";

// Add one message bubble. who is "bot" or "user"; details is the small grey line under it.
function addMessage(who, text, details) {
  const li = document.createElement("li");
  li.className = "chat__msg chat__msg--" + who;

  const body = document.createElement("p");
  body.className = "chat__text";
  body.textContent = text;
  li.appendChild(body);

  if (details) {
    const meta = document.createElement("p");
    meta.className = "chat__meta";
    meta.textContent = details;
    li.appendChild(meta);
  }

  const log = document.getElementById("chat-log");
  log.appendChild(li);
  log.scrollTop = log.scrollHeight;
  return li;
}

// Ask the server. Returns { answer, sources, input_tokens, output_tokens, latency_s }.
async function askBrewBuddy(question) {
  let response;
  try {
    response = await fetch(CHAT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
  } catch (error) {
    throw new Error(SERVER_NEEDED);  // nothing answered at all
  }

  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    // not JSON: a plain file server (or a static host) answered instead of server.py
  }
  if (!response.ok) throw new Error(data.error || SERVER_NEEDED);
  return data;
}

function setupChat() {
  const panel = document.getElementById("chat");
  const launcher = document.getElementById("chat-open");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("chat-input");
  const send = form.querySelector("button");

  function openChat() {
    panel.hidden = false;
    launcher.hidden = true;
    input.focus();
  }
  function closeChat() {
    panel.hidden = true;
    launcher.hidden = false;
    launcher.focus();
  }

  async function ask(question) {
    document.getElementById("chat-suggestions").hidden = true;
    addMessage("user", question);
    const waiting = addMessage("bot", "Brew Buddy is typing…");
    waiting.classList.add("chat__msg--waiting");
    send.disabled = true;

    try {
      const reply = await askBrewBuddy(question);
      waiting.remove();
      const sources = reply.sources.length ? "From " + reply.sources.join(", ") : "No matching help note";
      // "knowledge_base": the AI was not available, so the server sent the best help note as it is
      const details = reply.mode === "knowledge_base"
        ? sources + " · straight from our help notes (AI is offline)"
        : sources + " · " + reply.input_tokens + " + " + reply.output_tokens + " tokens · " + reply.latency_s + " s";
      addMessage("bot", reply.answer, details);
    } catch (error) {
      waiting.remove();
      addMessage("bot", error.message).classList.add("chat__msg--error");
    } finally {
      send.disabled = false;
      input.focus();
    }
  }

  launcher.addEventListener("click", openChat);
  document.getElementById("chat-close").addEventListener("click", closeChat);
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeChat();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || send.disabled) return;
    input.value = "";
    ask(question);
  });

  for (const chip of document.querySelectorAll(".chat__chip")) {
    chip.addEventListener("click", () => ask(chip.textContent));
  }

  addMessage("bot", "Hi! I'm Brew Buddy. Ask me about our coffee, orders, delivery or offers.");
}

setupChat();
