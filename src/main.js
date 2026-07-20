// 主入口：主菜单 + 游戏切换

import { Engine } from "./engine.js";
import { audio } from "./audio.js";
import { voice } from "./voice.js";
import { guide } from "./guide.js";
import { preloadModels } from "./actors/factory.js";

import { HideDeep1Game } from "./games/hideDeep1.js";
import { HideDeep2Game } from "./games/hideDeep2.js";
import { HideShallowGame } from "./games/hideShallow.js";
import { SpinRingGame } from "./games/spinRing.js";
import { SpinDizzyGame } from "./games/spinDizzy.js";

// ============ 游戏注册表（每个游戏配独立 BGM）============
const GAMES = [
  {
    id: "hideDeep1",
    title: "管水母深海",
    icon: "🪼",
    color: ["#a55eea", "#5f27cd"],
    cls: HideDeep1Game,
    bgm: "deep1",
    roar: "pteranodon", // 主菜单预览叫声
  },
  {
    id: "hideDeep2",
    title: "电鳗深海",
    icon: "⚡",
    color: ["#26de81", "#20bf6b"],
    cls: HideDeep2Game,
    bgm: "deep2",
    roar: "triceratops",
  },
  {
    id: "hideShallow",
    title: "小鱼海底",
    icon: "🐠",
    color: ["#ff9ff3", "#ee5a6f"],
    cls: HideShallowGame,
    bgm: "shallow",
    roar: "plesiosaurus",
  },
  {
    id: "spinRing",
    title: "手拉手转圈圈",
    icon: "🎪",
    color: ["#feca57", "#ff9f43"],
    cls: SpinRingGame,
    bgm: "spin",
    roar: "triceratops",
  },
  {
    id: "spinDizzy",
    title: "转头晕乎乎",
    icon: "💫",
    color: ["#7bd5e6", "#48dbfb"],
    cls: SpinDizzyGame,
    bgm: "spin",
    roar: "pteranodon",
  },
];

// ============ DOM ============
const $ = (id) => document.getElementById(id);
const menuEl = $("menu");
const gameEl = $("game");
const canvas = $("canvas");
const menuGrid = $("menuGrid");
const loadingEl = $("loading");
const hintEl = $("hint");
const emojiBurst = $("emojiBurst");
const actionBtn = $("actionBtn");
const homeBtn = $("homeBtn");
const roarBtn = $("roarBtn");

// ============ 引擎 ============
const engine = new Engine(canvas);

// ============ 当前游戏 ============
let currentGame = null;
let switching = false; // 防抖：游戏切换中

// ============ 防抖工具：防止孩子双击/连点 ============
function debounce(fn, ms = 800) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last < ms) return;
    last = now;
    return fn(...args);
  };
}

// ============ UI 工具（暴露给各 game 用） ============
const ui = {
  // 文字提示 + 语音旁白（双重通道，不识字的孩子也能听懂）
  setHint(text, speakKey) {
    hintEl.textContent = text;
    hintEl.classList.remove("pop");
    void hintEl.offsetWidth; // 重启动画
    hintEl.classList.add("pop");
    if (speakKey) voice.sayKey(speakKey);
  },
  // 仅语音（不显示文字）
  speak(key) {
    voice.sayKey(key);
  },
  burstEmoji(emoji = "🎉") {
    emojiBurst.textContent = emoji;
    emojiBurst.classList.remove("show");
    void emojiBurst.offsetWidth;
    emojiBurst.classList.add("show");
  },
  showActionBtn(text, onClick) {
    actionBtn.textContent = text;
    actionBtn.classList.remove("hidden");
    actionBtn.onclick = debounce(() => {
      audio.click();
      onClick();
    });
  },
  hideActionBtn() {
    actionBtn.classList.add("hidden");
    actionBtn.onclick = null;
  },
  // 恐龙叫声按钮（找到恐龙时显示在它旁边）
  showRoarBtn(onClick) {
    if (!roarBtn) return;
    roarBtn.classList.remove("hidden");
    // 加 0.5 秒冷却防连点叠加
    let lastRoar = 0;
    roarBtn.onclick = () => {
      const now = Date.now();
      if (now - lastRoar < 500) return;
      lastRoar = now;
      audio.click();
      onClick();
    };
  },
  hideRoarBtn() {
    if (!roarBtn) return;
    roarBtn.classList.add("hidden");
    roarBtn.onclick = null;
  },
};

// ============ 启动某个游戏（防抖：切换中忽略重复点击）=============
const startGame = debounce(async (gameDef) => {
  if (switching) return;
  switching = true;
  // 必须在用户交互后初始化音频
  audio.init();
  audio.resume();

  // 销毁旧游戏
  if (currentGame) {
    currentGame.dispose && currentGame.dispose();
  }
  guide.detach();
  engine.clearScene();
  engine.clearUpdatables();
  ui.hideActionBtn();
  ui.hideRoarBtn();
  ui.setHint("");

  // 切换 BGM 到该游戏专属
  audio.switchBGM(gameDef.bgm);
  audio.setMood("normal");
  audio.setTempo(1);

  // 切换屏幕
  menuEl.classList.add("hidden");
  gameEl.classList.remove("hidden");

  // 启动新游戏
  const def = GAMES.find((g) => g.id === gameDef.id);
  currentGame = new def.cls({ engine, ui, audio });
  // 把 guide/voice 传给游戏
  currentGame.guide = guide;
  currentGame.voice = voice;
  await currentGame.start();
  engine.start();
  switching = false;
}, 800);

// ============ 返回主菜单（真正的退出，goHome 确认后调用）=============
function reallyGoHome() {
  audio.click();
  if (currentGame) {
    currentGame.dispose && currentGame.dispose();
    currentGame = null;
  }
  guide.detach();
  engine.stop();
  engine.clearScene();
  engine.clearUpdatables();
  ui.hideActionBtn();
  ui.hideRoarBtn();
  ui.setHint("");
  voice.stop();
  // 恢复主菜单 BGM
  audio.switchBGM("menu");
  audio.setMood("normal");
  audio.setTempo(1);
  gameEl.classList.add("hidden");
  menuEl.classList.remove("hidden");
}

// ============ 主菜单按钮 ============
function buildMenu() {
  for (const g of GAMES) {
    const btn = document.createElement("button");
    btn.className = "menu-btn";
    btn.style.setProperty("--btn-light", g.color[0]);
    btn.style.setProperty("--btn-dark", g.color[1]);
    btn.innerHTML = `<span class="icon bounce">${g.icon}</span><span>${g.title}</span>`;
    // 改为点击才叫声（hover 太吵），并触发游戏
    btn.addEventListener("click", debounce(() => {
      audio.init();
      audio.resume();
      // 点击时先来一声恐龙叫（增加趣味，帮助孩子区分按钮）
      if (g.roar) {
        audio.dinoRoar(g.roar);
        voice.sayRoar(g.roar);
      }
      startGame(g);
    }, 800));
    menuGrid.appendChild(btn);
  }
}

// ============ 装饰气泡 ============
function makeBubbles(container, count = 12) {
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    const size = 8 + Math.random() * 40;
    s.style.width = size + "px";
    s.style.height = size + "px";
    s.style.left = Math.random() * 100 + "%";
    s.style.animationDuration = 6 + Math.random() * 8 + "s";
    s.style.animationDelay = Math.random() * 8 + "s";
    container.appendChild(s);
  }
}

// ============ 音量控制（简化为开关，去掉滑块）=============
const musicOnBtn = $("musicOnBtn");
const sfxOnBtn = $("sfxOnBtn");

function updateVolumeUI() {
  if (musicOnBtn) {
    musicOnBtn.classList.toggle("off", !audio.musicOn);
    musicOnBtn.textContent = audio.musicOn ? "🎵" : "🎵";
    musicOnBtn.style.opacity = audio.musicOn ? "1" : "0.4";
  }
  if (sfxOnBtn) {
    sfxOnBtn.classList.toggle("off", !audio.sfxOn);
    sfxOnBtn.textContent = audio.sfxOn ? "🔊" : "🔊";
    sfxOnBtn.style.opacity = audio.sfxOn ? "1" : "0.4";
  }
}

if (musicOnBtn) {
  musicOnBtn.addEventListener("click", debounce(() => {
    audio.init();
    audio.setMusicOn(!audio.musicOn);
    updateVolumeUI();
  }, 400));
}
if (sfxOnBtn) {
  sfxOnBtn.addEventListener("click", debounce(() => {
    audio.init();
    audio.setSfxOn(!audio.sfxOn);
    if (audio.sfxOn) audio.click();
    updateVolumeUI();
  }, 400));
}

// ============ 返回按钮：二次确认（防幼儿误触退出）=============
let homeConfirmTimer = null;
function onHomeClick() {
  audio.init();
  if (homeBtn.dataset.confirm === "1") {
    // 第二次点：真退出
    clearTimeout(homeConfirmTimer);
    homeBtn.dataset.confirm = "0";
    homeBtn.textContent = "🏠";
    homeBtn.classList.remove("confirm");
    reallyGoHome();
  } else {
    // 第一次点：变确认状态，3 秒内不再点则恢复
    homeBtn.dataset.confirm = "1";
    homeBtn.textContent = "❓";
    homeBtn.classList.add("confirm");
    voice.sayKey("goHome");
    homeConfirmTimer = setTimeout(() => {
      homeBtn.dataset.confirm = "0";
      homeBtn.textContent = "🏠";
      homeBtn.classList.remove("confirm");
    }, 3000);
  }
}
homeBtn.addEventListener("click", debounce(onHomeClick, 400));

// 首次任意点击解锁音频 + 欢迎语音
function unlockAudioOnce() {
  audio.init();
  audio.resume();
  audio.switchBGM("menu");
  audio.startMusic();
  // 欢迎语（让孩子知道游戏开始了）
  setTimeout(() => voice.sayKey("loading"), 600);
  window.removeEventListener("pointerdown", unlockAudioOnce);
}
window.addEventListener("pointerdown", unlockAudioOnce, { once: true });

// ============ 初始化 ============
buildMenu();
makeBubbles($("menuBubbles"), 14);
updateVolumeUI();

// 后台预加载模型（静默，不阻塞）
preloadModels().catch(() => {});

// 隐藏加载页
setTimeout(() => {
  loadingEl.classList.add("done");
  setTimeout(() => loadingEl.remove(), 500);
}, 400);
