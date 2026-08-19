// 宝龙 / 海底龙 — 全新 Three.js 程序化建模
// 多节长身 + 背鳍 + 扁尾 + 鳍状肢 + 小角，全部由几何体搭建。

import * as THREE from "../../vendor/three.module.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { Dino } from "./dino.js";
import { rand } from "../util.js";

export class Baolong extends Dino {
  constructor(opts = {}) {
    super({
      color: 0x3498db,
      scale: 1,
      ...opts,
    });
    this.swimPhase = rand(0, Math.PI * 2);
  }

  buildBody() {
    this.segments = [];
    const bodyMat = mat(this.color);
    const bellyMat = mat(0x85c1e9);
    const finMat = mat(0x2980b9);
    const hornMat = mat(0xf1c40f);

    const body = new THREE.Group();
    body.position.set(0, 1, 0);
    this.body = body;

    // 主躯干：7 节，逐渐变细，带轻微颜色交替
    const segCount = 7;
    for (let i = 0; i < segCount; i++) {
      const r = 0.5 - i * 0.055;
      const seg = mesh(
        geo("sphere", r, 12, 10),
        i % 2 === 0 ? bodyMat : bellyMat,
        [0, 0, -i * 0.65]
      );
      seg.scale.set(1.0, 0.9, 1.0);
      body.add(seg);
      this.segments.push({ mesh: seg, index: i });
    }

    // 头
    const head = new THREE.Group();
    head.position.set(0, 0.35, 0.9);
    this.head = head;

    const skull = mesh(geo("sphere", 0.42, 12, 10), bodyMat, [0, 0, 0]);
    skull.scale.set(1.0, 0.9, 1.35);
    head.add(skull);

    // 吻部
    const snout = mesh(geo("sphere", 0.22, 8, 6), bodyMat, [0, -0.02, 0.45]);
    snout.scale.set(0.9, 0.7, 1.1);
    head.add(snout);

    // 小角
    for (const side of [1, -1]) {
      const horn = mesh(geo("cone", 0.07, 0.35, 6), hornMat, [side * 0.16, 0.4, -0.05]);
      head.add(horn);
    }

    // 嘴
    const mouth = mesh(geo("sphere", 0.16, 8, 6), freshMat(0x16a085), [0, -0.08, 0.55]);
    mouth.scale.set(1.2, 0.55, 1.0);
    mouth.userData.baseY = -0.08;
    head.add(mouth);
    this.mouth = mouth;

    this.eyePositions = [[0.3, 0.14, 0.28], [-0.3, 0.14, 0.28]];
    body.add(head);

    // 背鳍（沿背脊）
    for (let i = 0; i < 5; i++) {
      const fin = mesh(geo("cone", 0.14, 0.45, 4), finMat, [0, 0.5 - i * 0.04, -i * 0.55 - 0.25]);
      fin.rotation.x = -0.15;
      body.add(fin);
    }

    // 尾鳍（上下两片）
    const tail = new THREE.Group();
    const tailBase = mesh(geo("sphere", 0.25, 8, 6), bodyMat, [0, 0, -0.4]);
    tail.add(tailBase);
    for (const side of [1, -1]) {
      const tailFin = mesh(geo("cone", 0.28, 0.9, 4), finMat, [0, side * 0.55, -0.9]);
      tailFin.rotation.x = side * 0.5;
      tail.add(tailFin);
    }
    tail.position.set(0, 0, -segCount * 0.65 + 0.3);
    this.tail = tail;
    body.add(tail);

    // 两侧鳍状肢
    this.legs = [];
    for (const side of [1, -1]) {
      const flipper = mesh(geo("ico", 0.32, 1), finMat, [side * 0.55, -0.1, 0.2]);
      flipper.scale.set(1.6, 0.15, 0.8);
      flipper.rotation.z = side * 0.35;
      body.add(flipper);
      this.legs.push(flipper);
    }

    this.group.add(body);
  }

  customUpdate(dt, t) {
    if (this.hidden) return;
    this.swimPhase += dt * 3;
    for (const { mesh: seg, index } of this.segments) {
      seg.position.x = Math.sin(this.swimPhase - index * 0.55) * 0.18;
      seg.position.y = Math.cos(this.swimPhase - index * 0.4) * 0.05;
    }
    if (this.head) {
      this.head.rotation.y = Math.sin(this.swimPhase) * 0.18;
    }
    if (this.legs.length >= 2) {
      const paddle = Math.sin(this.swimPhase * 2);
      this.legs[0].rotation.z = 0.35 + paddle * 0.3;
      this.legs[1].rotation.z = -0.35 - paddle * 0.3;
    }
  }
}
