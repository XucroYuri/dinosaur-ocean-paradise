// three.js 引擎封装：场景、相机、光照、渲染循环

import * as THREE from "../vendor/three.module.js";

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = null;
    this.camera = null;

    this.clock = new THREE.Clock();
    this.updatables = []; // 每帧调用 update(dt) 的对象
    this.running = false;
    this._loop = this._loop.bind(this);

    window.addEventListener("resize", () => this.onResize());
  }

  onResize() {
    if (!this.camera) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // 创建一个新的场景（切换游戏时调用）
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

  // 清空当前场景
  clearScene() {
    if (!this.scene) return;
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.scene = null;
    this.camera = null;
    this.updatables = [];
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
    const dt = Math.min(this.clock.getDelta(), 0.05); // 限制最大 dt
    for (const u of this.updatables) {
      if (u.update) u.update(dt, this.clock.elapsedTime);
    }
    if (this.scene && this.camera) {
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
const matCache = {};
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache[key]) return matCache[key];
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
  matCache[key] = m;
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
const geoCache = {};
export function geo(type, ...args) {
  const key = type + JSON.stringify(args);
  if (geoCache[key]) return geoCache[key];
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
  geoCache[key] = g;
  return g;
}

// 创建一个 mesh 并设置位置
export function mesh(geo, mat, pos = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  return m;
}
