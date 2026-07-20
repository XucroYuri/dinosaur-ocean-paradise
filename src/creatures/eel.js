// 电鳗：长条形身体 + 周期性放电（黄色电弧闪光）
// 在场景中蜿蜒游动，时不时发出电光

import * as THREE from "../../vendor/three.module.js";
import { freshMat, geo, mesh } from "../engine.js";
import { rand, TAU, pick } from "../util.js";

export class Eel {
  constructor(opts = {}) {
    this.group = new THREE.Group();
    this.color = opts.color ?? 0x2c2c2c;   // 深灰
    this.bellyColor = opts.bellyColor ?? 0x6c5ce7;
    this.segments = [];
    const segCount = 10;
    for (let i = 0; i < segCount; i++) {
      const r = 0.3 * (1 - i / segCount * 0.7);
      const seg = mesh(
        geo("sphere", r, 8, 6),
        freshMat(i % 2 ? this.bellyColor : this.color),
        [i * 0.5, 0, 0]
      );
      this.group.add(seg);
      this.segments.push(seg);
    }
    // 头部眼睛
    const head = this.segments[0];
    for (const side of [1, -1]) {
      const eye = mesh(geo("sphere", 0.06, 6, 6), freshMat(0xffff00, { emissive: 0xffff00, emissiveIntensity: 0.8 }), [0, side * 0.1, 0.15]);
      head.add(eye);
    }

    // 电弧（几个细长亮线，平时不可见）
    this.arcs = [];
    for (let i = 0; i < 6; i++) {
      const arc = mesh(
        geo("cyl", 0.02, 0.02, 0.6, 4),
        freshMat(0xffff00, { emissive: 0xffff00, emissiveIntensity: 2, transparent: true, opacity: 0 }),
        [rand(0.5, 4), rand(-0.3, 0.3), rand(-0.3, 0.3)]
      );
      arc.rotation.set(rand(0, Math.PI), rand(0, Math.PI), rand(0, Math.PI));
      this.group.add(arc);
      this.arcs.push(arc);
    }

    this.group.position.set(
      opts.x ?? rand(-6, 6),
      opts.y ?? rand(2, 6),
      opts.z ?? -3
    );
    this.startPos = this.group.position.clone();
    this.swimPhase = rand(0, TAU);
    this.flashTimer = rand(2, 5);
    this.flashing = 0;
    this.dir = pick([1, -1]);
  }

  update(dt, t) {
    this.swimPhase += dt * 2;
    // 蜿蜒：每节沿 y 偏移
    for (let i = 0; i < this.segments.length; i++) {
      this.segments[i].position.y = Math.sin(this.swimPhase - i * 0.5) * 0.2;
    }
    // 整体游动（左右巡回）
    const range = 7;
    this.group.position.x = this.startPos.x + Math.sin(t * 0.3) * range;
    this.group.rotation.y = Math.cos(t * 0.3) > 0 ? -Math.PI / 2 : Math.PI / 2;

    // 周期性放电
    this.flashTimer -= dt;
    if (this.flashTimer <= 0) {
      this.flashing = 0.5;
      this.flashTimer = rand(3, 6);
    }
    if (this.flashing > 0) {
      this.flashing -= dt;
      const intensity = Math.abs(Math.sin(t * 30)) * (this.flashing / 0.5);
      for (const arc of this.arcs) {
        arc.material.opacity = intensity;
        arc.material.emissiveIntensity = 1 + intensity * 3;
        arc.rotation.set(rand(0, Math.PI), rand(0, Math.PI), rand(0, Math.PI));
      }
    } else {
      for (const arc of this.arcs) arc.material.opacity = 0;
    }
  }
}
