// 全新 Three.js 程序化建模：更多恐龙种类
// 完全使用 Three.js 几何体搭建，不依赖任何外部 GLB 模型。

import * as THREE from "../../vendor/three.module.js";
import { mat, geo, mesh } from "../engine.js";
import { Dino } from "./dino.js";

// ---------- 霸王龙 ----------
export class Trex extends Dino {
  constructor(opts = {}) {
    super({
      color: 0x6d8b3a,
      bellyColor: 0xc8a06a,
      scale: 1,
      ...opts,
    });
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const bellyMat = mat(this.bellyColor);
    const darkMat = mat(0x3e2723);
    const toothMat = mat(0xffffff);

    const body = new THREE.Group();
    body.position.set(0, 1, 0);
    this.body = body;

    // 胸腔
    const chest = mesh(geo("sphere", 0.75, 12, 10), bodyMat, [0, 0.15, 0.1]);
    chest.scale.set(1.15, 0.95, 1.2);
    body.add(chest);

    // 粗壮后腿
    this.legs = [];
    for (const side of [1, -1]) {
      const legGroup = new THREE.Group();
      const thigh = mesh(geo("sphere", 0.32, 10, 8), bodyMat, [side * 0.38, 0.15, 0]);
      thigh.scale.set(0.8, 1.1, 0.9);
      legGroup.add(thigh);
      const foot = mesh(geo("box", 0.3, 0.16, 0.5), darkMat, [side * 0.38, -0.15, 0.12]);
      legGroup.add(foot);
      body.add(legGroup);
      this.legs.push(legGroup);
    }

    // 头（大）
    const head = new THREE.Group();
    head.position.set(0, 0.95, 1.1);
    this.head = head;

    const skull = mesh(geo("sphere", 0.5, 12, 10), bodyMat, [0, 0, 0]);
    skull.scale.set(1.05, 0.85, 1.2);
    head.add(skull);

    // 上颚
    const upperJaw = mesh(geo("box", 0.5, 0.25, 0.7), bodyMat, [0, -0.05, 0.55]);
    upperJaw.rotation.x = -0.15;
    head.add(upperJaw);

    // 牙齿
    for (let i = 0; i < 4; i++) {
      const tooth = mesh(geo("cone", 0.04, 0.12, 4), toothMat, [-0.16 + i * 0.1, -0.22, 0.65]);
      tooth.rotation.x = Math.PI;
      head.add(tooth);
      const tooth2 = mesh(geo("cone", 0.04, 0.12, 4), toothMat, [0.16 - i * 0.1, -0.22, 0.65]);
      tooth2.rotation.x = Math.PI;
      head.add(tooth2);
    }

    // 小短手
    for (const side of [1, -1]) {
      const arm = mesh(geo("box", 0.14, 0.14, 0.5), bodyMat, [side * 0.45, 0.1, 0.35]);
      arm.rotation.x = 0.6;
      arm.rotation.z = side * 0.3;
      body.add(arm);
    }

    // 尾巴
    const tail = new THREE.Group();
    const tailSeg = mesh(geo("cone", 0.45, 1.4, 8), bodyMat, [0, 0.1, -0.7]);
    tailSeg.rotation.x = Math.PI / 2.2;
    tail.add(tailSeg);
    tail.position.set(0, 0.2, -0.6);
    this.tail = tail;
    body.add(tail);

    this.eyePositions = [[0.32, 0.1, 0.28], [-0.32, 0.1, 0.28]];
    this.mouth = upperJaw;
    body.add(head);
    this.group.add(body);
  }
}

// ---------- 剑龙 ----------
export class Stegosaurus extends Dino {
  constructor(opts = {}) {
    super({
      color: 0x8e7cc3,
      bellyColor: 0xd7bde2,
      scale: 1,
      ...opts,
    });
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const bellyMat = mat(this.bellyColor);
    const plateMat = mat(0xf39c12);

    const body = mesh(geo("sphere", 1, 14, 10), bodyMat, [0, 1, 0]);
    body.scale.set(1.3, 0.9, 1.8);
    this.body = body;
    this.group.add(body);

    // 背部骨板
    for (let i = 0; i < 5; i++) {
      const plate = mesh(geo("cone", 0.35 - i * 0.04, 0.8 - i * 0.1, 4), plateMat, [-0.5 + i * 0.28, 1.65 - i * 0.05, -0.2]);
      plate.rotation.z = 0.15;
      this.group.add(plate);
      const plateR = mesh(geo("cone", 0.35 - i * 0.04, 0.8 - i * 0.1, 4), plateMat, [-0.5 + i * 0.28, 1.65 - i * 0.05, 0.2]);
      plateR.rotation.z = -0.15;
      this.group.add(plateR);
    }

    // 头
    const head = new THREE.Group();
    head.position.set(0, 1.5, 1.3);
    this.head = head;
    const skull = mesh(geo("sphere", 0.4, 10, 8), bodyMat, [0, 0, 0]);
    skull.scale.set(0.9, 0.8, 1.1);
    head.add(skull);
    const mouth = mesh(geo("sphere", 0.14, 8, 6), bellyMat, [0, -0.12, 0.35]);
    mouth.scale.set(1.2, 0.6, 0.8);
    this.mouth = mouth;
    head.add(mouth);
    this.eyePositions = [[0.22, 0.08, 0.22], [-0.22, 0.08, 0.22]];
    this.group.add(head);

    // 四条腿
    this.legs = [];
    for (const [x, z] of [[0.6, 0.5], [-0.6, 0.5], [0.6, -0.4], [-0.6, -0.4]]) {
      const leg = mesh(geo("cyl", 0.16, 0.2, 0.7, 8), bodyMat, [x, 0.35, z]);
      this.group.add(leg);
      this.legs.push(leg);
    }

    // 尾刺
    const tail = new THREE.Group();
    const tailSeg = mesh(geo("cone", 0.3, 1.2, 8), bodyMat, [0, 0.9, -1.2]);
    tailSeg.rotation.x = Math.PI / 2.4;
    tail.add(tailSeg);
    for (const side of [1, -1]) {
      const spike = mesh(geo("cone", 0.08, 0.4, 6), plateMat, [side * 0.15, 1.0, -1.6]);
      spike.rotation.z = side * 0.5;
      tail.add(spike);
    }
    this.tail = tail;
    this.group.add(tail);
  }
}

// ---------- 迷惑龙（梁龙） ----------
export class Apatosaurus extends Dino {
  constructor(opts = {}) {
    super({
      color: 0x7f8c8d,
      bellyColor: 0xbdc3c7,
      scale: 1,
      ...opts,
    });
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const bellyMat = mat(this.bellyColor);

    const body = mesh(geo("sphere", 1, 14, 10), bodyMat, [0, 1, 0]);
    body.scale.set(1.4, 1.0, 1.8);
    this.body = body;
    this.group.add(body);

    // 长脖子
    const neck = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const seg = mesh(geo("sphere", 0.35 - i * 0.05, 8, 6), bodyMat, [0, 0.4 + i * 0.3, 0.9 + i * 0.45]);
      seg.scale.set(0.7, 0.8, 1.0);
      neck.add(seg);
    }
    neck.position.set(0, 0.9, 0.4);
    this.group.add(neck);

    // 小头
    const head = new THREE.Group();
    head.position.set(0, 1.5, 2.1);
    this.head = head;
    const skull = mesh(geo("sphere", 0.28, 10, 8), bodyMat, [0, 0, 0]);
    skull.scale.set(0.9, 0.8, 1.2);
    head.add(skull);
    const mouth = mesh(geo("sphere", 0.1, 6, 6), bellyMat, [0, -0.08, 0.28]);
    this.mouth = mouth;
    head.add(mouth);
    this.eyePositions = [[0.16, 0.05, 0.15], [-0.16, 0.05, 0.15]];
    neck.add(head);

    // 四条柱状腿
    this.legs = [];
    for (const [x, z] of [[0.55, 0.45], [-0.55, 0.45], [0.55, -0.5], [-0.55, -0.5]]) {
      const leg = mesh(geo("cyl", 0.18, 0.24, 0.9, 8), bodyMat, [x, 0.45, z]);
      this.group.add(leg);
      this.legs.push(leg);
    }

    // 长尾巴
    const tail = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const seg = mesh(geo("sphere", 0.4 - i * 0.06, 8, 6), bodyMat, [0, 0.85 - i * 0.1, -1.0 - i * 0.6]);
      seg.scale.set(0.8, 0.7, 1.0);
      tail.add(seg);
    }
    this.tail = tail;
    this.group.add(tail);
  }
}

// ---------- 迅猛龙 ----------
export class Velociraptor extends Dino {
  constructor(opts = {}) {
    super({
      color: 0xe67e22,
      bellyColor: 0xf5cba7,
      scale: 1,
      ...opts,
    });
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const bellyMat = mat(this.bellyColor);
    const clawMat = mat(0xffffff);

    const body = mesh(geo("sphere", 0.7, 12, 10), bodyMat, [0, 1.1, 0]);
    body.scale.set(0.9, 0.9, 1.6);
    this.body = body;
    this.group.add(body);

    // 头（长吻）
    const head = new THREE.Group();
    head.position.set(0, 1.7, 1.2);
    this.head = head;
    const skull = mesh(geo("sphere", 0.32, 10, 8), bodyMat, [0, 0, 0]);
    skull.scale.set(0.8, 0.8, 1.2);
    head.add(skull);
    const snout = mesh(geo("box", 0.26, 0.18, 0.5), bodyMat, [0, -0.04, 0.4]);
    head.add(snout);
    const mouth = mesh(geo("box", 0.22, 0.08, 0.3), bellyMat, [0, -0.12, 0.35]);
    this.mouth = mouth;
    head.add(mouth);
    this.eyePositions = [[0.2, 0.08, 0.18], [-0.2, 0.08, 0.18]];
    this.group.add(head);

    // 前肢（小）
    for (const side of [1, -1]) {
      const arm = mesh(geo("box", 0.1, 0.1, 0.35), bodyMat, [side * 0.35, 1.0, 0.45]);
      arm.rotation.x = 0.5;
      arm.rotation.z = side * 0.3;
      this.group.add(arm);
    }

    // 后腿 + 大爪
    this.legs = [];
    for (const side of [1, -1]) {
      const leg = mesh(geo("cyl", 0.1, 0.14, 0.7, 6), bodyMat, [side * 0.28, 0.35, 0.1]);
      this.group.add(leg);
      const claw = mesh(geo("cone", 0.06, 0.25, 6), clawMat, [side * 0.28, 0.05, 0.32]);
      claw.rotation.x = Math.PI / 2.5;
      this.group.add(claw);
      this.legs.push(leg);
    }

    // 长尾
    const tail = new THREE.Group();
    const tailSeg = mesh(geo("cone", 0.28, 1.4, 8), bodyMat, [0, 1.2, -0.9]);
    tailSeg.rotation.x = Math.PI / 2.3;
    tail.add(tailSeg);
    this.tail = tail;
    this.group.add(tail);
  }
}

// ---------- 副栉龙 ----------
export class Parasaurolophus extends Dino {
  constructor(opts = {}) {
    super({
      color: 0x48c9b0,
      bellyColor: 0xa3e4d7,
      scale: 1,
      ...opts,
    });
  }

  buildBody() {
    const bodyMat = mat(this.color);
    const bellyMat = mat(this.bellyColor);

    const body = mesh(geo("sphere", 0.9, 14, 10), bodyMat, [0, 1, 0]);
    body.scale.set(1.2, 1.0, 1.6);
    this.body = body;
    this.group.add(body);

    // 头 + 冠
    const head = new THREE.Group();
    head.position.set(0, 1.6, 1.1);
    this.head = head;
    const skull = mesh(geo("sphere", 0.38, 10, 8), bodyMat, [0, 0, 0]);
    skull.scale.set(0.9, 0.85, 1.1);
    head.add(skull);
    const crest = mesh(geo("cone", 0.12, 0.9, 8), bodyMat, [0, 0.45, -0.15]);
    crest.rotation.x = -0.6;
    head.add(crest);
    const mouth = mesh(geo("sphere", 0.12, 8, 6), bellyMat, [0, -0.12, 0.4]);
    mouth.scale.set(1.3, 0.6, 0.9);
    this.mouth = mouth;
    head.add(mouth);
    this.eyePositions = [[0.22, 0.08, 0.22], [-0.22, 0.08, 0.22]];
    this.group.add(head);

    // 四肢
    this.legs = [];
    for (const [x, z] of [[0.5, 0.45], [-0.5, 0.45], [0.5, -0.45], [-0.5, -0.45]]) {
      const leg = mesh(geo("cyl", 0.15, 0.2, 0.8, 8), bodyMat, [x, 0.4, z]);
      this.group.add(leg);
      this.legs.push(leg);
    }

    // 尾
    const tail = new THREE.Group();
    const tailSeg = mesh(geo("cone", 0.35, 1.2, 8), bodyMat, [0, 1.0, -0.9]);
    tailSeg.rotation.x = Math.PI / 2.3;
    tail.add(tailSeg);
    this.tail = tail;
    this.group.add(tail);
  }
}
