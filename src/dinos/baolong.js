// 宝龙：然然的海底龙 —— 蓝色长身 + 背鳍 + 扁长尾巴 + 鳍状肢
// 像蛇颈龙 + 龙的混合，会蜿蜒游泳

import * as THREE from "../../vendor/three.module.js";
import { mat, geo, mesh } from "../engine.js";
import { Dino } from "./dino.js";
import { rand } from "../util.js";

export class Baolong extends Dino {
  constructor(opts = {}) {
    super({
      color: 0x3498db,   // 蓝色
      scale: 1,
      ...opts,
    });
    this.swimPhase = rand(0, Math.PI * 2);
  }

  buildBody() {
    this.segments = []; // 身体节段，用于蜿蜒（在 super() 调用 buildBody 时初始化）
    const bodyMat = mat(this.color);
    const bellyMat = mat(0x85c1e9);
    const finMat = mat(0x2980b9);
    const hornMat = mat(0xf1c40f); // 金色小角

    // 身体由多节组成，方便蜿蜒
    const body = new THREE.Group();
    body.position.set(0, 1, 0);
    this.body = body;

    // 主躯干（5 节，逐渐变细）
    const segCount = 5;
    for (let i = 0; i < segCount; i++) {
      const r = 0.5 - i * 0.07;
      const seg = mesh(geo("sphere", r, 10, 8), i % 2 === 0 ? bodyMat : bellyMat, [0, 0, -i * 0.7]);
      seg.scale.set(1.0, 0.9, 1.0);
      body.add(seg);
      this.segments.push({ mesh: seg, index: i });
    }

    // 头
    const head = new THREE.Group();
    head.position.set(0, 0.3, 0.8);
    this.head = head;

    const skull = mesh(geo("sphere", 0.4, 10, 8), bodyMat, [0, 0, 0]);
    skull.scale.set(1.0, 0.9, 1.3);
    head.add(skull);

    // 龙的两只小角
    for (const side of [1, -1]) {
      const horn = mesh(geo("cone", 0.06, 0.3, 6), hornMat, [side * 0.15, 0.35, -0.05]);
      head.add(horn);
    }

    // 嘴
    const mouth = mesh(geo("sphere", 0.15, 8, 6), mat(0x16a085), [0, -0.05, 0.45]);
    mouth.scale.set(1.2, 0.6, 1.0);
    mouth.userData.baseY = -0.05;
    head.add(mouth);
    this.mouth = mouth;

    this.eyePositions = [[0.28, 0.12, 0.25], [-0.28, 0.12, 0.25]];
    body.add(head);

    // 背鳍（沿背部一排）
    for (let i = 0; i < 4; i++) {
      const fin = mesh(geo("cone", 0.12, 0.35, 4), finMat, [0, 0.45 - i * 0.05, -i * 0.5 - 0.3]);
      fin.rotation.x = -0.2;
      body.add(fin);
    }

    // 扁尾巴（最后延伸）
    const tail = new THREE.Group();
    const tailFin = mesh(geo("ico", 0.4, 0), finMat, [0, 0, -0.5]);
    tailFin.scale.set(0.1, 1.2, 1.0);
    tail.add(tailFin);
    tail.position.set(0, 0, -segCount * 0.7 + 0.3);
    this.tail = tail;
    body.add(tail);

    // 两侧鳍状肢（像桨）
    this.legs = [];
    for (const side of [1, -1]) {
      const flipper = mesh(geo("ico", 0.3, 0), finMat, [side * 0.5, -0.1, 0.2]);
      flipper.scale.set(1.5, 0.15, 0.8);
      flipper.rotation.z = side * 0.3;
      body.add(flipper);
      this.legs.push(flipper);
    }

    this.group.add(body);
  }

  // 蜿蜒游泳动画
  customUpdate(dt, t) {
    if (this.hidden) return;
    this.swimPhase += dt * 3;
    // 让每一节身体沿正弦偏移
    for (const { mesh: seg, index } of this.segments) {
      seg.position.x = Math.sin(this.swimPhase - index * 0.6) * 0.15;
    }
    // 头微微跟随摆动
    if (this.head) {
      this.head.rotation.y = Math.sin(this.swimPhase) * 0.15;
    }
    // 鳍肢划动
    if (this.legs.length >= 2) {
      const paddle = Math.sin(this.swimPhase * 2);
      this.legs[0].rotation.z = 0.3 + paddle * 0.3;
      this.legs[1].rotation.z = -0.3 - paddle * 0.3;
    }
  }
}
