// 小鱼群：彩色小鱼成群游动（boids 简化版：跟随中心 + 随机扰动）
// 浅海海底③的配角

import * as THREE from "../../vendor/three.module.js";
import { freshMat, geo, mesh } from "../engine.js";
import { rand, TAU, pick } from "../util.js";

const FISH_COLORS = [0xff7675, 0xfdcb6e, 0x55efc4, 0x74b9ff, 0xff9ff3, 0xa29bfe];

export class FishSchool {
  constructor(opts = {}) {
    this.group = new THREE.Group();
    const count = opts.count ?? 12;
    this.fishes = [];
    this.center = new THREE.Vector3(
      opts.x ?? 0, opts.y ?? 4, opts.z ?? -2
    );
    this.centerVel = new THREE.Vector3(rand(-1, 1), 0, rand(-0.5, 0.5));

    for (let i = 0; i < count; i++) {
      const fish = new THREE.Group();
      const color = pick(FISH_COLORS);
      // 身体（椭圆）
      const body = mesh(geo("sphere", 0.2, 8, 6), freshMat(color), [0, 0, 0]);
      body.scale.set(1, 0.7, 1.8);
      fish.add(body);
      // 尾巴
      const tail = mesh(geo("cone", 0.12, 0.25, 4), freshMat(color), [0, 0, -0.3]);
      tail.scale.set(1, 1.5, 0.4);
      fish.add(tail);
      // 眼睛
      const eye = mesh(geo("sphere", 0.04, 6, 6), freshMat(0xffffff), [0.08, 0.05, 0.18]);
      fish.add(eye);
      const eye2 = mesh(geo("sphere", 0.04, 6, 6), freshMat(0xffffff), [-0.08, 0.05, 0.18]);
      fish.add(eye2);

      // 随机起始位置（围绕中心）
      fish.position.copy(this.center).add(new THREE.Vector3(
        rand(-2, 2), rand(-1, 1), rand(-1.5, 1.5)
      ));
      this.group.add(fish);
      this.fishes.push({
        mesh: fish,
        vel: new THREE.Vector3(rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)),
        phase: rand(0, TAU),
        color,
      });
    }
    this.t = 0;
  }

  update(dt, time) {
    this.t += dt;
    // 中心点缓慢游动（在限定范围内）
    const target = new THREE.Vector3(
      Math.sin(time * 0.3) * 5,
      3.5 + Math.sin(time * 0.5) * 1,
      -2 + Math.cos(time * 0.2) * 2
    );
    this.center.lerp(target, dt * 0.5);

    for (const f of this.fishes) {
      f.phase += dt * 8;
      // 向中心收敛 + 随机扰动
      const toCenter = new THREE.Vector3().subVectors(this.center, f.mesh.position);
      toCenter.multiplyScalar(0.5);
      f.vel.add(toCenter.multiplyScalar(dt));
      f.vel.add(new THREE.Vector3(rand(-1, 1), rand(-0.5, 0.5), rand(-1, 1)).multiplyScalar(dt * 2));
      f.vel.multiplyScalar(0.95);
      f.vel.clampLength(0, 3);
      f.mesh.position.addScaledVector(f.vel, dt);
      // 尾巴摆动
      f.mesh.rotation.y = Math.atan2(f.vel.x, f.vel.z);
      f.mesh.children[1].rotation.y = Math.sin(f.phase) * 0.5; // tail
      // 上下浮
      f.mesh.position.y += Math.sin(f.phase * 0.5) * 0.01;
    }
  }
}
