// 游戏⑤：转头晕乎乎
// 1 只恐龙原地转圈：点"转快点"加速 → 点"停！"慢慢停 → 晕乎乎摇晃 → 倒地 → 爬起来

import * as THREE from "../../vendor/three.module.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { Triceratops } from "../dinos/triceratops.js";
import { Pteranodon } from "../dinos/pteranodon.js";
import { Baolong } from "../dinos/baolong.js";
import { Tweens, ease, rand, pick, TAU, vibrate } from "../util.js";
import { burstParticles } from "../fx/particles.js";
import { BubbleField } from "../fx/bubbles.js";

const DINO_CLASSES = [Triceratops, Pteranodon, Baolong];

export class SpinDizzyGame {
  constructor({ engine, ui, audio }) {
    this.engine = engine;
    this.ui = ui;
    this.audio = audio;
    this.tweens = new Tweens();
    this.spinSpeed = 0;
    this.spinAngle = 0;
    this.state = "idle"; // idle | spinning | stopping | dizzy | down
  }

  async start() {
    const { scene, camera } = this.engine.newScene({
      bg: 0x0a4a6e,
      fog: { color: 0x0a4a6e, density: 0.035 },
      cameraPos: [0, 3, 9],
    });
    this.scene = scene;
    this.camera = camera;

    this.scene.add(new THREE.AmbientLight(0x99bbdd, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(3, 10, 5);
    this.scene.add(dir);

    // 沙地
    const sand = mesh(geo("plane", 40, 30), freshMat(0x2a6e94, { roughness: 1 }), [0, 0, 0]);
    sand.rotation.x = -Math.PI / 2;
    this.scene.add(sand);

    // 装饰气泡
    for (let i = 0; i < 12; i++) {
      const b = mesh(geo("sphere", rand(0.1, 0.25), 8, 6), freshMat(0xffffff, { transparent: true, opacity: 0.3 }), [rand(-6, 6), rand(2, 7), rand(-5, -1)]);
      this.scene.add(b);
    }

    // 1 只随机恐龙
    const Cls = pick(DINO_CLASSES);
    this.dino = new Cls({ scale: 1.0 });
    this.dino.group.position.set(0, 0, 0);
    this.scene.add(this.dino.group);

    // 全局水下气泡
    this.bubbles = new BubbleField(scene, {
      count: 20,
      area: [10, 6, 8],
      yMin: 0.2,
      yMax: 6.5,
      speed: 0.8,
      size: 0.1,
      opacity: 0.3,
    });
    this.engine.addUpdatable(this.bubbles);

    this.engine.addUpdatable(this);

    // 倒地时点恐龙可以逗它笑（增加互动）
    this._canvasClick = (e) => {
      if (this.state === "down" || this.state === "dizzy") {
        const hits = this.engine.raycast(e, [this.dino.group]);
        if (hits.length > 0) {
          this.audio.giggle();
          this.ui.burstEmoji("😆");
          this.dino.setMouth && this.dino.setMouth(0.9);
          setTimeout(() => this.dino.setMouth && this.dino.setMouth(0.5), 400);
        }
      }
    };
    this.engine.canvas.addEventListener("pointerdown", this._canvasClick);

    this.ui.setHint("💫 让恐龙转圈圈吧！", "spinStart");
    this.ui.showActionBtn("🌀 转起来！", () => this._startSpin());
  }

  _startSpin() {
    if (this.state !== "idle") return;
    this.state = "spinning";
    this.spinSpeed = 4;
    this.ui.setHint("转得好快！😄", "spinStart");
    vibrate(30);
    this.audio.boing();
    this.ui.showActionBtn("🛑 停！", () => this._stopSpin());
    this.ui.speak("spinStop");

    burstParticles(this.scene, {
      position: { x: 0, y: 1.5, z: 0 },
      count: 20,
      color: 0x48dbfb,
      speed: 4,
      spread: 1,
      size: 0.15,
      lifetime: 0.8,
      gravity: 0.3,
    });
  }

  _stopSpin() {
    if (this.state !== "spinning") return;
    this.state = "stopping";
    this.ui.hideActionBtn();
    this.ui.setHint("慢慢停下来…", "spinStop");
    const startSpeed = this.spinSpeed;
    this.tweens.add({
      duration: 1.5, // 缩短
      easing: ease.outQuad,
      onUpdate: (p) => { this.spinSpeed = startSpeed * (1 - p); },
      onDone: () => {
        this.spinSpeed = 0;
        this._goDizzy();
      },
    });
  }

  _goDizzy() {
    this.state = "dizzy";
    this.ui.setHint("呜…好晕呀…😵 点点恐龙！", "dizzy");
    vibrate(30);
    this.audio.dizzy();

    burstParticles(this.scene, {
      position: { x: 0, y: 2, z: 0 },
      count: 16,
      color: 0xfeca57,
      speed: 2.5,
      spread: 1.2,
      size: 0.12,
      lifetime: 1.0,
      gravity: -0.5,
    });
    const dino = this.dino;
    this.tweens.add({
      duration: 1.2,
      easing: (t) => t,
      onUpdate: (p) => {
        const amp = Math.sin(p * Math.PI) * 0.5;
        dino.group.rotation.z = Math.sin(p * Math.PI * 8) * amp;
      },
      onDone: () => this._fallDown(),
    });
  }

  _fallDown() {
    this.state = "down";
    this.ui.setHint("哎呀摔倒啦！点点它～😆", "fellDown");
    vibrate(40);
    this.audio.wrong();
    this.ui.burstEmoji("💫");
    const dino = this.dino;
    const startRot = dino.group.rotation.z;
    // 倒地（缩短到 0.4s）
    this.tweens.add({
      duration: 0.4,
      easing: ease.inOutQuad,
      onUpdate: (p) => {
        dino.group.rotation.z = startRot + p * (Math.PI / 2 - 0.3);
        dino.group.position.y = -p * 0.3;
      },
      onDone: () => {
        // 躺着笑（缩短到 1 秒）
        dino.setMouth(0.8);
        this.audio.giggle();
        this.tweens.add({
          duration: 1.0,
          easing: (t) => t,
          onUpdate: () => {},
          onDone: () => this._getUp(),
        });
      },
    });
  }

  _getUp() {
    this.state = "idle";
    if (this.progress && this.gameId && this.progress.unlock(this.gameId)) {
      this.ui.showStickerToast && this.ui.showStickerToast(this.gameId);
    }
    this.ui.setHint("爬起来啦！再转一次？😊", "getUp");
    this.audio.cheer();

    burstParticles(this.scene, {
      position: { x: 0, y: 1, z: 0 },
      count: 30,
      color: 0x26de81,
      speed: 4,
      spread: 1.5,
      size: 0.2,
      lifetime: 1.0,
      gravity: 0.8,
    });

    const dino = this.dino;
    dino.setMouth(0);
    const startRot = dino.group.rotation.z;
    const startY = dino.group.position.y;
    this.tweens.add({
      duration: 0.6, // 缩短
      easing: ease.outBack,
      onUpdate: (p) => {
        dino.group.rotation.z = startRot * (1 - p);
        dino.group.position.y = startY * (1 - p);
      },
      onDone: () => {
        dino.group.rotation.z = 0;
        dino.group.position.y = 0;
        this.ui.showActionBtn("🌀 再转一次！", () => this._startSpin());
      },
    });
  }

  update(dt, t) {
    this.tweens.tick(dt);
    if (this.dino) this.dino.update(dt, t);

    if (this.spinSpeed > 0 && this.state === "spinning") {
      this.spinAngle += this.spinSpeed * dt;
      this.dino.group.rotation.y = this.spinAngle;
      // 音乐速度跟随旋转
      this.audio.setTempo(0.8 + (this.spinSpeed / 5) * 1.5);
      // 偶尔风声
      if (Math.random() < dt * 3) this.audio.spin(0.8);
      // 张嘴兴奋
      if (Math.random() < dt * 1.5) this.dino.setMouth && this.dino.setMouth(0.5);
    }
  }

  dispose() {
    if (this._canvasClick) this.engine.canvas.removeEventListener("pointerdown", this._canvasClick);
    if (this.bubbles) {
      this.bubbles.dispose();
      this.bubbles = null;
    }
    this.audio.setTempo(1);
    this.tweens.clear();
    this.ui.hideActionBtn();
  }
}
