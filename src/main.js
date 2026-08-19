// 主入口：主菜单 + 游戏切换

import { Engine } from "./engine.js";
import { audio } from "./audio.js";
import { voice } from "./voice.js";
import { guide } from "./guide.js";
import { preloadModels } from "./actors/factory.js";
import { progress } from "./progress.js";

import { sceneTransition, isTransitioning } from "./fx/transition.js";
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
const stickerBar = $("stickerBar");
const stickerToast = $("stickerToast");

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
  // 新贴纸获得提示（第一次完成小游戏时出现）
  showStickerToast(gameId) {
    const def = GAMES.find((g) => g.id === gameId);
    if (!stickerToast || !def) return;
    const isAll = progress.unlockedCount() >= GAMES.length;
    stickerToast.innerHTML = isAll
      ? `<span class="sticker-toast-icon">🏆</span><span class="sticker-toast-text">全部贴纸收集完成！<br>你太棒了！</span>`
      : `<span class="sticker-toast-icon">${def.icon}</span><span class="sticker-toast-text">获得新贴纸！<br>${def.title}</span>`;
    stickerToast.classList.remove("hidden", "show");
    void stickerToast.offsetWidth;
    stickerToast.classList.add("show");
    audio.cheer();
    voice.sayKey("newSticker", { dedupe: false });
    clearTimeout(ui._stickerToastTimer);
    ui._stickerToastTimer = setTimeout(() => {
      stickerToast.classList.add("hidden");
      stickerToast.classList.remove("show");
    }, 2800);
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

const startGame = debounce(async (gameDef) => {
  if (switching || isTransitioning()) return;
  switching = true;

  sceneTransition({
    onComplete: async () => {
      try {
        audio.init();
        audio.resume();

        if (currentGame) {
          currentGame.dispose && currentGame.dispose();
        }
        guide.detach();
        engine.clearScene();
        engine.clearUpdatables();
        ui.hideActionBtn();
        ui.hideRoarBtn();
        ui.setHint("");

        audio.switchBGM(gameDef.bgm);
        audio.setMood("normal");
        audio.setTempo(1);

        menuEl.classList.add("hidden");
        gameEl.classList.remove("hidden");

        const def = GAMES.find((g) => g.id === gameDef.id);
        currentGame = new def.cls({ engine, ui, audio });
        currentGame.guide = guide;
        currentGame.voice = voice;
        currentGame.progress = progress;
        currentGame.gameId = def.id;
        await currentGame.start();
        engine.start();
      } catch (err) {
        console.error("启动游戏失败", err);
        ui.setHint("哎呀，恐龙们迷路啦，再试一次吧！");
        // 等当前过渡动画结束再安全回主菜单，避免 transition 互斥
        setTimeout(() => {
          if (!isTransitioning()) reallyGoHome();
        }, 800);
      } finally {
        switching = false;
      }
    },
  });
}, 800);

function reallyGoHome() {
  audio.click();
  sceneTransition({
    onComplete: () => {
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
      audio.switchBGM("menu");
      audio.setMood("normal");
      audio.setTempo(1);
      gameEl.classList.add("hidden");
      menuEl.classList.remove("hidden");
      updateStickerBar();
    },
  });
}

// ============ 贴纸收集栏 ============
function buildStickerBar() {
  if (!stickerBar) return;
  stickerBar.innerHTML = "";
  for (const g of GAMES) {
    const slot = document.createElement("div");
    slot.className = "sticker-slot";
    slot.dataset.gameId = g.id;
    slot.innerHTML = `<span class="sticker-slot-icon">${g.icon}</span><span class="sticker-slot-name">${g.title}</span>`;
    stickerBar.appendChild(slot);
  }
  const count = document.createElement("div");
  count.className = "sticker-count";
  stickerBar.appendChild(count);
  updateStickerBar();
}

function updateStickerBar() {
  if (!stickerBar) return;
  const slots = stickerBar.querySelectorAll(".sticker-slot");
  for (const slot of slots) {
    const id = slot.dataset.gameId;
    slot.classList.toggle("unlocked", progress.hasUnlocked(id));
    const icon = slot.querySelector(".sticker-slot-icon");
    if (icon) icon.textContent = progress.hasUnlocked(id) ? "🌟" : (GAMES.find((g) => g.id === id)?.icon || "?");
  }
  const count = progress.unlockedCount();
  const total = GAMES.length;
  const label = stickerBar.querySelector(".sticker-count");
  if (label) label.textContent = `${count} / ${total}`;
}

// 在主菜单显示收集进度
buildStickerBar();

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
const voiceOnBtn = $("voiceOnBtn");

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
  if (voiceOnBtn) {
    voiceOnBtn.classList.toggle("off", !voice.enabled);
    voiceOnBtn.textContent = voice.enabled ? "🗣️" : "🗣️";
    voiceOnBtn.style.opacity = voice.enabled ? "1" : "0.4";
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
if (voiceOnBtn) {
  voiceOnBtn.addEventListener("click", debounce(() => {
    voice.setEnabled(!voice.enabled);
    if (voice.enabled) voice.sayKey("loading");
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

// 页面切到后台时暂停 BGM，回到前台自动恢复（省电且不吵）
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    audio.stopMusic();
  } else if (audio.musicOn && audio.bgmConfig) {
    audio.startMusic();
  }
});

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
