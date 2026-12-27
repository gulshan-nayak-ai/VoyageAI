const form = document.getElementById("travelForm");
const input = document.getElementById("message");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const submitButton = document.getElementById("submitButton");
const threadLabel = document.getElementById("threadLabel");
const tripStatus = document.getElementById("tripStatus");
const detailsEmpty = document.querySelector(".details-empty");
const results = document.getElementById("results");
const tabPanel = document.getElementById("tabPanel");

let threadId = null;
let activeData = null;

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}

function formatText(value) {
  if (value == null) return "";
  let text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  text = escapeHtml(text);
  text = text.replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h3>$1</h3>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
  return text;
}

function addMessage(text, role) {
  welcome.hidden = true;
  messages.classList.add("active");
  const bubble = document.createElement("div");
  bubble.className = `message ${role}`;
  bubble.innerHTML = role === "assistant" ? formatText(text) : escapeHtml(text);
  messages.appendChild(bubble);
  messages.scrollTop = messages.scrollHeight;
  return bubble;
}

function setLoading(loading) {
  submitButton.disabled = loading;
  input.disabled = loading;
  submitButton.querySelector(".button-label").textContent = loading ? "Planning…" : "Plan my trip";
  tripStatus.textContent = loading ? "Agents working…" : "Ready to plan";
}

function showTab(name) {
  if (!activeData) return;
  const content = {
    answer: activeData.answer,
    flights: activeData.flight_results,
    hotels: activeData.hotel_results,
    itinerary: activeData.itinerary
  }[name];
  tabPanel.innerHTML = formatText(content || "No information was returned for this section.");
  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.tab === name);
  });
}

async function submitTrip(message) {
  setLoading(true);
  addMessage(message, "user");
  const thinking = addMessage("Checking flights, finding stays, and building your itinerary…", "assistant");
  try {
    const response = await fetch("/api/travel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, thread_id: threadId })
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.error || "The travel planner could not complete your request.");

    threadId = data.thread_id;
    activeData = data;
    threadLabel.textContent = `Thread: ${threadId.slice(-8)}`;
    thinking.remove();
    addMessage(data.answer, "assistant");
    detailsEmpty.hidden = true;
    results.hidden = false;
    results.style.display = "flex";
    showTab("answer");
  } catch (error) {
    thinking.remove();
    addMessage(`I couldn’t complete that plan. ${error.message}`, "assistant");
  } finally {
    setLoading(false);
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  submitTrip(message);
});

document.querySelectorAll(".suggestions button").forEach(button => {
  button.addEventListener("click", () => submitTrip(button.dataset.prompt));
});

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => showTab(tab.dataset.tab));
});

document.getElementById("newTrip").addEventListener("click", () => {
  threadId = null;
  activeData = null;
  messages.innerHTML = "";
  messages.classList.remove("active");
  welcome.hidden = false;
  threadLabel.textContent = "New conversation";
  detailsEmpty.hidden = false;
  results.hidden = true;
  input.value = "";
  input.focus();
});
