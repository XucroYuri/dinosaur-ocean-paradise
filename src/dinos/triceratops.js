// 三角龙 — 全新 Three.js 程序化建模
// 圆胖身体 + 大颈盾 + 三只角 + 四条腿 + 尾巴，全部由几何体搭建。

import * as THREE from "../../vendor/three.module.js";
import { mat, geo, mesh } from "../engine.js";
import { Dino } from "./dino.js";

export class Triceratops extends Dino {
  constructor(opts = {}) {
    super({
      color: 0x26de81,
      bellyColor: 0xfeca57,
      scale: 1,
      ...opts,
    });
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const bellyMat = mat(this.bellyColor);
    const hornMat = mat(0xf5f5dc);
    const beakMat = mat(0x8b4513);
    const darkMat = mat(0x1e8449);

    // 主体
    const body = mesh(geo("sphere", 1, 14, 12), bodyMat, [0, 1, 0]);
    body.scale.set(1.25, 1.1, 1.5);
    this.body = body;
    this.group.add(body);

    // 肚皮
    const belly = mesh(geo("sphere", 0.85, 12, 10), bellyMat, [0, 0.65, 0.25]);
    belly.scale.set(0.95, 0.7, 1.1);
    this.group.add(belly);

    // 头
    const head = new THREE.Group();
    head.position.set(0, 1.7, 1.15);
    this.head = head;

    const skull = mesh(geo("sphere", 0.55, 12, 10), bodyMat, [0, 0, 0]);
    skull.scale.set(1.1, 0.95, 1.15);
    head.add(skull);

    // 大颈盾（后方扇形 + 边缘小角）
    const frill = mesh(geo("ico", 0.85, 1), bodyMat, [0, 0.28, -0.5]);
    frill.scale.set(1.35, 1.15, 0.25);
    head.add(frill);
    for (let i = 0; i < 6; i++) {
      const angle = -Math.PI / 2 + (i / 5) * Math.PI;
      const spike = mesh(
        geo("cone", 0.06, 0.25, 6),
        hornMat,
        [Math.cos(angle) * 0.85, 0.28 + Math.sin(angle) * 0.55, -0.55]
      );
      spike.rotation.z = -Math.cos(angle) * 0.4;
      head.add(spike);
    }

    // 三只角
    const noseHorn = mesh(geo("cone", 0.12, 0.5, 8), hornMat, [0, 0.32, 0.6]);
    noseHorn.rotation.x = 0.35;
    head.add(noseHorn);
    for (const side of [1, -1]) {
      const browHorn = mesh(geo("cone", 0.15, 0.7, 8), hornMat, [side * 0.3, 0.35, 0.4]);
      browHorn.rotation.x = 0.25;
      browHorn.rotation.z = side * 0.15;
      head.add(browHorn);
    }

    // 嘴（喙）
    const mouth = mesh(geo("sphere", 0.22, 8, 6), beakMat, [0, -0.12, 0.55]);
    mouth.scale.set(1.2, 0.55, 0.8);
    mouth.userData.baseY = -0.12;
    head.add(mouth);
    this.mouth = mouth;

    this.eyePositions = [[0.3, 0.16, 0.34], [-0.3, 0.16, 0.34]];
    this.group.add(head);

    // 四条腿（带脚趾）
    this.legs = [];
    const legPositions = [[0.55, 0.2, 0.55], [-0.55, 0.2, 0.55], [0.55, 0.2, -0.55], [-0.55, 0.2, -0.55]];
    for (const [x, y, z] of legPositions) {
      const leg = mesh(geo("cyl", 0.2, 0.24, 0.45, 8), darkMat, [x, y + 0.22, z]);
      this.group.add(leg);
      this.legs.push(leg);
      for (const side of [1, -1]) {
        const toe = mesh(geo("sphere", 0.08, 6, 5), darkMat, [x + side * 0.12, y, z + 0.16]);
        this.group.add(toe);
      }
    }

    // 尾巴（两节，末端变细）
    const tail = new THREE.Group();
    const tail1 = mesh(geo("cone", 0.32, 0.9, 8), bodyMat, [0, 1.15, -0.6]);
    tail1.rotation.x = Math.PI / 2.4;
    tail.add(tail1);
    const tail2 = mesh(geo("cone", 0.18, 0.7, 8), bodyMat, [0, 0.85, -1.35]);
    tail2.rotation.x = Math.PI / 2.4;
    tail.add(tail2);
    tail.position.set(0, 0.8, -0.8);
    this.tail = tail;
    this.group.add(tail);
  }
}
