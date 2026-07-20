// WebAudio 程序化合成音效 + 音乐引擎，零音频文件
// 升级版：每游戏独立BGM + 状态驱动音乐 + 恐龙叫声 + 音量调节

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.bgmGain = null;      // BGM 旋律轨
    this.bgmBassGain = null;  // BGM 低音轨
    this.musicOn = true;
    this.sfxOn = true;
    this.volume = 0.6;        // 总音量 0-1
    this.musicTimer = null;
    this.bgmConfig = null;    // 当前 BGM 配置
    this.mood = "normal";     // normal | ducked | excited
    this.started = false;
    this.tempo = 1.0;         // 速度倍数（转圈圈加速用）
    // 从 localStorage 恢复设置
    try {
      const saved = JSON.parse(localStorage.getItem("dinoAudio") || "{}");
      if (saved.volume !== undefined) this.volume = saved.volume;
      if (saved.musicOn !== undefined) this.musicOn = saved.musicOn;
      if (saved.sfxOn !== undefined) this.sfxOn = saved.sfxOn;
    } catch {}
  }

  _saveSettings() {
    try {
      localStorage.setItem("dinoAudio", JSON.stringify({
        volume: this.volume,
        musicOn: this.musicOn,
        sfxOn: this.sfxOn,
      }));
    } catch {}
  }

  // 必须在用户首次交互后调用（浏览器策略）
  init() {
    if (this.started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicOn ? 0.4 : 0;
      this.musicGain.connect(this.master);

      // BGM 分两个轨道：旋律 + 低音
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.5;
      this.bgmGain.connect(this.musicGain);

      this.bgmBassGain = this.ctx.createGain();
      this.bgmBassGain.gain.value = 0.4;
      this.bgmBassGain.connect(this.musicGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxOn ? 0.9 : 0;
      this.sfxGain.connect(this.master);

      this.started = true;
    } catch (e) {
      console.warn("WebAudio 初始化失败", e);
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  // ============ 音量控制 ============

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume;
    this._saveSettings();
  }

  setMusicOn(on) {
    this.musicOn = on;
    if (this.musicGain) this.musicGain.gain.value = on ? 0.4 : 0;
    if (on) { if (this.bgmConfig) this._scheduleBgm(); }
    else this.stopMusic();
    this._saveSettings();
  }

  setSfxOn(on) {
    this.sfxOn = on;
    if (this.sfxGain) this.sfxGain.gain.value = on ? 0.9 : 0;
    this._saveSettings();
  }

  // ============ 基础合成器 ============

  tone(freq, dur, { type = "sine", gain = 0.5, attack = 0.01, release = 0.1, dest } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur + release);
    osc.connect(g);
    g.connect(dest || this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + release + 0.05);
  }

  noise(dur, { filterType = "bandpass", freq = 1000, q = 1, gain = 0.3 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(this.sfxGain);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  sweep(fromHz, toHz, dur, { type = "sine", gain = 0.4 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  // ============ 游戏音效（语义化） ============

  cheer() {
    const C = 523.25, E = 659.25, G = 783.99, C2 = 1046.5;
    [C, E, G, C2].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.18, { type: "triangle", gain: 0.5 }), i * 90);
    });
    setTimeout(() => this.sweep(700, 1400, 0.4, { type: "sine", gain: 0.3 }), 360);
  }

  wrong() {
    [330, 300, 270].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.1, { type: "square", gain: 0.25 }), i * 80);
    });
    setTimeout(() => this.noise(0.25, { filterType: "bandpass", freq: 800, q: 4, gain: 0.15 }), 100);
  }

  click() { this.tone(880, 0.05, { type: "sine", gain: 0.2 }); }
  bubble() { this.sweep(rand(300, 600), rand(800, 1500), 0.15, { type: "sine", gain: 0.25 }); }
  spin(intensity = 1) {
    this.noise(0.6, { filterType: "bandpass", freq: 400 + intensity * 300, q: 2, gain: 0.2 + intensity * 0.15 });
  }
  dizzy() {
    this.sweep(800, 200, 0.5, { type: "triangle", gain: 0.3 });
    setTimeout(() => this.sweep(200, 100, 0.3, { type: "sawtooth", gain: 0.2 }), 400);
  }
  giggle() {
    [600, 700, 600].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.08, { type: "triangle", gain: 0.3 }), i * 90);
    });
  }
  boing() { this.sweep(200, 600, 0.2, { type: "sine", gain: 0.4 }); }

  // ============ 恐龙叫声（按类型不同） ============

  dinoRoar(type) {
    if (!this.ctx) return;
    switch (type) {
      case "triceratops":
        // 低沉"哞~"：低频 sawtooth + 缓慢颤音
        this._roarLow(110, 0.8, "sawtooth", 5);
        break;
      case "pteranodon":
        // 尖锐"嘎~"：高频 square + 快颤音
        this._roarHigh(660, 0.4, "square", 12);
        break;
      case "plesiosaurus":
      case "mosasaurus":
      case "baolong":
        // 悠长"呜~"：中频 sine + 滑音
        this._roarSlide(220, 180, 1.0);
        break;
      default:
        this._roarLow(180, 0.5, "sawtooth", 4);
    }
  }

  _roarLow(baseFreq, dur, type, vibratoHz) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const vibrato = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = baseFreq;
    vibrato.frequency.value = vibratoHz;
    vibratoGain.gain.value = 8;
    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.35, t0 + 0.1);
    g.gain.linearRampToValueAtTime(0.35, t0 + dur - 0.2);
    g.gain.linearRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t0); vibrato.start(t0);
    osc.stop(t0 + dur); vibrato.stop(t0 + dur);
    // 加点低频共鸣
    this.tone(baseFreq / 2, dur * 0.7, { type: "triangle", gain: 0.15 });
  }

  _roarHigh(baseFreq, dur, type, vibratoHz) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const vibrato = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = baseFreq;
    vibrato.frequency.value = vibratoHz;
    vibratoGain.gain.value = 30;
    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.25, t0 + 0.05);
    g.gain.linearRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t0); vibrato.start(t0);
    osc.stop(t0 + dur); vibrato.stop(t0 + dur);
  }

  _roarSlide(fromHz, toHz, dur) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(fromHz, t0);
    osc.frequency.linearRampToValueAtTime(toHz, t0 + dur * 0.5);
    osc.frequency.linearRampToValueAtTime(fromHz, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.3, t0 + 0.15);
    g.gain.linearRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
    // 加泛音
    this.tone(fromHz * 2, dur * 0.6, { type: "triangle", gain: 0.1 });
  }

  // ============ 每游戏独立 BGM 系统 ============

  // BGM 配置：每个游戏一段独特的程序化旋律
  static BGM_CONFIGS = {
    menu: {
      name: "主菜单",
      scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // C 大调五声
      type: "sine",
      noteDur: 0.4,
      gapRange: [350, 700],
      bassFreq: 130.81,
      bassChance: 0.3,
    },
    deep1: {  // 管水母深海：沉静空灵
      name: "管水母深海",
      scale: [196.0, 233.08, 293.66, 349.23, 392.0], // G 小调，低沉
      type: "sine",
      noteDur: 1.2,
      gapRange: [800, 1600],
      bassFreq: 98.0,
      bassChance: 0.5,
      highSparkle: true, // 偶尔高音点缀
    },
    deep2: {  // 电鳗深海：神秘带电
      name: "电鳗深海",
      scale: [220.0, 261.63, 311.13, 415.30], // A 小调减四度
      type: "square",
      noteDur: 0.25,
      gapRange: [200, 500],
      bassFreq: 110.0,
      bassChance: 0.4,
      stutter: true, // 断续脉冲
    },
    shallow: {  // 小鱼海底：明快活泼
      name: "小鱼海底",
      scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
      type: "triangle",
      noteDur: 0.3,
      gapRange: [200, 450],
      bassFreq: 130.81,
      bassChance: 0.35,
    },
    spin: {  // 转圈圈：欢快圆舞曲 3/4
      name: "转圈圈",
      scale: [392.0, 440.0, 493.88, 523.25, 587.33],
      type: "triangle",
      noteDur: 0.22,
      gapRange: [150, 200],
      bassFreq: 196.0,
      bassChance: 0.33, // 每 3 拍一次低音（圆舞曲感）
    },
  };

  // 切换 BGM（游戏切换时调用）
  switchBGM(key) {
    const config = AudioEngine.BGM_CONFIGS[key];
    if (!config) return;
    this.bgmConfig = config;
    this.stopMusic();
    if (this.musicOn) this._scheduleBgm();
  }

  _scheduleBgm() {
    if (!this.ctx || !this.musicOn || !this.bgmConfig) return;
    const cfg = this.bgmConfig;
    const playNote = () => {
      if (!this.musicOn || !this.ctx || !this.bgmConfig) return;
      const f = cfg.scale[Math.floor(Math.random() * cfg.scale.length)];
      // mood 影响音量
      let gain = 0.18;
      if (this.mood === "ducked") gain = 0.07;
      else if (this.mood === "excited") gain = 0.24;

      this.tone(f, cfg.noteDur, {
        type: cfg.type,
        gain,
        attack: 0.04,
        release: cfg.noteDur * 0.8,
        dest: this.bgmGain,
      });

      // 低音
      if (Math.random() < cfg.bassChance) {
        this.tone(cfg.bassFreq, cfg.noteDur * 1.5, {
          type: "triangle",
          gain: 0.12,
          attack: 0.1,
          release: 0.5,
          dest: this.bgmBassGain,
        });
      }

      // 高音点缀（管水母深海的空灵感）
      if (cfg.highSparkle && Math.random() < 0.2) {
        this.tone(f * 4, 0.3, {
          type: "sine", gain: 0.05, dest: this.bgmGain,
        });
      }

      const [gMin, gMax] = cfg.gapRange;
      const gap = (gMin + Math.random() * (gMax - gMin)) / this.tempo;
      this.musicTimer = setTimeout(playNote, gap);
    };
    playNote();
  }

  // ============ 音乐状态控制（mood） ============

  setMood(mood) {
    if (this.mood === mood) return;
    this.mood = mood;
    // ducked: 找的时候轻柔；excited: 找到的瞬间欢乐；normal: 默认
  }

  // 找到恐龙时的音乐效果：短暂静音→欢呼→恢复并升调
  cheerBurst() {
    if (!this.ctx) return;
    // 短暂降低 BGM
    const origMood = this.mood;
    this.setMood("ducked");
    // 0.3 秒后欢呼
    setTimeout(() => {
      this.cheer();
      this.setMood("excited");
    }, 300);
    // 2 秒后恢复
    setTimeout(() => {
      this.setMood(origMood === "excited" ? "normal" : origMood);
    }, 2000);
  }

  // 设置速度（转圈圈用）
  setTempo(t) {
    this.tempo = Math.max(0.5, Math.min(3, t));
  }

  // ============ 启动/停止 ============

  startMusic() {
    if (!this.ctx || !this.musicOn) return;
    if (!this.bgmConfig) this.bgmConfig = AudioEngine.BGM_CONFIGS.menu;
    if (!this.musicTimer) this._scheduleBgm();
  }

  stopMusic() {
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  toggleMusic() {
    this.setMusicOn(!this.musicOn);
    return this.musicOn;
  }
}

function rand(a, b) { return Math.random() * (b - a) + a; }

export const audio = new AudioEngine();
