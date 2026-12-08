const $ = (id) => document.getElementById(id);

const lock = $("lock");
const shell = $("shell");
const chrome = $("chrome");
const tabsEl = $("tabs");
const wordmark = $("wordmark");
const ntp = $("ntp");
const fail = $("fail");
const suggestEl = $("suggest");
const palette = $("palette");
const paletteList = $("palette-list");
const paletteInput = $("palette-input");
const historyModal = $("history-modal");
const historyList = $("history-list");
const historySearch = $("history-search");
const dock = $("dock");
const menu = $("menu");
const progress = $("progress");
const urlInput = $("url");
const findbar = $("findbar");
const pw1 = $("pw1");
const pw2 = $("pw2");
const lockMsg = $("lock-msg");

let suggestToken = 0;

const state = {
  lang: "pl",
  configured: false,
  unlocked: false,
  tabs: [],
  activeId: null,
  bookmarks: [],
  maximized: false,
  suggestions: [],
  suggestIndex: 0,
  suggestOpen: false,
  paletteOpen: false,
  paletteItems: [],
  paletteIndex: 0,
  historyOpen: false,
  historyItems: [],
  downloads: [],
  statusUrl: "",
  omniboxFocused: false,
  progress: 0,
  progressTimer: 0,
  findOpen: false,
};

const STRINGS = {
  pl: {
    langBtn: "Polish",
    lockFoot: "Hasło zostaje na tym komputerze.",
    kickerLocked: "sesja zamknięta",
    kickerSetup: "pierwsze uruchomienie",
    titleLocked: "Wpisz hasło.",
    titleSetup: "Ustaw hasło.",
    copyLocked: "Strony i karty czekają po drugiej stronie. Hasło pada raz, przy starcie.",
    copySetup: "Secret Browser pyta o nie tylko przy uruchomieniu. Potem to zwykła przeglądarka.",
    submitLocked: "Otwórz",
    submitSetup: "Wejdź",
    pwLabelLocked: "Hasło",
    pwLabelSetup: "Nowe hasło",
    pwRepeat: "Powtórz",
    pwShow: "Pokaż",
    pwHide: "Ukryj",
    wait: "Chwilę…",
    errShort: "Za krótkie. Minimum 4 znaki.",
    errLong: "Za długie.",
    errMismatch: "Hasła się nie zgadzają.",
    errFailed: "Nie weszło.",
    newTab: "Nowa karta",
    urlPlaceholder: "Szukaj albo wpisz adres",
    ntpPlaceholder: "Gdzie idziemy?",
    marksHead: "Zakładki",
    emptyMarks: "Gwiazdka przy adresie zostawia tu ślad.",
    findPlaceholder: "Znajdź na stronie",
    palettePlaceholder: "karta, zakładka, adres, zablokuj…",
    failTitle: "Ta strona nie weszła.",
    failRetry: "Spróbuj jeszcze raz",
    muted: "Wyciszone",
    audible: "Gra",
    reload: "Odśwież",
    stop: "Zatrzymaj",
    max: "Maksymalizuj",
    restore: "Przywróć",
    kindBookmark: "zakładka",
    kindHistory: "historia",
    kindOpen: "otwórz",
    kindSearch: "szukaj",
    kindAction: "akcja",
    kindTab: "karta",
    actNewTab: "Nowa karta",
    actCloseTab: "Zamknij kartę",
    actNextTab: "Następna karta",
    actPrevTab: "Poprzednia karta",
    actReopen: "Przywróć zamkniętą kartę",
    actHistory: "Historia przeglądania",
    actLock: "Zablokuj",
    actOmnibox: "Skup pasek adresu",
    actLang: "Język: English",
    menuClose: "Zamknij",
    menuDup: "Duplikuj",
    menuMute: "Wycisz",
    menuUnmute: "Włącz dźwięk",
    dlDone: "pobrane",
    dlInterrupted: "przerwane",
    dlCancel: "anuluj",
    dlShow: "pokaż",
    historyKicker: "historia",
    historyTitle: "Historia przeglądania",
    historyClear: "Wyczyść historię",
    historyPlaceholder: "Szukaj w historii…",
    historyEmpty: "Brak zapisanej historii przeglądania.",
  },
  en: {
    langBtn: "English",
    lockFoot: "Your password stays on this computer.",
    kickerLocked: "session locked",
    kickerSetup: "first launch",
    titleLocked: "Enter password.",
    titleSetup: "Set password.",
    copyLocked: "Your tabs and pages are waiting on the other side. Password is asked once at startup.",
    copySetup: "Secret Browser asks for it only at startup. After that, it's a normal browser.",
    submitLocked: "Unlock",
    submitSetup: "Enter",
    pwLabelLocked: "Password",
    pwLabelSetup: "New password",
    pwRepeat: "Repeat",
    pwShow: "Show",
    pwHide: "Hide",
    wait: "Wait…",
    errShort: "Too short. Minimum 4 characters.",
    errLong: "Too long.",
    errMismatch: "Passwords do not match.",
    errFailed: "Failed.",
    newTab: "New tab",
    urlPlaceholder: "Search or enter address",
    ntpPlaceholder: "Where to?",
    marksHead: "Bookmarks",
    emptyMarks: "Clicking the star by the address saves a bookmark here.",
    findPlaceholder: "Find in page",
    palettePlaceholder: "tab, bookmark, address, lock…",
    failTitle: "This page didn't load.",
    failRetry: "Try again",
    muted: "Muted",
    audible: "Playing",
    reload: "Reload",
    stop: "Stop",
    max: "Maximize",
    restore: "Restore",
    kindBookmark: "bookmark",
    kindHistory: "history",
    kindOpen: "open",
    kindSearch: "search",
    kindAction: "action",
    kindTab: "tab",
    actNewTab: "New tab",
    actCloseTab: "Close tab",
    actNextTab: "Next tab",
    actPrevTab: "Previous tab",
    actReopen: "Reopen closed tab",
    actHistory: "Browsing history",
    actLock: "Lock",
    actOmnibox: "Focus address bar",
    actLang: "Language: Polish",
    menuClose: "Close",
    menuDup: "Duplicate",
    menuMute: "Mute",
    menuUnmute: "Unmute",
    dlDone: "downloaded",
    dlInterrupted: "interrupted",
    dlCancel: "cancel",
    dlShow: "show",
    historyKicker: "history",
    historyTitle: "Browsing history",
    historyClear: "Clear history",
    historyPlaceholder: "Search history…",
    historyEmpty: "No browsing history yet.",
  },
};

function t(key) {
  return (STRINGS[state.lang] || STRINGS.pl)[key] || STRINGS.pl[key] || key;
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function safeIcon(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url) || /^data:image\//i.test(url)) return url;
  return "";
}

function active() {
  return state.tabs.find((tab) => tab.id === state.activeId) || null;
}

function attemptCopy(left) {
  if (state.lang === "en") {
    if (left === 1) return "Wrong password. 1 attempt left.";
    if (left > 1) return `Wrong password. ${left} attempts left.`;
    return "Wrong password.";
  }
  if (left === 1) return "Złe hasło. Została 1 próba.";
  if (left === 2 || left === 3) return `Złe hasło. Zostały ${left} próby.`;
  return "Złe hasło.";
}

function secondsLabel(ms) {
  const n = Math.max(1, Math.ceil(ms / 1000));
  if (state.lang === "en") return n === 1 ? "1 second" : `${n} seconds`;
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (n === 1) return "1 sekundę";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} sekundy`;
  return `${n} sekund`;
}

function explain(error) {
  const en = state.lang === "en";
  switch (error?.code) {
    case -105:
      return en ? "Server name not found. Check the address." : "Nie ma takiej nazwy. Sprawdź adres.";
    case -106:
      return en ? "Network is offline." : "Sieć nie odpowiada.";
    case -102:
      return en ? "Server refused the connection." : "Serwer odmówił połączenia.";
    case -118:
      return en ? "Connection timed out." : "Połączenie wygasło.";
    case -200:
    case -201:
    case -202:
      return en ? "This site's security certificate is invalid." : "Certyfikat tej strony nie trzyma się kupy.";
    default:
      return en ? "Could not load this page." : "Nie udało się wczytać.";
  }
}

function tickClock() {
  const now = new Date();
  const locale = state.lang === "en" ? "en-US" : "pl-PL";
  const time = now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  $("clock").textContent = time;
  $("ntp-time").textContent = time;
  const date = now.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
  $("ntp-date").textContent = date.charAt(0).toUpperCase() + date.slice(1);
}

function applyLang() {
  document.documentElement.lang = state.lang;
  $("lang-btn").textContent = t("langBtn");
  $("lock-foot-note").textContent = t("lockFoot");
  $("pw2-wrap").querySelector(".field-label").textContent = t("pwRepeat");
  $("pw-toggle").textContent = pw1.type === "password" ? t("pwShow") : t("pwHide");
  $("url").placeholder = t("urlPlaceholder");
  $("ntp-q").placeholder = t("ntpPlaceholder");
  $("marks-head").textContent = t("marksHead");
  $("find-q").placeholder = t("findPlaceholder");
  $("palette-input").placeholder = t("palettePlaceholder");
  $("fail-retry").textContent = t("failRetry");
  $("history-kicker").textContent = t("historyKicker");
  $("history-title").textContent = t("historyTitle");
  $("history-clear").textContent = t("historyClear");
  $("history-search").placeholder = t("historyPlaceholder");
  setLockMode(state.configured, true);
  tickClock();
  if (state.unlocked) paint();
  if (state.historyOpen) paintHistory();
}

async function toggleLang() {
  const next = state.lang === "pl" ? "en" : "pl";
  state.lang = await window.niger.setLang(next);
  applyLang();
}

function setLockMode(configured, keepValues) {
  state.configured = configured;
  $("pw2-wrap").hidden = configured;
  $("lock-kicker").textContent = configured ? t("kickerLocked") : t("kickerSetup");
  $("lock-title").textContent = configured ? t("titleLocked") : t("titleSetup");
  $("lock-copy").textContent = configured ? t("copyLocked") : t("copySetup");
  $("lock-submit").textContent = configured ? t("submitLocked") : t("submitSetup");
  $("pw1-label").textContent = configured ? t("pwLabelLocked") : t("pwLabelSetup");
  pw1.autocomplete = configured ? "current-password" : "new-password";
  if (!keepValues) {
    lockMsg.textContent = "";
    pw1.value = "";
    pw2.value = "";
  }
}

function showMessage(text) {
  lockMsg.textContent = text;
  lockMsg.classList.remove("shake");
  void lockMsg.offsetWidth;
  lockMsg.classList.add("shake");
}

async function boot() {
  if (!window.niger) {
    showMessage("Odpal Secret Browser przez Electron, nie jako plik HTML.");
    return;
  }
  tickClock();
  setInterval(tickClock, 1000);
  state.lang = (await window.niger.getLang()) || "pl";
  const status = await window.niger.authStatus();
  setLockMode(Boolean(status?.configured));
  applyLang();
  if (status?.unlocked) reveal(true);
  pw1.focus();

  window.niger.onTabs(applyState);
  window.niger.onUi(onUi);
  window.niger.onFind(onFind);
  window.niger.onDownload(onDownload);
  window.niger.onStatus((url) => {
    state.statusUrl = url || "";
    paintWordmark();
  });
  new ResizeObserver(syncLayout).observe(chrome);
  window.addEventListener("resize", syncLayout);
}

function reveal(immediate) {
  state.unlocked = true;
  shell.hidden = false;
  if (immediate) {
    lock.hidden = true;
    syncLayout();
    return;
  }
  lock.classList.add("leaving");
  setTimeout(() => {
    lock.hidden = true;
    lock.classList.remove("leaving");
    syncLayout();
  }, 720);
}

async function submitLock(event) {
  event.preventDefault();
  const password = pw1.value;
  const button = $("lock-submit");
  button.disabled = true;
  button.textContent = t("wait");
  try {
    const result = state.configured
      ? await window.niger.unlock(password)
      : await window.niger.setup(password, pw2.value);
    if (result?.ok) {
      state.configured = true;
      pw1.value = "";
      pw2.value = "";
      reveal(false);
      return;
    }
    const reason = result?.reason;
    if (reason === "short") showMessage(t("errShort"));
    else if (reason === "long") showMessage(t("errLong"));
    else if (reason === "mismatch") showMessage(t("errMismatch"));
    else if (reason === "cooldown") showMessage(state.lang === "en" ? `Too many attempts. Wait ${secondsLabel(result.retryIn)}.` : `Za dużo prób. Odczekaj ${secondsLabel(result.retryIn)}.`);
    else if (reason === "wrong") showMessage(attemptCopy(result.left));
    else showMessage(t("errFailed"));
    pw1.focus();
    pw1.select();
  } finally {
    button.disabled = false;
    button.textContent = state.configured ? t("submitLocked") : t("submitSetup");
  }
}

function applyState(next) {
  if (!next) return;
  state.tabs = next.tabs || [];
  state.activeId = next.activeId;
  state.bookmarks = next.bookmarks || [];
  state.maximized = Boolean(next.maximized);
  paint();
}

function paint() {
  paintTabs();
  paintToolbar();
  paintStage();
  paintMax();
  paintWordmark();
  syncLayout();
}

function paintTabs() {
  tabsEl.innerHTML = state.tabs
    .map((tab) => {
      const icon = safeIcon(tab.favicon);
      const sound = tab.audible || tab.muted ? `<i class="sound" title="${tab.muted ? t("muted") : t("audible")}"></i>` : "";
      const fav = icon
        ? `<img class="tab-favicon" alt="" src="${esc(icon)}" />`
        : `<i class="tab-favicon"></i>`;
      return `<div class="tab${tab.id === state.activeId ? " active" : ""}" data-id="${tab.id}" title="${esc(tab.title)}">
        ${fav}
        <span class="tab-title">${esc(tab.title || t("newTab"))}</span>
        ${sound}
        <button class="tab-x" type="button" data-close="${tab.id}" aria-label="Zamknij">×</button>
      </div>`;
    })
    .join("");
}

function paintToolbar() {
  const tab = active();
  $("back").disabled = !tab?.canGoBack;
  $("forward").disabled = !tab?.canGoForward;
  const loading = Boolean(tab?.loading);
  $("reload").setAttribute("aria-label", loading ? t("stop") : t("reload"));
  $("reload-icon").innerHTML = loading
    ? '<path d="M7 7l10 10M17 7L7 17"/>'
    : '<path d="M19 12a7 7 0 1 1-2-4.9"/><path d="M19 5v5h-5"/>';
  $("star").classList.toggle("on", Boolean(tab?.bookmarked));
  $("star").disabled = !tab || tab.isNewTab;
  if (!state.omniboxFocused) {
    urlInput.value = tab?.url || "";
  }
  const secure = $("secure");
  const url = tab?.url || "";
  secure.className = "secure";
  if (!url) secure.classList.add("off");
  else if (!url.startsWith("https://")) secure.classList.add("bad");
  driveProgress(loading);
}

function driveProgress(loading) {
  clearInterval(state.progressTimer);
  if (loading) {
    state.progress = Math.max(state.progress, 0.12);
    progress.className = "progress on";
    progress.style.transform = `scaleX(${state.progress})`;
    state.progressTimer = setInterval(() => {
      state.progress = Math.min(0.9, state.progress + (1 - state.progress) * 0.08);
      progress.style.transform = `scaleX(${state.progress})`;
    }, 180);
    return;
  }
  if (state.progress > 0) {
    progress.className = "progress done";
    progress.style.transform = "scaleX(1)";
    state.progress = 0;
  }
}

function paintStage() {
  const tab = active();
  const isNew = !tab || tab.isNewTab;
  const isFail = Boolean(tab?.error);
  ntp.hidden = !isNew || isFail;
  fail.hidden = !isFail;
  if (isFail) {
    $("fail-title").textContent = t("failTitle");
    $("fail-copy").textContent = explain(tab.error);
    $("fail-url").textContent = tab.error.url || tab.url || "";
  }
  paintMarks();
}

function paintMarks() {
  const marks = $("marks");
  if (!state.bookmarks.length) {
    marks.innerHTML = `<div class="empty-marks">${esc(t("emptyMarks"))}</div>`;
    return;
  }
  marks.innerHTML = state.bookmarks
    .slice(0, 8)
    .map((item, index) => {
      const n = String(index + 1).padStart(2, "0");
      const icon = safeIcon(item.favicon);
      const fav = icon ? `<img class="mark-favicon" alt="" src="${esc(icon)}" />` : "";
      return `<button class="mark" type="button" data-url="${esc(item.url)}">
        <span class="mark-no">${n}</span>
        ${fav}
        <span class="mark-copy">
          <span class="mark-title">${esc(item.title || item.url)}</span>
          <span class="mark-url">${esc(item.url)}</span>
        </span>
      </button>`;
    })
    .join("");
}

function paintMax() {
  $("max-icon").innerHTML = state.maximized
    ? '<rect x="8" y="8" width="9" height="9"/><path d="M10 8V6h8v8h-2"/>'
    : '<rect x="6" y="6" width="12" height="12"/>';
  $("max").setAttribute("aria-label", state.maximized ? t("restore") : t("max"));
}

function paintWordmark() {
  if (state.statusUrl && !state.omniboxFocused) {
    wordmark.textContent = state.statusUrl;
    wordmark.classList.add("link");
    return;
  }
  wordmark.textContent = "Secret Browser";
  wordmark.classList.remove("link");
}

function syncLayout() {
  if (!window.niger) return;
  const shellUp = state.unlocked && lock.hidden && !lock.classList.contains("leaving") && !shell.hidden;
  const tab = active();
  const top = shellUp ? Math.ceil(chrome.getBoundingClientRect().height) : 0;
  const bottom = shellUp && !dock.hidden ? Math.ceil(dock.getBoundingClientRect().height) + 16 : 0;
  const showPage = shellUp && !state.paletteOpen && !state.historyOpen && Boolean(tab && !tab.isNewTab && !tab.error);
  window.niger.layout({ top, bottom, showPage });
}

function closeSuggest() {
  suggestToken += 1;
  state.suggestOpen = false;
  state.suggestions = [];
  suggestEl.hidden = true;
  suggestEl.innerHTML = "";
  syncLayout();
}

async function openSuggest(query) {
  const token = ++suggestToken;
  const q = query.trim();
  if (!q) {
    closeSuggest();
    return;
  }
  const local = state.bookmarks
    .filter((item) => item.title.toLowerCase().includes(q.toLowerCase()) || item.url.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 4)
    .map((item) => ({ kind: t("kindBookmark"), title: item.title || item.url, url: item.url, favicon: item.favicon }));
  const history = (await window.niger.search(q)).map((item) => ({
    kind: t("kindHistory"),
    title: item.title || item.url,
    url: item.url,
    favicon: item.favicon,
  }));
  if (token !== suggestToken) return;
  const primary = /^https?:\/\//i.test(q) || /^[^\s]+\.[a-z]{2,}/i.test(q) || /^(localhost|\d+\.\d+)/i.test(q)
    ? { kind: t("kindOpen"), title: q, url: q, favicon: "" }
    : { kind: t("kindSearch"), title: q, url: q, favicon: "" };
  const seen = new Set();
  state.suggestions = [primary, ...local, ...history].filter((item) => {
    const key = item.kind + item.url;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);
  state.suggestIndex = 0;
  state.suggestOpen = true;
  suggestEl.hidden = false;
  paintSuggest();
  syncLayout();
}

function paintSuggest() {
  suggestEl.innerHTML = state.suggestions
    .map((item, index) => {
      const icon = safeIcon(item.favicon);
      const fav = icon ? `<img class="tab-favicon" alt="" src="${esc(icon)}" />` : `<i class="tab-favicon"></i>`;
      return `<button type="button" class="${index === state.suggestIndex ? "active" : ""}" data-index="${index}">
        <span class="s-kind">${esc(item.kind)}</span>
        ${fav}
        <span class="s-text">
          <span class="s-title">${esc(item.title)}</span>
          ${item.kind === t("kindSearch") ? "" : `<span class="s-url">${esc(item.url)}</span>`}
        </span>
      </button>`;
    })
    .join("");
}

async function commitOmnibox(value) {
  const picked = state.suggestOpen ? state.suggestions[state.suggestIndex] : null;
  const input = picked ? picked.url : value;
  closeSuggest();
  const tab = active();
  if (!tab) return;
  await window.niger.navigate(tab.id, input);
  urlInput.blur();
}

function commands() {
  const tab = active();
  const items = [
    { kind: t("kindAction"), title: t("actNewTab"), run: () => window.niger.newTab() },
    { kind: t("kindAction"), title: t("actCloseTab"), run: () => tab && window.niger.closeTab(tab.id) },
    { kind: t("kindAction"), title: t("actNextTab"), run: () => cycle(1) },
    { kind: t("kindAction"), title: t("actPrevTab"), run: () => cycle(-1) },
    { kind: t("kindAction"), title: t("actReopen"), run: () => window.niger.reopen() },
    { kind: t("kindAction"), title: t("actHistory"), run: () => openHistory() },
    { kind: t("kindAction"), title: t("actLock"), run: () => lockAgain() },
    { kind: t("kindAction"), title: t("actOmnibox"), run: () => focusOmnibox() },
    { kind: t("kindAction"), title: t("actLang"), run: () => toggleLang() },
  ];
  for (const item of state.bookmarks) {
    items.push({
      kind: t("kindBookmark"),
      title: item.title || item.url,
      url: item.url,
      run: () => go(item.url),
    });
  }
  for (const item of state.tabs) {
    items.push({
      kind: t("kindTab"),
      title: item.title || t("newTab"),
      url: item.url,
      run: () => window.niger.switchTab(item.id),
    });
  }
  return items;
}

function cycle(step) {
  if (!state.tabs.length) return;
  const index = Math.max(0, state.tabs.findIndex((tab) => tab.id === state.activeId));
  const next = state.tabs[(index + step + state.tabs.length) % state.tabs.length];
  window.niger.switchTab(next.id);
}

async function go(input) {
  const tab = active();
  if (!tab) return;
  await window.niger.navigate(tab.id, input);
}

function openPalette() {
  if (!state.unlocked || !lock.hidden) return;
  closeSuggest();
  closeMenu();
  closeHistory();
  state.paletteOpen = true;
  palette.hidden = false;
  paletteInput.value = "";
  filterPalette("");
  paletteInput.focus();
  syncLayout();
}

function closePalette() {
  state.paletteOpen = false;
  palette.hidden = true;
  syncLayout();
}

async function openHistory() {
  if (!state.unlocked || !lock.hidden) return;
  closeSuggest();
  closeMenu();
  closePalette();
  state.historyOpen = true;
  historyModal.hidden = false;
  historySearch.value = "";
  state.historyItems = (await window.niger.historyList()) || [];
  paintHistory();
  historySearch.focus();
  syncLayout();
}

function closeHistory() {
  if (!state.historyOpen) return;
  state.historyOpen = false;
  historyModal.hidden = true;
  syncLayout();
}

function formatHistoryTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const locale = state.lang === "en" ? "en-US" : "pl-PL";
  return d.toLocaleString(locale, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function paintHistory() {
  const q = historySearch.value.trim().toLowerCase();
  const filtered = q
    ? state.historyItems.filter((item) => item.title.toLowerCase().includes(q) || item.url.toLowerCase().includes(q))
    : state.historyItems;
  if (!filtered.length) {
    historyList.innerHTML = `<div class="history-empty">${esc(t("historyEmpty"))}</div>`;
    return;
  }
  historyList.innerHTML = filtered
    .map((item) => {
      const icon = safeIcon(item.favicon);
      const fav = icon ? `<img class="tab-favicon" alt="" src="${esc(icon)}" />` : `<i class="tab-favicon"></i>`;
      return `<div class="history-item">
        <button class="history-open" type="button" data-url="${esc(item.url)}">
          ${fav}
          <span class="history-copy">
            <span class="history-name">${esc(item.title || item.url)}</span>
            <span class="history-url">${esc(item.url)}</span>
          </span>
          <span class="history-time">${esc(formatHistoryTime(item.at))}</span>
        </button>
        <button class="history-del" type="button" data-remove="${esc(item.url)}" aria-label="×">×</button>
      </div>`;
    })
    .join("");
}

function filterPalette(query) {
  const q = query.trim().toLowerCase();
  state.paletteItems = commands().filter((item) => {
    if (!q) return item.kind === t("kindAction") || item.kind === t("kindBookmark");
    return `${item.title} ${item.url || ""}`.toLowerCase().includes(q);
  }).slice(0, 12);
  state.paletteIndex = 0;
  paletteList.innerHTML = state.paletteItems
    .map((item, index) => `<button type="button" class="${index === state.paletteIndex ? "active" : ""}" data-index="${index}">
      <span class="p-kind">${esc(item.kind)}</span>
      <span class="p-text">
        <span class="p-title">${esc(item.title)}</span>
        ${item.url ? `<span class="p-url">${esc(item.url)}</span>` : ""}
      </span>
    </button>`)
    .join("");
}

function runPalette(index) {
  const item = state.paletteItems[index];
  closePalette();
  item?.run();
}

async function lockAgain() {
  closePalette();
  closeHistory();
  closeSuggest();
  closeFind();
  const status = await window.niger.lock();
  state.unlocked = false;
  shell.hidden = true;
  lock.hidden = false;
  setLockMode(Boolean(status?.configured ?? true));
  syncLayout();
  pw1.focus();
}

function focusOmnibox() {
  if (!state.unlocked || !lock.hidden) return;
  closePalette();
  urlInput.focus();
  urlInput.select();
}

function openFind() {
  const tab = active();
  if (!tab || tab.isNewTab) {
    $("ntp-q").focus();
    return;
  }
  state.findOpen = true;
  findbar.hidden = false;
  $("find-q").focus();
  $("find-q").select();
  syncLayout();
}

function closeFind() {
  state.findOpen = false;
  findbar.hidden = true;
  $("find-count").textContent = "";
  window.niger?.findStop();
  syncLayout();
}

function onUi(action) {
  if (action === "omnibox" || action === "omnibox-new") focusOmnibox();
  if (action === "palette") openPalette();
  if (action === "find") openFind();
  if (action === "history") openHistory();
}

function onFind(result) {
  if (!result) return;
  const activeMatch = result.activeMatchOrdinal || 0;
  const matches = result.matches || 0;
  $("find-count").textContent = matches ? `${activeMatch}/${matches}` : "0";
}

function onDownload(item) {
  const index = state.downloads.findIndex((entry) => entry.id === item.id);
  if (index >= 0) state.downloads[index] = item;
  else state.downloads.unshift(item);
  state.downloads = state.downloads.filter((entry) => entry.state !== "cancelled").slice(0, 4);
  paintDock();
}

function paintDock() {
  const live = state.downloads.filter((item) => item.state !== "cancelled");
  dock.hidden = live.length === 0;
  dock.innerHTML = live
    .map((item) => {
      const total = item.total > 0 ? item.total : 0;
      const ratio = total ? Math.min(1, item.received / total) : item.state === "completed" ? 1 : 0.08;
      const shown = total ? Math.round(ratio * 100) : item.state === "completed" ? 100 : 8;
      const label = item.state === "completed" ? t("dlDone") : item.state === "interrupted" ? t("dlInterrupted") : `${shown}%`;
      return `<div class="chip${item.state === "completed" ? " done" : ""}" data-ratio="${ratio}">
        <div class="chip-row">
          <span class="chip-name">${esc(item.name)}</span>
          ${item.state === "progressing" ? `<button type="button" data-cancel="${item.id}">${esc(t("dlCancel"))}</button>` : `<button type="button" data-open="${item.id}">${esc(t("dlShow"))}</button>`}
        </div>
        <div class="bar"><span></span></div>
        <div class="chip-state">${label}</div>
      </div>`;
    })
    .join("");
  dock.querySelectorAll(".chip").forEach((chip) => {
    const span = chip.querySelector(".bar span");
    if (span) span.style.transform = `scaleX(${chip.dataset.ratio || 0})`;
  });
  syncLayout();
}

function closeMenu() {
  menu.hidden = true;
  menu.innerHTML = "";
}

function openTabMenu(id, x, y) {
  const tab = state.tabs.find((item) => item.id === id);
  if (!tab) return;
  const items = [
    [t("menuClose"), () => window.niger.closeTab(id)],
    [t("menuDup"), () => window.niger.duplicate(id)],
    [tab.muted ? t("menuUnmute") : t("menuMute"), () => window.niger.mute(id)],
  ];
  menu.innerHTML = items
    .map(([label], index) => `<button type="button" data-index="${index}">${esc(label)}</button>`)
    .join("");
  menu.hidden = false;
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(x, window.innerWidth - rect.width - 8)}px`;
  menu.style.top = `${Math.min(y, window.innerHeight - rect.height - 8)}px`;
  menu.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      items[Number(button.dataset.index)][1]();
      closeMenu();
    });
  });
}

$("lock-form").addEventListener("submit", submitLock);
$("pw-toggle").addEventListener("click", () => {
  const show = pw1.type === "password";
  pw1.type = show ? "text" : "password";
  pw2.type = show ? "text" : "password";
  $("pw-toggle").textContent = show ? t("pwHide") : t("pwShow");
});
$("lang-btn").addEventListener("click", toggleLang);

$("new-tab").addEventListener("click", () => window.niger.newTab());
$("back").addEventListener("click", () => {
  const tab = active();
  if (tab) window.niger.back(tab.id);
});
$("forward").addEventListener("click", () => {
  const tab = active();
  if (tab) window.niger.forward(tab.id);
});
$("reload").addEventListener("click", () => {
  const tab = active();
  if (!tab) return;
  if (tab.loading) window.niger.stop(tab.id);
  else window.niger.reload(tab.id);
});
$("star").addEventListener("click", () => {
  const tab = active();
  if (tab) window.niger.bookmark(tab.id);
});
$("history-btn").addEventListener("click", openHistory);
$("history-close").addEventListener("click", closeHistory);
$("history-clear").addEventListener("click", async () => {
  state.historyItems = (await window.niger.historyClear()) || [];
  paintHistory();
});
historySearch.addEventListener("input", paintHistory);
historyList.addEventListener("click", async (event) => {
  const removeBtn = event.target.closest("[data-remove]");
  if (removeBtn) {
    state.historyItems = (await window.niger.historyRemove(removeBtn.dataset.remove)) || [];
    paintHistory();
    return;
  }
  const openBtn = event.target.closest("[data-url]");
  if (openBtn) {
    const url = openBtn.dataset.url;
    closeHistory();
    go(url);
  }
});
historyModal.addEventListener("mousedown", (event) => {
  if (event.target === historyModal) closeHistory();
});
$("palette-btn").addEventListener("click", openPalette);
$("lock-min").addEventListener("click", () => window.niger.window("minimize"));
$("lock-close").addEventListener("click", () => window.niger.window("close"));
$("min").addEventListener("click", () => window.niger.window("minimize"));
$("max").addEventListener("click", () => window.niger.window("maximize"));
$("close").addEventListener("click", () => window.niger.window("close"));
$("tabrow").addEventListener("dblclick", (event) => {
  if (event.target.closest("button, .tab")) return;
  window.niger.window("maximize");
});

tabsEl.addEventListener("click", (event) => {
  const close = event.target.closest("[data-close]");
  if (close) {
    event.stopPropagation();
    window.niger.closeTab(Number(close.dataset.close));
    return;
  }
  const tab = event.target.closest(".tab");
  if (tab) window.niger.switchTab(Number(tab.dataset.id));
});
tabsEl.addEventListener("auxclick", (event) => {
  const tab = event.target.closest(".tab");
  if (event.button === 1 && tab) window.niger.closeTab(Number(tab.dataset.id));
});
tabsEl.addEventListener("contextmenu", (event) => {
  const tab = event.target.closest(".tab");
  if (!tab) return;
  event.preventDefault();
  openTabMenu(Number(tab.dataset.id), event.clientX, event.clientY);
});

$("omnibox-form").addEventListener("submit", (event) => {
  event.preventDefault();
  commitOmnibox(urlInput.value);
});
urlInput.addEventListener("focus", () => {
  state.omniboxFocused = true;
  urlInput.select();
  paintWordmark();
});
urlInput.addEventListener("blur", () => {
  state.omniboxFocused = false;
  closeSuggest();
  const tab = active();
  urlInput.value = tab?.url || "";
  paintWordmark();
});
urlInput.addEventListener("input", () => openSuggest(urlInput.value));
urlInput.addEventListener("keydown", (event) => {
  if (!state.suggestOpen) {
    if (event.key === "Escape") urlInput.blur();
    return;
  }
  if (event.key === "ArrowDown") {
    event.preventDefault();
    state.suggestIndex = (state.suggestIndex + 1) % state.suggestions.length;
    paintSuggest();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    state.suggestIndex = (state.suggestIndex - 1 + state.suggestions.length) % state.suggestions.length;
    paintSuggest();
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeSuggest();
  }
});
suggestEl.addEventListener("mousedown", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  event.preventDefault();
  state.suggestIndex = Number(button.dataset.index);
  commitOmnibox(urlInput.value);
});

$("ntp-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const value = $("ntp-q").value.trim();
  if (!value) return;
  go(value);
  $("ntp-q").value = "";
});
$("marks").addEventListener("click", (event) => {
  const button = event.target.closest("[data-url]");
  if (button) go(button.dataset.url);
});
$("fail-retry").addEventListener("click", () => {
  const tab = active();
  if (tab) window.niger.reload(tab.id);
});

paletteInput.addEventListener("input", () => filterPalette(paletteInput.value));
paletteInput.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (!state.paletteItems.length) return;
    state.paletteIndex = (state.paletteIndex + 1) % state.paletteItems.length;
    filterKeep();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    if (!state.paletteItems.length) return;
    state.paletteIndex = (state.paletteIndex - 1 + state.paletteItems.length) % state.paletteItems.length;
    filterKeep();
  } else if (event.key === "Enter") {
    event.preventDefault();
    runPalette(state.paletteIndex);
  } else if (event.key === "Escape") {
    closePalette();
  }
});
function filterKeep() {
  paletteList.querySelectorAll("button").forEach((button, index) => {
    button.classList.toggle("active", index === state.paletteIndex);
  });
}
paletteList.addEventListener("mousedown", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  event.preventDefault();
  runPalette(Number(button.dataset.index));
});
palette.addEventListener("mousedown", (event) => {
  if (event.target === palette) closePalette();
});

findbar.addEventListener("submit", (event) => {
  event.preventDefault();
  window.niger.find($("find-q").value, { findNext: true });
});
$("find-next").addEventListener("click", () => window.niger.find($("find-q").value, { findNext: true }));
$("find-prev").addEventListener("click", () => window.niger.find($("find-q").value, { findNext: true, backward: true }));
$("find-close").addEventListener("click", closeFind);
$("find-q").addEventListener("input", () => window.niger.find($("find-q").value, { findNext: false }));
$("find-q").addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeFind();
});

dock.addEventListener("click", (event) => {
  const cancel = event.target.closest("[data-cancel]");
  const open = event.target.closest("[data-open]");
  if (cancel) window.niger.downloadCancel(Number(cancel.dataset.cancel));
  if (open) window.niger.downloadOpen(Number(open.dataset.open));
});

document.addEventListener("mousedown", (event) => {
  if (!menu.hidden && !menu.contains(event.target)) closeMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.paletteOpen) closePalette();
  if (event.key === "Escape" && state.historyOpen) closeHistory();
});

document.addEventListener(
  "error",
  (event) => {
    if (event.target instanceof HTMLImageElement) {
      const fallback = document.createElement("i");
      fallback.className = event.target.className;
      event.target.replaceWith(fallback);
    }
  },
  true
);

boot();
