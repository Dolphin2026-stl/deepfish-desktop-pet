const fs = require("node:fs");
const path = require("node:path");
const {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  powerMonitor,
  screen,
  Tray
} = require("electron");
const { SettingsStore } = require("./settings-store.cjs");
const { chat } = require("./chat-client.cjs");

let petWindow;
let settingsWindow;
let tray;
let store;
let petBoundsBeforeChat;
const desktop = require("./desktop.cjs");
const {changeBond} = require("./bond.cjs");
let stopWatching;
function syncWatcher() {
  stopWatching?.();
  stopWatching = null;
  if (!store.data.watchDesktop || process.platform !== "win32") return;
  try {
    stopWatching = desktop.watchDesktop(app.getPath("desktop"), (kind,point)=>{
      if (!petWindow?.isVisible() || lockedAt || petBoundsBeforeChat) return;
      const item = point && screen.screenToDipPoint(point);
      let delta = null;
      if(item){
        const area=screen.getDisplayNearestPoint(item).workArea;
        const b=petWindow.getBounds();
        const side=item.x < area.x+area.width/2 ? 1 : -1;
        const x=Math.max(area.x,Math.min(area.x+area.width-b.width,item.x+side*176-b.width/2));
        const y=Math.max(area.y,Math.min(area.y+area.height-b.height,item.y-b.height*.58));
        delta={x:Math.round(x-b.x),y:Math.round(y-b.y)};
      }
      petWindow.webContents.send("desktop-item",{kind,delta});
    });
  } catch (err) { console.warn("桌面监听不可用",err.code); }
}
let lockedAt = 0;
let petFixedWindowSize;
let petRequestedWindowSize = { width: 340, height: 430 };
let petSizeCorrectionTimer;

const PET_WINDOW_SIZE = Object.freeze({ width: 340, height: 430 });
const rendererPath = (file) => path.join(__dirname, "..", "renderer", file);
const assetPath = (file) => path.join(__dirname, "..", "..", "assets", file);

function keepOnScreen(win, x, y, fixedSize) {
  const display = screen.getDisplayNearestPoint({ x, y });
  const bounds = display.workArea;
  const [width, height] = fixedSize ? [fixedSize.width, fixedSize.height] : win.getSize();
  return [
    Math.min(Math.max(x, bounds.x), bounds.x + bounds.width - width),
    Math.min(Math.max(y, bounds.y), bounds.y + bounds.height - height)
  ];
}

function setPetBounds(x, y) {
  const [nextX, nextY] = keepOnScreen(petWindow, x, y, petFixedWindowSize);
  petWindow.setPosition(nextX, nextY, false);
  clearTimeout(petSizeCorrectionTimer);
  correctPetWindowSize();
  return petWindow.getPosition();
}

function correctPetWindowSize(attempt = 0) {
  if (!petWindow || petWindow.isDestroyed() || !petFixedWindowSize) return;
  const [width, height] = petWindow.getSize();
  if (width === petFixedWindowSize.width && height === petFixedWindowSize.height) return;
  petRequestedWindowSize = {
    width: Math.max(1, petRequestedWindowSize.width + petFixedWindowSize.width - width),
    height: Math.max(1, petRequestedWindowSize.height + petFixedWindowSize.height - height)
  };
  petWindow.setSize(petRequestedWindowSize.width, petRequestedWindowSize.height, false);
  if (attempt < 5) {
    petSizeCorrectionTimer = setTimeout(() => correctPetWindowSize(attempt + 1), 0);
  }
}

function createPetWindow() {
  clearTimeout(petSizeCorrectionTimer);
  petFixedWindowSize = undefined;
  petRequestedWindowSize = { ...PET_WINDOW_SIZE };
  const display = screen.getPrimaryDisplay().workArea;
  petWindow = new BrowserWindow({
    ...PET_WINDOW_SIZE,
    x: display.x + display.width - 370,
    y: display.y + display.height - 460,
    transparent: true,
    frame: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    show: false,
    alwaysOnTop: store.data.alwaysOnTop,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "..", "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  petWindow.setAlwaysOnTop(store.data.alwaysOnTop, "floating");
  petWindow.loadFile(rendererPath("index.html"));
  petWindow.once("ready-to-show", () => {
    petWindow.showInactive();
    const [width, height] = petWindow.getSize();
    // Windows may round transparent-window DIP widths differently by position.
    // An even baseline remains representable across the display during dragging.
    petFixedWindowSize = {
      width: Math.ceil(width / 2) * 2,
      height: Math.ceil(height / 2) * 2
    };
    correctPetWindowSize();
  });
  petWindow.on("will-resize", (event) => event.preventDefault());
  petWindow.on("closed", () => { petWindow = undefined; });
}

function createSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }
  settingsWindow = new BrowserWindow({
    width: 520,
    height: 720,
    minWidth: 440,
    minHeight: 620,
    title: "大肥鱼设置",
    backgroundColor: "#f6f7fb",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "..", "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  settingsWindow.loadFile(rendererPath("settings.html"));
  settingsWindow.on("closed", () => { settingsWindow = undefined; });
}

function togglePet() {
  if (!petWindow) return;
  if (petWindow.isVisible()) petWindow.hide();
  else petWindow.showInactive();
}

function createTray() {
  const image = nativeImage.createFromPath(assetPath("character.png")).resize({ width: 32, height: 32 });
  tray = new Tray(image);
  tray.setToolTip("大肥鱼桌宠");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "显示 / 隐藏大肥鱼", click: togglePet },
    { label: "和她聊天", click: () => petWindow?.webContents.send("pet-command", "open-chat") },
    { label: "设置", click: createSettingsWindow },
    { type: "separator" },
    { label: "退出", click: () => app.quit() }
  ]));
  tray.on("double-click", togglePet);
}

function showPetMenu() {
  if (!petWindow) return;
  Menu.buildFromTemplate([
    { label: "好感度  ♥  " + store.data.bond + " / 100", enabled:false },
    { label: "和大肥鱼聊天", click: () => petWindow.webContents.send("pet-command", "open-chat") },
    { label: "喂一碗白饭", click: () => petWindow.webContents.send("pet-command", "feed") },
    { label: "摸摸头", click: () => petWindow.webContents.send("pet-command", "pat") },
    {
      label: "陪她玩",
      submenu: [
        { label: "Ciallo～☆", click: () => petWindow.webContents.send("pet-command", "ciallo") },
        { label: "染个橘发装 Claude", click: () => petWindow.webContents.send("pet-command", "claude") },
        { label: "出去散步", click: () => petWindow.webContents.send("pet-command", "walk") },
        { label: "让她洗碗", click: () => petWindow.webContents.send("pet-command", "wash") },
        { label: "加班喝咖啡", click: () => petWindow.webContents.send("pet-command", "coffee") },
        { label: "抱鲸鱼玩偶", click: () => petWindow.webContents.send("pet-command", "toy") },
        { label: "坐好", click: () => petWindow.webContents.send("pet-command", "sit") },
        { label: "睡一会儿", click: () => petWindow.webContents.send("pet-command", "sleep") }
      ]
    },
    { type: "separator" },
    {
      label: "互动语音", type: "checkbox", checked: store.data.sound,
      click: item => {
        store.save({sound:item.checked});
        petWindow.webContents.send("pet-command", item.checked ? "voice-on" : "voice-off");
      }
    },
    {
      label: "始终置顶",
      type: "checkbox",
      checked: petWindow.isAlwaysOnTop(),
      click: (item) => {
        petWindow.setAlwaysOnTop(item.checked, "floating");
        store.save({ alwaysOnTop: item.checked });
      }
    },
    { label: "设置", click: createSettingsWindow },
    { label: "暂时隐藏", click: () => petWindow.hide() },
    { type: "separator" },
    { label: "退出大肥鱼", click: () => app.quit() }
  ]).popup({ window: petWindow });
}

function registerIpc() {
  ipcMain.handle("pet-bond",(event,action)=>{
    if (event.sender !== petWindow?.webContents) return;
    const old=store.data.bond;
    const value=changeBond(old,action);
    if(old===value) return;
    store.data.bond=value;
    store.save({});
    if(value===0 && store.data.allowNudge===true && !lockedAt && petWindow.isVisible()) desktop.nudge();
    return value;
  });
  ipcMain.on("pet-menu", showPetMenu);
  ipcMain.on("move-pet", (_event, delta) => {
    if (!petWindow || petWindow.isDestroyed()) return;
    const [x, y] = petWindow.getPosition();
    setPetBounds(x + Math.round(delta.x), y + Math.round(delta.y));
  });
  ipcMain.on("chat-mode", (event, open) => {
    if (!petWindow || event.sender !== petWindow.webContents || Boolean(open) === Boolean(petBoundsBeforeChat)) return;
    const original = petBoundsBeforeChat || petWindow.getBounds();
    const area = screen.getDisplayMatching(original).workArea;
    const width = open ? Math.min(560, area.width) : original.width;
    const height = open ? Math.min(680, area.height) : original.height;
    petBoundsBeforeChat = open ? original : undefined;
    clearTimeout(petSizeCorrectionTimer);
    petFixedWindowSize = {width, height};
    petRequestedWindowSize = {width, height};
    const x = Math.max(area.x, original.x + original.width - width);
    const y = Math.max(area.y, original.y + original.height - height);
    petWindow.setBounds({x,y,width,height});
    correctPetWindowSize();
    if (open) petWindow.focus();
  });
  ipcMain.handle("walk-pet", (_event, delta) => {
    if (!petWindow || petWindow.isDestroyed()) return { boundary: true };
    const [x, y] = petWindow.getPosition();
    const targetX = x + Math.round(delta.x);
    const targetY = y + Math.round(delta.y);
    const [nextX, nextY] = setPetBounds(targetX, targetY);
    return { x: nextX, y: nextY, moved: nextX - x, boundary: nextX === x && targetX !== x };
  });
  ipcMain.on("open-settings", createSettingsWindow);
  ipcMain.handle("settings:get", () => store.publicValue());
  ipcMain.handle("settings:save", (_event, value) => {
    const saved = store.save(value);
    syncWatcher();
    petWindow?.setAlwaysOnTop(saved.alwaysOnTop, "floating");
    petWindow?.webContents.send("settings-updated", saved);
    return saved;
  });
  ipcMain.handle("chat:send", async (_event, messages) => {
    const settings = store.data;
    if (settings.provider === "deepseek" && !store.apiKey()) {
      throw new Error("请先在设置中填写 DeepSeek API Key");
    }
    return chat(settings, store.apiKey(), Array.isArray(messages) ? messages : []);
  });
}

function registerPowerEvents() {
  powerMonitor.on("lock-screen", () => { lockedAt = Date.now(); });
  const wake = (reason) => {
    const action = Math.random() > 0.5 ? "stretch" : "startle";
    petWindow?.webContents.send("wake-event", { action, reason, awayMs: lockedAt ? Date.now() - lockedAt : 0 });
    lockedAt = 0;
  };
  powerMonitor.on("unlock-screen", () => wake("unlock"));
  powerMonitor.on("resume", () => wake("resume"));
}

async function runSmokeCapture() {
  if (!process.argv.includes("--smoke-test") || !petWindow) return;
  const argumentValue = (prefix) => process.argv.find((value) => value.startsWith(prefix))?.slice(prefix.length);
  const outputDir = argumentValue("--smoke-dir=") || process.env.DEEPFISH_SMOKE_DIR || app.getPath("temp");
  const smokeAction = argumentValue("--smoke-action=") || process.env.DEEPFISH_SMOKE_ACTION || "shock";
  const smokeWait = Number(argumentValue("--smoke-wait=")) || 650;
  fs.mkdirSync(outputDir, { recursive: true });
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const initialBounds = petWindow.getBounds();
  const initialLayout = await petWindow.webContents.executeJavaScript("({ speechWidth: document.querySelector('#speech').getBoundingClientRect().width, stageWidth: document.querySelector('#pet-stage').getBoundingClientRect().width })");
  const workArea = screen.getDisplayMatching(petWindow.getBounds()).workArea;
  setPetBounds(workArea.x + workArea.width - 1, workArea.y + workArea.height - 1);
  await new Promise((resolve) => setTimeout(resolve, 80));
  const edgeBounds = petWindow.getBounds();
  const edgeLayout = await petWindow.webContents.executeJavaScript("({ speechWidth: document.querySelector('#speech').getBoundingClientRect().width, stageWidth: document.querySelector('#pet-stage').getBoundingClientRect().width })");
  if (edgeBounds.width !== initialBounds.width || edgeBounds.height !== initialBounds.height) {
    throw new Error(`Pet window size changed at screen edge: initial=${JSON.stringify(initialBounds)} edge=${JSON.stringify(edgeBounds)}`);
  }
  if (edgeLayout.speechWidth !== initialLayout.speechWidth || edgeLayout.stageWidth !== initialLayout.stageWidth) {
    throw new Error(`Pet layout changed at screen edge: initial=${JSON.stringify(initialLayout)} edge=${JSON.stringify(edgeLayout)}`);
  }
  const petShot = await petWindow.capturePage();
  fs.writeFileSync(path.join(outputDir, "pet-window.png"), petShot.toPNG());
  petWindow.webContents.send("pet-command", smokeAction);
  await new Promise((resolve) => setTimeout(resolve, smokeWait));
  const actionShot = await petWindow.capturePage();
  if (actionShot.isEmpty()) throw new Error("Action smoke capture is empty");
  fs.writeFileSync(path.join(outputDir, "pet-action.png"), actionShot.toPNG());
  createSettingsWindow();
  await new Promise((resolve) => settingsWindow.webContents.once("did-finish-load", resolve));
  settingsWindow.show();
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const settingsShot = await settingsWindow.capturePage();
  if (settingsShot.isEmpty()) throw new Error("Settings smoke capture is empty");
  fs.writeFileSync(path.join(outputDir, "settings-window.png"), settingsShot.toPNG());
  console.log(`SMOKE_OK ${outputDir}`);
  app.quit();
}

app.whenReady().then(() => {
  store = new SettingsStore(app.getPath("userData"));
  registerIpc();
  createPetWindow();
  createTray();
  registerPowerEvents();
  syncWatcher();
  petWindow.webContents.once("did-finish-load", () => {
    runSmokeCapture().catch((error) => {
      console.error(`SMOKE_FAILED ${error.stack || error.message}`);
      app.exit(1);
    });
  });
});

app.on("window-all-closed", (event) => event.preventDefault());
app.on("activate", () => {
  if (!petWindow) createPetWindow();
  else petWindow.showInactive();
});

app.on("before-quit", () => {
  stopWatching?.();
  petWindow?.removeAllListeners("close");
});
