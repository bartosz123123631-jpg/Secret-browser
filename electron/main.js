const {
  app,
  BrowserWindow,
  WebContentsView,
  ipcMain,
  session,
  shell,
  Menu,
  clipboard,
  screen,
} = require("electron");
const fs = require("fs");
const path = require("path");
const vault = require("./vault");
const { normalize, isHttp } = require("./url");

app.setName("Secret Browser");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

const ALLOW = new Set([
  "media",
  "geolocation",
  "notifications",
  "fullscreen",
  "pointerLock",
  "clipboard-sanitized-write",
  "clipboard-read",
  "idle-detection",
]);

let win = null;
let unlocked = false;
let chromeTop = 108;
let chromeBottom = 0;
let showPage = false;
let seq = 1;
let tabs = [];
let activeId = null;
const closed = [];
let bookmarks = [];
let history = [];
let appLang = "pl";
const downloads = new Map();
let downloadSeq = 1;
let saveTimer = null;
let audibleTimer = null;

function dataDir() {
  return app.getPath("userData");
}

function readJson(name, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dataDir(), name), "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(name, data) {
  const file = path.join(dataDir(), name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
}

function flushStore() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  writeJson("bookmarks.json", bookmarks);
  writeJson("history.json", history.slice(0, 400));
}

function scheduleStore() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    writeJson("bookmarks.json", bookmarks);
    writeJson("history.json", history.slice(0, 400));
  }, 250);
}

function shellSender(event) {
  return win && event.sender === win.webContents;
}

function activeTab() {
  return tabs.find((tab) => tab.id === activeId) || null;
}

function hostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function serialize(tab) {
  return {
    id: tab.id,
    title: tab.title,
    url: tab.isNewTab ? "" : tab.url,
    favicon: tab.favicon,
    loading: tab.loading,
    canGoBack: tab.canGoBack,
    canGoForward: tab.canGoForward,
    isNewTab: tab.isNewTab,
    audible: tab.audible,
    muted: tab.muted,
    error: tab.error,
    bookmarked: Boolean(tab.url) && bookmarks.some((item) => item.url === tab.url),
  };
}

function snapshot() {
  return {
    tabs: tabs.map(serialize),
    activeId,
    bookmarks,
    maximized: win ? win.isMaximized() : false,
    fullscreen: win ? win.isFullScreen() : false,
  };
}

let broadcastQueued = false;
function broadcast() {
  if (broadcastQueued) return;
  broadcastQueued = true;
  setImmediate(() => {
    broadcastQueued = false;
    if (!win || win.isDestroyed()) return;
    win.webContents.send("tabs:state", snapshot());
  });
}

function layout() {
  if (!win || win.isDestroyed()) return;
  const [width, height] = win.getContentSize();
  const top = Math.max(0, Math.min(chromeTop, height));
  const bottom = Math.max(0, chromeBottom);
  const tab = activeTab();
  const visible = unlocked && showPage && tab && !tab.isNewTab && !tab.error;
  for (const item of tabs) {
    const on = visible && item.id === tab.id;
    if (on) {
      if (!item.attached) {
        win.contentView.addChildView(item.view);
        item.attached = true;
      }
      item.view.setVisible(true);
      item.view.setBounds({
        x: 0,
        y: top,
        width: Math.max(0, width),
        height: Math.max(0, height - top - bottom),
      });
    } else if (item.attached) {
      item.view.setVisible(false);
      item.view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
    }
  }
}

function newTabTitle() {
  return appLang === "en" ? "New tab" : "Nowa karta";
}

function failTabTitle() {
  return appLang === "en" ? "Failed to load" : "Nie weszło";
}

function refreshNav(tab) {
  const wc = tab.view.webContents;
  if (wc.isDestroyed()) return;
  const nav = wc.navigationHistory;
  const nativeBack = nav ? nav.canGoBack() : wc.canGoBack();
  const nativeForward = nav ? nav.canGoForward() : wc.canGoForward();
  tab.canGoBack = tab.isNewTab ? false : (nativeBack || Boolean(tab.startedAtNewTab));
  tab.canGoForward = tab.isNewTab ? Boolean(tab.forwardToAfterNewTab) : nativeForward;
}

function goBackTab(tab) {
  if (!tab || tab.isNewTab) return;
  const wc = tab.view.webContents;
  if (wc.isDestroyed()) return;
  const nav = wc.navigationHistory;
  const nativeBack = nav ? nav.canGoBack() : wc.canGoBack();
  if (nativeBack) {
    wc.goBack();
    return;
  }
  if (tab.startedAtNewTab) {
    tab.forwardToAfterNewTab = tab.url;
    loadTarget(tab, "niger://newtab");
  }
}

function goForwardTab(tab) {
  if (!tab) return;
  if (tab.isNewTab && tab.forwardToAfterNewTab) {
    const nextUrl = tab.forwardToAfterNewTab;
    tab.forwardToAfterNewTab = null;
    loadTarget(tab, nextUrl);
    return;
  }
  const wc = tab.view.webContents;
  if (wc.isDestroyed()) return;
  const nav = wc.navigationHistory;
  const nativeForward = nav ? nav.canGoForward() : wc.canGoForward();
  if (nativeForward) wc.goForward();
}

function remember(tab) {
  if (!isHttp(tab.url)) return;
  history = history.filter((item) => item.url !== tab.url);
  history.unshift({
    url: tab.url,
    title: tab.title || hostname(tab.url) || tab.url,
    favicon: tab.favicon || "",
    at: Date.now(),
  });
  if (history.length > 400) history.length = 400;
  const mark = bookmarks.find((item) => item.url === tab.url);
  if (mark) {
    mark.title = tab.title || mark.title;
    if (tab.favicon) mark.favicon = tab.favicon;
  }
  scheduleStore();
}

function hook(tab) {
  const wc = tab.view.webContents;

  wc.on("page-title-updated", (_event, title) => {
    tab.title = title || hostname(tab.url) || newTabTitle();
    remember(tab);
    broadcast();
  });

  wc.on("page-favicon-updated", (_event, favicons) => {
    tab.favicon = favicons?.[0] || "";
    remember(tab);
    broadcast();
  });

  wc.on("did-start-loading", () => {
    tab.loading = true;
    tab.error = null;
    broadcast();
  });

  wc.on("did-stop-loading", () => {
    tab.loading = false;
    refreshNav(tab);
    broadcast();
  });

  wc.on("did-navigate", (_event, url) => {
    tab.url = url;
    tab.isNewTab = false;
    tab.error = null;
    tab.title = wc.getTitle() || hostname(url) || newTabTitle();
    refreshNav(tab);
    remember(tab);
    broadcast();
    layout();
    if (tab.id === activeId && unlocked) wc.focus();
  });

  wc.on("did-navigate-in-page", (_event, url, isMainFrame) => {
    if (!isMainFrame) return;
    tab.url = url;
    tab.title = wc.getTitle() || hostname(url) || tab.title;
    refreshNav(tab);
    broadcast();
  });

  wc.on("did-fail-load", (_event, code, desc, url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    tab.loading = false;
    tab.error = { code, desc, url };
    tab.title = failTabTitle();
    refreshNav(tab);
    broadcast();
    layout();
  });

  wc.on("update-target-url", (_event, url) => {
    if (tab.id !== activeId || !win || win.isDestroyed()) return;
    win.webContents.send("status:url", url || "");
  });

  wc.on("found-in-page", (_event, result) => {
    if (tab.id !== activeId || !win || win.isDestroyed()) return;
    win.webContents.send("find:result", result);
  });

  wc.on("before-input-event", (event, input) => {
    if (handleShortcut(input, tab)) event.preventDefault();
  });

  wc.on("context-menu", (_event, params) => {
    const en = appLang === "en";
    const template = [
      { label: en ? "Back" : "Wstecz", enabled: tab.canGoBack, click: () => goBackTab(tab) },
      { label: en ? "Forward" : "Dalej", enabled: tab.canGoForward, click: () => goForwardTab(tab) },
      { label: en ? "Reload" : "Odśwież", click: () => wc.reload() },
      { type: "separator" },
      {
        label: en ? "Copy" : "Kopiuj",
        enabled: Boolean(params.selectionText),
        click: () => wc.copy(),
      },
      { label: en ? "Paste" : "Wklej", click: () => wc.paste() },
      { type: "separator" },
    ];
    if (params.linkURL && isHttp(params.linkURL)) {
      template.push({
        label: en ? "Open link in new tab" : "Otwórz link w nowej karcie",
        click: () => createTab(params.linkURL),
      });
      template.push({
        label: en ? "Copy link address" : "Kopiuj adres linku",
        click: () => clipboard.writeText(params.linkURL),
      });
    }
    if (params.mediaType === "image" && params.srcURL) {
      template.push({
        label: en ? "Save image" : "Zapisz obraz",
        click: () => wc.downloadURL(params.srcURL),
      });
    }
    template.push({ type: "separator" });
    template.push({
      label: en ? "Inspect" : "Zbadaj",
      click: () => wc.inspectElement(params.x, params.y),
    });
    Menu.buildFromTemplate(template).popup();
  });

  wc.setWindowOpenHandler(({ url }) => {
    if (/^mailto:/i.test(url)) {
      shell.openExternal(url);
      return { action: "deny" };
    }
    if (isHttp(url)) createTab(url);
    return { action: "deny" };
  });

  const guard = (event, url) => {
    if (/^mailto:/i.test(url)) {
      event.preventDefault();
      shell.openExternal(url);
      return;
    }
    if (!isHttp(url)) event.preventDefault();
  };
  wc.on("will-navigate", guard);
  wc.on("will-redirect", guard);
}

function createTab(target) {
  const view = new WebContentsView({
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true,
    },
  });
  view.setBackgroundColor("#100e0c");
  const tab = {
    id: seq++,
    view,
    attached: false,
    url: "",
    title: newTabTitle(),
    favicon: "",
    loading: false,
    canGoBack: false,
    canGoForward: false,
    isNewTab: true,
    startedAtNewTab: !(typeof target === "string" && target),
    forwardToAfterNewTab: null,
    audible: false,
    muted: false,
    error: null,
  };
  tabs.push(tab);
  hook(tab);
  activeId = tab.id;
  if (typeof target === "string" && target) loadTarget(tab, target);
  broadcast();
  layout();
  return tab.id;
}

function loadTarget(tab, target) {
  const result = typeof target === "string" ? normalize(target) : target;
  if (!result || result.type === "empty") return { ok: true, kind: "empty" };
  if (result.type === "blocked") return { ok: false, reason: "blocked" };
  if (result.type === "external") {
    shell.openExternal(result.url);
    return { ok: true, kind: "external" };
  }
  if (result.type === "newtab") {
    tab.isNewTab = true;
    tab.error = null;
    tab.loading = false;
    tab.url = "";
    tab.title = newTabTitle();
    refreshNav(tab);
    broadcast();
    layout();
    return { ok: true, kind: "newtab" };
  }
  tab.isNewTab = false;
  tab.forwardToAfterNewTab = null;
  tab.error = null;
  tab.loading = true;
  tab.url = result.url;
  tab.title = result.type === "search" ? result.query : hostname(result.url) || newTabTitle();
  tab.view.webContents.loadURL(result.url).catch(() => {});
  refreshNav(tab);
  broadcast();
  layout();
  return { ok: true, kind: result.type, url: result.url };
}

function switchTab(id) {
  if (!tabs.some((tab) => tab.id === id)) return;
  activeId = id;
  broadcast();
  layout();
  const tab = activeTab();
  if (tab && !tab.isNewTab && !tab.error) tab.view.webContents.focus();
}

function closeTab(id) {
  const index = tabs.findIndex((tab) => tab.id === id);
  if (index < 0) return;
  const tab = tabs[index];
  if (tab.url && !tab.isNewTab) {
    closed.push(tab.url);
    if (closed.length > 16) closed.shift();
  }
  tabs.splice(index, 1);
  if (tab.attached && win) win.contentView.removeChildView(tab.view);
  const wc = tab.view.webContents;
  if (!wc.isDestroyed()) wc.close();
  if (tabs.length === 0) {
    createTab(null);
    return;
  }
  if (activeId === id) {
    const next = tabs[Math.min(index, tabs.length - 1)];
    activeId = next.id;
  }
  broadcast();
  layout();
}

function cycle(step) {
  if (!tabs.length) return;
  const index = Math.max(0, tabs.findIndex((tab) => tab.id === activeId));
  const next = tabs[(index + step + tabs.length) % tabs.length];
  switchTab(next.id);
}

function goIndex(index) {
  const tab = index === -1 ? tabs[tabs.length - 1] : tabs[index];
  if (tab) switchTab(tab.id);
}

function zoom(tab, delta, reset) {
  const wc = tab.view.webContents;
  if (wc.isDestroyed()) return;
  if (reset) wc.setZoomLevel(0);
  else wc.setZoomLevel(Math.max(-3, Math.min(4, wc.getZoomLevel() + delta)));
}

function ui(action) {
  if (!win || win.isDestroyed()) return;
  win.webContents.focus();
  win.webContents.send("ui:action", action);
}

function handleShortcut(input, tab) {
  if (!unlocked || input.type !== "keyDown") return false;
  const key = input.key;
  const lower = String(key || "").toLowerCase();
  const ctrl = (input.control || input.meta) && !input.alt;
  const alt = input.alt && !input.control && !input.meta;

  if (ctrl && lower === "t" && !input.shift) {
    createTab(null);
    ui("omnibox-new");
    return true;
  }
  if (ctrl && input.shift && lower === "t") {
    const url = closed.pop();
    if (url) createTab(url);
    return true;
  }
  if (ctrl && lower === "w") {
    closeTab((tab && tab.id) || activeId);
    return true;
  }
  if (ctrl && lower === "l") {
    ui("omnibox");
    return true;
  }
  if (ctrl && lower === "k") {
    ui("palette");
    return true;
  }
  if (ctrl && lower === "f") {
    ui("find");
    return true;
  }
  if (ctrl && lower === "h") {
    ui("history");
    return true;
  }
  if (ctrl && lower === "r") {
    const current = tab || activeTab();
    if (current && !current.isNewTab) current.view.webContents.reload();
    return true;
  }
  if (key === "F5") {
    const current = tab || activeTab();
    if (current && !current.isNewTab) current.view.webContents.reload();
    return true;
  }
  if (ctrl && key === "Tab") {
    cycle(input.shift ? -1 : 1);
    return true;
  }
  if (ctrl && lower >= "1" && lower <= "8" && !input.shift) {
    goIndex(Number(lower) - 1);
    return true;
  }
  if (ctrl && lower === "9") {
    goIndex(-1);
    return true;
  }
  if (alt && key === "ArrowLeft") {
    const current = tab || activeTab();
    if (current?.canGoBack) goBackTab(current);
    return true;
  }
  if (alt && key === "ArrowRight") {
    const current = tab || activeTab();
    if (current?.canGoForward) goForwardTab(current);
    return true;
  }
  if (ctrl && (key === "=" || key === "+")) {
    const current = tab || activeTab();
    if (current) zoom(current, 0.5, false);
    return true;
  }
  if (ctrl && key === "-") {
    const current = tab || activeTab();
    if (current) zoom(current, -0.5, false);
    return true;
  }
  if (ctrl && key === "0") {
    const current = tab || activeTab();
    if (current) zoom(current, 0, true);
    return true;
  }
  if (key === "F12" || (ctrl && input.shift && lower === "i")) {
    const current = tab || activeTab();
    if (current && !current.isNewTab) current.view.webContents.toggleDevTools();
    return true;
  }
  if (ctrl && input.shift && key === "F12") {
    win.webContents.toggleDevTools();
    return true;
  }
  if (key === "F11") {
    win.setFullScreen(!win.isFullScreen());
    return true;
  }
  if (ctrl && input.shift && lower === "l") {
    lockSession();
    return true;
  }
  return false;
}

function lockSession() {
  unlocked = false;
  showPage = false;
  layout();
  broadcast();
  return { ok: true, configured: vault.configured(), unlocked: false };
}

function captureBounds() {
  if (!win) return;
  const maximized = win.isMaximized();
  const bounds = maximized ? win.getNormalBounds() : win.getBounds();
  writeJson("window.json", { ...bounds, maximized, fullscreen: win.isFullScreen() });
}

function initialBounds() {
  const saved = readJson("window.json", null);
  const display = screen.getPrimaryDisplay().workArea;
  const fallback = {
    width: Math.min(1440, display.width),
    height: Math.min(920, display.height),
    x: undefined,
    y: undefined,
    maximized: false,
  };
  if (!saved || !saved.width || !saved.height) return fallback;
  const fits = screen.getAllDisplays().some((item) => {
    const area = item.workArea;
    return (
      saved.x < area.x + area.width - 80 &&
      saved.x + saved.width > area.x + 80 &&
      saved.y < area.y + area.height - 80 &&
      saved.y + saved.height > area.y + 80
    );
  });
  if (!fits) return fallback;
  return saved;
}

function createWindow() {
  const bounds = initialBounds();
  win = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: Number.isFinite(bounds.x) ? bounds.x : undefined,
    y: Number.isFinite(bounds.y) ? bounds.y : undefined,
    minWidth: 880,
    minHeight: 600,
    show: false,
    frame: false,
    backgroundColor: "#100e0c",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, "..", "src", "index.html"));
  win.once("ready-to-show", () => {
    if (bounds.maximized) win.maximize();
    win.show();
  });

  const relayout = () => layout();
  win.on("resize", relayout);
  win.on("maximize", () => {
    broadcast();
    relayout();
  });
  win.on("unmaximize", () => {
    broadcast();
    relayout();
  });
  win.on("enter-full-screen", broadcast);
  win.on("leave-full-screen", broadcast);
  win.on("close", captureBounds);

  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("before-input-event", (event, input) => {
    if (handleShortcut(input, null)) event.preventDefault();
  });
}

function applyUserAgent() {
  const current = session.defaultSession.getUserAgent();
  const cleaned = current
    .replace(/\s*Electron\/[\d.]+\s*/gi, " ")
    .replace(/\s*Secret\s*Browser\/[\d.]+\s*/gi, " ")
    .replace(/\s*Niger\/[\d.]+\s*/gi, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  session.defaultSession.setUserAgent(cleaned);
  app.userAgentFallback = cleaned;
}

function uniquePath(dir, filename) {
  const safe = path.basename(filename).replace(/[<>:"|?*\u0000-\u001F]/g, "_") || "plik";
  const ext = path.extname(safe);
  const base = path.basename(safe, ext);
  let candidate = path.join(dir, safe);
  let n = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${base} (${n})${ext}`);
    n += 1;
  }
  return candidate;
}

function sendDownload(record) {
  if (!win || win.isDestroyed()) return;
  win.webContents.send("download:update", {
    id: record.id,
    name: record.name,
    received: record.received,
    total: record.total,
    state: record.state,
    path: record.path,
  });
}

function hookDownloads() {
  session.defaultSession.on("will-download", (_event, item) => {
    const id = downloadSeq++;
    const savePath = uniquePath(app.getPath("downloads"), item.getFilename());
    item.setSavePath(savePath);
    const record = {
      id,
      name: path.basename(savePath),
      path: savePath,
      received: 0,
      total: item.getTotalBytes(),
      state: "progressing",
      item,
    };
    downloads.set(id, record);
    sendDownload(record);
    item.on("updated", (_update, state) => {
      record.received = item.getReceivedBytes();
      record.total = item.getTotalBytes();
      record.state = state === "interrupted" ? "interrupted" : "progressing";
      sendDownload(record);
    });
    item.once("done", (_done, state) => {
      record.received = item.getReceivedBytes();
      record.total = item.getTotalBytes();
      record.state = state;
      record.item = null;
      sendDownload(record);
    });
  });
}

function registerIpc() {
  ipcMain.handle("auth:status", (event) => {
    if (!shellSender(event)) return null;
    return { configured: vault.configured(), unlocked };
  });

  ipcMain.handle("auth:setup", async (event, password, confirm) => {
    if (!shellSender(event)) return { ok: false, reason: "denied" };
    const result = await vault.setup(password, confirm);
    if (!result.ok) return result;
    unlocked = true;
    if (!tabs.length) createTab(null);
    return { ok: true };
  });

  ipcMain.handle("auth:unlock", async (event, password) => {
    if (!shellSender(event)) return { ok: false, reason: "denied" };
    const result = await vault.unlock(password);
    if (!result.ok) return result;
    unlocked = true;
    if (!tabs.length) createTab(null);
    else {
      broadcast();
      layout();
    }
    return { ok: true };
  });

  ipcMain.handle("auth:lock", (event) => {
    if (!shellSender(event)) return { ok: false };
    return lockSession();
  });

  ipcMain.handle("tabs:get", (event) => (shellSender(event) ? snapshot() : null));
  ipcMain.handle("tabs:new", (event) => {
    if (!shellSender(event) || !unlocked) return null;
    return createTab(null);
  });
  ipcMain.handle("tabs:close", (event, id) => {
    if (!shellSender(event) || !unlocked) return;
    closeTab(id);
  });
  ipcMain.handle("tabs:switch", (event, id) => {
    if (!shellSender(event) || !unlocked) return;
    switchTab(id);
  });
  ipcMain.handle("tabs:navigate", (event, id, input) => {
    if (!shellSender(event) || !unlocked) return { ok: false };
    const tab = tabs.find((item) => item.id === id) || activeTab();
    if (!tab) return { ok: false };
    if (tab.id !== activeId) switchTab(tab.id);
    return loadTarget(tab, input);
  });
  ipcMain.handle("tabs:back", (event, id) => {
    if (!shellSender(event) || !unlocked) return;
    const tab = tabs.find((item) => item.id === id);
    if (tab?.canGoBack) goBackTab(tab);
  });
  ipcMain.handle("tabs:forward", (event, id) => {
    if (!shellSender(event) || !unlocked) return;
    const tab = tabs.find((item) => item.id === id);
    if (tab?.canGoForward) goForwardTab(tab);
  });
  ipcMain.handle("tabs:reload", (event, id) => {
    if (!shellSender(event) || !unlocked) return;
    const tab = tabs.find((item) => item.id === id);
    if (tab && !tab.isNewTab) tab.view.webContents.reload();
  });
  ipcMain.handle("tabs:stop", (event, id) => {
    if (!shellSender(event) || !unlocked) return;
    const tab = tabs.find((item) => item.id === id);
    if (tab) tab.view.webContents.stop();
  });
  ipcMain.handle("tabs:mute", (event, id) => {
    if (!shellSender(event) || !unlocked) return;
    const tab = tabs.find((item) => item.id === id);
    if (!tab) return;
    tab.muted = !tab.muted;
    tab.view.webContents.setAudioMuted(tab.muted);
    broadcast();
  });
  ipcMain.handle("tabs:duplicate", (event, id) => {
    if (!shellSender(event) || !unlocked) return;
    const tab = tabs.find((item) => item.id === id);
    if (!tab || tab.isNewTab || !tab.url) createTab(null);
    else createTab(tab.url);
  });
  ipcMain.handle("tabs:reopen", (event) => {
    if (!shellSender(event) || !unlocked) return;
    const url = closed.pop();
    if (url) createTab(url);
  });
  ipcMain.handle("tabs:bookmark", (event, id) => {
    if (!shellSender(event) || !unlocked) return { ok: false };
    const tab = tabs.find((item) => item.id === id);
    if (!tab || tab.isNewTab || !isHttp(tab.url)) return { ok: false, reason: "nobook" };
    const index = bookmarks.findIndex((item) => item.url === tab.url);
    if (index >= 0) bookmarks.splice(index, 1);
    else {
      bookmarks.unshift({
        url: tab.url,
        title: tab.title || hostname(tab.url),
        favicon: tab.favicon || "",
        at: Date.now(),
      });
      if (bookmarks.length > 200) bookmarks.length = 200;
    }
    scheduleStore();
    broadcast();
    return { ok: true };
  });

  ipcMain.handle("history:search", (event, query) => {
    if (!shellSender(event) || !unlocked) return [];
    const q = String(query || "").trim().toLowerCase();
    if (!q) return history.slice(0, 6);
    return history
      .filter((item) => item.title.toLowerCase().includes(q) || item.url.toLowerCase().includes(q))
      .slice(0, 6);
  });
  ipcMain.handle("history:list", (event) => {
    if (!shellSender(event) || !unlocked) return [];
    return history;
  });
  ipcMain.handle("history:remove", (event, url) => {
    if (!shellSender(event) || !unlocked) return [];
    history = history.filter((item) => item.url !== url);
    scheduleStore();
    return history;
  });
  ipcMain.handle("history:clear", (event) => {
    if (!shellSender(event) || !unlocked) return [];
    history = [];
    scheduleStore();
    return history;
  });

  ipcMain.handle("settings:getLang", (event) => {
    if (!shellSender(event)) return "pl";
    return appLang;
  });
  ipcMain.handle("settings:setLang", (event, lang) => {
    if (!shellSender(event)) return appLang;
    appLang = lang === "en" ? "en" : "pl";
    writeJson("settings.json", { lang: appLang });
    for (const tab of tabs) {
      if (tab.isNewTab) tab.title = newTabTitle();
      else if (tab.error) tab.title = failTabTitle();
    }
    broadcast();
    return appLang;
  });

  ipcMain.handle("find:run", (event, text, options = {}) => {
    if (!shellSender(event) || !unlocked) return;
    const tab = activeTab();
    if (!tab || tab.isNewTab || !text) return;
    tab.view.webContents.findInPage(String(text), {
      forward: !options.backward,
      findNext: Boolean(options.findNext),
    });
  });
  ipcMain.handle("find:stop", (event) => {
    if (!shellSender(event)) return;
    const tab = activeTab();
    if (tab) tab.view.webContents.stopFindInPage("clearSelection");
  });

  ipcMain.handle("download:cancel", (event, id) => {
    if (!shellSender(event)) return;
    const record = downloads.get(id);
    if (record?.item) record.item.cancel();
  });
  ipcMain.handle("download:open", (event, id) => {
    if (!shellSender(event)) return;
    const record = downloads.get(id);
    if (record?.path) shell.showItemInFolder(record.path);
  });

  ipcMain.handle("window:action", (event, action) => {
    if (!shellSender(event) || !win) return;
    if (action === "minimize") win.minimize();
    if (action === "maximize") {
      if (win.isMaximized()) win.unmaximize();
      else win.maximize();
    }
    if (action === "close") win.close();
  });

  ipcMain.on("layout:set", (event, payload) => {
    if (!shellSender(event) || !payload) return;
    const top = Number(payload.top);
    const bottom = Number(payload.bottom);
    if (Number.isFinite(top)) chromeTop = Math.max(0, Math.min(480, top));
    if (Number.isFinite(bottom)) chromeBottom = Math.max(0, Math.min(240, bottom));
    showPage = Boolean(payload.showPage) && unlocked;
    layout();
  });
}

app.on("second-instance", () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  bookmarks = readJson("bookmarks.json", []);
  history = readJson("history.json", []);
  const settings = readJson("settings.json", {});
  appLang = settings?.lang === "en" ? "en" : "pl";
  if (!Array.isArray(bookmarks)) bookmarks = [];
  if (!Array.isArray(history)) history = [];
  applyUserAgent();
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(ALLOW.has(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => ALLOW.has(permission));
  hookDownloads();
  registerIpc();
  createWindow();
  audibleTimer = setInterval(() => {
    let changed = false;
    for (const tab of tabs) {
      if (tab.view.webContents.isDestroyed()) continue;
      const audible = tab.view.webContents.isCurrentlyAudible();
      if (audible !== tab.audible) {
        tab.audible = audible;
        changed = true;
      }
    }
    if (changed) broadcast();
  }, 1000);
});

app.on("before-quit", flushStore);

app.on("window-all-closed", () => {
  clearInterval(audibleTimer);
  flushStore();
  app.quit();
});
