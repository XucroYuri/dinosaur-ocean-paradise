// 游戏③：小鱼海底捉迷藏
// 明亮青蓝、阳光透射，6 个藏身处（彩色珊瑚、海草、礁石、沉船、贝壳、洞穴）
// 配角：成群彩色小鱼游来游去

import * as THREE from "../../vendor/three.module.js";
import { HideBaseGame } from "./hideBase.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { FishSchool } from "../creatures/fishSchool.js";
import { rand, TAU } from "../util.js";

export class HideShallowGame extends HideBaseGame {
  sceneConfig() {
    return {
      bg: 0x1ca3a8, // 明亮青蓝
      fog: { color: 0x1ca3a8, density: 0.025 },
      cameraPos: [0, 4, 14],
    };
  }

  _setupLighting() {
    // 明亮，模拟阳光透射
    this.scene.add(new THREE.AmbientLight(0xb0e0ff, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 1.0);
    dir.position.set(2, 15, 3);
    this.scene.add(dir);
    // 几束"光柱"点光
    for (let i = 0; i < 3; i++) {
      const pt = new THREE.PointLight(0xffffff, 0.5, 20);
      pt.position.set(rand(-6, 6), 10, rand(-2, 2));
      this.scene.add(pt);
    }
  }

  buildEnvironment() {
    // 沙地（亮沙色）
    const sand = mesh(geo("plane", 60, 40), freshMat(0xf5d98b, { roughness: 1 }), [0, 0, 0]);
    sand.rotation.x = -Math.PI / 2;
    this.scene.add(sand);

    // 远处珊瑚装饰
    for (let i = 0; i < 10; i++) {
      const c = mat([0xff6b6b, 0x4ecdc4, 0xffe66d, 0xff8c42][i % 4]);
      const deco = mesh(geo("cone", rand(0.3, 0.6), rand(1, 2), 6), c, [rand(-14, 14), rand(0.5, 1), rand(-12, -3)]);
      this.scene.add(deco);
    }

    // 小鱼群（2 群）
    this.schools = [];
    for (let i = 0; i < 2; i++) {
      const s = new FishSchool({
        count: 10,
        x: rand(-3, 3),
        y: rand(3, 5),
        z: -2,
      });
      this.scene.add(s.group);
      this.engine.addUpdatable(s);
      this.schools.push(s);
    }

    // 阳光光柱（半透明竖片）
    for (let i = 0; i < 4; i++) {
      const beam = mesh(
        geo("plane", 1.5, 15),
        freshMat(0xffffff, { transparent: true, opacity: 0.08, emissive: 0xffffff, emissiveIntensity: 0.3 }),
        [rand(-8, 8), 7, rand(-6, 0)]
      );
      beam.rotation.x = -0.2;
      this.scene.add(beam);
    }

    // ============ 6 个藏身处（最多）============
    const spots = [];
    spots.push(this._makeColorCoralSpot(-7, 0, 2));
    spots.push(this._makeSeagrassSpot(-4.2, 0, 2.5));
    spots.push(this._makeReefSpot(-1.4, 0, 2.5));
    spots.push(this._makeShipwreckSpot(1.4, 0, 2.5));
    spots.push(this._makeShellPileSpot(4.2, 0, 2.5));
    spots.push(this._makeCaveSpot(7, 0, 2));

    for (const s of spots) this.scene.add(s.group);
    return spots;
  }

  _makeColorCoralSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const colors = [0xff6b6b, 0x4ecdc4, 0xffe66d, 0xa78bfa];
    for (let i = 0; i < 6; i++) {
      const branch = mesh(geo("cone", rand(0.15, 0.3), rand(1.0, 1.8), 6), freshMat(colors[i % colors.length], { emissive: colors[i % colors.length], emissiveIntensity: 0.15 }), [rand(-0.5, 0.5), rand(0.5, 1.0), rand(-0.4, 0.4)]);
      group.add(branch);
    }
    group.add(mesh(geo("cyl", 0.9, 1.1, 0.3, 8), mat(0xe0c068), [0, 0.15, 0]));
    return { group, position: [x, 1.0, z], revealed: false };
  }

  _makeSeagrassSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 底座岩石（让点击目标更大更实体，避免只点细草叶落空）
    group.add(mesh(geo("cyl", 0.8, 1.0, 0.3, 8), freshMat(0x1a8a4a, { roughness: 1 }), [0, 0.15, 0]));
    for (let i = 0; i < 10; i++) {
      const h = rand(1.5, 2.5);
      const blade = mesh(geo("cyl", 0.06, 0.1, h, 5), freshMat(0x2ecc71), [rand(-0.5, 0.5), h / 2 + 0.3, rand(-0.3, 0.3)]);
      blade.rotation.z = rand(-0.2, 0.2);
      group.add(blade);
    }
    return { group, position: [x, 1.0, z], revealed: false };
  }

  _makeReefSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const rocks = [[-0.6, 0.4, 0, 0.7], [0.5, 0.5, 0.2, 0.8], [0, 0.6, -0.3, 0.6], [0.2, 1.4, 0, 0.5]];
    for (const [rx, ry, rz, r] of rocks) {
      group.add(mesh(geo("ico", r, 0), freshMat(0xff9966, { roughness: 1 }), [rx, ry, rz]));
    }
    return { group, position: [x, 1.2, z], revealed: false };
  }

  _makeShipwreckSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const hull = mesh(geo("box", 2.2, 1.0, 1.4), freshMat(0x6d4c2e, { roughness: 1 }), [0, 0.5, 0]);
    hull.rotation.z = 0.2;
    group.add(hull);
    const mast = mesh(geo("cyl", 0.1, 0.12, 1.6, 6), mat(0x553d22), [0.4, 1.3, 0]);
    mast.rotation.z = -0.3;
    group.add(mast);
    group.add(mesh(geo("box", 0.5, 0.4, 0.1), mat(0x000000), [-0.2, 0.6, 0.7]));
    return { group, position: [x, 1.0, z], revealed: false };
  }

  _makeShellPileSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const colors = [0xffd1dc, 0xffe4c4, 0xe0ffff, 0xfffacd, 0xffb6c1];
    for (let i = 0; i < 8; i++) {
      const s = mesh(geo("sphere", rand(0.25, 0.45), 8, 6, 0, TAU, 0, Math.PI / 2), freshMat(colors[i % colors.length]), [rand(-0.6, 0.6), rand(0, 0.4), rand(-0.4, 0.4)]);
      s.rotation.y = rand(0, TAU);
      group.add(s);
    }
    return { group, position: [x, 0.7, z], revealed: false };
  }

  _makeCaveSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.add(mesh(geo("ico", 0.9, 0), freshMat(0x8b7355, { roughness: 1 }), [-0.8, 0.6, 0]));
    group.add(mesh(geo("ico", 0.9, 0), freshMat(0x8b7355, { roughness: 1 }), [0.8, 0.6, 0]));
    group.add(mesh(geo("ico", 0.8, 0), freshMat(0x6b5b3e, { roughness: 1 }), [0, 1.6, 0]));
    group.add(mesh(geo("cyl", 0.55, 0.55, 0.2, 10), mat(0x000000), [0, 0.7, 0.4]));
    return { group, position: [x, 1.2, z], revealed: false };
  }

  updateEnvironment() {}
}
