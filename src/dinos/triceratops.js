// 三角龙：圆胖绿身体 + 大头盾 + 3 只角 + 短腿

import * as THREE from "../../vendor/three.module.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { Dino } from "./dino.js";

export class Triceratops extends Dino {
  constructor(opts = {}) {
    super({
      color: 0x26de81,        // 绿色
      bellyColor: 0xfeca57,   // 黄肚皮
      scale: 1,
      ...opts,
    });
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const bellyMat = mat(this.bellyColor);
    const hornMat = mat(0xf5f5dc); // 米黄色角
    const beakMat = mat(0x8b4513); // 棕色嘴

    // 身体（圆胖）
    const body = mesh(geo("sphere", 1, 12, 10), bodyMat, [0, 1, 0]);
    body.scale.set(1.2, 1.1, 1.4);
    this.body = body;
    this.group.add(body);

    // 肚皮（浅色前片）
    const belly = mesh(geo("sphere", 0.9, 10, 8), bellyMat, [0, 0.7, 0.2]);
    belly.scale.set(0.9, 0.7, 1.0);
    this.group.add(belly);

    // 头（含头盾、角、眼睛）
    const head = new THREE.Group();
    head.position.set(0, 1.6, 1.0);
    this.head = head;

    // 头本体
    const skull = mesh(geo("sphere", 0.55, 10, 8), bodyMat, [0, 0, 0]);
    skull.scale.set(1.1, 0.9, 1.1);
    head.add(skull);

    // 头盾（大圆扇在头后）
    const frill = mesh(geo("ico", 0.8, 0), bodyMat, [0, 0.25, -0.45]);
    frill.scale.set(1.3, 1.1, 0.3);
    head.add(frill);

    // 三只角
    const noseHorn = mesh(geo("cone", 0.1, 0.4, 8), hornMat, [0, 0.35, 0.55]);
    noseHorn.rotation.x = 0.3;
    head.add(noseHorn);
    const browHornL = mesh(geo("cone", 0.12, 0.55, 8), hornMat, [0.25, 0.3, 0.35]);
    browHornL.rotation.x = 0.2;
    head.add(browHornL);
    const browHornR = mesh(geo("cone", 0.12, 0.55, 8), hornMat, [-0.25, 0.3, 0.35]);
    browHornR.rotation.x = 0.2;
    head.add(browHornR);

    // 嘴（喙）
    const mouth = mesh(geo("sphere", 0.2, 8, 6), beakMat, [0, -0.1, 0.5]);
    mouth.scale.set(1.2, 0.6, 0.8);
    mouth.userData.baseY = -0.1;
    head.add(mouth);
    this.mouth = mouth;

    // 眼睛位置
    this.eyePositions = [[0.28, 0.15, 0.32], [-0.28, 0.15, 0.32]];
    this.group.add(head);

    // 四条短腿
    this.legs = [];
    const legMat = mat(0x1e8449);
    const legPositions = [[0.5, 0.2, 0.5], [-0.5, 0.2, 0.5], [0.5, 0.2, -0.5], [-0.5, 0.2, -0.5]];
    for (const [x, y, z] of legPositions) {
      const leg = mesh(geo("cyl", 0.18, 0.22, 0.4, 8), legMat, [x, y, z]);
      this.group.add(leg);
      this.legs.push(leg);
    }

    // 尾巴（圆锥向后下）
    const tail = new THREE.Group();
    const tailSeg1 = mesh(geo("cone", 0.3, 0.8, 8), bodyMat, [0, 1.1, -0.3]);
    tailSeg1.rotation.x = Math.PI / 2.5;
    tail.add(tailSeg1);
    const tailSeg2 = mesh(geo("cone", 0.15, 0.6, 8), bodyMat, [0, 0.9, -1.0]);
    tailSeg2.rotation.x = Math.PI / 2.5;
    tail.add(tailSeg2);
    tail.position.set(0, 0.9, -0.9);
    this.tail = tail;
    this.group.add(tail);
  }
}
