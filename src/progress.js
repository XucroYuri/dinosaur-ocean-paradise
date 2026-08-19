// 幼儿激励系统：贴纸收集 + 游戏进度记录
// 每次第一次完成一个小游戏，就会获得一张“贴纸”，在主菜单的贴纸栏展示。
// 数据保存在 localStorage，刷新页面也不会丢失。

const STORAGE_KEY = "dinoParadiseProgress";

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 隐私模式或存储不可用时静默失败，不影响游戏
  }
}

class Progress {
  constructor() {
    this.data = load();
    this.onUnlock = null; // 回调：function(gameId) => void
  }

  // 当前是否已经获得某游戏的贴纸
  hasUnlocked(gameId) {
    return this.data[gameId] === true;
  }

  // 解锁贴纸；如果是第一次解锁返回 true
  unlock(gameId) {
    if (this.hasUnlocked(gameId)) return false;
    this.data[gameId] = true;
    save(this.data);
    if (this.onUnlock) this.onUnlock(gameId);
    return true;
  }

  // 已解锁数量
  unlockedCount() {
    return Object.keys(this.data).filter((k) => this.data[k]).length;
  }

  // 总游戏数（由外部传入）
  totalCount() {
    return 5;
  }

  reset() {
    this.data = {};
    save(this.data);
  }
}

export const progress = new Progress();
