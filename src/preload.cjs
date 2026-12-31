const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("deepFish", {
  chatMode: (open) => ipcRenderer.send("chat-mode", open),
  bond: action => ipcRenderer.invoke("pet-bond", action),
  onDiscovery: callback => subscribe("desktop-item",callback),
  move: (delta) => ipcRenderer.send("move-pet", delta),
  walkStep: (delta) => ipcRenderer.invoke("walk-pet", delta),
  showMenu: () => ipcRenderer.send("pet-menu"),
  openSettings: () => ipcRenderer.send("open-settings"),
  getSettings: () => ipcRenderer.invoke("settings:get"),
  saveSettings: (settings) => ipcRenderer.invoke("settings:save", settings),
  chat: (messages) => ipcRenderer.invoke("chat:send", messages),
  onWake: (callback) => subscribe("wake-event", callback),
  onCommand: (callback) => subscribe("pet-command", callback),
  onSettings: (callback) => subscribe("settings-updated", callback)
});
