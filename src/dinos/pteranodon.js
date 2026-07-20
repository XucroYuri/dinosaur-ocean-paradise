// 翼龙：紫色细身 + 大翅膀（拍动）+ 尖嘴 + 头冠

import * as THREE from "../../vendor/three.module.js";
import { mat, geo, mesh } from "../engine.js";
import { Dino } from "./dino.js";
import { rand } from "../util.js";

export class Pteranodon extends Dino {
  constructor(opts = {}) {
    super({
      color: 0xa55eea,   // 紫色
      scale: 1,
      ...opts,
    });
    this.wingPhase = rand(0, Math.PI * 2);
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const wingMat = mat(0x9b59b6);
    const beakMat = mat(0xf39c12);

    // 身体（细长流线型）
    const body = mesh(geo("sphere", 0.5, 10, 8), bodyMat, [0, 1, 0]);
    body.scale.set(0.9, 1.0, 1.8);
    this.body = body;
    this.group.add(body);

    // 头 + 尖嘴 + 头冠
    const head = new THREE.Group();
    head.position.set(0, 1.4, 1.1);
    this.head = head;

    const skull = mesh(geo("sphere", 0.35, 10, 8), bodyMat, [0, 0, 0]);
    skull.scale.set(0.9, 1.0, 1.2);
    head.add(skull);

    // 长尖嘴（喙）
    const beak = mesh(geo("cone", 0.12, 0.7, 8), beakMat, [0, -0.05, 0.55]);
    beak.rotation.x = Math.PI / 2;
    head.add(beak);

    // 头冠（向后长）
    const crest = mesh(geo("cone", 0.15, 0.6, 8), bodyMat, [0, 0.25, -0.3]);
    crest.rotation.x = -Math.PI / 3;
    head.add(crest);

    // 嘴（用下半喙表示）
    const mouth = mesh(geo("sphere", 0.08, 6, 6), beakMat, [0, -0.1, 0.4]);
    mouth.scale.set(1.5, 0.5, 1.2);
    mouth.userData.baseY = -0.1;
    head.add(mouth);
    this.mouth = mouth;

    this.eyePositions = [[0.22, 0.1, 0.18], [-0.22, 0.1, 0.18]];
    this.group.add(head);

    // 大翅膀（左右，会拍动）
    this.wings = [];
    const wingGeo = geo("ico", 0.6, 0);
    for (const side of [1, -1]) {
      const wing = new THREE.Group();
      // 翅膀用扁三角片
      const wingMesh = mesh(wingGeo, wingMat, [0, 0, 0]);
      wingMesh.scale.set(0.2, 1.0, 2.5);
      wingMesh.rotation.y = side * 0.3;
      wing.add(wingMesh);
      wing.position.set(side * 0.4, 1.0, 0);
      this.group.add(wing);
      this.wings.push({ group: wing, side });
    }

    // 两条小短腿
    this.legs = [];
    const legMat = mat(0x6c3483);
    for (const side of [1, -1]) {
      const leg = mesh(geo("cyl", 0.06, 0.08, 0.4, 6), legMat, [side * 0.2, 0.2, -0.2]);
      this.group.add(leg);
      this.legs.push(leg);
    }
  }

  // 翼龙自定义动画：翅膀拍动
  customUpdate(dt) {
    if (this.hidden) return;
    this.wingPhase += dt * 6;
    const flap = Math.sin(this.wingPhase) * 0.6;
    for (const { group, side } of this.wings) {
      group.rotation.z = side * (0.3 - flap);
    }
  }
}
