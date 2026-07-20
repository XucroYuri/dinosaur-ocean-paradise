// Actor 基类：统一的角色接口
// 游戏代码只通过这个接口和角色交互，不关心是 GLB 模型还是几何体。
// 两种实现：GltfActor（GLB 模型）和 GeoActor（几何体适配器）

import * as THREE from "../../vendor/three.module.js";
import { Tweens, ease, TAU } from "../util.js";

export class Actor {
  constructor(opts = {}) {
    this.scale = opts.scale ?? 1;
    this.tweens = new Tweens();
    this.group = new THREE.Group();
    this.group.scale.setScalar(this.scale);
    this.hidden = false;
    this.loaded = false;
    // 用于发声类型（由子类设置）
    this.soundType = opts.soundType ?? null;
  }

  // 子类实现：加载资源（GLB 异步加载 / 几何体同步构建）
  // 返回 Promise
  async load() { this.loaded = true; }

  // 子类实现：每帧更新（动画推进等）
  update(dt, t) { this.tweens.tick(dt); }

  // ============ 通用变换 ============
  setPosition(x, y, z) { this.group.position.set(x, y, z); return this; }
  getPosition() { return this.group.position; }
  setRotation(x, y, z) { this.group.rotation.set(x, y, z); return this; }
  setScale(s) { this.group.scale.setScalar(s * this.baseScale || s); return this; }
  setVisible(v) { this.hidden = !v; this.group.visible = v; return this; }
  isVisible() { return this.group.visible; }

  // 朝向某点
  lookAt(x, z) {
    const dx = x - this.group.position.x;
    const dz = z - this.group.position.z;
    this.group.rotation.y = Math.atan2(dx, dz);
  }

  // ============ 高层动作（带动画，子类可覆盖） ============

  // 蹦跳欢呼（找到时）
  cheer(times = 2, onDone) {
    let count = 0;
    const doBounce = () => {
      const startY = this.group.position.y;
      this.tweens.add({
        duration: 0.4,
        easing: (p) => Math.sin(p * Math.PI),
        onUpdate: (v) => {
          this.group.position.y = startY + v * 1.5;
          this.group.rotation.y += 0.25;
        },
        onDone: () => {
          count++;
          if (count < times) {
            doBounce();
          } else {
            this.group.rotation.y = 0;
            this.onCheer && this.onCheer();
            onDone && onDone();
          }
        },
      });
    };
    // 子类可触发欢呼动画
    this.playAnim && this.playAnim("cheer");
    doBounce();
  }

  // 摇头（找错藏身处时）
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

  // 走/游到某位置
  moveTo(x, z, dur = 1, onDone) {
    const startX = this.group.position.x;
    const startZ = this.group.position.z;
    this.lookAt(x, z);
    this.playAnim && this.playAnim("walk");
    this.tweens.add({
      duration: dur,
      easing: ease.inOutQuad,
      onUpdate: (p) => {
        this.group.position.x = THREE.MathUtils.lerp(startX, x, p);
        this.group.position.z = THREE.MathUtils.lerp(startZ, z, p);
        this.group.position.y += Math.sin(p * Math.PI * 4) * 0.05;
      },
      onDone: () => {
        this.playAnim && this.playAnim("idle");
        onDone && onDone();
      },
    });
  }

  // 播放指定动画（GLB 版会覆盖；几何体版是 no-op 或简单效果）
  playAnim(name, opts) { /* 默认空，子类覆盖 */ }

  // 发出叫声（由外部 audio 系统根据 soundType 触发）
  roar(audio) {
    if (this.soundType && audio && audio.dinoRoar) {
      audio.dinoRoar(this.soundType);
    }
  }
}
