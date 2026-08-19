// 3D 水下气泡背景：使用 InstancedMesh 高效渲染数十个上升小气泡
// 让所有海底场景都有“水在流动”的感觉，而不是静止画面。

import * as THREE from "../../vendor/three.module.js";

export class BubbleField {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.count = opts.count ?? 28;
    this.area = opts.area ?? [16, 9, 12]; // x 半宽, y 高度, z 深度
    this.yMin = opts.yMin ?? 0.2;
    this.yMax = opts.yMax ?? (this.yMin + this.area[1]);
    this.baseSpeed = opts.speed ?? 0.7;
    this.baseSize = opts.size ?? 0.09;
    this.opacity = opts.opacity ?? 0.35;

    const geometry = new THREE.SphereGeometry(1, 8, 6);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: this.opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.mesh = new THREE.InstancedMesh(geometry, material, this.count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    this.dummy = new THREE.Object3D();
    this.bubbles = [];
    for (let i = 0; i < this.count; i++) {
      this.bubbles.push(this._make(i, true));
      this._write(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  _make(i, initial = false) {
    const [halfW, , depth] = this.area;
    const x = (Math.random() - 0.5) * halfW * 2;
    const y = this.yMin + Math.random() * (this.yMax - this.yMin);
    const z = -depth * 0.5 + Math.random() * depth;
    const size = this.baseSize * (0.5 + Math.random() * 1.2);
    const speed = this.baseSpeed * (0.6 + Math.random() * 0.8);
    const phase = Math.random() * Math.PI * 2;
    return { x, y, z, size, speed, phase };
  }

  _reset(i) {
    this.bubbles[i] = this._make(i);
    this._write(i);
  }

  _write(i) {
    const b = this.bubbles[i];
    this.dummy.position.set(b.x, b.y, b.z);
    this.dummy.scale.setScalar(b.size);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(i, this.dummy.matrix);
  }

  update(dt, t) {
    for (let i = 0; i < this.count; i++) {
      const b = this.bubbles[i];
      b.y += b.speed * dt;
      b.x += Math.sin(t * 0.6 + b.phase) * dt * 0.15;
      b.z += Math.cos(t * 0.4 + b.phase * 1.7) * dt * 0.05;
      if (b.y > this.yMax) {
        this._reset(i);
        continue;
      }
      this._write(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
