// 语音旁白引擎：用浏览器原生 Web Speech API 说出提示
// 中英自动检测，适合幼儿的短句/慢速/高音调
// 零资源（不下载任何语音文件）

class VoiceEngine {
  constructor() {
    this.enabled = true;
    this.lang = "zh-CN"; // 默认中文
    this.lastSpoken = {}; // 防止短时间内重复：{text: timestamp}
    this.queue = [];
    this.speaking = false;
    this.available = typeof window !== "undefined" && "speechSynthesis" in window;

    // 中英双语提示对照表
    this.PHRASES = {
      "zh-CN": {
        // 捉迷藏
        hideIntro: "恐龙藏起来啦！找一找！",
        hideAgain: "再找一次！",
        found: "找到了！太棒了！",
        wrong: "这里没有～",
        hint2: "在这里吗？",
        hint4: "再想想～",
        hint6: "在这里呀！",
        // 转圈圈
        spinStart: "转起来啦！",
        spinStop: "停下来啦！",
        spinFun: "好好玩！",
        dizzy: "好晕呀！",
        fellDown: "哎呀摔倒啦！",
        getUp: "爬起来啦！",
        // 通用
        goHome: "要回家吗？",
        loading: "等一下哦，恐龙们马上来。",
        clickHere: "点这里！",
        newSticker: "新贴纸！好棒！",
        menuRoar: { triceratops: "哞～", pteranodon: "嘎～", plesiosaurus: "呜～" },
      },
      "en": {
        hideIntro: "A dinosaur is hiding! Find it!",
        hideAgain: "Find it again!",
        found: "You found it! Yay!",
        wrong: "Not here!",
        hint2: "Is it here?",
        hint4: "Keep looking!",
        hint6: "Right here!",
        spinStart: "Spin, spin!",
        spinStop: "Stop!",
        spinFun: "So fun!",
        dizzy: "So dizzy!",
        fellDown: "Oops, fell down!",
        getUp: "Up again!",
        goHome: "Go home?",
        loading: "Wait a moment!",
        clickHere: "Here!",
        newSticker: "New sticker! Yay!",
        menuRoar: { triceratops: "Moo!", pteranodon: "Screech!", plesiosaurus: "Ooh!" },
      },
    };

    // 检测浏览器语言
    this._detectLang();
    // 等待语音列表加载（部分浏览器异步加载）
    if (this.available) {
      window.speechSynthesis.onvoiceschanged = () => this._pickVoice();
      this._pickVoice();
    }
  }

  _detectLang() {
    const lang = (navigator.language || navigator.userLanguage || "zh-CN").toLowerCase();
    if (lang.startsWith("zh")) this.lang = "zh-CN";
    else this.lang = "en";
  }

  _pickVoice() {
    if (!this.available) return;
    const voices = window.speechSynthesis.getVoices();
    // 优先选匹配语言的儿童/女声
    const want = this.lang.startsWith("zh") ? "zh" : "en";
    this.voice = voices.find(v => v.lang.toLowerCase().startsWith(want) && /female|女|kid|child/i.test(v.name))
      || voices.find(v => v.lang.toLowerCase().startsWith(want))
      || voices.find(v => v.lang.toLowerCase().startsWith(want.slice(0,2)))
      || voices[0];
  }

  // 取短语（自动按当前语言）
  t(key) {
    const pack = this.PHRASES[this.lang] || this.PHRASES["en"];
    return pack[key] || this.PHRASES["en"][key] || key;
  }

  // 说出一段话
  // opts: { dedupe: 是否防重复（默认true）, rate: 语速, pitch: 音调 }
  say(text, opts = {}) {
    if (!this.enabled || !this.available || !text) return;
    const dedupe = opts.dedupe !== false;
    const now = Date.now();
    // 防止 2 秒内重复同一句话
    if (dedupe && this.lastSpoken[text] && now - this.lastSpoken[text] < 2000) return;
    this.lastSpoken[text] = now;

    const u = new SpeechSynthesisUtterance(text);
    u.lang = this.lang;
    if (this.voice) u.voice = this.voice;
    u.rate = opts.rate ?? (this.lang.startsWith("zh") ? 0.85 : 0.8); // 慢速
    u.pitch = opts.pitch ?? 1.3; // 高音调（适合幼儿听感）
    u.volume = opts.volume ?? 1.0;
    window.speechSynthesis.speak(u);
  }

  // 按语义 key 说（用对照表，自动选语言）
  sayKey(key, opts = {}) {
    const text = this.t(key);
    if (typeof text === "string") this.say(text, opts);
  }

  // 恐龙叫声词（"哞~"等，用于菜单点击预览）
  sayRoar(dinoType) {
    const roars = this.t("menuRoar");
    if (roars && roars[dinoType]) this.say(roars[dinoType], { dedupe: false, pitch: 1.5 });
  }

  // 停止所有语音
  stop() {
    if (this.available) window.speechSynthesis.cancel();
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.stop();
  }
}

export const voice = new VoiceEngine();
