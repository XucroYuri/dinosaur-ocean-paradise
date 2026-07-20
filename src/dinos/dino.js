// 恐龙基类：所有恐龙共用的身体组装 + 动画
// 子类只需实现 buildBody() 来定义独特外形

import * as THREE from "../../vendor/three.module.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { Tweens, ease, TAU, rand } from "../util.js";

export class Dino {
  constructor(opts = {}) {
    this.color = opts.color ?? 0x26de81;
    this.bellyColor = opts.bellyColor ?? 0xfeca57;
    this.scale = opts.scale ?? 1;
    this.tweens = new Tweens();
    this.group = new THREE.Group();
    this.group.scale.setScalar(this.scale);

    // 动画状态
    this.idleT = 0;
    this.blinkTimer = rand(1, 4);
    this.blinking = 0;
    this.mouthOpen = 0;
    this.tailSway = 0;
    this.swimPhase = 0;
    this.hidden = false;

    this._build();
  }

  // 子类覆盖：把身体部件挂到 this.group 上
  // 必须设置: this.head (含眼睛 this.eyes[]), this.body, this.tail (可选), this.legs[] (可选)
  buildBody() { /* override */ }

  _build() {
    this.buildBody();
    this._buildEyes();
  }

  // 默认眼睛（白色球 + 黑色瞳孔），放在 this.headEyePos 局部位置
  // 子类在 buildBody 里设置 this.eyePositions = [[x,y,z], ...] 相对 head
  _buildEyes() {
    this.eyes = [];
    if (!this.head || !this.eyePositions) return;
    for (const [x, y, z] of this.eyePositions) {
      const eyeGroup = new THREE.Group();
      const white = mesh(geo("sphere", 0.18, 10, 10), mat(0xffffff), [x, y, z]);
      const pupil = mesh(geo("sphere", 0.1, 8, 8), mat(0x111111), [x, y, z + 0.08]);
      eyeGroup.add(white, pupil);
      this.head.add(eyeGroup);
      this.eyes.push({ group: eyeGroup, white, pupil });
    }
  }

  // ============ 动画 ============

  update(dt, t) {
    this.tweens.tick(dt);

    // 待机呼吸（缩放波动）
    this.idleT += dt;
    if (this.body && !this.hidden) {
      const breathe = 1 + Math.sin(this.idleT * 2) * 0.02;
      this.body.scale.y = breathe;
    }

    // 眨眼
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0 && !this.hidden) {
      this.blinking = 0.15;
      this.blinkTimer = rand(2, 6);
    }
    if (this.blinking > 0) {
      this.blinking -= dt;
      const s = this.blinking > 0.075 ? 0.1 : 1;
      for (const e of this.eyes) e.group.scale.y = s;
    } else {
      for (const e of this.eyes) e.group.scale.y = 1;
    }

    // 尾巴摇摆
    if (this.tail && !this.hidden) {
      this.tailSway += dt;
      this.tail.rotation.z = Math.sin(this.tailSway * 2) * 0.2;
    }

    // 腿摆动（如果走路状态）
    if (this.legs && this.walking && !this.hidden) {
      this.walkPhase = (this.walkPhase || 0) + dt * 8;
      this.legs.forEach((leg, i) => {
        leg.rotation.x = Math.sin(this.walkPhase + i * Math.PI) * 0.3;
      });
    }

    // 子类自定义动画
    if (this.customUpdate) this.customUpdate(dt, t);
  }

  // ============ 高层动画动作（用 tween） ============

  // 蹦跳（找到时用）
  bounce(times = 2, onDone) {
    let count = 0;
    const doBounce = () => {
      const startY = this.group.position.y;
      this.tweens.add({
        duration: 0.4,
        easing: (p) => Math.sin(p * Math.PI),
        onUpdate: (v) => {
          this.group.position.y = startY + v * 1.5;
          this.group.rotation.y += 0.2;
        },
        onDone: () => {
          count++;
          if (count < times) doBounce();
          else {
            this.group.rotation.y = 0;
            onDone && onDone();
          }
        },
      });
    };
    doBounce();
  }

  // 欢呼（找到时综合动作：蹦跳 + 张嘴）
  cheer(onDone) {
    this.setMouth(1);
    this.bounce(2, () => {
      this.setMouth(0);
      onDone && onDone();
    });
  }

  // 摇头（找错藏身处时该处用）
  shake(onDone) {
    const startX = this.group.position.x;
    this.tweens.add({
      duration: 0.5,
      easing: ease.inOutQuad,
      onUpdate: (p) => {
        this.group.position.x = startX + Math.sin(p * Math.PI * 6) * 0.3;
      },
      onDone: () => {
        this.group.position.x = startX;
        onDone && onDone();
      },
    });
  }

  // 走/游到某个位置
  moveTo(x, z, dur = 1, onDone) {
    const startX = this.group.position.x;
    const startZ = this.group.position.z;
    // 朝向目标
    const angle = Math.atan2(x - startX, z - startZ);
    this.tweens.add({
      duration: dur * 0.3,
      easing: ease.inOutQuad,
      onUpdate: (p) => {
        this.group.rotation.y = THREE.MathUtils.lerp(this.group.rotation.y, angle, p);
      },
    });
    this.walking = true;
    this.tweens.add({
      duration: dur,
      easing: ease.inOutQuad,
      onUpdate: (p) => {
        this.group.position.x = THREE.MathUtils.lerp(startX, x, p);
        this.group.position.z = THREE.MathUtils.lerp(startZ, z, p);
        // 游泳上下波动
        this.group.position.y += Math.sin(p * Math.PI * 4) * 0.05;
      },
      onDone: () => {
        this.walking = false;
        onDone && onDone();
      },
    });
  }

  // 设置嘴巴开合（0-1）
  setMouth(amount) {
    this.mouthOpen = amount;
    if (this.mouth) {
      this.mouth.scale.y = 0.3 + amount * 0.7;
      this.mouth.position.y = (this.mouth.userData.baseY || 0) - amount * 0.05;
    }
  }

  // 显示/隐藏（钻进藏身处）
  setVisible(v) {
    this.hidden = !v;
    this.group.visible = v;
  }
}
