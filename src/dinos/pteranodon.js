// 翼龙 — 全新 Three.js 程序化建模
// 流线身体 + 大而灵活的膜翼 + 尖嘴 + 头冠，全部由几何体搭建。

import * as THREE from "../../vendor/three.module.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { Dino } from "./dino.js";
import { rand } from "../util.js";

export class Pteranodon extends Dino {
  constructor(opts = {}) {
    super({
      color: 0xa55eea,
      scale: 1,
      ...opts,
    });
    this.wingPhase = rand(0, Math.PI * 2);
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const wingMat = mat(0x9b59b6);
    const beakMat = mat(0xf39c12);
    const darkMat = mat(0x6c3483);

    // 身体
    const body = mesh(geo("sphere", 0.55, 12, 10), bodyMat, [0, 1, 0]);
    body.scale.set(0.9, 1.0, 1.9);
    this.body = body;
    this.group.add(body);

    // 胸腹
    const belly = mesh(geo("sphere", 0.4, 10, 8), freshMat(0xd2b4de), [0, 0.75, 0.25]);
    belly.scale.set(0.8, 0.6, 1.2);
    this.group.add(belly);

    // 头 + 尖嘴 + 头冠
    const head = new THREE.Group();
    head.position.set(0, 1.45, 1.25);
    this.head = head;

    const skull = mesh(geo("sphere", 0.38, 12, 10), bodyMat, [0, 0, 0]);
    skull.scale.set(0.9, 1.0, 1.2);
    head.add(skull);

    // 长尖嘴（上下喙）
    const upperBeak = mesh(geo("cone", 0.1, 0.9, 8), beakMat, [0, 0.05, 0.6]);
    upperBeak.rotation.x = Math.PI / 2;
    head.add(upperBeak);
    const lowerBeak = mesh(geo("cone", 0.07, 0.6, 6), beakMat, [0, -0.08, 0.45]);
    lowerBeak.rotation.x = Math.PI / 2;
    head.add(lowerBeak);

    // 头冠（向后）
    const crest = mesh(geo("cone", 0.14, 0.8, 8), bodyMat, [0, 0.28, -0.35]);
    crest.rotation.x = -Math.PI / 3.2;
    head.add(crest);

    const mouth = lowerBeak;
    mouth.userData.baseY = -0.08;
    this.mouth = mouth;

    this.eyePositions = [[0.24, 0.1, 0.2], [-0.24, 0.1, 0.2]];
    this.group.add(head);

    // 大翅膀（膜状，带指骨）
    this.wings = [];
    const wingGroupMat = wingMat;
    for (const side of [1, -1]) {
      const wing = new THREE.Group();
      // 主翼膜：用压扁的圆锥形
      const membrane = mesh(geo("cone", 0.7, 2.6, 3, 1), wingGroupMat, [side * 0.9, 0.15, 0]);
      membrane.scale.set(0.22, 1.0, 1.8);
      membrane.rotation.y = side * 0.35;
      membrane.rotation.z = side * 0.1;
      wing.add(membrane);
      // 翼指骨
      const bone = mesh(geo("cyl", 0.04, 0.05, 2.0, 5), darkMat, [side * 0.7, 0.3, 0]);
      bone.rotation.z = side * 0.25;
      wing.add(bone);
      wing.position.set(side * 0.35, 1.1, 0);
      this.group.add(wing);
      this.wings.push({ group: wing, side });
    }

    // 后肢
    this.legs = [];
    for (const side of [1, -1]) {
      const leg = mesh(geo("cyl", 0.06, 0.08, 0.45, 6), darkMat, [side * 0.2, 0.25, -0.25]);
      this.group.add(leg);
      this.legs.push(leg);
    }
  }

  customUpdate(dt) {
    if (this.hidden) return;
    this.wingPhase += dt * 6;
    const flap = Math.sin(this.wingPhase) * 0.6;
    for (const { group, side } of this.wings) {
      group.rotation.z = side * (0.35 - flap);
      group.rotation.x = Math.sin(this.wingPhase * 0.8) * 0.12;
    }
  }
}
