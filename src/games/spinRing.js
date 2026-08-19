// 游戏④：手拉手转圈圈
// 3 只恐龙围成圆圈，点击开始 → 顺时针越转越快 → 慢慢停下
// 每经过正面"咯咯笑"，可反复点开始

import * as THREE from "../../vendor/three.module.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { Triceratops } from "../dinos/triceratops.js";
import { Pteranodon } from "../dinos/pteranodon.js";
import { Baolong } from "../dinos/baolong.js";
import { Tweens, ease, rand, TAU, vibrate } from "../util.js";
import { burstParticles } from "../fx/particles.js";
import { BubbleField } from "../fx/bubbles.js";

const DINO_CLASSES = [Triceratops, Pteranodon, Baolong];

export class SpinRingGame {
  constructor({ engine, ui, audio }) {
    this.engine = engine;
    this.ui = ui;
    this.audio = audio;
    this.tweens = new Tweens();
    this.dinos = [];
    this.rig = new THREE.Group(); // 整体旋转的圆圈
    this.spinSpeed = 0;
    this.spinAngle = 0;
    this.state = "idle"; // idle | spinning | stopping
    this.lastGiggleAngle = 0;
  }

  async start() {
    const { scene, camera } = this.engine.newScene({
      bg: 0x2a5fa0,
      fog: { color: 0x2a5fa0, density: 0.03 },
      cameraPos: [0, 5, 12],
    });
    this.scene = scene;
    this.camera = camera;

    // 光照
    this.scene.add(new THREE.AmbientLight(0x99bbdd, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(4, 12, 6);
    this.scene.add(dir);

    // 沙地
    const sand = mesh(geo("plane", 50, 30), freshMat(0x3a7ca5, { roughness: 1 }), [0, 0, 0]);
    sand.rotation.x = -Math.PI / 2;
    this.scene.add(sand);

    // 中心一个装饰圆台
    const platform = mesh(geo("cyl", 3, 3, 0.2, 24), mat(0xfeca57, { emissive: 0xf39c12, emissiveIntensity: 0.2 }), [0, 0.1, 0]);
    this.scene.add(platform);

    // 装饰气泡（几个静态飘浮的小球作背景）
    for (let i = 0; i < 15; i++) {
      const b = mesh(geo("sphere", rand(0.1, 0.3), 8, 6), freshMat(0xffffff, { transparent: true, opacity: 0.3 }), [rand(-8, 8), rand(2, 8), rand(-6, -1)]);
      this.scene.add(b);
    }

    // 3 只恐龙围成圆圈
    const radius = 2.5;
    for (let i = 0; i < 3; i++) {
      const Cls = DINO_CLASSES[i];
      const dino = new Cls({ scale: 0.7 });
      const angle = (i / 3) * TAU;
      dino.group.position.set(Math.cos(angle) * radius, 0.5, Math.sin(angle) * radius);
      // 朝向圆心
      dino.group.rotation.y = -angle + Math.PI / 2;
      this.rig.add(dino.group);
      this.dinos.push(dino);
    }
    this.scene.add(this.rig);

    // 全局水下气泡
    this.bubbles = new BubbleField(scene, {
      count: 24,
      area: [12, 7, 10],
      yMin: 0.2,
      yMax: 7.5,
      speed: 0.8,
      size: 0.1,
      opacity: 0.3,
    });
    this.engine.addUpdatable(this.bubbles);

    this.engine.addUpdatable(this);

    this._canvasClick = (e) => {
      if (this.state === "spinning" || this.state === "stopping") {
        this.ui.burstEmoji("🎊");
        this.audio.giggle();

        const rect = this.engine.canvas.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        if (this.engine.camera) {
          const worldPos = new THREE.Vector3(ndcX * 6, ndcY * 4 + 2, -3);
          burstParticles(this.scene, {
            position: worldPos,
            count: 15,
            color: [0xfeca57, 0xff6b6b, 0x48dbfb, 0xff9ff3, 0x26de81][Math.floor(Math.random() * 5)],
            speed: 3,
            spread: 0.8,
            size: 0.2,
            lifetime: 0.8,
            gravity: 1.0,
          });
        }
      }
    };
    this.engine.canvas.addEventListener("pointerdown", this._canvasClick);

    this.ui.setHint("🎪 3只恐龙要手拉手转圈圈啦！", "spinFun");
    this.ui.showActionBtn("🔄 转起来！", () => this._startSpin());
  }

  _startSpin() {
    if (this.state !== "idle") return;
    this.state = "spinning";
    this.ui.hideActionBtn();
    this.ui.setHint("转起来啦！🎉", "spinStart");
    vibrate(30);
    this.audio.boing();

    burstParticles(this.scene, {
      position: { x: 0, y: 2, z: 0 },
      count: 30,
      color: 0xfeca57,
      speed: 5,
      spread: 2,
      size: 0.2,
      lifetime: 1.0,
      gravity: 0.5,
    });
    const maxSpeed = 3.5; // rad/s
    this.tweens.add({
      duration: 1.5,
      easing: ease.inOutQuad,
      onUpdate: (p) => { this.spinSpeed = p * maxSpeed; },
      onDone: () => {
        // 保持 0.8 秒然后减速
        this.tweens.add({
          duration: 0.8,
          easing: (t) => t,
          onUpdate: () => {},
          onDone: () => this._stopSpin(),
        });
      },
    });
  }

  _stopSpin() {
    this.state = "stopping";
    const startSpeed = this.spinSpeed;
    this.tweens.add({
      duration: 1.7,
      easing: ease.outQuad,
      onUpdate: (p) => { this.spinSpeed = startSpeed * (1 - p); },
      onDone: () => {
        this.spinSpeed = 0;
        this.state = "idle";
        if (this.progress && this.gameId && this.progress.unlock(this.gameId)) {
          this.ui.showStickerToast && this.ui.showStickerToast(this.gameId);
        }
        this.ui.setHint("好好玩！再来一次！🎉", "spinFun");
        this.ui.showActionBtn("🔄 再转一次！", () => this._startSpin());
        vibrate([20, 30, 50]);
        this.audio.cheer();
        this.ui.burstEmoji("🌟");

        burstParticles(this.scene, {
          position: { x: 0, y: 2, z: 0 },
          count: 50,
          color: 0xff6b9d,
          speed: 6,
          spread: 3,
          size: 0.3,
          lifetime: 1.5,
          gravity: 0.8,
        });
        burstParticles(this.scene, {
          position: { x: 0, y: 1, z: 0 },
          count: 25,
          color: 0x00d2ff,
          speed: 4,
          spread: 2,
          size: 0.15,
          lifetime: 1.0,
          gravity: 0.3,
        });
      },
    });
  }

  update(dt, t) {
    this.tweens.tick(dt);
    for (const d of this.dinos) d.update(dt, t);

    // 旋转
    if (this.spinSpeed > 0) {
      this.spinAngle += this.spinSpeed * dt;
      this.rig.rotation.y = this.spinAngle;
      // 音乐速度跟随旋转速度
      this.audio.setTempo(0.8 + (this.spinSpeed / 3.5) * 1.5);
      // 每转半圈咯咯笑一次
      const halfTurns = Math.floor(this.spinAngle / Math.PI);
      if (halfTurns > this.lastGiggleAngle) {
        this.lastGiggleAngle = halfTurns;
        this.audio.giggle();
        // 让恐龙张嘴笑
        for (const d of this.dinos) d.setMouth && d.setMouth(0.6);
        setTimeout(() => { for (const d of this.dinos) d.setMouth && d.setMouth(0); }, 300);
      }
      // 旋转风声
      if (Math.random() < dt * 2) this.audio.spin(Math.min(1, this.spinSpeed / 3.5));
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
