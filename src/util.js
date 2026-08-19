// 工具函数集合

export const rand = (min, max) => Math.random() * (max - min) + min;
export const randInt = (min, max) => Math.floor(rand(min, max + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const vibrate = (pattern) => {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // 不支持或权限受限时静默
  }
};
export const TAU = Math.PI * 2;

// 缓动函数
export const ease = {
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  outBounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  outQuad: (t) => 1 - (1 - t) * (1 - t),
};

// 一个简单的补间动画器：每帧推进，到达后调用 onDone
export class Tween {
  constructor({ duration, easing = ease.inOutQuad, onUpdate, onDone }) {
    this.duration = Math.max(0.0001, duration);
    this.easing = easing;
    this.onUpdate = onUpdate;
    this.onDone = onDone;
    this.elapsed = 0;
    this.done = false;
  }
  tick(dt) {
    if (this.done) return;
    this.elapsed += dt;
    const t = clamp(this.elapsed / this.duration, 0, 1);
    this.onUpdate(this.easing(t), t);
    if (t >= 1) {
      this.done = true;
      this.onDone && this.onDone();
    }
  }
}

// Tween 管理器
export class Tweens {
  constructor() { this.list = []; }
  add(opts) {
    const t = new Tween(opts);
    this.list.push(t);
    return t;
  }
  tick(dt) {
    for (const t of this.list) t.tick(dt);
    this.list = this.list.filter((t) => !t.done);
  }
  clear() { this.list = []; }
}

// 等待 ms 毫秒（基于外部 tick）
export const wait = (tweens, ms, onDone) =>
  tweens.add({ duration: ms / 1000, easing: (t) => t, onUpdate: () => {}, onDone });
