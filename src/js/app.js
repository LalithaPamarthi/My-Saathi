import { createLocalStorage } from "./storage.js";
import { createReminderService } from "./reminders.js";
import { createTransactionStore } from "./transactions.js";
import { createTranslator, TRANSLATIONS } from "./translations.js";
import { createVoiceAssistant } from "./voice.js";
import { escapeHtml as esc, formatDate, formatMoney, formatTime, localDateKey } from "./utils.js";

const DEFAULT_STATE = {
  mode: "senior",
  section: "day",
  language: "en-IN",
  familyLanguage: "en-IN",
  privacy: { shareActivity: true, shareTransactions: true, shareReminders: true },
  contacts: [
    { name: "Priya", relationship: "Daughter", phone: "Demo contact" },
    { name: "Ravi", relationship: "Son", phone: "Demo contact" }
  ],
  destinations: [
    { name: "City Hospital", address: "8 Central Avenue" }
  ],
  preferences: {
    groceryProvider: "Fresh Basket",
    groceryNote: "Please call before delivery",
    pickupAddress: "24 Lakeview Road",
    notifications: { completed: true, cancelled: true, reminders: true }
  },
  reminders: [
    { id: "med-1", title: "Morning medicine", detail: "As prescribed · Acknowledgment only", time: "09:00", type: "medicine", active: true, acknowledged: false },
    { id: "walk-1", title: "A little fresh air", detail: "Your morning walk", time: "10:30", type: "routine", active: true, acknowledged: false },
    { id: "med-2", title: "Evening medicine", detail: "As prescribed · Acknowledgment only", time: "20:00", type: "medicine", active: true, acknowledged: false }
  ],
  records: [
    { id: "demo-1", type: "grocery", title: "Weekly vegetables", request: "I need tomatoes and potatoes for the week", confirmedAction: "Ordered 2 kg tomatoes and 1 kg potatoes", status: "completed", timestamp: "2026-11-27T10:42:00", amount: 186, paymentStatus: "Simulated · not charged", paymentMethod: "Demo only", reference: "DEMO-GR-1027", provider: "Fresh Basket (demo)", deliveryStatus: "Simulated delivery · tomorrow, 10–12", simulated: true, items: [{ name: "Tomatoes", quantity: "2 kg", unitPrice: 48, total: 96 }, { name: "Potatoes", quantity: "1 kg", unitPrice: 40, total: 40 }, { name: "Delivery", quantity: "1", unitPrice: 50, total: 50 }] },
    { id: "demo-2", type: "transport", title: "Ride to City Hospital", request: "I need a ride to the hospital", confirmedAction: "Ride request confirmed for City Hospital", status: "completed", timestamp: "2026-11-25T09:18:00", amount: 240, paymentStatus: "Simulated · not charged", paymentMethod: "Demo only", reference: "DEMO-RD-1025", provider: "Saathi Rides (demo)", pickup: "Home · 24 Lakeview Road", destination: "City Hospital", bookingStatus: "Simulated · driver not dispatched", simulated: true, items: [] },
    { id: "demo-3", type: "grocery", title: "Tea and pantry order", request: "Please get tea and sugar", confirmedAction: "1 tea and 1 sugar added to the order", status: "cancelled", timestamp: "2026-11-22T16:05:00", amount: 0, paymentStatus: "No payment", paymentMethod: "Demo only", reference: "DEMO-GR-1022", provider: "Fresh Basket (demo)", deliveryStatus: "Cancelled before confirmation", simulated: true, items: [{ name: "Tea", quantity: "1 pack", unitPrice: 95, total: 95 }, { name: "Sugar", quantity: "1 kg", unitPrice: 52, total: 52 }] },
    { id: "demo-4", type: "grocery", title: "Pantry order in progress", request: "Add lentils and cooking oil", confirmedAction: "Simulated order accepted; status awaiting demo fulfillment", status: "pending", timestamp: "2026-11-20T12:15:00", amount: 210, paymentStatus: "Simulated · not charged", paymentMethod: "Demo only", reference: "DEMO-GR-1020", provider: "Fresh Basket (demo)", deliveryStatus: "Pending · no real delivery arranged", simulated: true, items: [{ name: "Lentils", quantity: "1 kg", unitPrice: 120, total: 120 }, { name: "Cooking oil", quantity: "1 bottle", unitPrice: 90, total: 90 }] },
    { id: "demo-5", type: "transport", title: "Ride request · unavailable", request: "Please arrange a ride downtown", confirmedAction: "Demo provider unavailable; booking was not made", status: "failed", timestamp: "2026-11-18T08:30:00", amount: 0, paymentStatus: "No payment", paymentMethod: "Demo only", reference: "DEMO-RD-1018", provider: "Saathi Rides (demo)", pickup: "Home · 24 Lakeview Road", destination: "Downtown", bookingStatus: "Failed · no driver was contacted", simulated: true, items: [] }
  ]
};
let state;
let toastTimer;
let currentPrompt = null;
let lastAssistantText = "Namaste! I'm My Saathi. How can I help you today?";
let activeFilters = { search: "", category: "all", status: "all", range: "all", type: "all" };
let reminderCheckTimer;
let voiceAssistant;
let reminderService;
let transactionStore;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
function currentLanguage() {
  return state?.mode === "family" ? state.familyLanguage || "en-IN" : state?.language || "en-IN";
}
const translate = createTranslator(currentLanguage, translateProvider);
const storage = createLocalStorage();
const money = amount => formatMoney(amount, currentLanguage());
const niceDate = value => formatDate(value, currentLanguage());
const shortTime = value => formatTime(value, currentLanguage());

function say(text) {
  lastAssistantText = text;
  voiceAssistant.speak(text);
}
function setVoiceStatus(status, detail) { voiceAssistant.setStatus(status, detail); }
function startListening() { voiceAssistant.startListening(); }
function cancelRecognition() { voiceAssistant.cancelRecognition(); }
function cancelSpeech() { voiceAssistant.cancelSpeech(); }
function isVoiceActive() { return voiceAssistant?.isActive() || false; }
function checkDueReminders() { return reminderService.checkDueReminders(); }
function acknowledgeReminder(id) { return reminderService.acknowledgeReminder(id); }
function saveRecord(details) { return transactionStore.saveRecord(details); }

async function changeLanguage(locale) {
  if (!["en-IN", "hi-IN", "te-IN"].includes(locale)) return;
  if (isVoiceActive()) cancelRecognition();
  cancelSpeech();
  if (state.mode === "family") state.familyLanguage = locale;
  else state.language = locale;
  await persist();
  render();
  const selectedMessage = locale === "te-IN" ? "భాష తెలుగుకు మార్చబడింది." : locale === "hi-IN" ? "भाषा हिन्दी में बदल दी गई है।" : "Speech language changed to English.";
  if (state.mode === "senior") {
    updateAssistant(selectedMessage);
    say(selectedMessage);
  } else {
    notify(translate("Language preference saved."));
  }
}
const humanType = type => ({ grocery: "Groceries", transport: "Transportation", message: "Message", call: "Call", reminder: "Reminder", other: "Other service" }[type] || "Activity");
const iconFor = type => ({ grocery: "⌂", transport: "↗", message: "✉", call: "☎", reminder: "◷", other: "✦" }[type] || "✦");

function parseDate(value) {
  const text = value.toLowerCase();
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (/\b(today)\b|आज|ఈ రోజు/.test(text)) return localDateKey(date);
  if (/\b(tomorrow)\b|कल|రేపు/.test(text)) {
    date.setDate(date.getDate() + 1);
    return localDateKey(date);
  }
  const match = text.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3] || now.getFullYear());
  const selected = new Date(year, month, day);
  if (selected.getFullYear() !== year || selected.getMonth() !== month || selected.getDate() !== day || selected < date) return "";
  return localDateKey(selected);
}

async function persist() {
  try { await storage.save(state); }
  catch (error) {
    notify(`Couldn't save your changes: ${error.message}`);
    throw error;
  }
}

export async function initializeApp() {
  try {
    await storage.open();
    state = await storage.read() || structuredClone(DEFAULT_STATE);
    normalizeState();
    await storage.save(state);
    render();
    checkDueReminders();
    reminderCheckTimer = setInterval(checkDueReminders, 15000);
    document.addEventListener("visibilitychange", checkDueReminders);
  } catch (error) {
    $("#page-container").innerHTML = `<section class="card"><h1>We couldn't open My Saathi</h1><p class="subheading">${esc(error.message)}</p><p class="privacy-note">Your saved information has not been changed. Please try again in a browser with local storage enabled.</p></section>`;
  }
}

function normalizeState() {
  state.mode = state.mode === "family" ? "family" : "senior";
  state.section = state.section || "day";
  state.reminders ||= [];
  state.records ||= [];
  state.contacts ||= structuredClone(DEFAULT_STATE.contacts);
  state.destinations ||= structuredClone(DEFAULT_STATE.destinations);
  state.preferences = { ...structuredClone(DEFAULT_STATE.preferences), ...(state.preferences || {}) };
  state.preferences.notifications = { ...DEFAULT_STATE.preferences.notifications, ...(state.preferences.notifications || {}) };
  state.language = ["en-IN", "hi-IN", "te-IN"].includes(state.language) ? state.language : "en-IN";
  state.familyLanguage = ["en-IN", "hi-IN", "te-IN"].includes(state.familyLanguage) ? state.familyLanguage : "en-IN";
  state.privacy = { ...DEFAULT_STATE.privacy, ...(state.privacy || {}) };
  const today = localDateKey();
  state.reminders.forEach(reminder => {
    if (reminder.acknowledged && !reminder.acknowledgedOn) reminder.acknowledgedOn = today;
    if (reminder.acknowledgedOn && reminder.acknowledgedOn !== today) {
      reminder.acknowledged = false;
      reminder.acknowledgedOn = "";
    }
  });
}

function notify(message) {
  const toast = $("#toast");
  toast.textContent = translate(message);
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function render() {
  if (!state) return;
  document.documentElement.lang = currentLanguage().split("-")[0];
  const currentDate = new Date();
  $("#today-label").textContent = new Intl.DateTimeFormat(currentLanguage(), { weekday: "short", month: "short", day: "numeric" }).format(currentDate);
  $("#profile-name").textContent = state.mode === "family" ? "Priya" : "Amma";
  $("#profile-role").textContent = translate(state.mode === "family" ? "Family view · demo" : "Your personal space");
  restoreFamilyShellText();
  $("#interface-language").value = currentLanguage();
  $("#interface-language").onchange = event => changeLanguage(event.target.value);
  $("#global-mic").hidden = state.mode !== "senior";
  $("#global-mic").onclick = () => {
    if (state.mode === "senior" && state.section !== "day") {
      state.section = "day";
      render();
      startListening();
      persist().catch(error => notify(`Couldn't save your current screen: ${error.message}`));
      return;
    }
    startListening();
  };
  $$(".mode-button").forEach(button => button.classList.toggle("active", button.dataset.mode === state.mode));
  renderNavigation();
  const renderers = { day: renderDay, history: renderHistory, reminders: renderReminders, privacy: renderPrivacy, activity: renderActivity, overview: renderOverview, settings: renderSettings };
  (renderers[state.section] || renderDay)();
  translateCurrentPage();
  voiceAssistant.refreshStatus();
  bindNavigation();
}

function restoreFamilyShellText() {
  $(".brand-name small").textContent = "a little help, whenever you need";
  $(".sidebar").setAttribute("aria-label", "Main navigation");
  $(".brand").setAttribute("aria-label", "My Saathi home");
  $(".mode-switch").setAttribute("aria-label", "Demo role");
  $("#mobile-menu").setAttribute("aria-label", "Open menu");
  $(".dots-button").setAttribute("aria-label", "More options");
  $('[data-action="notifications"]').setAttribute("aria-label", "Notifications");
  $(".language-picker .sr-only").textContent = "Interface language";
  $("#modal-close").setAttribute("aria-label", "Close");
  $$(".mode-button").forEach(button => {
    button.textContent = translate(button.dataset.mode === "family" ? "Family" : "For me");
  });
  $(".help-card strong").textContent = "Here for you";
  $(".help-card p").textContent = "Just say “help” or tap the big button.";
  $(".help-card .text-button").innerHTML = 'How can I use this? <span>→</span>';
  $("#interface-language").setAttribute("aria-label", "Interface language");
  $("#global-mic").setAttribute("aria-label", "Talk to My Saathi");
  $("#global-mic").title = "Talk to My Saathi";
  const options = [["en-IN", "English"], ["te-IN", "తెలుగు"], ["hi-IN", "हिंदी"]];
  $("#interface-language").innerHTML = options.map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
}

function renderNavigation() {
  const items = state.mode === "family" ? [
    { group: "FAMILY SPACE", links: [["overview", "◫", "Overview"], ["history", "↻", "History & activity"], ["reminders", "◷", "Reminders"], ["activity", "⌁", "Shared timeline"]] },
    { group: "PREFERENCES", links: [["settings", "⚙", "Family setup"], ["privacy", "♧", "Sharing & privacy"]] }
  ] : [
    { group: "YOUR SPACE", links: [["day", "⌂", "Your day"], ["reminders", "◷", "My reminders"]] },
    { group: "YOUR CHOICES", links: [["privacy", "♧", "Sharing & privacy"]] }
  ];
  $("#navigation").innerHTML = items.map(group => `<div class="nav-label">${esc(translate(group.group))}</div>${group.links.map(([id, icon, label]) => `<button class="nav-item ${state.section === id ? "active" : ""}" data-section="${id}"><span class="nav-icon">${icon}</span>${esc(translate(label))}${id === "history" && state.mode === "family" ? `<span class="nav-badge">${esc(translate("New"))}</span>` : ""}</button>`).join("")}`).join("");
}

function bindNavigation() {
  $$("[data-section]").forEach(button => button.onclick = async () => {
    state.section = button.dataset.section;
    $(".sidebar")?.classList.remove("open");
    await persist();
    render();
  });
}

function renderDay() {
  $("#top-section").textContent = translate("Your day");
  $("#top-subtitle").textContent = translate("A calm start, at your own pace.");
  $("#page-container").innerHTML = `
    <div class="welcome-row"><div><p class="eyebrow" id="senior-date"></p><h1 id="greeting-heading"></h1><p class="subheading">${translate("Take today one moment at a time.")}</p></div><p class="welcome-date">${translate("Your little companion is right here.")}</p></div>
    <div class="grid dashboard-grid">
      <div class="column">
        <section class="card hero-card" aria-label="${translate("Talk to My Saathi")}">
          <div class="hero-top"><div><p class="hero-eyebrow">${translate("YOUR FRIENDLY COMPANION")}</p><h2>${translate("I'm here for you.")}</h2><p>${translate("Say it your way, in your own words.")}</p></div></div>
          <div class="voice-row"><button class="talk-button" id="talk-button" aria-label="${translate("Tap and speak")}" title="${translate("Tap and speak")}"><svg class="microphone-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"></rect><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"></path></svg></button><div class="talk-copy"><strong id="listening-label" aria-live="polite" aria-atomic="true">${translate("Tap and speak")}</strong><span id="listening-hint">${translate("Tap the button and allow microphone access if your browser asks.")}</span><div class="voice-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div></div>
          <form class="text-request-form" id="text-request-form"><label class="sr-only" for="text-request">${translate("Text request")}</label><input id="text-request" class="form-control" type="text" autocomplete="off" maxlength="240" placeholder="${translate("Type what you need")}" aria-label="${translate("Type what you need")}"><button class="primary-button" type="submit">${translate("Send")}</button></form>
          <button class="wake-button" data-action="wake">${translate("Try the “Saathi” wake-word demo")}</button>
          <div class="assistant-panel" id="assistant-panel"><div class="assistant-message"><span class="saathi-avatar">s</span><div class="assistant-content"><p id="assistant-reply">${translate("Namaste! I'm My Saathi. How can I help you today?")}</p><p class="spoken-reply">${translate("I'm here to help with errands, reminders, messages and more.")}</p><div id="voice-feedback"></div><div class="assistant-actions"><button class="mini-button" data-action="repeat">↻ &nbsp;${translate("Repeat")}</button><button class="mini-button" data-action="cancel">✕ &nbsp;${translate("Cancel")}</button><button class="mini-button" data-action="help">? &nbsp;${translate("Help")}</button></div></div></div></div>
          <div class="shortcut-row"><button class="shortcut" data-action="groceries">⌂ &nbsp;${translate("Groceries")}</button><button class="shortcut" data-action="ride">↗ &nbsp;${translate("Book a ride")}</button><button class="shortcut" data-action="medicines">✚ &nbsp;${translate("Medicines")}</button><button class="shortcut" data-action="appointments">◷ &nbsp;${translate("Appointments")}</button><button class="shortcut" data-action="call">☎ &nbsp;${translate("Call family")}</button><button class="shortcut" data-action="message">✉ &nbsp;${translate("Send a message")}</button><button class="shortcut" data-action="help">? &nbsp;${translate("Help")}</button></div>
          <section class="emergency-card"><div><strong>${translate("Emergency contact shortcut")}</strong><p>${translate("Demo only — not emergency services")}</p></div><button class="emergency-button" type="button" data-action="emergency">${translate("Call family")}</button></section>
        </section>
        <section class="card"><div class="card-header"><div><h2 class="card-title">${translate("Today's gentle reminders")}</h2><p class="card-caption">${translate("Just a little nudge, when you need one.")}</p></div><button class="small-link" data-section="reminders">${translate("See all →")}</button></div><div id="today-reminders">${renderReminderRows()}</div></section>
      </div>
      <div class="column">
        <section class="card"><div class="card-header"><div><h2 class="card-title">${translate("Your recent moments")}</h2><p class="card-caption">${translate("The things we've done together.")}</p></div><button class="small-link" data-section="${state.mode === "family" ? "history" : "activity"}">${translate("See all →")}</button></div>${renderRecentRecords()}</section>
        <section class="card wellbeing-card"><div class="wellbeing-icon">✿</div><div><strong>${translate("There's no rush.")}</strong><p>${translate("You can ask me to repeat, change your mind, or cancel at any time.")}</p></div></section>
        <section class="card wellbeing-card"><div class="wellbeing-icon" style="background:#edf1f5;color:#7894a7">⌁</div><div><strong>${translate("Nothing is shared without your say.")}</strong><p>${translate("You're in control of what your family can see.")}</p><button class="small-link" data-section="privacy" style="padding-left:0">${translate("Review sharing →")}</button></div></section>
      </div>
    </div>`;
  const now = new Date();
  const hour = now.getHours();
  const greeting = translate(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  $("#senior-date").textContent = new Intl.DateTimeFormat(currentLanguage(), { weekday: "long", day: "numeric", month: "long" }).format(now);
  $("#greeting-heading").innerHTML = `${greeting}, Amma <span aria-hidden="true">☀</span>`;
  $("#talk-button").onclick = startListening;
  $("#text-request-form").onsubmit = event => {
    event.preventDefault();
    const input = $("#text-request");
    const text = input.value.trim();
    if (!text) {
      input.focus();
      notify(translate("Please enter a request first."));
      return;
    }
    input.value = "";
    setVoiceStatus("processing");
    handleUtterance(text);
  };
  bindActions();
  bindNavigation();
  $$(".ack-button").forEach(button => button.onclick = () => acknowledgeReminder(button.dataset.id));
}

function renderReminderRows() {
  const today = localDateKey();
  const todayReminders = state.reminders.filter(reminder => reminder.active && (!reminder.date || reminder.date === today));
  if (!todayReminders.length) return `<p class="empty-state">${translate("No reminders set. You can add one whenever you like.")}</p>`;
  return todayReminders.slice(0, 4).map(reminder => `<div class="reminder-row"><span class="reminder-icon ${esc(reminder.type)}">${reminder.type === "medicine" ? "✚" : "◷"}</span><div class="reminder-info"><strong>${esc(translate(reminder.title))}</strong><small>${esc(translate(reminder.detail))}${reminder.date ? ` · ${esc(reminder.date)}` : ""}</small></div><span class="reminder-time">${esc(reminder.time)}</span><button class="ack-button" data-id="${esc(reminder.id)}">${reminder.acknowledged ? "✓" : translate("Done")}</button></div>`).join("");
}

function translateCurrentPage() {
  const locale = currentLanguage();
  if (locale === "en-IN") return;
  const exact = new Set(Object.keys(TRANSLATIONS[locale] || {}));
  const containers = [$(".app-shell"), $("#modal-content")].filter(Boolean);
  const walker = document.createTreeWalker($(".app-shell"), NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const container of containers.slice(1)) {
    if (!container) continue;
    const modalWalker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    while (modalWalker.nextNode()) nodes.push(modalWalker.currentNode);
  }
  for (const node of nodes) {
    const value = node.nodeValue.trim();
    if (exact.has(value)) node.nodeValue = node.nodeValue.replace(value, translate(value));
  }
  $$("[aria-label]", $(".app-shell")).concat($$("[aria-label]", $("#modal-content")), $$("[aria-label]", $("#modal-backdrop"))).forEach(element => {
    const label = element.getAttribute("aria-label");
    if (exact.has(label)) element.setAttribute("aria-label", translate(label));
  });
  $$("option", $(".app-shell")).concat($$("option", $("#modal-content"))).forEach(option => {
    if (exact.has(option.textContent)) option.textContent = translate(option.textContent);
  });
  $$("[placeholder]", $(".app-shell")).concat($$("[placeholder]", $("#modal-content"))).forEach(element => {
    if (exact.has(element.placeholder)) element.placeholder = translate(element.placeholder);
  });
  $$("[title]", $(".app-shell")).concat($$("[title]", $("#modal-content"))).forEach(element => {
    if (exact.has(element.title)) element.title = translate(element.title);
  });
}

function renderRecentRecords() {
  const recent = [...state.records].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 3);
  if (!recent.length) return `<p class="empty-state">${esc(state.mode === "senior" ? translate("Your recent activity will show up here.") : "Your recent activity will show up here.")}</p>`;
  return recent.map(record => {
    const date = new Intl.DateTimeFormat(currentLanguage(), { month: "short", day: "numeric", year: "numeric" }).format(new Date(record.timestamp));
    return `<div class="timeline-row"><span class="reminder-icon ${record.type === "transport" ? "routine" : ""}">${iconFor(record.type)}</span><div class="reminder-info"><strong>${esc(translate(record.title))}</strong><small>${date} · ${translate(record.simulated ? "Simulated" : "Recorded")}</small></div><span class="timeline-status">${esc(translate(record.status))}</span></div>`;
  }).join("");
}

function renderOverview() {
  $("#top-section").textContent = "Family overview";
  $("#top-subtitle").textContent = "A little peace of mind, with permission.";
  const visibleRecords = state.privacy.shareTransactions ? state.records : [];
  const completed = visibleRecords.filter(record => record.status === "completed" && record.amount > 0);
  const total = completed.reduce((sum, record) => sum + Number(record.amount || 0), 0);
  const visibleActivities = state.privacy.shareActivity ? state.records.length : 0;
  $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">FAMILY SPACE</p><h1>Good evening, Priya</h1><p class="subheading">A gentle overview, shared with Amma's permission.</p></div><div class="section-heading-actions"><button class="secondary-button" data-section="privacy">Sharing controls</button></div></div>
    <div class="family-banner"><div><strong>You're seeing what Amma chose to share.</strong><p>She can change or revoke sharing at any time from her view.</p></div><span>♡</span></div>
    <div class="stat-grid"><div class="stat-card"><span class="stat-label">Recorded expenses</span><strong class="stat-value">${money(total)}</strong><span class="stat-note">Simulated demo amounts</span></div><div class="stat-card"><span class="stat-label">Activity records</span><strong class="stat-value">${visibleActivities}</strong><span class="stat-note">Shared with permission</span></div><div class="stat-card"><span class="stat-label">Active reminders</span><strong class="stat-value">${state.privacy.shareReminders ? state.reminders.filter(r => r.active).length : "—"}</strong><span class="stat-note">Visible to family</span></div><div class="stat-card"><span class="stat-label">Privacy</span><strong class="stat-value">${Object.values(state.privacy).filter(Boolean).length}/3</strong><span class="stat-note">Sharing options enabled</span></div></div>
    <div class="grid dashboard-grid"><div class="column"><section class="card"><div class="card-header"><div><h2 class="card-title">Recent activity</h2><p class="card-caption">Orders and bookings, if shared.</p></div><button class="small-link" data-section="history">View history →</button></div>${state.privacy.shareActivity ? renderRecentRecords() : '<p class="empty-state">Activity sharing is turned off by Amma. No activity is shown here.</p>'}</section><section class="card"><div class="card-header"><div><h2 class="card-title">Upcoming reminders</h2><p class="card-caption">Their acknowledgment is self-reported, not verified.</p></div><button class="small-link" data-section="reminders">Manage →</button></div>${state.privacy.shareReminders ? renderReminderRows() : '<p class="empty-state">Reminder sharing is turned off by Amma.</p>'}</section></div><div class="column"><section class="card wellbeing-card"><div class="wellbeing-icon">♡</div><div><strong>Support, not surveillance.</strong><p>This dashboard only shows information that Amma has chosen to share.</p></div></section><section class="card"><h2 class="card-title">Quick family links</h2><div class="shortcut-row" style="margin-top:13px"><button class="secondary-button" data-section="history">History & activity</button><button class="secondary-button" data-section="reminders">Reminders</button></div></section></div></div>`;
  bindActions();
}

function renderHistory() {
  $("#top-section").textContent = "History & activity";
  $("#top-subtitle").textContent = "A clear record of what happened, and when.";
  if (!state.privacy.shareTransactions && state.mode === "family") {
    $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">FAMILY SPACE</p><h1>History & activity</h1><p class="subheading">Orders, bookings and expense records.</p></div></div><section class="card"><h2 class="card-title">This information isn't being shared</h2><p class="subheading" style="margin-top:8px">Amma has turned off transaction sharing. She can change this any time from Sharing & privacy.</p><button class="secondary-button" style="margin-top:18px" data-section="privacy">Review sharing settings</button></section>`;
    bindActions(); return;
  }
  const records = filterRecords(state.records);
  $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">${state.mode === "family" ? "FAMILY SPACE" : "YOUR SPACE"}</p><h1>History & activity</h1><p class="subheading">${state.mode === "family" ? "A clear record, shared with Amma's permission." : "Your orders and journeys, all in one place."}</p></div><div class="section-heading-actions"><button class="secondary-button" data-action="export">Export</button></div></div>
    <div class="stat-grid"><div class="stat-card"><span class="stat-label">This month</span><strong class="stat-value">${money(totalForRange("month"))}</strong><span class="stat-note">Completed demo expenses</span></div><div class="stat-card"><span class="stat-label">This week</span><strong class="stat-value">${money(totalForRange("week"))}</strong><span class="stat-note">Simulated · not charged</span></div><div class="stat-card"><span class="stat-label">Orders & bookings</span><strong class="stat-value">${state.records.filter(r => ["grocery", "transport", "other"].includes(r.type)).length}</strong><span class="stat-note">All statuses included</span></div><div class="stat-card"><span class="stat-label">Last activity</span><strong class="stat-value" style="font-size:17px">${state.records.length ? niceDate([...state.records].sort((a,b) => new Date(b.timestamp)-new Date(a.timestamp))[0].timestamp) : "—"}</strong><span class="stat-note">Chronological record</span></div></div>
    <section class="card chart-card"><div><div class="card-header"><div><h2 class="card-title">Daily expense overview</h2><p class="card-caption">Completed simulated expenses · last 7 days</p></div></div><div class="bars" id="expense-chart">${renderExpenseChart()}</div></div><div><h3 class="card-title" style="margin-bottom:16px">By category</h3><div class="breakdown-list" id="category-breakdown">${renderCategoryBreakdown()}</div></div></section>
    <div class="filters"><input class="search-control" id="history-search" type="search" placeholder="Search orders, providers, references…" aria-label="Search transaction history" value="${esc(activeFilters.search)}"><select class="filter-control" id="filter-category" aria-label="Filter by category"><option value="all">All categories</option><option value="grocery">Groceries</option><option value="transport">Transportation</option><option value="other">Other services</option></select><select class="filter-control" id="filter-status" aria-label="Filter by status"><option value="all">All statuses</option><option value="completed">Completed</option><option value="pending">Pending</option><option value="cancelled">Cancelled</option><option value="failed">Failed</option></select><select class="filter-control" id="filter-range" aria-label="Filter by date"><option value="all">Any time</option><option value="today">Today</option><option value="week">Last 7 days</option><option value="month">This month</option></select><select class="filter-control" id="filter-type" aria-label="Filter by record type"><option value="all">All record types</option><option value="simulated">Simulated</option><option value="real">Real</option></select></div>
    <section class="card history-list" id="history-list">${renderHistoryRows(records)}</section><p class="privacy-note" style="margin-top:13px">Every order and ride here is a simulation. No provider is contacted and no payment is made. Reminder acknowledgments are self-reported, not verified.</p>`;
  bindActions();
  for (const [id, key] of [["filter-category", "category"], ["filter-status", "status"], ["filter-range", "range"], ["filter-type", "type"]]) {
    $(`#${id}`).value = activeFilters[key];
    $(`#${id}`).onchange = () => { activeFilters[key] = $(`#${id}`).value; updateHistoryList(); };
  }
  let searchTimer;
  $("#history-search").oninput = event => {
    activeFilters.search = event.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(updateHistoryList, 120);
  };
}

function filterRecords(records) {
  const term = activeFilters.search.toLowerCase().trim();
  const now = new Date();
  return records.filter(record => {
    if (activeFilters.category !== "all" && record.type !== activeFilters.category) return false;
    if (activeFilters.status !== "all" && record.status !== activeFilters.status) return false;
    if (activeFilters.type === "simulated" && !record.simulated || activeFilters.type === "real" && record.simulated) return false;
    if (activeFilters.range !== "all" && !withinRange(record.timestamp, activeFilters.range, now)) return false;
    const shareActivity = state.mode !== "family" || state.privacy.shareActivity;
    const searchable = [record.title, shareActivity ? record.request : "", shareActivity ? record.confirmedAction : "", record.provider, record.reference, record.pickup, record.destination].join(" ").toLowerCase();
    return !term || searchable.includes(term);
  }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

function withinRange(timestamp, range, now = new Date()) {
  const date = new Date(timestamp);
  if (range === "today") return date.toDateString() === now.toDateString();
  if (range === "week") return date >= new Date(now.getTime() - 7 * 86400000);
  if (range === "month") return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  return true;
}

function totalForRange(range) {
  if (!state.privacy.shareTransactions && state.mode === "family") return 0;
  const now = new Date();
  return state.records.filter(record => record.status === "completed" && record.amount > 0 && withinRange(record.timestamp, range, now)).reduce((sum, record) => sum + Number(record.amount), 0);
}

function renderExpenseChart() {
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const amount = state.records.filter(record => new Date(record.timestamp).toDateString() === date.toDateString() && record.status === "completed").reduce((sum, record) => sum + Number(record.amount || 0), 0);
    return { date, amount };
  });
  const max = Math.max(100, ...days.map(day => day.amount));
  return days.map((day, index) => `<div class="bar-wrap" title="${niceDate(day.date)} · ${money(day.amount)}"><span class="bar ${index === 6 ? "current" : ""}" style="height:${Math.max(3, day.amount / max * 84)}px"></span><span class="bar-label">${new Intl.DateTimeFormat(currentLanguage(), { weekday: "short" }).format(day.date)}</span></div>`).join("");
}

function renderCategoryBreakdown() {
  const categories = [["grocery", "Groceries"], ["transport", "Transportation"], ["other", "Other services"]];
  const totals = categories.map(([type, label]) => ({ type, label, amount: state.records.filter(record => record.type === type && record.status === "completed").reduce((sum, record) => sum + Number(record.amount || 0), 0) }));
  return totals.map(item => `<div class="breakdown-item"><span class="breakdown-color"></span>${item.label}<strong>${money(item.amount)}</strong></div>`).join("");
}

function renderHistoryRows(records) {
  if (!records.length) return '<p class="empty-state" style="padding:20px">No records match those filters yet. Try a different search.</p>';
  const shareActivity = state.mode !== "family" || state.privacy.shareActivity;
  return `<div class="data-table-head"><span>${translate("Order / booking")}</span><span>${translate(shareActivity ? "Request & provider" : "Provider")}</span><span>${translate("Date")}</span><span>${translate("Amount")}</span><span>${translate("Status")}</span></div>${records.map(record => `<article class="history-item"><span class="history-icon ${record.type === "transport" ? "transport" : ""}">${iconFor(record.type)}</span><div class="history-main"><strong>${esc(translate(record.title))}</strong><small>${esc(translate(humanType(record.type)))} · ${esc(record.reference || translate("No reference"))}</small></div><div class="history-detail"><strong>${esc(translateProvider(record.provider || "Provider not specified"))}</strong><small>${esc(translate(shareActivity ? record.confirmedAction || record.request || "Activity recorded" : "Transaction details shared"))}</small></div><span class="history-amount">${money(record.amount || 0)}</span><span class="status-pill ${esc(record.status)}">${esc(translate(record.status))}</span><button class="history-open" data-record="${esc(record.id)}" aria-label="${esc(translate(`Open details for ${record.title}`))}">›</button></article>`).join("")}`;
}

function translateProvider(provider) {
  const demo = provider.match(/^(.*) \(demo\)$/i);
  return demo ? `${demo[1]} (${translate("Demo")})` : translate(provider);
}

function updateHistoryList() {
  const list = $("#history-list");
  if (!list) return;
  list.innerHTML = renderHistoryRows(filterRecords(state.records));
  bindRecordDetails();
}

function renderReminders() {
  $("#top-section").textContent = "Reminders";
  $("#top-subtitle").textContent = "Gentle nudges, set by you or your family.";
  if (state.mode === "family" && !state.privacy.shareReminders) {
    $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">FAMILY SPACE</p><h1>Reminders</h1><p class="subheading">Reminder settings are controlled by Amma.</p></div></div><section class="card"><h2 class="card-title">Reminders aren't being shared</h2><p class="subheading" style="line-height:1.6;margin-top:8px">Amma has turned off reminder sharing, so the schedule and its controls are hidden here.</p><button class="secondary-button" style="margin-top:16px" data-section="privacy">Review sharing controls</button></section>`;
    bindNavigation();
    return;
  }
  $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">${state.mode === "family" ? "FAMILY SPACE" : "YOUR SPACE"}</p><h1>${state.mode === "family" ? "Reminders" : "My reminders"}</h1><p class="subheading">${state.mode === "family" ? "Manage the reminders Amma asked you to help with." : "Your schedule is yours. Acknowledgment is self-reported."}</p></div><button class="primary-button" data-action="add-reminder">＋ &nbsp;${translate("Add reminder")}</button></div>
    <div class="reminder-management"><section class="card"><div class="card-header"><div><h2 class="card-title">Your schedule</h2><p class="card-caption">Keep My Saathi open for local spoken reminders. Tap “Done” to record an acknowledgment.</p></div></div>${renderReminderAdminRows()}</section>
    <div class="column"><section class="card"><div class="wellbeing-icon">✚</div><h2 class="card-title" style="margin:11px 0 7px">Medicine reminders</h2><p class="subheading" style="line-height:1.55">These reminders follow the schedule entered by you or your family. My Saathi never changes a prescription or gives medical advice.</p></section><section class="card"><h2 class="card-title">A note on acknowledgment</h2><p class="subheading" style="line-height:1.6;margin-top:8px">Tapping “Done” records only what you told us. It cannot verify that medicine was taken.</p></section></div></div>`;
  bindActions();
  $$(".toggle").forEach(button => button.onclick = async () => {
    const reminder = state.reminders.find(item => item.id === button.dataset.reminder);
    reminder.active = !reminder.active;
    await persist(); render();
    notify(`${reminder.title} ${reminder.active ? "enabled" : "paused"}.`);
  });
  $$(".ack-button").forEach(button => button.onclick = () => acknowledgeReminder(button.dataset.id));
}

function renderReminderAdminRows() {
  if (!state.reminders.length) return `<p class="empty-state">${translate("No reminders yet. Add one when you are ready.")}</p>`;
  return state.reminders.map(reminder => {
    const icon = reminder.type === "medicine" ? "✚" : "◷";
    const acknowledged = reminder.acknowledged ? ` · ${translate("Acknowledged")}` : "";
    const ackLabel = reminder.acknowledged ? translate("Done ✓") : translate("Done");
    const toggleLabel = translate(reminder.active ? "Disable" : "Enable");
    return `<div class="reminder-admin-row"><span class="reminder-icon ${esc(reminder.type)}">${icon}</span><div class="reminder-info"><strong>${esc(translate(reminder.title))}</strong><small>${esc(translate(reminder.detail))} · ${esc(reminder.time)}${reminder.date ? ` · ${esc(reminder.date)}` : ""}${acknowledged}</small></div><button class="ack-button" data-id="${esc(reminder.id)}">${ackLabel}</button><button class="toggle" role="switch" aria-checked="${reminder.active}" aria-label="${toggleLabel} ${esc(translate(reminder.title))}" data-reminder="${esc(reminder.id)}"></button></div>`;
  }).join("");
}

function renderPrivacy() {
  $("#top-section").textContent = "Sharing & privacy";
  $("#top-subtitle").textContent = "Your information belongs to you.";
  $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">YOUR CHOICES</p><h1>Sharing & privacy</h1><p class="subheading">You decide what your family can see. You can change this any time.</p></div></div>
    <div class="reminder-management"><section class="card"><div class="card-header"><div><h2 class="card-title">What would you like to share?</h2><p class="card-caption">Changes are saved on this device.</p></div></div>
      ${privacyControl("shareActivity", "Shared activity", "Orders, bookings and their completion status.")}
      ${privacyControl("shareTransactions", "Orders & expenses", "Amounts, providers, payment status and receipts.")}
      ${privacyControl("shareReminders", "Reminders & acknowledgments", "Your reminder schedule and self-reported acknowledgments.")}
      <p class="privacy-note">This prototype stores information only in this browser on this device. It is not sent to a family member or external server. Role switching is for demonstration.</p>
    </section><div class="column"><section class="card"><div class="wellbeing-icon">♡</div><h2 class="card-title" style="margin:11px 0 7px">Your say comes first.</h2><p class="subheading" style="line-height:1.6">Turning sharing off hides those records in Family mode. Your own information stays available in your view.</p></section><section class="card"><h2 class="card-title">About your data</h2><p class="subheading" style="line-height:1.65;margin-top:9px">Reminders, settings and demo transactions are saved locally in your browser's IndexedDB database. No real orders, bookings, calls, payments or messages are sent.</p><button class="danger-button" style="margin-top:13px" data-action="clear-data">Clear local demo data</button></section></div></div>`;
  bindActions();
  $$("[data-privacy]").forEach(button => button.onclick = async () => {
    const key = button.dataset.privacy;
    state.privacy[key] = !state.privacy[key];
    await persist(); render();
    notify("Your sharing preference has been saved.");
  });
}

function renderSettings() {
  $("#top-section").textContent = "Family setup";
  $("#top-subtitle").textContent = "Preferences Amma asked you to help set up.";
  if (state.mode !== "family") {
    $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">YOUR CHOICES</p><h1>Family setup</h1><p class="subheading">These settings are managed in Family mode.</p></div></div><section class="card"><button class="secondary-button" data-mode="family">Switch to Family demo</button></section>`;
    bindActions(); return;
  }
  const contacts = state.contacts.map(contact => [contact.name, contact.relationship || "Trusted contact", contact.phone || "Demo contact"].join(" - ")).join("\n");
  const destinations = state.destinations.map(destination => [destination.name, destination.address].filter(Boolean).join(" - ")).join("\n");
  $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">FAMILY SPACE</p><h1>Family setup</h1><p class="subheading">Keep the little details ready, just the way Amma prefers.</p></div></div>
    <form id="family-settings-form"><div class="reminder-management"><div class="column">
      <section class="card"><div class="card-header"><div><h2 class="card-title">Trusted contacts</h2><p class="card-caption">One person per line: name – relationship – contact note.</p></div></div><div class="field"><label for="contact-list">Contacts Amma has chosen</label><textarea class="form-control" id="contact-list" rows="4" placeholder="Priya - Daughter - Demo contact">${esc(contacts)}</textarea></div><p class="card-caption" style="line-height:1.55">Calls and messages are always simulated in this prototype. Contact details stay on this device.</p></section>
      <section class="card"><div class="card-header"><div><h2 class="card-title">Saved destinations</h2><p class="card-caption">One destination per line: place name – address.</p></div></div><div class="field"><label for="destination-list">Places Amma may ask to visit</label><textarea class="form-control" id="destination-list" rows="3" placeholder="City Hospital - 24 Lakeview Road">${esc(destinations)}</textarea></div></section>
      <section class="card"><div class="card-header"><div><h2 class="card-title">Service & pickup preferences</h2><p class="card-caption">Used only to prepare demo order and ride details.</p></div></div><div class="form-grid"><div class="field"><label for="grocery-provider">Preferred grocery provider</label><input class="form-control" id="grocery-provider" maxlength="60" value="${esc(state.preferences.groceryProvider)}"></div><div class="field"><label for="pickup-address">Home pickup address</label><input class="form-control" id="pickup-address" maxlength="120" value="${esc(state.preferences.pickupAddress)}"></div><div class="field full"><label for="grocery-note">Grocery delivery preference</label><input class="form-control" id="grocery-note" maxlength="120" value="${esc(state.preferences.groceryNote)}"></div></div></section>
    </div><div class="column">
      <section class="card"><div class="card-header"><div><h2 class="card-title">Notification preferences</h2><p class="card-caption">These are local demo settings; no notifications are sent.</p></div></div>
        ${settingsToggle("completed", "Completed actions", "Demo confirmation is recorded.")}
        ${settingsToggle("cancelled", "Cancelled or failed actions", "A status is added to the timeline.")}
        ${settingsToggle("reminders", "Reminder acknowledgments", "Only if reminder sharing is enabled.")}
      </section>
      <section class="card"><div class="wellbeing-icon">♡</div><h2 class="card-title" style="margin:11px 0 7px">Respecting Amma's choices</h2><p class="subheading" style="line-height:1.6">These preferences help prepare her experience. She controls what your family can see in Sharing & privacy.</p><button class="small-link" type="button" data-section="privacy" style="padding-left:0">Review sharing controls →</button></section>
    </div></div><div class="form-actions"><button class="primary-button" type="submit">Save family setup</button></div></form>
    <p class="privacy-note" style="margin-top:14px">Settings are stored in this browser's local IndexedDB. No real contacts are called and no order providers receive these preferences.</p>`;
  bindNavigation();
  bindActions();
  $("#family-settings-form").onsubmit = async event => {
    event.preventDefault();
    const parseRows = (value, isContact) => value.split(/\r?\n/).map(line => line.split(" - ").map(part => part.trim()).filter(Boolean)).filter(parts => parts.length).map(parts => isContact
      ? { name: parts[0], relationship: parts[1] || "Trusted contact", phone: parts.slice(2).join(" - ") || "Demo contact" }
      : { name: parts[0], address: parts.slice(1).join(" - ") });
    state.contacts = parseRows($("#contact-list").value, true);
    state.destinations = parseRows($("#destination-list").value, false);
    state.preferences.groceryProvider = $("#grocery-provider").value.trim();
    state.preferences.groceryNote = $("#grocery-note").value.trim();
    state.preferences.pickupAddress = $("#pickup-address").value.trim();
    for (const button of $$("[data-notification]")) state.preferences.notifications[button.dataset.notification] = button.getAttribute("aria-checked") === "true";
    await persist(); render();
    notify("Family setup saved on this device.");
  };
  $$("[data-notification]").forEach(button => button.onclick = () => {
    const key = button.dataset.notification;
    state.preferences.notifications[key] = !state.preferences.notifications[key];
    button.setAttribute("aria-checked", String(state.preferences.notifications[key]));
    button.setAttribute("aria-label", translate(`${state.preferences.notifications[key] ? "Turn off" : "Turn on"} ${button.dataset.label}`));
  });
}

function settingsToggle(key, title, detail) {
  return `<div class="privacy-option"><div><strong>${title}</strong><small>${detail}</small></div><button class="toggle" type="button" role="switch" aria-checked="${state.preferences.notifications[key]}" aria-label="${translate(`${state.preferences.notifications[key] ? "Turn off" : "Turn on"} ${title}`)}" data-notification="${key}" data-label="${title}"></button></div>`;
}

function privacyControl(key, title, detail) {
  return `<div class="privacy-option"><div><strong>${title}</strong><small>${detail}</small></div><button class="toggle" role="switch" aria-checked="${state.privacy[key]}" aria-label="${state.privacy[key] ? "Turn off" : "Turn on"} ${title}" data-privacy="${key}"></button></div>`;
}

function renderActivity() {
  $("#top-section").textContent = "Shared timeline";
  $("#top-subtitle").textContent = "A chronological view of your shared activity.";
  if (!state.privacy.shareActivity && state.mode === "family") {
    $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">FAMILY SPACE</p><h1>Shared timeline</h1><p class="subheading">A chronological view of activity.</p></div></div><section class="card"><h2 class="card-title">Activity isn't being shared</h2><p class="subheading" style="margin-top:8px">Amma has chosen not to share activity records.</p></section>`;
    return;
  }
  const records = [...state.records].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  $("#page-container").innerHTML = `<div class="section-heading"><div><p class="eyebrow">${state.mode === "family" ? "FAMILY SPACE" : "YOUR SPACE"}</p><h1>Shared timeline</h1><p class="subheading">Original requests, confirmed actions and outcomes.</p></div></div><section class="card">${records.length ? records.map(record => `<div class="timeline-row"><span class="reminder-icon ${record.type === "transport" ? "routine" : ""}">${iconFor(record.type)}</span><div class="reminder-info"><strong>${esc(translate(record.title))}</strong><small>${esc(translate(record.request || "No original request recorded"))}</small><small>${esc(translate("Confirmed"))}: ${esc(translate(record.confirmedAction || "No confirmed action recorded"))} · ${niceDate(record.timestamp)} · ${shortTime(record.timestamp)} · ${esc(translate(record.simulated ? "Simulated" : "Recorded"))}</small></div><span class="status-pill ${esc(record.status)}">${esc(translate(record.status))}</span></div>`).join("") : '<p class="empty-state">No activity yet.</p>'}</section><p class="privacy-note" style="margin-top:13px">History records the request and outcome. Completed demo actions are simulated and no provider is contacted.</p>`;
}

function bindActions() {
  $$("[data-action]").forEach(button => button.onclick = () => handleAction(button.dataset.action));
  bindRecordDetails();
}

function bindRecordDetails() {
  $$("[data-record]").forEach(button => button.onclick = () => showRecord(button.dataset.record));
}

function showRecord(id) {
  const record = state.records.find(item => item.id === id);
  if (!record) return;
  const itemRows = (record.items || []).map(item => `<div class="receipt-row"><span>${esc(localizeGroceryText(item.name, currentLanguage()))} · ${esc(localizeGroceryText(item.quantity, currentLanguage()))} × ${money(item.unitPrice)}</span><strong>${money(item.total)}</strong></div>`).join("");
  const shareActivity = state.mode !== "family" || state.privacy.shareActivity;
  const fields = [
    ...(shareActivity ? [["Original voice request", record.request], ["Confirmed action", record.confirmedAction]] : []), ["Date & time", `${niceDate(record.timestamp)} · ${shortTime(record.timestamp)}`],
    ["Status", record.status], ["Type", humanType(record.type)], ["Provider", record.provider ? translateProvider(record.provider) : record.provider], ["Order / booking status", record.deliveryStatus || record.bookingStatus],
    ["Pickup", record.pickup], ["Destination", record.destination], ["Destination address", record.destinationAddress], ["Payment status", record.paymentStatus], ["Payment method", record.paymentMethod], ["Transaction reference", record.reference], ["Cancellation / refund", record.refundStatus || (record.status === "cancelled" ? "Cancelled · no charge in this demo" : "Not applicable")], ["Record type", record.simulated ? "Simulated · no real transaction" : "Recorded"]
  ].filter(([, value]) => value);
  openModal(`<h2 id="modal-title">${esc(translate(record.title))}</h2><p class="modal-subtitle">${translate("Receipt & activity details")} · ${esc(translate(humanType(record.type)))}</p>${fields.map(([label, value]) => `<div class="receipt-row"><span>${esc(translate(label))}</span><strong>${esc(translate(value))}</strong></div>`).join("")}${itemRows ? `<h3 class="card-title" style="margin:18px 0 8px">Item breakdown</h3>${itemRows}` : ""}<div class="receipt-row receipt-total"><span>${translate("Total")}</span><strong>${money(record.amount || 0)}</strong></div>`);
}

function openModal(html) {
  $("#modal-content").innerHTML = html;
  $("#modal-backdrop").hidden = false;
  translateCurrentPage();
  $("#modal-close").focus();
}

function closeModal() { $("#modal-backdrop").hidden = true; }

function updateAssistant(text, transcript = "", interpreted = "", options = []) {
  const reply = $("#assistant-reply");
  if (!reply) return;
  reply.textContent = translate(text);
  const feedback = $("#voice-feedback");
  const locale = currentLanguage();
  feedback.innerHTML = `${transcript ? `<p class="transcript">${locale === "te-IN" ? "నేను విన్నది" : locale === "hi-IN" ? "मैंने सुना" : "I heard"}: “${esc(transcript)}”</p>` : ""}${interpreted ? `<p class="interpreted">${locale === "te-IN" ? "నేను అర్థం చేసుకున్నది" : locale === "hi-IN" ? "मैंने समझा" : "I understood"}: ${esc(translate(interpreted))}</p>` : ""}${options.length ? `<div class="prompt-options">${options.map(option => `<button data-choice="${esc(option.value)}" class="${option.cancel ? "cancel-choice" : ""}">${esc(translate(option.label))}</button>`).join("")}</div>` : ""}`;
  if (options.length) $$("[data-choice]", feedback).forEach(button => button.onclick = () => processChoice(button.dataset.choice));
}

function handleUtterance(text) {
  setVoiceStatus("processing");
  const normalized = text.toLowerCase();
  if (currentPrompt) {
    processPromptAnswer(text);
    return;
  }
  const interpreted = interpret(text, normalized);
  if (interpreted.intent === "unclear") {
    const message = "I'm not quite sure what you need yet. Would you like groceries, a ride, a reminder, or help with something else?";
    updateAssistant(message, text, "I need a little more detail.", [{ value: "groceries", label: "Groceries" }, { value: "ride", label: "Book a ride" }, { value: "reminder", label: "Set a reminder" }, { value: "help", label: "More help" }]);
    say(message);
    return;
  }
  if (interpreted.intent === "grocery") beginGrocery(text, interpreted);
  else if (interpreted.intent === "transport") beginRide(text, interpreted.destination);
  else if (interpreted.intent === "reminder") beginReminder(text, interpreted);
  else if (interpreted.intent === "acknowledgment") handleAcknowledgment(text);
  else if (interpreted.intent === "message") beginContactAction("message", text, normalized);
  else if (interpreted.intent === "call") beginContactAction("call", text, normalized);
  else if (interpreted.intent === "cancel") handleAction("cancel");
  else if (interpreted.intent === "help") handleAction("help");
}

function interpret(text, normalized = text.toLowerCase()) {
  const groceryWords = /\b(grocer|vegetable|veggie|tomato(?:es)?|potato(?:es)?|onions?|rice|milk|bread|sugar|tea|order|buy|shopping)\b|కూరగాయ|టమాట|బంగాళాదుంప|ఉల్లిపాయ|పాలు|బియ్యం|చక్కెర|టీ|కూర|सब्ज़ी|सब्जी|टमाटर|आलू|प्याज|चावल|दूध|चीनी|चाय|खरीद/;
  const rideWords = /\b(ride|taxi|cab|drive|hospital|go to|travel|transport)\b|రైడ్|హాస్పిటల్|వెళ్లాలి|जाना|अस्पताल|गाड़ी/;
  const reminderWords = /\b(remind|reminder|medicine|medication|tablet|pill|walk|water|appointment|exercise|hydration|household task)\b|మందు|మందులు|గుర్తు|అపాయింట్మెంట్|దాహం|व्यायाम|अपॉइंटमेंट|दवाई|दवा|याद दिला/;
  const messageWords = /\b(message|text|whatsapp|send a message)\b|మెసేజ్|संदेश|मैसेज/;
  const callWords = /\b(call|phone|ring)\b|కాల్|ఫోన్|कॉल|फोन/;
  const yesWords = /\b(yes|yeah|yep|sure|okay|ok|correct|right)\b|అవును|సరే|हाँ|हां|ठीक/;
  const noWords = /\b(no|nope|not that|wrong|cancel)\b|కాదు|వద్దు|नहीं|ना/;
  if (/\b(took (?:my )?medicine|taken (?:my )?medicine|medicine (?:done|taken)|took it|i did|medicine done)\b|తీసుకున్నా|తీసుకున్నాను|ले ली|खा ली/.test(normalized)) return { intent: "acknowledgment" };
  if (groceryWords.test(normalized)) return { intent: "grocery", items: parseItems(text) };
  if (rideWords.test(normalized)) {
    const namedDestination = text.match(/(?:to|going to|go to|వెళ్లాలి|जाना है)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/i);
    const destination = namedDestination?.[1] || (/hospital|హాస్పిటల్|अस्पताल/.test(normalized) ? "City Hospital" : "");
    return { intent: "transport", destination };
  }
  if (reminderWords.test(normalized)) {
    const title = /medicine|medication|tablet|pill|దవా|మందు|దवा|दवाई/.test(normalized) ? "Medicine reminder"
      : /appointment|అపాయింట్మెంట్|अपॉइंटमेंट/.test(normalized) ? "Appointment"
        : /water|hydration|దాహం|पानी/.test(normalized) ? "Drink some water"
          : /exercise|walk|fresh air|व्यायाम/.test(normalized) ? "A little fresh air"
            : "";
    return { intent: "reminder", reminderTitle: title, reminderTime: parseTime(text), reminderDate: parseDate(text) };
  }
  if (messageWords.test(normalized)) return { intent: "message" };
  if (callWords.test(normalized)) return { intent: "call" };
  if (/\b(took it|taken|done)\b|తీసుకున్నా|తీసుకున్నాను|ले ली|खा ली/.test(normalized)) return { intent: "acknowledgment" };
  if (yesWords.test(normalized)) return { intent: "yes" };
  if (noWords.test(normalized)) return { intent: "no" };
  if (/\b(cancel|stop|never mind)\b/.test(normalized)) return { intent: "cancel" };
  if (/\b(help|what can you do)\b|సహాయం|मदद/.test(normalized)) return { intent: "help" };
  return { intent: "unclear" };
}

function parseItems(text) {
  const normalizedText = text
    .replace(/[०-९]/g, digit => String("०१२३४५६७८९".indexOf(digit)))
    .replace(/[౦-౯]/g, digit => String("౦౧౨౩౪౫౬౭౮౯".indexOf(digit)))
    .replace(/కిలోల?|కిలోగ్రాములు?/gi, "kg")
    .replace(/किलो(?:ग्राम)?/gi, "kg")
    .replace(/టమాటాలు?|టమోటాలు?|टमाटर/gi, "tomatoes")
    .replace(/బంగాళాదుంపలు?|ఆలుగడ్డలు?|आलू/gi, "potatoes")
    .replace(/ఉల్లిపాయలు?|प्याज/gi, "onions")
    .replace(/బియ్యం|चावल/gi, "rice")
    .replace(/చక్కెర|चीनी/gi, "sugar")
    .replace(/పాలు|दूध/gi, "milk")
    .replace(/బ్రెడ్|ब्रेड/gi, "bread")
    .replace(/టీ|चाय/gi, "tea");
  const quantity = "(\\d+(?:\\.\\d+)?|one|two|three|four|five|ఒకటి?|రెండు|మూడు|ఒక|एक|दो|तीन|चार|पांच)";
  const patterns = [
    { regex: new RegExp(`${quantity}\\s*(kilo(?:s)?|kg)\\s+(?:of\\s+)?(tomato(?:es)?|potato(?:es)?|onions?|rice|sugar)`, "gi"), unit: "kg" },
    { regex: new RegExp(`${quantity}\\s+(tomato(?:es)?|potato(?:es)?|onions?|milk|bread|rice|sugar|tea)`, "gi"), unit: "item" }
  ];
  const amounts = { one: 1, two: 2, three: 3, four: 4, five: 5, "ఒక": 1, "ఒకటి": 1, "రెండు": 2, "మూడు": 3, "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5 };
  const singular = { tomatoes: "Tomato", tomato: "Tomato", potatoes: "Potato", potato: "Potato", onions: "Onion", onion: "Onion" };
  const items = [];
  for (const { regex, unit } of patterns) {
    for (const match of normalizedText.matchAll(new RegExp(regex.source, "gi"))) {
      const amount = Number(match[1]) || amounts[match[1].toLowerCase()] || amounts[match[1]] || 0;
      const nameText = match[unit === "kg" ? 3 : 2].toLowerCase();
      const name = singular[nameText] || nameText.charAt(0).toUpperCase() + nameText.slice(1);
      if (amount > 0) items.push({ name, quantity: `${amount} ${unit === "kg" ? "kg" : amount === 1 ? "item" : "items"}`, amount, unit });
    }
  }
  return items;
}

function beginGrocery(request, parsed = {}) {
  const items = parsed.items || parseItems(request);
  currentPrompt = { kind: "grocery", request, items };
  if (!items.length) {
    const message = "What would you like me to add to your grocery list? You can tell me the item and quantity, like two kilos of tomatoes.";
    updateAssistant(message, request, "Order groceries · I need the item and quantity.", [{ value: "example-tomatoes", label: "2 kg tomatoes" }, { value: "cancel", label: "Cancel", cancel: true }]);
    say(message);
  } else confirmGrocery();
}

function confirmGrocery() {
  const items = currentPrompt.items || [];
  const pricedItems = priceGroceryItems(items);
  const deliveryFee = 50;
  const total = pricedItems.reduce((sum, item) => sum + item.total, deliveryFee);
  const summary = pricedItems.map(item => `${item.quantity} ${item.name} (${money(item.unitPrice)}/${item.unit === "kg" ? "kg" : "item"} × ${item.amount} = ${money(item.total)})`).join(", ");
  const message = `I have ${summary}, plus a ${money(deliveryFee)} demo delivery fee. Estimated total ${money(total)}. Would you like me to place this simulated order? No payment will be made.`;
  updateAssistant(message, currentPrompt.request, `Item prices: ${summary}. Demo delivery fee: ${money(deliveryFee)}. Total: ${money(total)}. This is a simulation.`, [{ value: "confirm-grocery", label: "Place demo order" }, { value: "change-grocery", label: "Change items" }, { value: "cancel", label: "Cancel", cancel: true }]);
  say(message);
}

function priceGroceryItems(items) {
  return items.map(item => {
    const price = item.name.toLowerCase().includes("tomato") ? 48 : item.name.toLowerCase().includes("potato") ? 40 : item.name.toLowerCase().includes("onion") ? 55 : item.name.toLowerCase().includes("milk") ? 60 : item.name.toLowerCase().includes("tea") ? 95 : item.name.toLowerCase().includes("sugar") ? 52 : 45;
    const amount = item.amount || 1;
    return { name: item.name, quantity: item.quantity, amount, unit: item.unit, unitPrice: price, total: Math.round(price * amount) };
  });
}

function beginRide(request, destination = "") {
  const search = `${request} ${destination}`.toLowerCase();
  const saved = state.destinations.find(item => search.includes(item.name.toLowerCase()) || /hospital|హాస్పిటల్|अस्पताल/.test(search) && /hospital|హాస్పిటల్|अस्पताल/.test(item.name.toLowerCase()));
  currentPrompt = { kind: "ride", request, destination: saved?.name || destination, destinationAddress: saved?.address || "", pickup: `Home · ${state.preferences.pickupAddress || "Pickup address not set"}`, savedDestination: Boolean(saved) };
  if (!currentPrompt.destination) {
    const message = "Where would you like to go? You can say a place name, like City Hospital.";
    const options = state.destinations.slice(0, 3).map((item, index) => ({ value: index === 0 ? "destination-hospital" : `destination-${index}`, label: item.name }));
    options.push({ value: "cancel", label: "Cancel", cancel: true });
    updateAssistant(message, request, "Book a ride · destination needed.", options);
    say(message);
  } else if (saved) askSavedDestination();
  else confirmRide();
}

function askSavedDestination() {
  currentPrompt.stage = "saved-destination";
  const message = `Do you mean your saved destination, ${currentPrompt.destination}?`;
  updateAssistant(message, currentPrompt.request, `Ride destination: ${currentPrompt.destination}. Please confirm.`, [{ value: "yes", label: `Yes, ${currentPrompt.destination}` }, { value: "no", label: "No, choose another" }, { value: "cancel", label: "Cancel", cancel: true }]);
  say(message);
}

function confirmRide() {
  currentPrompt.stage = "provider";
  const destination = currentPrompt.destinationAddress ? `${currentPrompt.destination}, ${currentPrompt.destinationAddress}` : currentPrompt.destination;
  const message = `I have a demo ride from ${currentPrompt.pickup} to ${destination}. Which demo provider would you prefer? No driver will be contacted.`;
  updateAssistant(message, currentPrompt.request, `Ride: ${currentPrompt.pickup} → ${destination}. Choose a provider and fare.`, [
    { value: "ride-provider-saathi", label: `Saathi Rides · ${money(240)}` },
    { value: "ride-provider-city", label: `City Cabs · ${money(310)}` },
    { value: "ride-provider-auto", label: `Auto Saathi · ${money(120)}` },
    { value: "cancel", label: "Cancel", cancel: true }
  ]);
  say(message);
}

function confirmRideBooking() {
  currentPrompt.stage = "confirm";
  const destination = currentPrompt.destinationAddress ? `${currentPrompt.destination}, ${currentPrompt.destinationAddress}` : currentPrompt.destination;
  const message = `Please confirm: ${currentPrompt.provider} from ${currentPrompt.pickup} to ${destination}, estimated demo fare ${money(currentPrompt.fare)}. No driver will be contacted and no fare will be charged.`;
  updateAssistant(message, "", `Ride: ${currentPrompt.pickup} → ${destination}. ${currentPrompt.provider}, estimated ${money(currentPrompt.fare)}. Simulation only.`, [{ value: "confirm-ride", label: "Confirm demo ride" }, { value: "change-ride-destination", label: "Change destination" }, { value: "change-ride-provider", label: "Change provider" }, { value: "cancel", label: "Cancel", cancel: true }]);
  say(message);
}

function beginReminder(request, parsed = {}) {
  const appointment = /appointment|doctor/i.test(parsed.reminderTitle || "");
  currentPrompt = { kind: "reminder", request, title: parsed.reminderTitle || "", time: parsed.reminderTime || "", date: parsed.reminderDate || "", stage: appointment && parsed.reminderTime && !parsed.reminderDate ? "date" : parsed.reminderTime ? "confirm" : parsed.reminderTitle ? "time" : "title" };
  if (currentPrompt.time && !appointment) {
    const message = `I'll set a reminder for ${currentPrompt.title || "your routine"} at ${currentPrompt.time}. Should I save it?`;
    updateAssistant(message, request, `Reminder: ${currentPrompt.title || "your routine"}, ${currentPrompt.time}.`, [{ value: "confirm-reminder", label: "Save reminder" }, { value: "change-reminder", label: "Change details" }, { value: "cancel", label: "Cancel", cancel: true }]);
    say(message);
    return;
  }
  if (currentPrompt.time && currentPrompt.date) {
    const message = `I'll remind you about ${currentPrompt.title} on ${currentPrompt.date} at ${currentPrompt.time}. Should I save it?`;
    currentPrompt.stage = "confirm";
    updateAssistant(message, request, `Appointment reminder: ${currentPrompt.date}, ${currentPrompt.time}.`, [{ value: "confirm-reminder", label: "Save reminder" }, { value: "change-reminder", label: "Change details" }, { value: "cancel", label: "Cancel", cancel: true }]);
    say(message);
    return;
  }
  if (currentPrompt.stage === "date") {
    const message = "What date is the appointment? You can say today, tomorrow, or a date like 30/11.";
    updateAssistant(message, request, "Appointment · date needed.", [{ value: "cancel", label: "Cancel", cancel: true }]);
    say(message);
    return;
  }
  const message = currentPrompt.title === "Medicine reminder" ? "What time should I remind you? Please follow your prescribed schedule."
    : currentPrompt.title === "Appointment" ? "What time is the appointment?"
      : currentPrompt.title ? `What time would you like me to remind you about ${currentPrompt.title.toLowerCase()}?`
        : "What would you like me to remind you about?";
  updateAssistant(message, request, "Set a reminder · I need the reminder and time.", [{ value: "reminder-medicine", label: "Medicine" }, { value: "reminder-walk", label: "A walk" }, { value: "cancel", label: "Cancel", cancel: true }]);
  say(message);
}

function beginContactAction(kind, request, normalized) {
  const contacts = state.contacts;
  const contact = contacts.find(item => normalized.includes(item.name.toLowerCase()) || normalized.includes(item.relationship.toLowerCase()));
  if (!contact) {
    if (!contacts.length) {
      const message = "There are no saved trusted contacts yet. Ask your family to add one in Family setup.";
      updateAssistant(message, request, "No trusted contacts are available.");
      say(message);
      return;
    }
    currentPrompt = { kind, request, stage: "contact" };
    const message = `Who would you like me to ${kind === "call" ? "call" : "message"}?`;
    updateAssistant(message, request, `${kind === "call" ? "Call" : "Send a message"} · choose a saved contact.`, contacts.map(item => ({ value: `${kind}-${item.name.toLowerCase()}`, label: item.name })));
    say(message);
    return;
  }
  currentPrompt = { kind, request, contact: contact.name, stage: kind === "message" ? "message" : "confirm" };
  if (kind === "message") {
    const message = `What would you like me to say to ${contact.name}? I will read it back before confirming.`;
    updateAssistant(message, request, `Message to ${contact.name} · message text needed.`);
    say(message);
  } else {
    const message = `I have ${contact.name} selected. Shall I place a simulated call? This demo will not start a real call.`;
    updateAssistant(message, request, `Call ${contact.name} · simulation only.`, [{ value: "confirm-call", label: "Confirm demo call" }, { value: "change-contact", label: "Change contact" }, { value: "cancel", label: "Cancel", cancel: true }]);
    say(message);
  }
}

function handleAcknowledgment(transcript) {
  const activeMedicineReminders = state.reminders.filter(item => item.type === "medicine" && item.active);
  if (!activeMedicineReminders.length) {
    updateAssistant("I don't see an active medicine reminder to acknowledge. You can add one in My reminders.", transcript, "No active medicine reminder.");
    say("I don't see an active medicine reminder to acknowledge.");
    return;
  }
  const reminder = activeMedicineReminders.find(item => !item.acknowledged);
  if (!reminder) {
    const message = "You've already acknowledged today's medicine reminder. I haven't changed that record.";
    updateAssistant(message, transcript, "Today's acknowledgment is already recorded.");
    say(message);
    return;
  }
  acknowledgeReminder(reminder.id);
  updateAssistant("Thank you. I've recorded your acknowledgment. This is self-reported.", transcript, `Acknowledgment recorded for ${reminder.title}.`);
}

function processPromptAnswer(text) {
  const normalized = text.toLowerCase().trim();
  const intent = interpret(text, normalized).intent;
  if (intent === "cancel" || intent === "no" && currentPrompt.kind !== "ride" && currentPrompt.stage !== "saved-destination") {
    handleAction("cancel", text);
    return;
  }
  if (["call", "message"].includes(currentPrompt.kind) && currentPrompt.stage === "contact") {
    const contact = state.contacts.find(item => normalized.includes(item.name.toLowerCase()) || normalized.includes(item.relationship.toLowerCase()));
    if (!contact) {
      const message = state.contacts.length ? `I couldn't match that to a saved contact. Please say ${state.contacts.map(item => item.name).join(" or ")}.` : "There are no saved trusted contacts. Ask your family to add one in Family setup.";
      updateAssistant(message, text, "No saved contact matched.");
      say(message);
      return;
    }
    currentPrompt.contact = contact.name;
    if (currentPrompt.kind === "call") {
      currentPrompt.stage = "confirm";
      const message = `I have ${contact.name} selected. Shall I place a simulated call? No real call will be started.`;
      updateAssistant(message, text, `Call ${contact.name}. Simulation only.`, [{ value: "confirm-call", label: "Confirm demo call" }, { value: "change-contact", label: "Change contact" }, { value: "cancel", label: "Cancel", cancel: true }]);
      say(message);
    } else {
      currentPrompt.stage = "message";
      const message = `What would you like me to say to ${contact.name}?`;
      updateAssistant(message, text, `Message to ${contact.name} · message text needed.`);
      say(message);
    }
    return;
  }
  if (currentPrompt.kind === "grocery") {
    if (currentPrompt.items.length === 0) {
      if (/example-tomatoes/.test(normalized)) currentPrompt.items = [{ name: "Tomato", quantity: "2 kg", amount: 2, unit: "kg" }];
      else currentPrompt.items = parseItems(text);
      if (!currentPrompt.items.length) {
        const message = "I didn't catch the item and amount. Could you say something like two kilos of tomatoes? Nothing has been ordered.";
        updateAssistant(message, text, "I need an item and quantity before I can prepare your list.");
        say(message);
        return;
      }
      currentPrompt.request += `; ${text}`;
      confirmGrocery();
      return;
    }
    if (intent === "yes" || normalized === "confirm-grocery") completeGrocery();
    else if (intent === "no") handleAction("cancel");
    else {
      const items = parseItems(text);
      if (items.length) {
        currentPrompt.items = items;
        currentPrompt.request = text;
        confirmGrocery();
      } else {
        const message = "Would you like me to place the order, change an item, or cancel?";
        updateAssistant(message, text, "Please confirm, change an item, or cancel.", [{ value: "confirm-grocery", label: "Place demo order" }, { value: "cancel", label: "Cancel", cancel: true }]);
      }
    }
    return;
  }
  if (currentPrompt.kind === "ride") {
    if (currentPrompt.stage === "saved-destination") {
      if (intent === "yes" || normalized === "destination-hospital") {
        currentPrompt.destination = state.destinations.find(item => item.name === currentPrompt.destination)?.name || currentPrompt.destination;
        confirmRide();
      } else if (intent === "no") {
        currentPrompt.stage = "destination";
        const message = "No problem. Where would you like to go instead?";
        updateAssistant(message, text, "Please say the destination.", [{ value: "destination-hospital", label: state.destinations.find(item => /hospital|హాస్పిటల్|अस्पताल/.test(item.name.toLowerCase()))?.name || "Saved destination" }, { value: "cancel", label: "Cancel", cancel: true }]);
        say(message);
      } else clarifyYesNo(text);
    } else if (currentPrompt.stage === "destination") {
      if (text.trim().length < 2) {
        const message = "I didn't catch the destination. Please tell me a place name. Nothing has been booked.";
        updateAssistant(message, text, "Destination not clear enough.");
        say(message);
      } else {
        const saved = state.destinations.find(item => item.name.toLowerCase() === text.trim().toLowerCase());
        currentPrompt.destination = saved?.name || text.trim();
        currentPrompt.destinationAddress = saved?.address || "";
        confirmRide();
      }
    } else if (currentPrompt.stage === "provider") {
      const providers = [
        { names: ["saathi rides", "saathi"], provider: "Saathi Rides (demo)", fare: 240 },
        { names: ["city cabs", "city cab", "cabs", "cab"], provider: "City Cabs (demo)", fare: 310 },
        { names: ["auto saathi", "auto", "three wheeler"], provider: "Auto Saathi (demo)", fare: 120 }
      ];
      const selected = providers.find(option => option.names.some(name => normalized.includes(name)));
      if (!selected) {
        const message = "Please choose Saathi Rides, City Cabs, or Auto Saathi. Nothing has been booked.";
        updateAssistant(message, text, "A ride provider and fare are needed before confirmation.", [
          { value: "ride-provider-saathi", label: `Saathi Rides · ${money(240)}` },
          { value: "ride-provider-city", label: `City Cabs · ${money(310)}` },
          { value: "ride-provider-auto", label: `Auto Saathi · ${money(120)}` },
          { value: "cancel", label: "Cancel", cancel: true }
        ]);
        say(message);
      } else {
        currentPrompt.provider = selected.provider;
        currentPrompt.fare = selected.fare;
        confirmRideBooking();
      }
    } else if (intent === "yes" || normalized === "confirm-ride") completeRide();
    else clarifyYesNo(text);
    return;
  }
  if (currentPrompt.kind === "reminder") {
    if (currentPrompt.stage === "confirm") {
      if (intent === "yes" || normalized === "confirm-reminder") completeReminder();
      else if (intent === "no") handleAction("cancel", text);
      else clarifyYesNo(text);
      return;
    }
    if (currentPrompt.stage === "date") {
      currentPrompt.date = parseDate(text);
      if (!currentPrompt.date) {
        const message = "I didn't catch a valid appointment date. Please say today, tomorrow, or a future date like 30/11.";
        updateAssistant(message, text, "Appointment date is not clear. Nothing has been saved.");
        say(message);
        return;
      }
    }
    if (currentPrompt.stage === "title") {
      currentPrompt.title = /medicine|tablet|दवा|మందు/i.test(text) ? "Medicine reminder" : /appointment|doctor|అపాయింట్మెంట్|अपॉइंटमेंट/i.test(text) ? "Appointment" : text.trim();
      currentPrompt.time = parseTime(text);
      currentPrompt.date = parseDate(text);
      currentPrompt.stage = currentPrompt.time ? "confirm" : "time";
    } else if (currentPrompt.stage === "time") {
      currentPrompt.time = parseTime(text);
    }
    if (!currentPrompt.time) {
      const message = currentPrompt.stage === "time" ? "What time would you like? You could say nine in the morning or 8 PM." : "What would you like me to remind you about?";
      updateAssistant(message, text, currentPrompt.title ? `Reminder: ${currentPrompt.title}. Time needed.` : "Reminder details needed.");
      say(message);
      return;
    }
    if (currentPrompt.title === "Appointment" && !currentPrompt.date) {
      currentPrompt.stage = "date";
      const message = "What date is the appointment? You can say today, tomorrow, or a date like 30/11.";
      updateAssistant(message, text, "Appointment time captured; date still needed.");
      say(message);
      return;
    }
    currentPrompt.stage = "confirm";
    const message = currentPrompt.title === "Appointment"
      ? `I'll remind you about your appointment on ${currentPrompt.date} at ${currentPrompt.time}. Should I save it?`
      : `I'll set a reminder for ${currentPrompt.title} at ${currentPrompt.time}. Should I save it?`;
    updateAssistant(message, text, `${currentPrompt.title === "Appointment" ? "Appointment" : "Reminder"}: ${currentPrompt.title}, ${currentPrompt.date ? `${currentPrompt.date}, ` : ""}${currentPrompt.time}.`, [{ value: "confirm-reminder", label: "Save reminder" }, { value: "change-reminder", label: "Change details" }, { value: "cancel", label: "Cancel", cancel: true }]);
    say(message);
    return;
  }
  if (currentPrompt.kind === "call") {
    if (currentPrompt.stage === "contact") {
      const match = /ravi|son|కొడుకు|बेटा/i.test(text) ? "Ravi" : /priya|daughter|बेटी/i.test(text) ? "Priya" : null;
      if (!match) { updateAssistant("I couldn't match that to a saved contact. Please say Priya or Ravi.", text, "No saved contact matched."); return; }
      currentPrompt.contact = match;
      currentPrompt.stage = "confirm";
      const message = `I have ${match} selected. Shall I place a simulated call? No real call will be started.`;
      updateAssistant(message, text, `Call ${match}. Simulation only.`, [{ value: "confirm-call", label: "Confirm demo call" }, { value: "cancel", label: "Cancel", cancel: true }]);
      say(message);
    } else if (intent === "yes" || normalized === "confirm-call") completeContact("call");
    else clarifyYesNo(text);
    return;
  }
  if (currentPrompt.kind === "message") {
    if (currentPrompt.stage === "contact") {
      const match = /ravi|son|ಕೊడుకు|बेटा/i.test(text) ? "Ravi" : /priya|daughter|बेटी/i.test(text) ? "Priya" : null;
      if (!match) { updateAssistant("I couldn't match that to a saved contact. Please say Priya or Ravi.", text, "No saved contact matched."); return; }
      currentPrompt.contact = match;
      currentPrompt.stage = "message";
      updateAssistant(`What would you like me to say to ${match}?`, text, `Message to ${match} · message text needed.`);
      return;
    }
    if (currentPrompt.stage === "message") {
      currentPrompt.message = text;
      currentPrompt.stage = "confirm";
      const message = `I'll send this simulated message to ${currentPrompt.contact}: “${text}”. No message will be sent. Is that correct?`;
      updateAssistant(message, text, `Message to ${currentPrompt.contact}: ${text}. Simulation only.`, [{ value: "confirm-message", label: "Confirm demo message" }, { value: "change-message", label: "Change message" }, { value: "change-contact", label: "Change recipient" }, { value: "cancel", label: "Cancel", cancel: true }]);
      say(message);
    } else if (intent === "yes" || normalized === "confirm-message") completeContact("message");
    else clarifyYesNo(text);
  }
}

function parseTime(value) {
  const text = value.toLowerCase();
  const hourWords = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|एक|दो|तीन|चार|पांच|छह|सात|आठ|नौ|दस|ग्यारह|बारह|ఒకటి?|రెండు|మూడు|నాలుగు|ఐదు|ఆరు|ఏడు|ఎనిమిది|తొమ్మిది|పది|పదకొండు|పన్నెండు";
  const timeSuffix = "am|pm|in the morning|in the afternoon|in the evening|morning|afternoon|evening|noon|सुबह|शाम|ఉదయం|సాయంత్రం";
  const matches = [...text.matchAll(new RegExp(`(?<![\\d/.-])(\\d{1,2}|${hourWords})(?![\\d/.-])(?::(\\d{2}))?\\s*(${timeSuffix})?`, "gi"))];
  const match = matches.find(candidate => candidate[2] || candidate[3] || text.trim() === candidate[1] || /\b(?:at|around|by)\s*$/i.test(text.slice(0, candidate.index)));
  if (!match) return "";
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "ग्यारह": 11, "बारह": 12, "ఒక": 1, "ఒకటి": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8, "తొమ్మిది": 9, "పది": 10, "పదకొండు": 11, "పన్నెండు": 12 };
  let hour = Number(match[1]) || words[match[1]];
  const minute = Number(match[2] || 0);
  const suffix = match[3] || "";
  if (minute > 59 || hour > 23) return "";
  if (/pm|afternoon|evening|noon|शाम|సాయంత్రం/.test(suffix) && hour < 12) hour += 12;
  if (/am|morning|सुबह|ఉదయం/.test(suffix) && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function clarifyYesNo(text) {
  const message = "I want to make sure I understood. Would you like me to continue, or cancel?";
  updateAssistant(message, text, "I'm not certain of your answer. Nothing has been completed.", [{ value: "yes", label: "Yes, continue" }, { value: "cancel", label: "Cancel", cancel: true }]);
  say(message);
}

function processChoice(value) {
  if (value === "cancel") { handleAction("cancel"); return; }
  if (value === "repeat") { say(lastAssistantText); return; }
  if (value === "change-grocery" && currentPrompt?.kind === "grocery") {
    currentPrompt.items = [];
    const message = "What would you like on the corrected grocery list? Please say each item and quantity. Nothing has been ordered.";
    updateAssistant(message, "", "The list is being changed. I will show the prices again before confirmation.");
    say(message);
    return;
  }
  if (value === "change-ride-destination" && currentPrompt?.kind === "ride") {
    currentPrompt.destination = "";
    currentPrompt.destinationAddress = "";
    currentPrompt.stage = "destination";
    const message = "Where would you like to go instead? I'll show the provider and fare again before booking.";
    updateAssistant(message, "", "Ride destination correction requested. Nothing has been booked.");
    say(message);
    return;
  }
  if (value === "change-ride-provider" && currentPrompt?.kind === "ride") {
    confirmRide();
    return;
  }
  if (value === "change-reminder" && currentPrompt?.kind === "reminder") {
    currentPrompt.stage = "title";
    const message = "What should I remind you about instead?";
    updateAssistant(message, "", "Reminder details are being changed. I will ask you to confirm again.");
    say(message);
    return;
  }
  if (value === "change-message" && currentPrompt?.kind === "message") {
    currentPrompt.stage = "message";
    const message = `Please say the corrected message for ${currentPrompt.contact}. I will read it back before confirming.`;
    updateAssistant(message, "", `Message recipient remains ${currentPrompt.contact}.`);
    say(message);
    return;
  }
  if (value === "change-contact" && ["call", "message"].includes(currentPrompt?.kind)) {
    beginContactAction(currentPrompt.kind, currentPrompt.request, "");
    return;
  }
  const rideProvider = {
    "ride-provider-saathi": ["Saathi Rides (demo)", 240],
    "ride-provider-city": ["City Cabs (demo)", 310],
    "ride-provider-auto": ["Auto Saathi (demo)", 120]
  }[value];
  if (rideProvider && currentPrompt?.kind === "ride" && currentPrompt.stage === "provider") {
    [currentPrompt.provider, currentPrompt.fare] = rideProvider;
    confirmRideBooking();
    return;
  }
  if (value === "repeat-request") { startListening(); return; }
  if (value === "example-tomatoes") { processPromptAnswer("2 kg tomatoes"); return; }
  if (value.startsWith("destination-")) {
    const destinationIndex = Number(value.slice("destination-".length));
    const destination = value === "destination-hospital" ? state.destinations.find(item => /hospital|హాస్పిటల్|अस्पताल/.test(item.name.toLowerCase())) || state.destinations[0] : state.destinations[destinationIndex];
    if (!destination) return;
    if (!currentPrompt) currentPrompt = { kind: "ride", request: "Book a ride", pickup: `Home · ${state.preferences.pickupAddress || "Pickup address not set"}` };
    currentPrompt.destination = destination.name;
    currentPrompt.destinationAddress = destination.address || "";
    currentPrompt.savedDestination = true;
    askSavedDestination();
    return;
  }
  if (value === "groceries") { currentPrompt = null; beginGrocery("Order groceries"); return; }
  if (value === "ride") { currentPrompt = null; beginRide("Book a ride"); return; }
  if (value === "reminder") { currentPrompt = null; beginReminder("Set a reminder"); return; }
  if (value === "help") { currentPrompt = null; handleAction("help"); return; }
  if (["yes", "no", "confirm-grocery", "confirm-ride", "confirm-reminder", "confirm-call", "confirm-message"].includes(value)) { processPromptAnswer(value); return; }
  const dynamicContactChoice = value.match(/^(call|message)-(.+)$/);
  if (dynamicContactChoice && currentPrompt?.stage === "contact" && dynamicContactChoice[1] === currentPrompt.kind) {
    const contact = state.contacts.find(item => item.name.toLowerCase() === dynamicContactChoice[2]);
    if (contact) processPromptAnswer(contact.name);
    return;
  }
  const match = value.match(/^(call|message)-(priya|ravi)$/);
  if (match && currentPrompt) {
    currentPrompt.contact = match[2] === "priya" ? "Priya" : "Ravi";
    currentPrompt.stage = match[1] === "call" ? "confirm" : "message";
    const message = match[1] === "call" ? `I have ${currentPrompt.contact} selected. Shall I place a simulated call? No real call will be started.` : `What would you like me to say to ${currentPrompt.contact}?`;
    const options = match[1] === "call" ? [{ value: "confirm-call", label: "Confirm demo call" }, { value: "cancel", label: "Cancel", cancel: true }] : [];
    updateAssistant(message, "", `${match[1] === "call" ? "Call" : "Message"} ${currentPrompt.contact}.`, options);
    say(message);
    return;
  }
  if (value === "reminder-medicine") {
    currentPrompt = { kind: "reminder", request: "Set a reminder", title: "Medicine reminder", time: "", stage: "time" };
    const message = "What time should I remind you? Please follow your prescribed schedule.";
    updateAssistant(message, "", "Medicine reminder · time needed.");
    say(message);
    return;
  }
  if (value === "reminder-walk") {
    currentPrompt = { kind: "reminder", request: "Set a reminder", title: "A little fresh air", time: "", stage: "time" };
    const message = "What time should I remind you about your walk?";
    updateAssistant(message, "", "Walk reminder · time needed.");
    say(message);
  }
}

async function completeGrocery() {
  const items = priceGroceryItems(currentPrompt.items);
  items.push({ name: "Demo delivery fee", quantity: "1", unitPrice: 50, total: 50 });
  const amount = items.reduce((sum, item) => sum + item.total, 0);
  await saveRecord({ type: "grocery", title: `Grocery order · ${currentPrompt.items.map(item => item.name).join(", ")}`, request: currentPrompt.request, confirmedAction: `Simulated order confirmed: ${currentPrompt.items.map(item => `${item.quantity} ${item.name}`).join(", ")}${state.preferences.groceryNote ? `. Preference: ${state.preferences.groceryNote}` : ""}`, status: "completed", amount, paymentStatus: "Simulated · not charged", paymentMethod: "Demo only", provider: `${state.preferences.groceryProvider || "Fresh Basket"} (demo)`, deliveryStatus: "Simulated · no delivery arranged", simulated: true, items });
  const message = "Your grocery order is ready in the demo. No payment was made, and no store was contacted. Would you like me to read it again?";
  currentPrompt = null;
  updateAssistant(message, "", "Simulated grocery order recorded in your history.", [{ value: "repeat", label: "Read it again" }, { value: "cancel", label: "Done" }]);
  say(message);
  notify("Demo grocery order saved. No payment was made.");
}

async function completeRide() {
  const destination = currentPrompt.destination;
  const provider = currentPrompt.provider || "Saathi Rides (demo)";
  const fare = Number(currentPrompt.fare || 240);
  await saveRecord({ type: "transport", title: `Ride to ${destination}`, request: currentPrompt.request, confirmedAction: `Simulated ride booking confirmed: ${currentPrompt.pickup} to ${destination} with ${provider}, estimated fare ${money(fare)}`, status: "completed", amount: fare, paymentStatus: "Simulated · not charged", paymentMethod: "Demo only", provider, pickup: currentPrompt.pickup, destination, destinationAddress: currentPrompt.destinationAddress, bookingStatus: "Simulated · no driver dispatched", simulated: true, items: [] });
  const message = `Your demo ride to ${destination} is recorded. No driver was contacted and no fare was charged.`;
  currentPrompt = null;
  updateAssistant(message, "", `Simulated ride to ${destination} saved in your history.`);
  say(message);
  notify("Demo ride saved. No driver was contacted.");
}

async function completeReminder() {
  const { title, time, date } = currentPrompt;
  const loweredTitle = title.toLowerCase();
  const type = loweredTitle.includes("medicine") ? "medicine" : /appointment|doctor/.test(loweredTitle) ? "appointment" : /water|hydration/.test(loweredTitle) ? "hydration" : /walk|exercise/.test(loweredTitle) ? "exercise" : "routine";
  state.reminders.push({ id: crypto.randomUUID(), title, detail: type === "medicine" ? "As prescribed · Acknowledgment only" : "Your personal routine", time, date: date || "", type, active: true, acknowledged: false });
  await persist();
  currentPrompt = null;
  render();
  const message = `Your reminder for ${title} at ${time} has been saved.`;
  updateAssistant(message);
  say(message);
  notify("Reminder saved on this device.");
}

async function completeContact(kind) {
  const contact = currentPrompt.contact;
  const messageText = currentPrompt.message;
  const emergencyShortcut = Boolean(currentPrompt.emergency);
  const title = emergencyShortcut ? `Trusted contact shortcut demo · ${contact}` : kind === "call" ? `Demo call · ${contact}` : `Demo message · ${contact}`;
  const confirmedAction = emergencyShortcut
    ? `Confirmed a simulated trusted-contact shortcut to ${contact}; no call was placed and no emergency service was contacted`
    : kind === "call" ? `Confirmed a simulated call to ${contact}` : `Confirmed simulated message to ${contact}: ${messageText}`;
  await saveRecord({ type: kind, title, request: currentPrompt.request, confirmedAction, status: "completed", amount: 0, paymentStatus: "No payment", paymentMethod: "Demo only", provider: "My Saathi demo", contact, messageText, simulated: true, items: [] });
  currentPrompt = null;
  const reply = emergencyShortcut
    ? `The demo shortcut to ${contact} is recorded. No real call was placed, and no emergency service was contacted.`
    : kind === "call" ? `The simulated call to ${contact} is recorded. No real call was placed.` : `The simulated message to ${contact} is recorded. No message was sent.`;
  updateAssistant(reply);
  say(reply);
  notify("Demo action recorded. Nothing was sent.");
}

async function handleAction(action, userText = "") {
  if (action === "groceries") { beginGrocery("Order groceries"); return; }
  if (action === "ride") { beginRide("Book a ride"); return; }
  if (action === "remind") { beginReminder("Set a reminder"); return; }
  if (action === "medicines") { showReminderForm("medicine"); return; }
  if (action === "appointments") { showReminderForm("appointment"); return; }
  if (action === "call" || action === "message") { beginContactAction(action, action === "call" ? "Call a family member" : "Send a message", ""); return; }
  if (action === "emergency") {
    const contact = state.contacts[0];
    if (!contact) {
      updateAssistant("There are no saved trusted contacts yet. Ask your family to add one in Family setup.", "", "No trusted contacts are available.");
      return;
    }
    currentPrompt = { kind: "call", request: "Emergency contact shortcut", contact: contact.name, stage: "confirm", emergency: true };
    const message = `Emergency contact demo: prepare a simulated call to ${contact.name}? This will not place a real call or contact emergency services.`;
    updateAssistant(message, "", `Trusted contact: ${contact.name}. Demo only; no emergency service is contacted.`, [{ value: "confirm-call", label: "Confirm demo call" }, { value: "cancel", label: "Cancel", cancel: true }]);
    say(message);
    return;
  }
  if (action === "repeat") { say(lastAssistantText); return; }
  if (action === "cancel") {
    if (isVoiceActive()) cancelRecognition();
    cancelSpeech();
    if (currentPrompt) {
      await saveRecord({ type: currentPrompt.kind === "grocery" ? "grocery" : currentPrompt.kind === "ride" ? "transport" : currentPrompt.kind, title: `${humanType(currentPrompt.kind)} request cancelled`, request: currentPrompt.request || userText, confirmedAction: "Cancelled by user before completing", status: "cancelled", amount: 0, paymentStatus: "No payment", paymentMethod: "Demo only", provider: "My Saathi demo", simulated: true, items: [] });
    }
    if (!currentPrompt && !userText) {
      const message = "There's nothing in progress to cancel. I'm here whenever you need me.";
      updateAssistant(message);
      say(message);
      return;
    }
    currentPrompt = null;
    const message = "No problem. I've cancelled that. Nothing was ordered, booked, or sent.";
    updateAssistant(message, userText, "Cancelled by you. No simulated service action was completed.");
    say(message);
    notify("Cancelled. Nothing was ordered, booked, or sent.");
    return;
  }
  if (action === "help") {
    const message = "I can help make a grocery list, prepare a demo ride, set a reminder, or prepare a message or call. Nothing happens until you confirm.";
    updateAssistant(message, "", "You can speak naturally or use the quick action buttons.");
    say(message);
    return;
  }
  if (action === "wake") {
    updateAssistant("Wake-word demo is ready. Tap the microphone and say “Saathi” followed by what you need.", "", "Wake-word activation is simulated; your microphone is not always on.");
    say("Wake-word demo. Tap the microphone and say Saathi followed by what you need.");
    return;
  }
  if (action === "notifications") { notify("You're all caught up."); return; }
  if (action === "export") { exportRecords(); return; }
  if (action === "add-reminder") { showReminderForm(); return; }
  if (action === "clear-data") { showClearDataConfirmation(); }
}

function showReminderForm(defaultType = "routine") {
  openModal(`<h2 id="modal-title">Add a reminder</h2><p class="modal-subtitle">Add an appointment or daily routine. Medication times are set by you—My Saathi won't change them or give medical advice.</p><form id="reminder-form"><div class="form-grid"><div class="field full"><label for="reminder-title">What should I remind you?</label><input id="reminder-title" class="form-control" required maxlength="70" placeholder="e.g. Morning medicine"></div><div class="field"><label for="reminder-time">What time?</label><input id="reminder-time" class="form-control" type="time" required value="09:00"></div><div class="field"><label for="reminder-type">Type</label><select id="reminder-type" class="form-control"><option value="routine">Everyday routine or household task</option><option value="appointment">Appointment</option><option value="hydration">Hydration</option><option value="exercise">Walk or exercise</option><option value="medicine">Medicine · as prescribed</option></select></div><div class="field full" id="appointment-date-field" hidden><label for="reminder-date">Appointment date</label><input id="reminder-date" class="form-control" type="date"></div></div><div class="form-actions"><button class="secondary-button" type="button" id="reminder-form-cancel">Cancel</button><button class="primary-button" type="submit">Save reminder</button></div></form>`);
  $("#reminder-type").value = defaultType;
  $("#appointment-date-field").hidden = defaultType !== "appointment";
  $("#reminder-date").required = defaultType === "appointment";
  $("#reminder-type").onchange = event => {
    const appointment = event.target.value === "appointment";
    $("#appointment-date-field").hidden = !appointment;
    $("#reminder-date").required = appointment;
  };
  $("#reminder-date").min = localDateKey();
  $("#reminder-form-cancel").onclick = closeModal;
  $("#reminder-form").onsubmit = async event => {
    event.preventDefault();
    const title = $("#reminder-title").value.trim();
    const time = $("#reminder-time").value;
    const type = $("#reminder-type").value;
    const date = type === "appointment" ? $("#reminder-date").value : "";
    if (!title || !time || type === "appointment" && !date) { notify("Please enter a reminder and time. Appointments also need a date."); return; }
    state.reminders.push({ id: crypto.randomUUID(), title, detail: type === "medicine" ? "As prescribed · Acknowledgment only" : "Your personal routine", time, type, date, active: true, acknowledged: false });
    await persist();
    closeModal(); render();
    notify("Reminder saved on this device.");
  };
  $("#reminder-title").focus();
}

function showClearDataConfirmation() {
  openModal(`<h2 id="modal-title">Clear this device's demo data?</h2><p class="modal-subtitle">This permanently removes the saved demo reminders, transaction history and sharing settings from this browser.</p><div class="privacy-note">This only clears local prototype data. This action cannot be undone.</div><div class="form-actions"><button class="secondary-button" id="clear-cancel">Keep my data</button><button class="danger-button" id="clear-confirm">Clear demo data</button></div>`);
  $("#clear-cancel").onclick = closeModal;
  $("#clear-confirm").onclick = async () => {
    state = structuredClone(DEFAULT_STATE);
    await persist();
    closeModal(); render();
    notify("Demo data cleared and default sample data restored.");
  };
}

function exportRecords() {
  const records = filterRecords(state.records);
  const header = ["Date", "Type", "Title", "Original request", "Confirmed action", "Status", "Amount", "Payment status", "Provider", "Reference", "Simulated"];
  const shareActivity = state.mode !== "family" || state.privacy.shareActivity;
  const rows = records.map(record => [record.timestamp, humanType(record.type), record.title, shareActivity ? record.request || "" : "", shareActivity ? record.confirmedAction || "" : "", record.status, record.amount || 0, record.paymentStatus || "", record.provider || "", record.reference || "", record.simulated ? "Yes" : "No"]);
  const csv = [header, ...rows].map(row => row.map(value => {
    const text = String(value).replace(/"/g, '""');
    return `"${/^[\s]*[=+\-@]/.test(text) ? `'${text}` : text}"`;
  }).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = "my-saathi-history.csv";
  link.click();
  URL.revokeObjectURL(link.href);
  notify(`Exported ${records.length} history record${records.length === 1 ? "" : "s"}.`);
}

async function handleModeChange(mode) {
  if (isVoiceActive()) cancelRecognition();
  cancelSpeech();
  state.mode = mode;
  state.section = mode === "family" ? "overview" : "day";
  $(".sidebar")?.classList.remove("open");
  activeFilters = { search: "", category: "all", status: "all", range: "all", type: "all" };
  render();
  try {
    await persist();
  } catch (error) {
    notify(`Showing ${mode} mode, but it may not be saved: ${error.message}`);
  }
}

document.addEventListener("click", event => {
  const modeButton = event.target.closest("[data-mode]");
  if (modeButton && state) handleModeChange(modeButton.dataset.mode);
  if (event.target === $("#modal-backdrop")) closeModal();
  if (event.target.closest("#modal-close")) closeModal();
  if (event.target.closest("#mobile-menu")) $(".sidebar").classList.toggle("open");
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (state?.mode === "senior" && state.section === "day") startListening();
  }
});

voiceAssistant = createVoiceAssistant({
  getLanguage: currentLanguage,
  translate,
  updateAssistant,
  handleUtterance,
  notify
});
reminderService = createReminderService({
  getState: () => state,
  persist,
  render,
  notify,
  say,
  updateAssistant
});
transactionStore = createTransactionStore({ getState: () => state, persist });
