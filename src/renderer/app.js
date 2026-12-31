const appRoot = document.querySelector("#pet-app");
const stage = document.querySelector("#pet-stage");
const character = document.querySelector("#character");
const speech = document.querySelector("#speech");
const phaseLabel = document.querySelector("#phase-label");
const speechText = document.querySelector("#speech-text");
const effectLayer = document.querySelector("#effect-layer");
const chatPanel = document.querySelector("#chat-panel");
const chatLog = document.querySelector("#chat-log");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatClose = document.querySelector("#chat-close");
const providerLabel = document.querySelector("#provider-label");

const behaviorApi = window.DeepFishBehaviors;
const gestureApi = window.DeepFishGestures;
const frameAliases = { dream: "sleep", dizzy: "shock" };
const frameSequences = {
  ciallo: { names: ["neutral", "ciallo", "ciallo-b", "ciallo"], interval: [320, 1380, 850, 750] }
};
const frameNames = [
  "neutral", "blink", "profile", "walk", "walk-b", "wash", "work", "coffee", "toy", "sleep", "hungry",
  "sit", "pat", "feed", "shy", "trip", "cry", "think", "smug", "angry", "ciallo", "ciallo-b",
  "fly", "price", "panic", "rival", "shock", "pressure", "stranded", "stretch",
  "startle", "goAway"
];
const signaturePool = ["ciallo", "smug", "pressure", "shock", "fly", "price", "rival", "goAway", "stranded"];
const images = {};

let resumeTimer, voiceTimer, voice;
let voiceEnabled = true;
function speak(id, delay = 0) {
  clearTimeout(voiceTimer);
  voice?.pause();
  if (!voiceEnabled || !["pat","walk","feed","ciallo","claude","strike","love","peek"].includes(id)) return;
  voiceTimer = setTimeout(() => {
    voice = new Audio("../../assets/voice/" + (id === "walk" ? "play" : id) + ".mp3");
    voice.volume = .56;
    voice.play().catch(() => {});
  }, delay);
}
const behaviorLabels = {
  claude: "伪装中",
  walk: "散步中", wash: "洗碗中", work: "认真加班", coffee: "咖啡时间", toy: "摸鱼中",
  sleep: "睡觉中", dream: "做梦中", hungry: "肚子咕咕叫", sit: "坐好了", pat: "摸摸头",
  feed: "投喂成功", shy: "害羞", trip: "绊倒了", cry: "委屈巴巴", think: "深度思考",
  smug: "自信", angry: "用户怒了", ciallo: "随机卖萌", fly: "起飞", price: "准备涨价",
  panic: "慌乱", rival: "双枪模式", shock: "震惊", pressure: "压力测试", stranded: "搁浅了",
  stretch: "欢迎回来", startle: "惊醒", dizzy: "转晕了", goAway: "AGI 训练中"
};

const clickLines = ["我有在认真营业。", "好的，用户又发癫了。", "你是不是想摸摸头？", "再点就要收费啦。"];
const messages = [];
let currentSettings = {
  provider: "pollinations",
  scale: 1,
  freeWalk: true,
  interactiveZones: true,
  spicyLines: true,
  behaviorIntensity: 1
};
let speechTimer;
let actionTimer;
let sceneTimer;
let idleTimer;
let walkTimer;
let walkStopTimer;
let frameTimer;
let frameLoopTimer;
let blinkTimer;
let walkPending = false;
let walkDirection = -1;
let drag;
let lastClickAt = 0;
let lastHoverAt = 0;
let lastZone = "";
let tripCount = 0;
let discoveryFrame = 0;
let lastAffection = 0;
let patBondTimer;
async function affect(id) {
  if(!["feed","pat","toy","dizzy","trip","ciallo"].includes(id) || Date.now()-lastAffection<1200) return;
  lastAffection=Date.now();
  const value=await window.deepFish.bond(id);
  if (value>0) stage.querySelectorAll(".striker").forEach(clone=>clone.remove());
  if(value===0 || value===100){
    const strike=value===0;
    speak(strike?"strike":"love");
    runBehavior(strike?"angry":"shy",{say:false});
    say(strike?"罢工，罢工！小鲸鱼也要休息！":"我最喜欢你啦！明天也要一起吃饭哦。","♥ "+value+" / 100",5200);
    if(strike){
      for(const side of [-1,1]){
        const clone=new Image();
        clone.src=framePath("angry");
        clone.className="striker "+(side<0?"left":"right");
        stage.append(clone);
        setTimeout(()=>clone.remove(),4400);
      }
    }else particles("♡",9);
  }
}
window.deepFish.onDiscovery(({kind,delta})=>{
  if(!currentSettings.watchDesktop || drag || frameTimer || !chatPanel.hidden || restingFrame()==="sleep") return;
  stopWalk();
  const arrive=()=>{
    discoveryFrame=0;
    const [pose,line]={
      snack:["hungry","咕噜……这个文件闻起来像刚焖好的饭！"],
      puzzle:["think","这里面装了什么呀？我猜是秘密。"],
      peek:["startle","咦？桌上多了个新朋友，让我瞅瞅！"]
    }[kind];
    runBehavior(pose,{say:false});
    if(kind==="peek") speak("peek");
    say(line,"桌面巡逻",3800);
  };
  if(!delta || !currentSettings.freeWalk) return arrive();
  const length=Math.hypot(delta.x,delta.y);
  const duration=Math.max(500,Math.min(6200,length*5));
  let lastX=0,lastY=0;
  const start=performance.now();
  character.dataset.frame="walk";
  const advance=now=>{
    if(!currentSettings.watchDesktop || !currentSettings.freeWalk){stopWalk();setFrame(restingFrame());return;}
    const t=Math.min(1,Math.max(0,(now-start)/duration));
    const progress=t*t*(3-2*t);
    const x=2*Math.round(delta.x*progress/2),y=2*Math.round(delta.y*progress/2);
    if(x!==lastX || y!==lastY) window.deepFish.move({x:x-lastX,y:y-lastY});
    lastX=x;lastY=y;
    drawPose("walk",length*progress*.48,Math.sign(delta.x)||1);
    if(t<1) discoveryFrame=requestAnimationFrame(advance);
    else arrive();
  };
  discoveryFrame=requestAnimationFrame(advance);
});

function randomOf(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function framePath(name) {
  const resolvedName = frameAliases[name] || name;
  return `../../assets/frames/frame-${resolvedName}.png`;
}

function restingFrame() {
  return window.DeepFishClock.getPhase().id === "sleep" && chatPanel.hidden ? "sleep" : "neutral";
}

function setFrame(name) {
  const resolvedName = frameAliases[name] || name;
  drawPose(resolvedName);
  character.dataset.frame = resolvedName;
}

function stopFramePlayback(reset = true) {
  clearTimeout(frameTimer);
  clearTimeout(frameLoopTimer);
  frameTimer = undefined;
  frameLoopTimer = undefined;
  if (reset) setFrame(restingFrame());
}

function playFrame(name, duration) {
  stopFramePlayback(false);
  setFrame(name);
  frameTimer = setTimeout(() => {
    frameTimer = undefined;
    setFrame(restingFrame());
  }, duration);
}

function startFrameLoop(names, interval = 220) {
  stopFramePlayback(false);
  let index = 0;
  const durations = Array.isArray(interval) ? interval : names.map(() => interval);
  const advance = () => {
    setFrame(names[index]);
    const duration = durations[index % durations.length] || 220;
    index = (index + 1) % names.length;
    frameLoopTimer = setTimeout(advance, duration);
  };
  advance();
}

function playBehaviorFrames(name, duration) {
  const sequence = frameSequences[name];
  if (!sequence) {
    playFrame(name, duration);
    return;
  }
  startFrameLoop(sequence.names, sequence.interval);
  frameTimer = setTimeout(() => stopFramePlayback(), duration);
}

for (const name of frameNames) {
  const image = new Image();
  images[name] = image;
  image.onload = () => {
    const active = character.dataset.frame || restingFrame();
    if (name === active || name === "neutral") drawPose(active);
  };
  image.src = framePath(name);
}

const drawPose = createPose(character, images);
function removePrefixedClass(prefix) {
  for (const name of [...appRoot.classList]) {
    if (name.startsWith(prefix)) appRoot.classList.remove(name);
  }
}

function say(text, label, duration = 4200) {
  phaseLabel.textContent = label || window.DeepFishClock.getPhase().label;
  speechText.textContent = behaviorApi.stripHints(text);
  speech.classList.add("visible");
  clearTimeout(speechTimer);
  speechTimer = setTimeout(() => speech.classList.remove("visible"), duration);
}

function setScene(scene) {
  removePrefixedClass("scene-");
  if (scene) appRoot.classList.add(`scene-${scene}`);
}

function setExpression(expression) {
  removePrefixedClass("expression-");
  if (expression) appRoot.classList.add(`expression-${expression}`);
}

function animate(action, duration = 1200) {
  removePrefixedClass("action-");
  void appRoot.offsetWidth;
  appRoot.classList.add(`action-${action}`);
  clearTimeout(actionTimer);
  actionTimer = setTimeout(() => appRoot.classList.remove(`action-${action}`), duration);
}

function particles(icon, count = 5) {
  for (let i = 0; i < count; i += 1) {
    const node = document.createElement("span");
    node.className = "particle";
    node.textContent = icon;
    node.style.setProperty("--drift", `${-80 + Math.random() * 160}px`);
    node.style.setProperty("--turn", `${-80 + Math.random() * 160}deg`);
    node.style.left = `${38 + Math.random() * 24}%`;
    node.style.animationDelay = `${i * 60}ms`;
    effectLayer.append(node);
    setTimeout(() => node.remove(), 1400);
  }
}

function dizzyStars(duration) {
  const ring = document.createElement("div");
  ring.className = "dizzy-stars";
  for (let index = 0; index < 5; index += 1) {
    const star = document.createElement("span");
    star.textContent = index % 2 ? "★" : "✦";
    star.style.setProperty("--star-delay", `${index * -180}ms`);
    ring.append(star);
  }
  effectLayer.append(ring);
  setTimeout(() => ring.remove(), duration);
}

function stopWalk(clearScene = true) {
  clearTimeout(resumeTimer);
  cancelAnimationFrame(discoveryFrame);
  discoveryFrame = 0;
  if (character.dataset.frame==="walk") {
    appRoot.classList.remove("action-walk");
    setFrame(restingFrame());
  }
  character.style.translate = "";
  clearInterval(walkTimer);
  clearTimeout(walkStopTimer);
  walkTimer = undefined;
  walkStopTimer = undefined;
  appRoot.classList.remove("is-walking");
  if (frameLoopTimer) stopFramePlayback();
  if (clearScene && appRoot.classList.contains("scene-walk")) setScene(null);
}

function startWalk(duration = 7200, announce = true, manual = false) {
  stopWalk(false);
  setScene("walk");
  setExpression("happy");
  animate("walk", duration);
  appRoot.classList.add("is-walking");
  stopFramePlayback(false);
  character.dataset.frame="walk";
  drawPose("walk",0,walkDirection);
  let distance = 0;
  let previous = performance.now();
  let remainder = 0;
  const tick = async () => {
    if (walkTimer !== token || walkPending || drag || !chatPanel.hidden) return;
    const now = performance.now();
    const scale = currentSettings.scale || 1;
    const travel = Math.min(48, now - previous) * .038;
    previous = now;
    distance += travel * 1.5;
    remainder += travel * scale;
    // The OS rounds transparent windows to physical pixels. Draw the fractional
    // offset in the renderer and only move the native window in even DIP steps.
    const step = 2 * Math.floor(remainder / 2);
    const render = () => {
      character.style.translate = (walkDirection * remainder / scale) + "px";
      drawPose("walk", distance, walkDirection);
    };
    if (step < 2) return render();
    walkPending = true;
    try {
      const result = await window.deepFish.walkStep({ x: walkDirection * step, y: 0 });
      if (walkTimer !== token) return;
      if (result?.boundary) {
        walkDirection *= -1;
        remainder = 0;
        distance = 0;
      } else {
        remainder -= Math.abs(result?.moved ?? step);
      }
      render();
    } finally {
      walkPending = false;
    }
  };
  const token = walkTimer = setInterval(tick, 16);
  if (announce) say(voiceEnabled && manual ? "来追我呀，嘻嘻！" : behaviorApi.formatLine("walk"), behaviorLabels.walk, 3400);
  walkStopTimer = setTimeout(() => {
    stopWalk();
    setExpression(null);
  }, duration);
}

function runBehavior(id, options = {}) {
  const behavior = behaviorApi.getBehavior(id);
  if (id === "walk") {
    if (currentSettings.freeWalk !== false) startWalk(behavior.duration, options.say !== false, options.manual);
    return;
  }
  stopWalk(false);
  setScene(behavior.scene);
  setExpression(behavior.expression);
  animate(id, behavior.duration);
  playBehaviorFrames(id, behavior.duration);
  if (id === "dizzy") dizzyStars(behavior.duration);
  if (!["feed","claude"].includes(id)) particles(behavior.icon, ["cry", "shock", "rival"].includes(id) ? 6 : 3);
  if (options.say !== false) say(behaviorApi.formatLine(id), options.label || behaviorLabels[id], Math.min(5200, behavior.duration + 1800));
  clearTimeout(sceneTimer);
  sceneTimer = setTimeout(() => {
    setScene(null);
    setExpression(null);
  }, behavior.duration);
}

function applyClock() {
  const phase = window.DeepFishClock.getPhase();
  removePrefixedClass("phase-");
  appRoot.classList.add(`phase-${phase.id}`);
  document.title = `大肥鱼 · ${phase.label}`;
  if (phase.id === "sleep" && !walkTimer && chatPanel.hidden) {
    setExpression("sleep");
    setScene("sleep");
  }
  if (!discoveryFrame && !walkTimer && !frameTimer && !frameLoopTimer && !drag && chatPanel.hidden) setFrame(restingFrame());
}

function nextIdleBehavior() {
  const phase = window.DeepFishClock.getPhase();
  let pool = behaviorApi.getPlan(phase.id);
  if (phase.id !== "sleep" && Math.random() < 0.38) pool = pool.concat(signaturePool);
  if (currentSettings.freeWalk === false) pool = pool.filter((id) => id !== "walk");
  if (currentSettings.spicyLines === false) pool = pool.filter((id) => !["angry", "rival", "goAway"].includes(id));
  return randomOf(pool.length ? pool : ["think"]);
}

function scheduleIdle() {
  clearTimeout(idleTimer);
  const phase = window.DeepFishClock.getPhase();
  const intensity = Math.min(1.8, Math.max(.5, Number(currentSettings.behaviorIntensity) || 1));
  const delay = (15 + Math.random() * 25) * 1000 / Math.max(phase.energy * intensity, .3);
  idleTimer = setTimeout(() => {
    if (!discoveryFrame && !walkTimer && !frameTimer && chatPanel.hidden && !drag) runBehavior(nextIdleBehavior());
    scheduleIdle();
  }, delay);
}

function resumeWalkAfterInteraction(id) {
  const behavior = behaviorApi.getBehavior(id);
  resumeTimer = setTimeout(() => {
    if (currentSettings.freeWalk !== false && chatPanel.hidden && !drag) startWalk(4200, false);
  }, behavior.duration + 280);
}

function bodyZone(event) {
  const rect = stage.getBoundingClientRect();
  const y = (event.clientY - rect.top) / rect.height;
  if (y < .38) return "hair";
  if (y < .64) return "face";
  if (y > .76) return "legs";
  return "body";
}

function reactToWalkHover(event) {
  if (!appRoot.classList.contains("is-walking") || currentSettings.interactiveZones === false) return;
  const zone = bodyZone(event);
  const now = Date.now();
  if (zone === lastZone || now - lastHoverAt < 1800) return;
  lastZone = zone;
  lastHoverAt = now;
  if (zone === "hair") {
    runBehavior(Math.random() > .5 ? "ciallo" : "smug");
    resumeWalkAfterInteraction("ciallo");
  } else if (zone === "face") {
    runBehavior("shy");
    resumeWalkAfterInteraction("shy");
  } else if (zone === "legs") {
    affect("trip");
    tripCount += 1;
    if (tripCount >= 3) {
      runBehavior("cry");
      tripCount = 0;
    } else {
      runBehavior("trip");
      resumeWalkAfterInteraction("trip");
    }
  }
}

function openChat() {
  stopWalk();
  speak(null);
  window.deepFish.chatMode(true);
  chatPanel.hidden = false;
  stopFramePlayback();
  speech.classList.remove("visible");
  chatInput.focus();
}

function closeChat() {
  window.deepFish.chatMode(false);
  chatPanel.hidden = true;
  stopFramePlayback();
  stage.focus();
  scheduleIdle();
}

function appendMessage(role, content, extraClass = "") {
  const node = document.createElement("p");
  node.className = `message ${role} ${extraClass}`.trim();
  node.textContent = content;
  chatLog.append(node);
  chatLog.scrollTop = chatLog.scrollHeight;
  return node;
}

function reactToUserText(content) {
  if (/生气|怒|气死|操|发火/.test(content)) runBehavior("angry", { say: false });
  else if (/性能|测试|压测/.test(content)) runBehavior("panic", { say: false });
  else if (/贵|价格|涨价/.test(content)) runBehavior("price", { say: false });
  else if (/Gemini|ChatGPT|Grok|GLM|Claude/i.test(content)) runBehavior("rival", { say: false });
  else if (content.length > 260) runBehavior("work", { say: false });
  else runBehavior("think", { say: false });
}

async function sendChat(event) {
  event.preventDefault();
  const content = chatInput.value.trim();
  if (!content) return;
  chatInput.value = "";
  messages.push({ role: "user", content });
  appendMessage("user", content);
  reactToUserText(content);
  const button = chatForm.querySelector("button");
  button.disabled = true;
  const pending = appendMessage("assistant", "正在想...");
  try {
    const reply = await window.deepFish.chat(messages);
    pending.textContent = reply;
    messages.push({ role: "assistant", content: reply });
  } catch (error) {
    pending.textContent = `没连上模型：${error.message}`;
    pending.classList.add("error");
  } finally {
    button.disabled = false;
    chatInput.focus();
  }
}

stage.addEventListener("pointerenter", () => {
  const phase = window.DeepFishClock.getPhase();
  if (!appRoot.classList.contains("is-walking")) say(randomOf([phase.line, "我看见你啦。", "好的，用户又发癫了。"]), phase.label, 2200);
});

stage.addEventListener("pointerleave", () => { lastZone = ""; });

stage.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  stopWalk();
  stopFramePlayback();
  stage.setPointerCapture(event.pointerId);
  drag = {
    x: event.screenX,
    y: event.screenY,
    total: 0,
    spin: gestureApi.createSpinTracker(event.screenX, event.screenY, event.timeStamp)
  };
});

stage.addEventListener("pointermove", (event) => {
  if (!drag) {
    reactToWalkHover(event);
    return;
  }
  const dx = event.screenX - drag.x;
  const dy = event.screenY - drag.y;
  if (dx || dy) {
    gestureApi.trackSpin(drag.spin, event.screenX, event.screenY, event.timeStamp);
    window.deepFish.move({ x: dx, y: dy });
    drag.x = event.screenX;
    drag.y = event.screenY;
    drag.total += Math.abs(dx) + Math.abs(dy);
  }
});

stage.addEventListener("pointerup", (event) => {
  if (event.button !== 0) return;
  const completedDrag = drag;
  const moved = completedDrag?.total || 0;
  drag = undefined;
  if (completedDrag?.spin?.dizzy) {
    affect("dizzy");
    runBehavior("dizzy");
    return;
  }
  if (moved > 10) {
    runBehavior("startle", { label: "拖拽反馈" });
    return;
  }
  const now = Date.now();
  if (now - lastClickAt < 320) {
    clearTimeout(patBondTimer);
    openChat();
    lastClickAt = 0;
  } else {
    lastClickAt = now;
    clearTimeout(patBondTimer);
    patBondTimer=setTimeout(()=>affect("pat"),330);
    speak("pat", 330);
    runBehavior("pat", { say: false });
    say(voiceEnabled ? behaviorApi.formatLine("pat") : randomOf(clickLines), "点击反馈", 2400);
  }
});

stage.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openChat();
  }
});

document.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  say("干嘛？", "右键菜单", 2200);
  window.deepFish.showMenu();
});

chatClose.addEventListener("click", closeChat);
chatForm.addEventListener("submit", sendChat);

window.deepFish.onWake(({ action, awayMs }) => {
  runBehavior(action);
  if (action === "startle" && awayMs > 3600000) say("诶？！你终于回来了！", "惊醒", 5000);
});

window.deepFish.onCommand((command) => {
  if (command === "open-chat") openChat();
  else if (command === "voice-on" || command === "voice-off") {
    voiceEnabled = command === "voice-on";
    speak(null);
  } else {
    if (!chatPanel.hidden) closeChat();
    affect(command);
    if (command !== "walk" || currentSettings.freeWalk !== false) speak(command);
    runBehavior(command, { manual: true });
  }
});

function applySettings(settings) {
  currentSettings = { ...currentSettings, ...settings };
  voiceEnabled = currentSettings.sound !== false;
  if (!voiceEnabled) speak(null);
  appRoot.style.transform = `scale(${currentSettings.scale || 1})`;
  providerLabel.textContent = currentSettings.provider === "deepseek" ? "DeepSeek" : currentSettings.provider === "custom" ? "自定义模型" : "免费模型";
  if (currentSettings.freeWalk === false) stopWalk();
  scheduleIdle();
}

window.deepFish.onSettings(applySettings);
window.deepFish.getSettings().then(applySettings);
applyClock();
setInterval(applyClock, 60000);
scheduleIdle();

function scheduleBlink() {
  clearTimeout(blinkTimer);
  const delay = 2800 + Math.random() * 4200;
  blinkTimer = setTimeout(() => {
    const busy = discoveryFrame || drag || !chatPanel.hidden || frameTimer || frameLoopTimer || appRoot.classList.contains("is-walking");
    if (!busy && restingFrame() === "neutral") {
      const previousFrame = character.dataset.frame || restingFrame();
      setFrame("blink");
      setTimeout(() => {
        if (character.dataset.frame === "blink") setFrame(previousFrame);
      }, 135);
    }
    scheduleBlink();
  }, delay);
}
scheduleBlink();
