// 捉迷藏基类：通用游戏机制，子类只需提供场景和藏身处
// 使用 Actor 抽象层（全部为 Three.js 程序化模型）

import * as THREE from "../../vendor/three.module.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { createDino } from "../actors/factory.js";
import { shuffle, pick, rand, randInt, Tweens, ease, vibrate } from "../util.js";
import { burstParticles } from "../fx/particles.js";
import { BubbleField } from "../fx/bubbles.js";

// 可选的恐龙类型（每局随机一只）
const DINO_TYPES = ["triceratops", "pteranodon", "plesiosaurus"];

export class HideBaseGame {
  constructor({ engine, ui, audio }) {
    this.engine = engine;
    this.ui = ui;
    this.audio = audio;
    this.tweens = new Tweens();
    this.dino = null;
    this.hidingSpots = []; // 藏身处对象 { group, open, revealed, isCorrect }
    this.state = "intro"; // intro | hiding | searching | found | wrong
    this.wrongCount = 0;
    this._clickHandler = this._onClick.bind(this);
    this.canvas = engine.canvas;
    this.particles = []; // 瞬态粒子效果（点击反馈等）
  }

  // ============ 子类实现这些 ============

  // 返回 { scene, camera } 配置：背景色、雾、相机位置等
  sceneConfig() {
    return {
      bg: 0x0a3d62,
      fog: { color: 0x0a3d62, density: 0.04 },
      cameraPos: [0, 4, 14],
    };
  }

  // 搭建场景：地形、装饰、配角生物
  // 返回藏身处数组：每个是 { group, position:[x,y,z], scale }
  buildEnvironment() {
    return [];
  }

  // ============ 基类流程 ============

  async start() {
    const cfg = this.sceneConfig();
    const { scene, camera } = this.engine.newScene(cfg);
    this.scene = scene;
    this.camera = camera;

    // 光照
    this._setupLighting();

    // 环境
    this.hidingSpots = this.buildEnvironment() || [];

    // 全局水下气泡，让海底更有生命力
    this.bubbles = new BubbleField(scene, {
      count: 26,
      area: [14, 8, 12],
      yMin: 0.2,
      yMax: 8.5,
      speed: 0.75,
      size: 0.09,
      opacity: 0.3,
    });
    this.engine.addUpdatable(this.bubbles);

    // 挂载视觉引导（手指指针）
    if (this.guide) this.guide.attach(scene, this.engine);

    // 注册更新
    this.engine.addUpdatable(this);

    // 绑定点击
    this.canvas.addEventListener("pointerdown", this._clickHandler);

    // 第一局
    this._newRound(true);
  }

  _setupLighting() {
    // 环境光
    const ambient = new THREE.AmbientLight(0x88aacc, 0.6);
    this.scene.add(ambient);

    // 主光（从上方，模拟透过水面的阳光）
    const dir = new THREE.DirectionalLight(0xaaccff, 0.8);
    dir.position.set(5, 15, 5);
    this.scene.add(dir);

    // 水下点光（增加氛围）
    const point = new THREE.PointLight(0x6699ff, 0.5, 30);
    point.position.set(0, 8, 5);
    this.scene.add(point);
  }

  // 开新局（异步，因为要加载模型）
  async _newRound(firstTime = false) {
    this.state = "hiding";
    this.wrongCount = 0;
    // 清掉上一轮的引导（手指/发光）
    if (this.guide) {
      this.guide.hide();
      this.guide.stopPulse();
    }
    // 清掉旧的恐龙
    if (this.dino) {
      this.scene.remove(this.dino.group);
      this.engine.removeUpdatable(this.dino);
    }
    this.ui.hideRoarBtn();

    // 随机选恐龙类型
    const type = pick(DINO_TYPES);
    this.dino = await createDino(type, { scale: 1 });
    this.dino.setVisible(false); // 先藏起来
    this.dino.playAnim && this.dino.playAnim("idle");
    this.scene.add(this.dino.group);
    this.engine.addUpdatable(this.dino);

    // 重置所有藏身处状态
    for (const spot of this.hidingSpots) {
      spot.revealed = false;
      spot.isCorrect = false;
      spot.group.userData.spot = spot;
    }

    // 随机选一个藏身处
    const correctSpot = pick(this.hidingSpots);
    correctSpot.isCorrect = true;
    this.correctSpot = correctSpot;

    // 把恐龙放到正确藏身处
    const [cx, cy, cz] = correctSpot.position;
    this.dino.setPosition(cx, cy, cz);

    // 音乐回到 normal / searching 状态（轻柔）
    this.audio.setMood("ducked");

    // 显示提示 + 语音旁白（不识字的孩子也能听懂）
    if (firstTime) {
      this.ui.setHint("👀 恐龙藏起来啦！找一找！", "hideIntro");
    } else {
      this.ui.setHint("🔍 再找一次！", "hideAgain");
    }

    this.state = "searching";
    // 演示：让恐龙短暂露头再藏进去（教玩）
    if (firstTime) {
      this._demoHide();
    }
  }

  _demoHide() {
    const dino = this.dino;
    const spot = this.correctSpot;
    dino.setVisible(true);
    const [x, y, z] = spot.position;
    // 抬起来一下
    this.tweens.add({
      duration: 0.6,
      easing: ease.outBack,
      onUpdate: (p) => {
        dino.group.position.y = y + p * 1.0;
        dino.group.rotation.y = p * Math.PI * 2;
      },
      onDone: () => {
        this.tweens.add({
          duration: 0.4,
          easing: ease.inOutQuad,
          onUpdate: (p) => {
            dino.group.position.y = y + (1 - p) * 1.0;
            dino.group.scale.setScalar(1 - p * 0.3);
            dino.group.rotation.y = Math.PI * 2 + p * Math.PI;
          },
          onDone: () => {
            dino.setVisible(false);
            dino.group.scale.setScalar(1);
            dino.group.rotation.y = 0;
          },
        });
      },
    });
    this.audio.bubble();
  }

  // ============ 点击处理 ============

  _onClick(event) {
    if (this.state !== "searching") return;
    // 收集所有藏身处 mesh
    const objects = this.hidingSpots.map((s) => s.group);
    const hits = this.engine.raycast(event, objects);
    if (hits.length === 0) {
      // 点空地（水里/藏身处之间）：给气泡反馈，不再静默
      this._onBlankClick(event);
      return;
    }

    // 找到对应藏身处
    let target = hits[0].object;
    while (target && !target.userData.spot) target = target.parent;
    if (!target) {
      this._onBlankClick(event);
      return;
    }
    const spot = target.userData.spot;
    if (spot.revealed) return;

    this._revealSpot(spot);
  }

  // 点空地的反馈：冒小气泡 + 水声（消除死区）
  _onBlankClick(event) {
    this.audio.bubble();
    // 在点击位置冒一个瞬态小气泡
    if (this.guide && this.engine) {
      // 简单做法：发个短暂的 emoji 气泡在屏幕上
      this.ui.burstEmoji("💧");
    }
  }

  _revealSpot(spot) {
    spot.revealed = true;
    if (spot.isCorrect) {
      this._onCorrect(spot);
    } else {
      this._onWrong(spot);
    }
  }

  _onCorrect(spot) {
    this.state = "found";
    if (this.guide) {
      this.guide.hide();
      this.guide.stopPulse();
    }
    this.audio.cheerBurst();
    this.ui.burstEmoji("🎉");
    this.ui.setHint("找到了！🎉", "found");
    vibrate([30, 40, 60]);

    // 贴纸激励：第一次找到时获得新贴纸
    if (this.progress && this.gameId && this.progress.unlock(this.gameId)) {
      this.ui.showStickerToast && this.ui.showStickerToast(this.gameId);
    }

    const pos = spot.position || [0, 0, 0];
    burstParticles(this.scene, {
      position: { x: pos[0], y: pos[1] + 2, z: pos[2] },
      count: 40,
      color: 0xffd700,
      speed: 4,
      spread: 1.5,
      size: 0.25,
      lifetime: 1.2,
      gravity: 1.0,
    });
    burstParticles(this.scene, {
      position: { x: pos[0], y: pos[1] + 1, z: pos[2] },
      count: 20,
      color: 0xff6b6b,
      speed: 3,
      spread: 1.0,
      size: 0.15,
      lifetime: 0.8,
      gravity: 0.5,
    });
    const dino = this.dino;
    const [x, y, z] = spot.position;
    dino.setVisible(true);
    dino.setPosition(x, y, z);
    dino.cheer(2, () => {
      // 2 秒后开新局
      this.tweens.add({
        duration: 1.5,
        easing: (t) => t,
        onUpdate: () => {},
        onDone: () => this._newRound(false),
      });
    });
    // 显示叫声按钮，让小朋友可以反复听恐龙叫
    this.ui.showRoarBtn(() => {
      dino.roar(this.audio);
      dino.playAnim && dino.playAnim("cheer");
    });
  }

  _onWrong(spot) {
    this.wrongCount++;
    this.audio.wrong();
    this.ui.burstEmoji("❌");
    this.ui.setHint("这里没有～", "wrong");
    vibrate(60);

    this.engine.triggerShake(0.15, 0.2);

    const pos = spot.position || [0, 0, 0];
    burstParticles(this.scene, {
      position: { x: pos[0], y: pos[1] + 1, z: pos[2] },
      count: 12,
      color: 0xe74c3c,
      speed: 2,
      spread: 0.8,
      size: 0.12,
      lifetime: 0.6,
      gravity: 2,
    });
    const grp = spot.group;
    const startX = grp.position.x;
    this.tweens.add({
      duration: 0.5,
      easing: ease.inOutQuad,
      onUpdate: (p) => {
        grp.position.x = startX + Math.sin(p * Math.PI * 6) * 0.4;
        grp.position.y = (spot.position[1]) + Math.abs(Math.sin(p * Math.PI * 4)) * 0.2;
      },
      onDone: () => {
        grp.position.set(...spot.position);
        spot.revealed = false; // 允许再点
      },
    });

    // 防挫败递进提示（保证最终能找到）
    if (this.wrongCount === 2) {
      // 错 2 次：正确藏身处开始发光跳动 + 冒泡
      this._startPulseCorrect();
    } else if (this.wrongCount === 4) {
      // 错 4 次：语音鼓励 + 更强发光
      this.ui.speak("hint4");
    } else if (this.wrongCount >= 6) {
      // 错 6 次：手指直接指到正确位置 + 语音"在这里呀！"
      this._guideFingerToCorrect();
    }
  }

  _startPulseCorrect() {
    if (!this.guide) {
      this._legacyHint();
      return;
    }
    const spot = this.correctSpot;
    this.guide.pulseTarget(spot.group);
    const pos = spot.group.position;
    this.guide.pointTo({ x: pos.x, y: spot.position[1], z: pos.z }, { offset: 3 });
    this.audio.bubble();

    burstParticles(this.scene, {
      position: { x: pos.x, y: spot.position[1] + 1.5, z: pos.z },
      count: 8,
      color: 0x00d2ff,
      speed: 1.5,
      spread: 0.5,
      size: 0.1,
      lifetime: 0.8,
      gravity: -0.3,
    });
  }

  // 手指直接指向正确藏身处（最后兜底）
  _guideFingerToCorrect() {
    if (!this.guide) return;
    const spot = this.correctSpot;
    const pos = spot.group.position;
    this.ui.speak("hint6");
    this.guide.pointTo({ x: pos.x, y: spot.position[1], z: pos.z }, { offset: 2, immediate: false });
  }

  // 旧的冒泡提示（guide 不可用时回退）
  _legacyHint() {
    const spot = this.correctSpot;
    const grp = spot.group;
    const pulse = () => {
      if (this.state !== "searching") return; // 不限次数，直到找到
      const startY = spot.position[1];
      this.tweens.add({
        duration: 0.4,
        easing: (p) => Math.sin(p * Math.PI),
        onUpdate: (p) => {
          grp.position.y = startY + p * 0.4;
          grp.scale.setScalar(1 + p * 0.1);
        },
        onDone: () => {
          grp.position.y = startY;
          grp.scale.setScalar(1);
          setTimeout(pulse, 800);
        },
      });
      this.audio.bubble();
    };
    pulse();
  }

  // ============ 更新循环 ============

  update(dt, t) {
    this.tweens.tick(dt);
    if (this.dino) this.dino.update(dt, t);

    // 更新子类的环境动画（配角生物等）
    if (this.updateEnvironment) this.updateEnvironment(dt, t);
  }

  // ============ 清理 ============

  dispose() {
    this.canvas.removeEventListener("pointerdown", this._clickHandler);
    if (this.bubbles) {
      this.bubbles.dispose();
      this.bubbles = null;
    }
    this.tweens.clear();
    this.ui.hideActionBtn();
    this.ui.hideRoarBtn();
    if (this.guide) {
      this.guide.hide();
      this.guide.stopPulse();
    }
  }
}
