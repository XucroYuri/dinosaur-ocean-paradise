import { Stage } from "./engine.js";
import { asset } from "./assets.js";
import { Effects } from "./effects.js";
import { audio } from "./audio.js";
import { progress, games, parade, audioKey, albumKey } from "./progress.js";
import { Adventure, icon, sticker } from "./play.js";

const get = id => document.getElementById(id);
const park = get("park");
const panel = get("panel");
const back = get("back");
const book = get("book");
const portals = get("portals");
const album = get("album");
let scene;
const effects = new Effects(get("floor"),get("bubbles"));
let screen = "title";
let adventure = null;
let busy = false;
let confirmation = 0;
let elapsed = 0;
let previous = 0;
let lastDrop = 0;

function resize() {
  const width = Math.max(1,park.clientWidth);
  const height = Math.max(1,park.clientHeight);
  scene?.resize(width,height);
  effects.resize(width,height);
  adventure?.resize(width,height);
  get("guide").hidden = true;
}

function earned() {
  return progress.earned.size;
}

function updateAlbum() {
  const count = earned();
  get("count").textContent = `${count} / ${games.length}`;
  book.classList.toggle("full",count === games.length);
  book.setAttribute("aria-label",`贴纸册，已有${count}张`);
  get("parade").hidden = album.hidden || count !== games.length;
  if (!album.hidden) get("panelTitle").textContent = `贴纸册 ${count} / ${games.length}`;
  games.forEach((game,index) => {
    const available = progress.hasUnlocked(game.id);
    portals.children[index].querySelector(".medal").toggleAttribute("hidden", !available);
    const stamp = album.children[index];
    stamp.classList.toggle("missing",!available);
    stamp.setAttribute("aria-label",`${available?"已获得":"未获得"}，玩${game.name}`);
  });
}

function unlock(id) {
  const fresh = progress.unlock(id);
  updateAlbum();
  return fresh ? earned() : 0;
}

games.forEach((game,index) => {
  const button = document.createElement("button");
  button.className = "portal";
  button.dataset.game = index;
  button.style.setProperty("--position",`${(index%3)*50}% ${index>2?100:0}%`);
  button.style.setProperty("--order",index);
  button.innerHTML = `<span class="portal-picture"></span><span class="portal-name">${game.name}</span><svg class="medal" aria-hidden="true"><use href="#star"/></svg>`;
  button.addEventListener("click",() => navigate("game",index));
  portals.append(button);
  const stamp = document.createElement("button");
  stamp.className = "stamp";
  stamp.innerHTML = sticker(index+3) + game.name;
  stamp.addEventListener("click",() => navigate("game",index));
  album.append(stamp);
});

function resetBack() {
  confirmation = 0;
  back.classList.remove("confirm");
  back.hidden = screen === "title";
  back.setAttribute("aria-label",screen === "game" ? "回到选关" : "回到封面");
  back.innerHTML = icon(screen === "game" ? "home" : "return");
}

async function navigate(next, index) {
  if (busy) return;
  busy = true;
  if (!scene) {
    scene = new Stage(get("world"));
    scene.resize(effects.width,effects.height);
  }
  const destination = games[index] ?? parade;
  const sea = next === "game" ? destination.sea : next === "map" ? "palace" : null;
  if (panel.open) panel.close();
  audio.quiet();
  audio.bubbles(4);
  if (sea) {
    park.setAttribute("aria-busy","true");
    const background = new Image();
    background.src = asset(`${sea}.webp`);
    const prepared = [background.decode().catch(() => {})];
    if (next === "game") prepared.push(scene.ready);
    let timer;
    await Promise.race([Promise.all(prepared), new Promise(done => { timer = setTimeout(done, 2200); })]);
    clearTimeout(timer);
    if (next === "game" && !scene.renderer && !scene.flat) await scene.fallback();
    park.removeAttribute("aria-busy");
  }
  const duration = audio.prefs.calm ? 80 : 480;
  get("wash").animate([{ opacity:0 }, { opacity:1, offset:.39 }, { opacity:1, offset:.46 }, { opacity:0 }],
    { duration, easing:"ease-in-out" });
  setTimeout(() => {
    effects.particles.length = 0;
    get("guide").hidden = true;
    get("ocean").style.backgroundImage = sea ? `url("${asset(sea+".webp")}")` : "";
    get(screen).hidden = true;
    screen = next;
    park.dataset.screen = screen;
    get(screen).hidden = false;
    book.hidden = screen === "game";
    resetBack();
    elapsed = 0;
    audio.track(next === "game" ? destination.track ?? destination.sea : "palace");
    adventure = next === "game" ? new Adventure(index,scene,effects,unlock) : null;
    if (next === "map") audio.say("choose");
    if (!audio.prefs.calm) {
      for (const side of [.16,.48,.79]) effects.burst(scene.width*side,scene.height*.93,11);
    }
  },duration*.4);
  setTimeout(() => { busy = false; },duration+70);
}

function goBack() {
  if (busy || screen === "title") return;
  if (screen === "map") return navigate("title");
  const now = performance.now();
  if (!confirmation || now - confirmation >= 6000) {
    back.textContent = "?";
    back.setAttribute("aria-label","确认回到选关");
    back.classList.add("confirm");
    confirmation = now;
    audio.say("back");
  } else if (now-confirmation > 430) {
    navigate("map");
  }
}

function syncSettings() {
  const prefs = audio.prefs;
  park.classList.toggle("calm",prefs.calm);
  const muted = prefs.muted || !prefs.volume;
  get("sound").innerHTML = icon(muted ? "muted" : "volume");
  get("sound").setAttribute("aria-label",muted ? "打开声音" : "静音");
  for (const button of get("options").querySelectorAll("[data-key]")) {
    button.setAttribute("role","switch");
    button.setAttribute("aria-checked",prefs[button.dataset.key]);
  }
  get("volumeSlider").value = prefs.muted ? 0 : prefs.volume * 100;
  get("fullscreen").hidden = !document.fullscreenEnabled;
  get("fullscreen").querySelector("span").textContent = document.fullscreenElement ? "退出全屏" : "全屏游戏";
}

function openPanel(showAlbum) {
  if (busy) return;
  resetBack();
  audio.quiet();
  get("options").hidden = showAlbum;
  album.hidden = !showAlbum;
  updateAlbum();
  if (showAlbum) {
    audio.say(earned() === games.length ? "parade" : "album");
  } else {
    get("panelTitle").textContent = "游戏设置";
    syncSettings();
    audio.bubbles();
  }
  panel.showModal();
}

get("closePanel").onclick = () => panel.close();
panel.addEventListener("click",event => {
  if (event.target !== panel) return;
  const bounds = panel.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) panel.close();
});
panel.addEventListener("close",() => {
  if (!busy) audio.quiet();
  previous = performance.now();
});
get("start").onclick = () => navigate("map");
get("settings").onclick = () => openPanel(false);
book.onclick = () => openPanel(true);
get("reward").onclick = get("parade").onclick = () => {
  if (earned() === games.length) navigate("game",games.length);
};
back.onclick = goBack;
get("sound").onclick = () => {
  if (!audio.prefs.volume) {
    audio.set("volume",.65,{ muted:false });
  } else audio.set("muted",!audio.prefs.muted);
  syncSettings();
  audio.bubbles();
};
get("fullscreen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { get("fullscreen").hidden = true; }
};
document.addEventListener("fullscreenchange",syncSettings);
for (const button of get("options").querySelectorAll("[data-key]")) {
  button.onclick = () => {
    const key = button.dataset.key;
    audio.set(key,!audio.prefs[key]);
    if (key === "voiceOn") audio.say("hello");
    else audio.bubbles();
    syncSettings();
  };
}
get("volumeSlider").oninput = event => {
  audio.set("volume",Number(event.target.value)/100,{ muted:false });
  syncSettings();
};

get("hint").onclick = () => audio.say(adventure?.voice);
get("action").onclick = () => adventure?.input(undefined,true);
get("targets").onclick = event => {
  const button = event.target.closest("button");
  if (button) adventure?.input(Number(button.dataset.index));
  else adventure?.lead(event.clientX,event.clientY);
};
get("title").addEventListener("click",event => {
  if (event.target.closest("button")) return;
  const across = event.clientX/effects.width;
  const down = event.clientY/effects.height;
  const tall = effects.height >= effects.width;
  if (tall && down < .37 || !tall && across>.37 && across<.67) {
    if (event.target.closest("h1") || down < .59) audio.say("hello");
    return;
  }
  const type = across < .5 ? 0 : down < (tall ? .51 : .28) ? 2 : 1;
  audio.call(type);
  effects.burst(event.clientX,event.clientY,12,true);
});

document.addEventListener("click",event => {
  if (busy) {
    event.stopImmediatePropagation();
    return;
  }
  audio.start();
  if (event.target.closest("button") !== back && confirmation) resetBack();
  if (panel.open || event.target.closest("button,label,input") || !event.detail) return;
  if (performance.now()-lastDrop < 132) return;
  lastDrop = performance.now();
  effects.burst(event.clientX,event.clientY);
  if (screen === "game" && adventure && ["dance","spinning"].includes(adventure.phase)) adventure.input();
  else audio.bubbles(2);
},true);
document.addEventListener("keydown",event => {
  if (event.repeat || panel.open || busy) return;
  if (event.key === "Escape") goBack();
  if (event.key === " " && !event.target.closest("button")) {
    event.preventDefault();
    if (screen === "title") get("start").click();
    else if (screen === "game" && !get("action").hidden) get("action").click();
  }
});
document.addEventListener("visibilitychange",() => {
  previous = performance.now();
  if (document.hidden) {
    resetBack();
    audio.ctx?.suspend().catch(() => {});
  } else audio.ctx?.resume().catch(() => {});
});
window.addEventListener("storage",event => {
  if (event.key === audioKey) {
    audio.sync();
    syncSettings();
  } else if (event.key?.startsWith(albumKey) && event.newValue !== null) {
    progress.sync();
    updateAlbum();
  }
});

function frame(now) {
  requestAnimationFrame(frame);
  const delta = Math.max(0, Math.min(.22,(now-previous)/1000));
  previous = now;
  if (document.hidden) return;
  audio.update();
  if (panel.open || park.hasAttribute("aria-busy")) return;
  if (confirmation) {
    if (now - confirmation < 6000) return;
    resetBack();
  }
  elapsed += delta;
  effects.frame(elapsed,delta,screen,audio.prefs.calm);
  adventure?.update(delta);
}

syncSettings();
updateAlbum();
resize();
window.addEventListener("resize",resize);
requestAnimationFrame(frame);
