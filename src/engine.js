import * as THREE from "../vendor/three.module.js";
import { updateAllParticles, clearAllParticles } from "./fx/particles.js";

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });
    const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = null;
    this.camera = null;

    this.clock = new THREE.Clock();
    this.updatables = [];
    this.running = false;
    this._loop = this._loop.bind(this);

    this._shakeOffset = new THREE.Vector3();
    this._shakeIntensity = 0;
    this._shakeDuration = 0;
    this._shakeElapsed = 0;

    window.addEventListener("resize", () => this.onResize());
  }

  triggerShake(intensity = 0.3, duration = 0.3) {
    this._shakeIntensity = intensity;
    this._shakeDuration = duration;
    this._shakeElapsed = 0;
  }

  _updateShake(dt) {
    if (this._shakeElapsed >= this._shakeDuration || this._shakeIntensity === 0) {
      this._shakeOffset.set(0, 0, 0);
      return;
    }
    this._shakeElapsed += dt;
    const decay = 1 - this._shakeElapsed / this._shakeDuration;
    const i = this._shakeIntensity * decay;
    this._shakeOffset.set(
      (Math.random() - 0.5) * i * 2,
      (Math.random() - 0.5) * i * 2,
      (Math.random() - 0.5) * i * 2,
    );
  }

  onResize() {
    if (!this.camera) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  newScene({ bg = 0x0a3d62, fog = null, cameraPos = [0, 3, 12], fov = 50 } = {}) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bg);
    if (fog) {
      this.scene.fog = new THREE.FogExp2(fog.color, fog.density);
    }
    this.camera = new THREE.PerspectiveCamera(
      fov,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    this.camera.position.set(...cameraPos);
    this.camera.lookAt(0, 0, 0);
    this.updatables = [];
    this._cleanCamPos = new THREE.Vector3(...cameraPos);
    this._shakeOffset.set(0, 0, 0);
    this._shakeIntensity = 0;
    return { scene: this.scene, camera: this.camera };
  }

  // 添加每帧更新的对象（有 update(dt) 方法）
  addUpdatable(obj) {
    this.updatables.push(obj);
    return obj;
  }
  removeUpdatable(obj) {
    const i = this.updatables.indexOf(obj);
    if (i >= 0) this.updatables.splice(i, 1);
  }
  clearUpdatables() {
    this.updatables = [];
  }

  clearScene() {
    if (!this.scene) return;
    this.scene.traverse((obj) => {
      // 共享缓存资源由全局工厂统一管理，切场景时不能销毁
      if (obj.geometry && !obj.geometry.userData._cached && !obj.geometry.userData._disposed) {
        obj.geometry.dispose();
        obj.geometry.userData._disposed = true;
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !m.userData._cached && !m.userData._disposed) {
            m.dispose();
            m.userData._disposed = true;
          }
        }
      }
    });
    this.scene = null;
    this.camera = null;
    this.updatables = [];
    this._cleanCamPos = null;
    this._shakeOffset.set(0, 0, 0);
    this._shakeIntensity = 0;
    clearAllParticles();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    requestAnimationFrame(this._loop);
  }

  stop() {
    this.running = false;
  }

  _loop() {
    if (!this.running) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    for (const u of this.updatables) {
      if (u.update) u.update(dt, this.clock.elapsedTime);
    }
    updateAllParticles(dt);
    if (this.scene && this.camera) {
      this.camera.position.copy(this._cleanCamPos);
      this._updateShake(dt);
      this.camera.position.add(this._shakeOffset);
      this.renderer.render(this.scene, this.camera);
    }
    requestAnimationFrame(this._loop);
  }

  // 射线点击检测（鼠标 -> 命中的物体列表）
  raycast(event, objects) {
    if (!this.camera) return [];
    const rect = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    return ray.intersectObjects(objects, true);
  }
}

// ============ 共享材质工厂 ============
const matCache = new Map();
const MAT_CACHE_MAX = 160;
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.6,
    metalness: opts.metalness ?? 0.0,
    flatShading: opts.flatShading ?? true,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  });
  m.userData._cached = true;
  if (matCache.size >= MAT_CACHE_MAX) {
    const oldestKey = matCache.keys().next().value;
    const oldest = matCache.get(oldestKey);
    if (oldest) oldest.userData._cached = false;
    matCache.delete(oldestKey);
  }
  matCache.set(key, m);
  return m;
}

// 不缓存的材质（用于动态颜色/透明度变化）
export function freshMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.6,
    metalness: opts.metalness ?? 0.0,
    flatShading: opts.flatShading ?? true,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  });
}

// ============ 共享几何体工厂（也缓存） ============
const geoCache = new Map();
const GEO_CACHE_MAX = 256;
export function geo(type, ...args) {
  const key = type + JSON.stringify(args);
  if (geoCache.has(key)) return geoCache.get(key);
  let g;
  switch (type) {
    case "box": g = new THREE.BoxGeometry(...args); break;
    case "sphere": g = new THREE.SphereGeometry(...args); break;
    case "cone": g = new THREE.ConeGeometry(...args); break;
    case "cyl": g = new THREE.CylinderGeometry(...args); break;
    case "torus": g = new THREE.TorusGeometry(...args); break;
    case "plane": g = new THREE.PlaneGeometry(...args); break;
    case "ico": g = new THREE.IcosahedronGeometry(...args); break;
    default: throw new Error("unknown geo " + type);
  }
  g.userData._cached = true;
  if (geoCache.size >= GEO_CACHE_MAX) {
    const oldestKey = geoCache.keys().next().value;
    const oldest = geoCache.get(oldestKey);
    if (oldest) oldest.userData._cached = false;
    geoCache.delete(oldestKey);
  }
  geoCache.set(key, g);
  return g;
}

// 创建一个 mesh 并设置位置
export function mesh(geo, mat, pos = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  return m;
}
