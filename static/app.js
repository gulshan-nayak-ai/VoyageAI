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
const orchestration = document.getElementById("orchestration");
const agentFlow = document.getElementById("agentFlow");
const supervisorReasoning = document.getElementById("supervisorReasoning");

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
    weather: activeData.weather_results,
    itinerary: activeData.itinerary
  }[name];
  tabPanel.innerHTML = formatText(content || "No information was returned for this section.");
  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.tab === name);
  });
}

function renderOrchestration(data) {
  if (!data) return;
  orchestration.hidden = false;
  const selected = Array.isArray(data.selected_agents) ? data.selected_agents : [];
  const allowed = data.guardrail_allowed !== false;
  const agents = [
    { name: "Guardrail", detail: allowed ? "Request allowed" : "Request blocked", state: allowed ? "done" : "blocked" },
    { name: "Supervisor", detail: selected.length ? selected.join(", ") : "Planning route", state: allowed ? "done" : "blocked" },
  ];
  if (allowed) {
    agents.push({ name: "Human review", detail: data.requires_approval ? "Awaiting approval" : "Not required / complete", state: data.requires_approval ? "active" : "done" });
  }
  agentFlow.innerHTML = agents.map(agent => `
    <div class="agent-step ${agent.state}">
      <span class="agent-node">${agent.state === "blocked" ? "!" : "✓"}</span>
      <div><strong>${escapeHtml(agent.name)}</strong><small>${escapeHtml(agent.detail)}</small></div>
    </div>
  `).join("");
  const reasoning = data.guardrail_reason || data.supervisor_reasoning;
  supervisorReasoning.innerHTML = reasoning
    ? `<strong>Supervisor / guardrail</strong><p>${formatText(reasoning)}</p>`
    : "";
}

function applyResult(data) {
  threadId = data.thread_id;
  activeData = data;
  threadLabel.textContent = `Thread: ${threadId.slice(-8)}`;
  detailsEmpty.hidden = true;
  results.hidden = false;
  results.style.display = "flex";
  renderOrchestration(data);
  showTab("answer");
}

function showApproval(data) {
  const card = document.createElement("div");
  card.className = "approval-card";
  card.innerHTML = `
    <div class="approval-title"><span>Human review required</span><small>Supervisor draft</small></div>
    <p>${escapeHtml(data.approval_request || "Do you approve this itinerary?")}</p>
    <textarea class="approval-feedback" rows="3" placeholder="Optional feedback for revision…"></textarea>
    <div class="approval-actions">
      <button type="button" class="revise-button">Request revision</button>
      <button type="button" class="approve-button">Approve itinerary</button>
    </div>
  `;
  messages.appendChild(card);
  card.querySelector(".approve-button").addEventListener("click", () => resumeTrip(card, true));
  card.querySelector(".revise-button").addEventListener("click", () => resumeTrip(card, false));
  messages.scrollTop = messages.scrollHeight;
}

async function resumeTrip(card, approved) {
  const feedback = card.querySelector(".approval-feedback").value.trim();
  if (!approved && !feedback) {
    card.querySelector(".approval-feedback").focus();
    card.querySelector(".approval-feedback").className = "approval-feedback required";
    return;
  }
  card.querySelectorAll("button").forEach(button => button.disabled = true);
  setLoading(true);
  const thinking = addMessage("Applying your review and creating the final plan…", "assistant");
  try {
    const response = await fetch("/api/travel/resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ thread_id: threadId, approved, feedback })
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.error || "The review could not be applied.");
    thinking.remove();
    card.remove();
    addMessage(data.answer, "assistant");
    applyResult(data);
  } catch (error) {
    thinking.remove();
    card.querySelectorAll("button").forEach(button => button.disabled = false);
    addMessage(`I couldn’t apply that review. ${error.message}`, "assistant");
  } finally {
    setLoading(false);
  }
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
    thinking.remove();
    addMessage(data.answer, "assistant");
    applyResult(data);
    if (data.requires_approval) showApproval(data);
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
  orchestration.hidden = true;
  agentFlow.innerHTML = "";
  supervisorReasoning.innerHTML = "";
  input.value = "";
  input.focus();
});
