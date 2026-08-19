// 全新 Three.js 程序化建模：单条小鱼
// 用于替代旧版外部小鱼模型，支持简单游动动画。

import * as THREE from "../../vendor/three.module.js";
import { freshMat, geo, mesh } from "../engine.js";
import { rand, TAU } from "../util.js";

export class SingleFish {
  constructor(opts = {}) {
    this.group = new THREE.Group();
    const color = opts.color ?? 0xff7675;
    const scale = opts.scale ?? 0.5;
    this.group.scale.setScalar(scale);

    const bodyMat = freshMat(color);
    const finMat = freshMat(color, { transparent: true, opacity: 0.85 });

    // 身体
    const body = mesh(geo("sphere", 0.4, 10, 8), bodyMat, [0, 0, 0]);
    body.scale.set(1, 0.7, 1.6);
    this.group.add(body);
    this.body = body;

    // 尾巴
    const tail = mesh(geo("cone", 0.22, 0.4, 4), finMat, [0, 0, -0.55]);
    tail.rotation.x = Math.PI / 2;
    tail.scale.set(1, 1.6, 0.3);
    this.group.add(tail);
    this.tail = tail;

    // 背鳍
    const dorsal = mesh(geo("cone", 0.12, 0.3, 4), finMat, [0, 0.28, -0.05]);
    dorsal.rotation.x = -0.2;
    this.group.add(dorsal);

    // 眼睛
    for (const side of [1, -1]) {
      const eye = mesh(geo("sphere", 0.06, 6, 6), freshMat(0xffffff), [side * 0.18, 0.08, 0.32]);
      this.group.add(eye);
      const pupil = mesh(geo("sphere", 0.03, 6, 6), freshMat(0x111111), [side * 0.22, 0.08, 0.36]);
      this.group.add(pupil);
    }

    this.phase = rand(0, TAU);
    this.speed = opts.speed ?? 1;
    this.range = opts.range ?? 4;
    this.baseY = opts.y ?? 3;
    this.baseX = opts.x ?? 0;
    this.baseZ = opts.z ?? -2;
    this.group.position.set(this.baseX, this.baseY, this.baseZ);
  }

  update(dt, t) {
    this.phase += dt * this.speed * 2;
    this.group.position.x = this.baseX + Math.sin(t * 0.4 + this.phase) * this.range;
    this.group.position.y = this.baseY + Math.sin(t * 0.7 + this.phase) * 0.4;
    this.group.rotation.y = Math.cos(t * 0.4 + this.phase) > 0 ? -0.4 : Math.PI + 0.4;
    if (this.tail) this.tail.rotation.y = Math.sin(this.phase) * 0.5;
  }
}
