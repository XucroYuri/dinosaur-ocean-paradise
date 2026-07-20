// 视觉引导引擎：卡通手指指针 + 目标发光跳动
// 用于教不识字的孩子"点哪里"

import * as THREE from "../vendor/three.module.js";
import { Tweens, ease, TAU } from "./util.js";

export class Guide {
  constructor() {
    this.tweens = new Tweens();
    this.finger = null;       // 3D 手指（在场景里）
    this.scene = null;
    this.target = null;       // 当前指向的目标 Object3D
    this.pulseActive = false; // 目标是否在发光跳动
    this.pulseT = 0;
    this.savedMaterials = []; // 保存原始 emissive 以便恢复
  }

  // 初始化手指（在场景切换时调用）
  attach(scene, engine) {
    this.detach();
    this.scene = scene;
    this.engine = engine;
    this._buildFinger();
    if (engine) engine.addUpdatable(this);
  }

  detach() {
    if (this.engine) this.engine.removeUpdatable(this);
    this.engine = null;
    this.scene = null;
    if (this.finger) {
      this.finger.parent && this.finger.parent.remove(this.finger);
      this.finger = null;
    }
    this.stopPulse();
  }

  // 构建卡通手指指针（👆 风格的 3D 模型）
  _buildFinger() {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xffcc99,
      roughness: 0.6,
      flatShading: true,
      emissive: 0x442200,
      emissiveIntensity: 0.2,
    });
    const nailMat = new THREE.MeshStandardMaterial({ color: 0xffe4e1, roughness: 0.4 });

    // 手掌（圆扁）
    const palm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.55, 0.35, 12),
      skinMat
    );
    palm.rotation.x = Math.PI / 2;
    palm.position.y = 0;
    group.add(palm);

    // 食指（向上指的长圆柱）
    const finger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.25, 1.6, 10),
      skinMat
    );
    finger.position.y = 0.95;
    group.add(finger);

    // 指甲（顶端小球）
    const nail = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), nailMat);
    nail.position.y = 1.8;
    nail.scale.y = 0.6;
    group.add(nail);

    // 其他手指握起来的小团（增加辨识度）
    for (const [x, z] of [[0.5, 0.15], [-0.5, 0.15]]) {
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), skinMat);
      knuckle.position.set(x, 0.15, z);
      group.add(knuckle);
    }

    // 发光环（让手指更显眼）
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.08, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0.7 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.3;
    group.add(ring);
    this.ring = ring;

    group.visible = false;
    group.scale.setScalar(1.2);
    this.finger = group;
    this.scene.add(group);
  }

  // 让手指指向某个世界坐标（x, y, z）
  // offset: 在目标上方多高的位置悬停
  pointTo(worldPos, { offset = 2.5, immediate = false } = {}) {
    if (!this.finger) return;
    this.finger.visible = true;
    const targetY = worldPos.y + offset;
    const targetX = worldPos.x;
    const targetZ = worldPos.z + 0.5; // 稍微靠前一点不挡住目标

    if (immediate) {
      this.finger.position.set(targetX, targetY, targetZ);
      return;
    }
    const start = this.finger.position.clone();
    this.tweens.add({
      duration: 0.8,
      easing: ease.inOutQuad,
      onUpdate: (p) => {
        this.finger.position.x = THREE.MathUtils.lerp(start.x, targetX, p);
        this.finger.position.y = THREE.MathUtils.lerp(start.y, targetY, p);
        this.finger.position.z = THREE.MathUtils.lerp(start.z, targetZ, p);
      },
    });
  }

  // 隐藏手指
  hide() {
    if (this.finger) this.finger.visible = false;
  }

  // 让目标发光 + 跳动（强提示）
  pulseTarget(obj) {
    this.stopPulse();
    this.target = obj;
    this.pulseActive = true;
    this.pulseT = 0;
    // 保存原始 emissive
    this.savedMaterials = [];
    obj.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          if (m.emissive !== undefined) {
            this.savedMaterials.push({
              mat: m,
              origEmissive: m.emissive.getHex(),
              origIntensity: m.emissiveIntensity,
            });
            // 设成亮黄色发光
            m.emissive.setHex(0xffaa00);
          }
        }
      }
    });
  }

  stopPulse() {
    this.pulseActive = false;
    // 恢复材质
    for (const { mat, origEmissive, origIntensity } of this.savedMaterials) {
      mat.emissive.setHex(origEmissive);
      mat.emissiveIntensity = origIntensity;
    }
    this.savedMaterials = [];
    // 恢复缩放
    if (this.target) {
      this.target.scale.setScalar(this.target.userData.origScale || 1);
    }
    this.target = null;
  }

  update(dt) {
    this.tweens.tick(dt);
    // 手指上下浮动（吸引注意）
    if (this.finger && this.finger.visible) {
      this.finger.position.y += Math.sin(Date.now() / 300) * dt * 0.3;
      if (this.ring) this.ring.rotation.z += dt * 2;
    }
    // 目标发光跳动
    if (this.pulseActive && this.target) {
      this.pulseT += dt;
      const pulse = Math.sin(this.pulseT * 4);
      // 发光强度脉动
      for (const { mat } of this.savedMaterials) {
        mat.emissiveIntensity = 0.4 + Math.abs(pulse) * 0.8;
      }
      // 缩放跳动
      if (this.target.userData.origScale === undefined) {
        this.target.userData.origScale = this.target.scale.x;
      }
      const base = this.target.userData.origScale;
      this.target.scale.setScalar(base + pulse * 0.06 * base);
    }
  }
}

export const guide = new Guide();
