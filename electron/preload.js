const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("niger", {
  authStatus: () => ipcRenderer.invoke("auth:status"),
  setup: (password, confirm) => ipcRenderer.invoke("auth:setup", password, confirm),
  unlock: (password) => ipcRenderer.invoke("auth:unlock", password),
  lock: () => ipcRenderer.invoke("auth:lock"),
  tabs: () => ipcRenderer.invoke("tabs:get"),
  newTab: () => ipcRenderer.invoke("tabs:new"),
  closeTab: (id) => ipcRenderer.invoke("tabs:close", id),
  switchTab: (id) => ipcRenderer.invoke("tabs:switch", id),
  navigate: (id, input) => ipcRenderer.invoke("tabs:navigate", id, input),
  back: (id) => ipcRenderer.invoke("tabs:back", id),
  forward: (id) => ipcRenderer.invoke("tabs:forward", id),
  reload: (id) => ipcRenderer.invoke("tabs:reload", id),
  stop: (id) => ipcRenderer.invoke("tabs:stop", id),
  mute: (id) => ipcRenderer.invoke("tabs:mute", id),
  duplicate: (id) => ipcRenderer.invoke("tabs:duplicate", id),
  reopen: () => ipcRenderer.invoke("tabs:reopen"),
  bookmark: (id) => ipcRenderer.invoke("tabs:bookmark", id),
  search: (query) => ipcRenderer.invoke("history:search", query),
  historyList: () => ipcRenderer.invoke("history:list"),
  historyRemove: (url) => ipcRenderer.invoke("history:remove", url),
  historyClear: () => ipcRenderer.invoke("history:clear"),
  getLang: () => ipcRenderer.invoke("settings:getLang"),
  setLang: (lang) => ipcRenderer.invoke("settings:setLang", lang),
  find: (text, options) => ipcRenderer.invoke("find:run", text, options || {}),
  findStop: () => ipcRenderer.invoke("find:stop"),
  downloadCancel: (id) => ipcRenderer.invoke("download:cancel", id),
  downloadOpen: (id) => ipcRenderer.invoke("download:open", id),
  layout: (payload) => ipcRenderer.send("layout:set", payload),
  window: (action) => ipcRenderer.invoke("window:action", action),
  onTabs: (cb) => {
    const listener = (_event, state) => cb(state);
    ipcRenderer.on("tabs:state", listener);
    return () => ipcRenderer.removeListener("tabs:state", listener);
  },
  onUi: (cb) => {
    const listener = (_event, action) => cb(action);
    ipcRenderer.on("ui:action", listener);
    return () => ipcRenderer.removeListener("ui:action", listener);
  },
  onFind: (cb) => {
    const listener = (_event, result) => cb(result);
    ipcRenderer.on("find:result", listener);
    return () => ipcRenderer.removeListener("find:result", listener);
  },
  onDownload: (cb) => {
    const listener = (_event, item) => cb(item);
    ipcRenderer.on("download:update", listener);
    return () => ipcRenderer.removeListener("download:update", listener);
  },
  onStatus: (cb) => {
    const listener = (_event, url) => cb(url);
    ipcRenderer.on("status:url", listener);
    return () => ipcRenderer.removeListener("status:url", listener);
  },
});
