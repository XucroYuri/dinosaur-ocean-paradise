// 管水母：发光透明链状生物，深海①的配角
// 多个透明球串成链，缓慢漂浮，周期性闪烁生物光

import * as THREE from "../../vendor/three.module.js";
import { freshMat, geo, mesh } from "../engine.js";
import { rand, TAU } from "../util.js";

export class Siphonophore {
  constructor(opts = {}) {
    this.group = new THREE.Group();
    const segments = opts.segments ?? 8;
    const segRadius = opts.segRadius ?? 0.25;
    this.color = opts.color ?? 0xff77ff;
    this.glowColor = opts.glowColor ?? 0xaaffff;

    this.beads = [];
    for (let i = 0; i < segments; i++) {
      const r = segRadius * (1 - i / segments * 0.5);
      const beadMat = freshMat(this.color, {
        transparent: true,
        opacity: 0.55,
        emissive: this.glowColor,
        emissiveIntensity: 0.5,
      });
      const bead = mesh(geo("sphere", r, 10, 8), beadMat, [0, -i * 0.4, 0]);
      this.group.add(bead);
      this.beads.push({ mesh: bead, mat: beadMat, phase: rand(0, TAU) });
    }

    // 顶部一个浮囊（像水母的伞）
    const bell = mesh(
      geo("sphere", segRadius * 1.4, 12, 8, 0, TAU, 0, Math.PI / 2),
      freshMat(this.glowColor, { transparent: true, opacity: 0.5, emissive: this.glowColor, emissiveIntensity: 0.8 }),
      [0, 0.1, 0]
    );
    this.group.add(bell);
    this.bell = bell;

    // 初始随机位置
    this.group.position.set(
      opts.x ?? rand(-8, 8),
      opts.y ?? rand(3, 8),
      opts.z ?? rand(-6, -2)
    );
    this.startPos = this.group.position.clone();
    this.driftPhase = rand(0, TAU);
    this.flashPhase = rand(0, TAU);
  }

  update(dt, t) {
    this.driftPhase += dt * 0.3;
    // 缓慢上下漂浮 + 左右摆动
    this.group.position.y = this.startPos.y + Math.sin(this.driftPhase) * 0.8;
    this.group.position.x = this.startPos.x + Math.cos(this.driftPhase * 0.7) * 0.5;

    // 整体微微倾斜（链尾摆动）
    this.group.rotation.z = Math.sin(this.driftPhase * 1.3) * 0.2;

    // 闪烁生物光
    this.flashPhase += dt * 1.5;
    const flash = 0.3 + Math.abs(Math.sin(this.flashPhase)) * 0.7;
    for (const { mat } of this.beads) {
      mat.emissiveIntensity = flash;
    }
    if (this.bell) this.bell.material.emissiveIntensity = flash * 1.2;
  }
}
