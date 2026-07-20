// 游戏②：电鳗深海捉迷藏
// 墨绿暗蓝背景，5 个藏身处（海底洞穴、海藻林、贝壳堆、岩缝、沉船）
// 配角：游动的电鳗（带电弧闪光）

import * as THREE from "../../vendor/three.module.js";
import { HideBaseGame } from "./hideBase.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { Eel } from "../creatures/eel.js";
import { rand, TAU } from "../util.js";

export class HideDeep2Game extends HideBaseGame {
  sceneConfig() {
    return {
      bg: 0x062a1f, // 墨绿暗
      fog: { color: 0x062a1f, density: 0.045 },
      cameraPos: [0, 4.5, 14],
    };
  }

  _setupLighting() {
    // 覆盖父类：更暗，加点绿调
    this.scene.add(new THREE.AmbientLight(0x445544, 0.5));
    const dir = new THREE.DirectionalLight(0x88ccaa, 0.5);
    dir.position.set(3, 12, 4);
    this.scene.add(dir);
    // 一点暖色补光
    const pt = new THREE.PointLight(0xffcc66, 0.4, 25);
    pt.position.set(0, 6, 4);
    this.scene.add(pt);
  }

  buildEnvironment() {
    // 沙地（暗绿）
    const sand = mesh(geo("plane", 60, 40), freshMat(0x1a3326, { roughness: 1 }), [0, 0, 0]);
    sand.rotation.x = -Math.PI / 2;
    this.scene.add(sand);

    // 远处岩石
    for (let i = 0; i < 8; i++) {
      const r = mesh(geo("ico", rand(0.8, 1.5), 0), freshMat(0x0d2618, { roughness: 1 }), [rand(-15, 15), rand(-0.5, 0.5), rand(-12, -4)]);
      r.scale.y = 0.6;
      this.scene.add(r);
    }

    // 电鳗群（2-3 条）
    this.eels = [];
    for (let i = 0; i < 2; i++) {
      const e = new Eel({
        color: 0x1a1a1a,
        bellyColor: 0xf39c12,
        y: rand(3, 6),
        z: -3,
      });
      this.scene.add(e.group);
      this.engine.addUpdatable(e);
      this.eels.push(e);
    }

    // ============ 5 个藏身处（难度递增）============
    const spots = [];
    spots.push(this._makeCaveSpot(-6, 0, 2));
    spots.push(this._makeKelpSpot(-3, 0, 2.5));
    spots.push(this._makeShellSpot(0, 0, 2.5));
    spots.push(this._makeCreviceSpot(3, 0, 2.5));
    spots.push(this._makeShipwreckSpot(6, 0, 2));

    for (const s of spots) this.scene.add(s.group);
    return spots;
  }

  _makeCaveSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 拱形洞穴：两块岩石 + 顶部
    group.add(mesh(geo("ico", 0.9, 0), freshMat(0x2c3e2c, { roughness: 1 }), [-0.8, 0.6, 0]));
    group.add(mesh(geo("ico", 0.9, 0), freshMat(0x2c3e2c, { roughness: 1 }), [0.8, 0.6, 0]));
    group.add(mesh(geo("ico", 0.8, 0), freshMat(0x1e2e1e, { roughness: 1 }), [0, 1.7, 0]));
    // 黑洞口
    group.add(mesh(geo("cyl", 0.6, 0.6, 0.2, 10), mat(0x000000), [0, 0.7, 0.4]));
    return { group, position: [x, 1.2, z], revealed: false };
  }

  _makeKelpSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 一丛海藻（高细圆柱，绿色）
    for (let i = 0; i < 8; i++) {
      const h = rand(2.0, 3.0);
      const kelp = mesh(geo("cyl", 0.05, 0.08, h, 5), freshMat(0x27ae60, { emissive: 0x145a32, emissiveIntensity: 0.2 }), [rand(-0.5, 0.5), h / 2, rand(-0.3, 0.3)]);
      kelp.rotation.z = rand(-0.15, 0.15);
      group.add(kelp);
    }
    // 底部岩石
    group.add(mesh(geo("cyl", 0.8, 1.0, 0.3, 8), mat(0x1a3326), [0, 0.15, 0]));
    return { group, position: [x, 1.2, z], revealed: false };
  }

  _makeShellSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 一堆贝壳（半圆球，彩色）
    const shellColors = [0xffb6c1, 0xffe4b5, 0xe6e6fa, 0xffd700];
    for (let i = 0; i < 7; i++) {
      const s = mesh(
        geo("sphere", rand(0.3, 0.5), 8, 6, 0, TAU, 0, Math.PI / 2),
        freshMat(shellColors[i % shellColors.length]),
        [rand(-0.7, 0.7), 0, rand(-0.4, 0.4)]
      );
      s.rotation.y = rand(0, TAU);
      group.add(s);
    }
    return { group, position: [x, 0.8, z], revealed: false };
  }

  _makeCreviceSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 两块斜立的岩石中间一道缝
    const r1 = mesh(geo("box", 1.2, 2, 0.8), freshMat(0x34495e, { roughness: 1 }), [-0.7, 1, 0]);
    r1.rotation.z = 0.3;
    group.add(r1);
    const r2 = mesh(geo("box", 1.2, 2, 0.8), freshMat(0x34495e, { roughness: 1 }), [0.7, 1, 0]);
    r2.rotation.z = -0.3;
    group.add(r2);
    // 缝隙黑
    group.add(mesh(geo("box", 0.3, 1.5, 0.1), mat(0x000000), [0, 0.9, 0.3]));
    return { group, position: [x, 1.2, z], revealed: false };
  }

  _makeShipwreckSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const hull = mesh(geo("box", 2.5, 1.2, 1.5), freshMat(0x4a3520, { roughness: 1 }), [0, 0.6, 0]);
    hull.rotation.z = -0.25;
    group.add(hull);
    const mast = mesh(geo("cyl", 0.1, 0.12, 1.8, 6), mat(0x3e2c1a), [-0.4, 1.5, 0]);
    mast.rotation.z = 0.5;
    group.add(mast);
    // 船舱破口
    group.add(mesh(geo("box", 0.6, 0.5, 0.1), mat(0x000000), [0.3, 0.7, 0.75]));
    return { group, position: [x, 1.2, z], revealed: false };
  }

  updateEnvironment() {}
}
