import * as THREE from "../../vendor/three.module.js";

export class ParticleBurst {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.done = false;

    const count = config.count || 20;
    const { x = 0, y = 0, z = 0 } = config.position || {};
    const spread = config.spread ?? 0.5;
    const speed = config.speed ?? 2;
    const baseSize = config.size ?? 0.2;
    const lifetime = config.lifetime ?? 1;
    const gravity = config.gravity ?? 1.5;
    const baseColor = config.color != null ? new THREE.Color(config.color) : new THREE.Color(0xffffff);

    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    this.velocities = new Float32Array(count * 3);
    this.lifetimes = new Float32Array(count);
    this.maxLifetimes = new Float32Array(count);
    this.initialSizes = new Float32Array(count);
    this.count = count;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = x + (Math.random() - 0.5) * spread;
      positions[i3 + 1] = y + (Math.random() - 0.5) * spread;
      positions[i3 + 2] = z + (Math.random() - 0.5) * spread;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const s = speed * (0.5 + Math.random());
      this.velocities[i3] = Math.sin(phi) * Math.cos(theta) * s;
      this.velocities[i3 + 1] = Math.sin(phi) * Math.sin(theta) * s;
      this.velocities[i3 + 2] = Math.cos(phi) * s;

      const c = baseColor.clone().multiplyScalar(0.7 + Math.random() * 0.6);
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;

      const sz = baseSize * (0.5 + Math.random());
      sizes[i] = sz;
      this.initialSizes[i] = sz;
      this.lifetimes[i] = lifetime * (0.5 + Math.random() * 0.5);
      this.maxLifetimes[i] = this.lifetimes[i];
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.3,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.mesh = new THREE.Points(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);

    this.gravity = gravity;
    this.elapsed = 0;
    this.maxLifetime = 0;
    for (let i = 0; i < count; i++) {
      if (this.lifetimes[i] > this.maxLifetime) this.maxLifetime = this.lifetimes[i];
    }
  }

  update(dt) {
    if (this.done) return;
    this.elapsed += dt;

    const pos = this.geometry.attributes.position.array;
    const sizes = this.geometry.attributes.size.array;
    let allDead = true;

    for (let i = 0; i < this.count; i++) {
      if (this.lifetimes[i] <= 0) {
        sizes[i] = 0;
        continue;
      }
      allDead = false;
      const i3 = i * 3;
      pos[i3] += this.velocities[i3] * dt;
      pos[i3 + 1] += this.velocities[i3 + 1] * dt;
      pos[i3 + 2] += this.velocities[i3 + 2] * dt;

      this.velocities[i3 + 1] -= this.gravity * dt;
      this.velocities[i3] *= 0.98;
      this.velocities[i3 + 1] *= 0.98;
      this.velocities[i3 + 2] *= 0.98;

      this.lifetimes[i] -= dt;
      const lifeRatio = Math.max(0, this.lifetimes[i] / this.maxLifetimes[i]);
      sizes[i] = this.initialSizes[i] * lifeRatio;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.size.needsUpdate = true;

    if (this.maxLifetime > 0 && this.elapsed > this.maxLifetime * 0.7) {
      this.material.opacity = Math.max(0, 1 - (this.elapsed - this.maxLifetime * 0.7) / (this.maxLifetime * 0.3));
    }

    if (allDead || this.elapsed > this.maxLifetime) {
      this.done = true;
      this.dispose();
    }
  }

  dispose() {
    if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
    this.geometry.dispose();
    this.material.dispose();
  }
}

const bursts = [];

export function burstParticles(scene, config) {
  const b = new ParticleBurst(scene, config);
  bursts.push(b);
  return b;
}

export function updateAllParticles(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    bursts[i].update(dt);
    if (bursts[i].done) bursts.splice(i, 1);
  }
}

export function clearAllParticles() {
  for (const b of bursts) b.dispose();
  bursts.length = 0;
}
