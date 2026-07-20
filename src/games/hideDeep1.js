// 游戏①：管水母深海捉迷藏
// 深蓝紫黑的深海背景，4 个深海藏身处（珊瑚洞、岩石、海葵、沉船）
// 配角：漂浮发光的管水母

import * as THREE from "../../vendor/three.module.js";
import { HideBaseGame } from "./hideBase.js";
import { mat, freshMat, geo, mesh } from "../engine.js";
import { Siphonophore } from "../creatures/siphonophore.js";
import { rand, TAU } from "../util.js";

export class HideDeep1Game extends HideBaseGame {
  sceneConfig() {
    return {
      bg: 0x0a0a2e, // 深邃紫黑
      fog: { color: 0x0a0a2e, density: 0.05 },
      cameraPos: [0, 4, 14],
    };
  }

  buildEnvironment() {
    // 沙地（深色）
    const sand = mesh(
      geo("plane", 60, 40),
      freshMat(0x1a1a3a, { roughness: 1 }),
      [0, 0, 0]
    );
    sand.rotation.x = -Math.PI / 2;
    this.scene.add(sand);

    // 远处几个深海岩石装饰
    for (let i = 0; i < 8; i++) {
      const r = mesh(
        geo("ico", rand(0.8, 1.6), 0),
        freshMat(0x16213e, { roughness: 1 }),
        [rand(-15, 15), rand(-0.5, 0.5), rand(-12, -4)]
      );
      r.scale.y = 0.6;
      this.scene.add(r);
    }

    // 管水母群（配角）
    this.siphonophores = [];
    const colors = [0xff77ff, 0x77ffff, 0xffaa44, 0xaa77ff];
    for (let i = 0; i < 4; i++) {
      const s = new Siphonophore({
        color: colors[i],
        glowColor: colors[i],
        x: rand(-8, 8),
        y: rand(4, 9),
        z: rand(-6, -2),
      });
      this.scene.add(s.group);
      this.engine.addUpdatable(s);
      this.siphonophores.push(s);
    }

    // ============ 4 个藏身处 ============
    const spots = [];

    // ① 深海珊瑚（紫色发光）
    spots.push(this._makeCoralSpot(-5, 0, 2, 0xaa44ff));
    // ② 岩石洞
    spots.push(this._makeRockSpot(-1.5, 0, 2.5));
    // ③ 海葵丛
    spots.push(this._makeAnemoneSpot(2, 0, 2.5));
    // ④ 沉船（破船舱）
    spots.push(this._makeShipwreckSpot(5.5, 0, 2));

    for (const s of spots) this.scene.add(s.group);
    return spots;
  }

  // —— 藏身处工厂 ——

  _makeCoralSpot(x, y, z, color) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 几根珊瑚枝（圆锥）
    for (let i = 0; i < 5; i++) {
      const h = rand(1.2, 2.2);
      const branch = mesh(
        geo("cone", rand(0.2, 0.35), h, 6),
        freshMat(color, { emissive: color, emissiveIntensity: 0.3 }),
        [rand(-0.5, 0.5), h / 2, rand(-0.4, 0.4)]
      );
      group.add(branch);
    }
    // 底座岩石
    group.add(mesh(geo("cyl", 1, 1.2, 0.4, 8), mat(0x2c3e50), [0, 0.2, 0]));
    return { group, position: [x, 1.2, z], revealed: false };
  }

  _makeRockSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 几块岩石堆成洞
    const rocks = [
      [-0.6, 0.4, 0, 0.7, 0x34495e],
      [0.6, 0.4, 0, 0.7, 0x34495e],
      [0, 0.5, -0.4, 0.8, 0x2c3e50],
      [0, 1.5, 0, 0.6, 0x34495e],
    ];
    for (const [rx, ry, rz, r, c] of rocks) {
      group.add(mesh(geo("ico", r, 0), freshMat(c, { roughness: 1 }), [rx, ry, rz]));
    }
    // 洞口黑（用一个扁圆暗示）
    group.add(mesh(geo("cyl", 0.5, 0.5, 0.3, 8), mat(0x000000), [0, 0.5, 0.3]));
    return { group, position: [x, 1.0, z], revealed: false };
  }

  _makeAnemoneSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 海葵：一丛细软触手
    for (let i = 0; i < 12; i++) {
      const tentacle = mesh(
        geo("cyl", 0.04, 0.06, rand(0.8, 1.5), 5),
        freshMat(0xff6b9d, { emissive: 0xff6b9d, emissiveIntensity: 0.2 }),
        [Math.cos(i / 12 * TAU) * 0.6, 0.5, Math.sin(i / 12 * TAU) * 0.6]
      );
      tentacle.rotation.z = Math.cos(i / 12 * TAU) * 0.3;
      tentacle.rotation.x = Math.sin(i / 12 * TAU) * 0.3;
      group.add(tentacle);
    }
    group.add(mesh(geo("sphere", 0.5, 10, 8), mat(0xc2185b), [0, 0.3, 0]));
    return { group, position: [x, 1.0, z], revealed: false };
  }

  _makeShipwreckSpot(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 倾斜的船身（木箱组合）
    const hull = mesh(geo("box", 2.5, 1.2, 1.5), freshMat(0x5d4037, { roughness: 1 }), [0, 0.6, 0]);
    hull.rotation.z = 0.2;
    group.add(hull);
    // 断桅杆
    const mast = mesh(geo("cyl", 0.1, 0.12, 1.8, 6), mat(0x4e342e), [0.5, 1.5, 0]);
    mast.rotation.z = -0.4;
    group.add(mast);
    // 洞口（船舱破口）
    group.add(mesh(geo("box", 0.6, 0.5, 0.1), mat(0x000000), [-0.3, 0.7, 0.75]));
    return { group, position: [x, 1.2, z], revealed: false };
  }

  // 让管水母继续更新（已通过 addUpdatable 注册，无需这里再处理）
  updateEnvironment() {}
}
