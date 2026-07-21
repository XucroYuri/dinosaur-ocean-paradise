// GltfActor：从 GLB 文件加载的 3D 模型角色
// 用 AnimationMixer 播放骨骼动画，自动缩放/居中
// 找不到模型文件时通过 fallback 创建几何体替代

import * as THREE from "../../vendor/three.module.js";
import { GLTFLoader } from "../../vendor/GLTFLoader.js";
import { Actor } from "./actor.js";

// 全局共享 loader（避免重复创建）
let sharedLoader = null;
function getLoader() {
  if (!sharedLoader) sharedLoader = new GLTFLoader();
  return sharedLoader;
}

export class GltfActor extends Actor {
  constructor(opts = {}) {
    super(opts);
    this.url = opts.url;
    this.soundType = opts.soundType;
    this.color = opts.color; // 可选染色（着色器 uniform）
    // 动画相关
    this.mixer = null;
    this.actions = {}; // name -> AnimationAction
    this.currentAction = null;
    this.modelRoot = null;
    this.loadFailed = false;
    // 回退用的几何体恐龙（加载失败时）
    this.fallback = null;
  }

  async load() {
    if (!this.url) {
      this._useFallback();
      return;
    }
    try {
      const gltf = await this._loadWithTimeout(this.url, 8000);
      this.modelRoot = gltf.scene;
      // 重置变换，确保从干净状态算包围盒
      this.modelRoot.position.set(0, 0, 0);
      this.modelRoot.scale.set(1, 1, 1);
      this.modelRoot.updateMatrixWorld(true);

      // 自动缩放到统一大小（高度约 2.2 单位）
      // 关键：SkinnedMesh 的 geometry.boundingBox 是 bind-pose，正确反映模型真实尺寸
      // 但不能用 setFromObject（会包含骨骼 Armature 节点的污染 boundingBox）
      // 也不用 mesh.matrixWorld（SkinnedMesh 的 worldMatrix 含骨骼累积变形）
      // 正确做法：只取 SkinnedMesh/Mesh 的 geometry.boundingBox，乘以 mesh 的"局部" position（不含骨骼）
      const box = new THREE.Box3();
      let hasMesh = false;
      this.modelRoot.traverse((child) => {
        if (child.isMesh && child.geometry) {
          if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
          if (child.geometry.boundingBox) {
            // 用 mesh 的局部位置（不通过 matrixWorld，避免骨骼污染）
            const meshBox = child.geometry.boundingBox.clone();
            // 只加 mesh 自身的 position（局部偏移），忽略骨骼变形
            meshBox.translate(child.position);
            box.union(meshBox);
            hasMesh = true;
          }
        }
      });
      if (!hasMesh) {
        box.setFromObject(this.modelRoot);
      }
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const targetSize = 2.2; // 目标高度
      const s = targetSize / maxDim;
      this.baseScale = s;
      this.modelRoot.scale.setScalar(s);
      // 居中到原点（让脚踩在 y=0）
      this.modelRoot.position.x = -center.x * s;
      this.modelRoot.position.y = -box.min.y * s;
      this.modelRoot.position.z = -center.z * s;
      this.group.add(this.modelRoot);

      // 收集动画
      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(this.modelRoot);
        for (const clip of gltf.animations) {
          const action = this.mixer.clipAction(clip);
          this.actions[clip.name.toLowerCase()] = action;
          // 也按常见动作名映射
        }
        this._mapCommonAnimations();
        // 默认播放 idle
        this.playAnim("idle");
      }

      // 可选染色
      if (this.color) this._tint(this.color);

      this.loaded = true;
    } catch (err) {
      console.warn(`[GltfActor] 加载失败 ${this.url}，使用几何体替代:`, err.message);
      this.loadFailed = true;
      this._useFallback();
    }
  }

  // 带超时的加载
  _loadWithTimeout(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("加载超时")), timeoutMs);
      getLoader().load(
        url,
        (gltf) => { clearTimeout(timer); resolve(gltf); },
        undefined,
        (err) => { clearTimeout(timer); reject(err); }
      );
    });
  }

  // 把不同模型的动画名映射到统一的语义名
  _mapCommonAnimations() {
    const map = this.actions;
    // 模糊匹配：找包含关键词的动画
    const findLike = (keywords) => {
      for (const name of Object.keys(map)) {
        if (keywords.some(k => name.includes(k))) return map[name];
      }
      return null;
    };
    // 标准化别名
    const idle = findLike(["idle", "stand", "rest"]) || Object.values(map)[0];
    const walk = findLike(["walk", "move", "swim"]);
    const run = findLike(["run", "sprint"]);
    const cheer = findLike(["jump", "attack", "happy", "cheer", "dance"]);
    if (idle && !map["idle"]) map["idle"] = idle;
    if (walk && !map["walk"]) map["walk"] = walk;
    if (run && !map["run"]) map["run"] = run;
    if (cheer && !map["cheer"]) map["cheer"] = cheer;
  }

  // 染色（遍历材质）
  _tint(color) {
    const c = new THREE.Color(color);
    this.modelRoot.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.color) m.color.multiply(c);
        }
      }
    });
  }

  // 播放动画（带淡入过渡）
  playAnim(name, { fade = 0.3, loop = true } = {}) {
    if (!this.mixer) return;
    const action = this.actions[name.toLowerCase()] || this.actions["idle"];
    if (!action || action === this.currentAction) return;
    action.reset();
    action.setEffectiveTimeScale(1);
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = !loop;
    if (this.currentAction) {
      this.currentAction.crossFadeTo(action, fade, false);
    } else {
      action.setEffectiveWeight(1);
    }
    action.play();
    this.currentAction = action;
  }

  // 设置动画速度（用于转圈圈加速等）
  setAnimSpeed(speed) {
    if (this.currentAction) this.currentAction.setEffectiveTimeScale(speed);
  }

  // 给模型加翅膀（用于把副栉龙改造成翼龙造型）
  // 翅膀用半透明膜，跟随时间拍动
  addWings({ color = 0xa55eea, opacity = 0.85 } = {}) {
    if (!this.modelRoot) return;
    this.wings = [];
    const wingMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.7,
      flatShading: true,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      emissive: color,
      emissiveIntensity: 0.1,
    });
    // 定位身体中心（从 bounding box）
    const box = new THREE.Box3().setFromObject(this.modelRoot);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const wingY = center.y + size.y * 0.15;  // 翅膀根部在身体上方
    const wingZ = center.z;
    const wingLen = size.x * 1.2;  // 翅膀展开宽度
    const wingDepth = size.z * 0.6;

    // 用 ConeGeometry 拉扁做膜翅膀（三角形膜）
    for (const side of [1, -1]) {
      const wingGroup = new THREE.Group();
      // 主翼膜（扁平三角形）
      const wingGeo = new THREE.ConeGeometry(0.5, 1.0, 3, 1);
      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.scale.set(wingLen * 0.5, 1, wingDepth);
      wing.rotation.z = side * Math.PI / 2;  // 向外侧展开
      wing.rotation.y = side * -0.3;
      wing.position.set(side * wingLen * 0.3, 0, 0);
      wingGroup.add(wing);
      // 翼骨（细圆柱沿翅膀前缘）
      const boneMat = new THREE.MeshStandardMaterial({ color: 0x4a2c6e, roughness: 0.8, flatShading: true });
      const bone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.06, wingLen * 0.8, 5),
        boneMat
      );
      bone.rotation.z = side * Math.PI / 2;
      bone.position.set(side * wingLen * 0.35, 0.05, 0);
      wingGroup.add(bone);

      wingGroup.position.set(0, wingY, wingZ);
      this.modelRoot.add(wingGroup);
      this.wings.push({ group: wingGroup, side });
    }
    this.wingPhase = 0;
  }

  update(dt, t) {
    super.update(dt, t);
    if (this.mixer) this.mixer.update(dt);
    if (this.fallback) this.fallback.update(dt, t);
    // 翅膀拍动
    if (this.wings && this.wings.length > 0) {
      this.wingPhase += dt * 5;
      const flap = Math.sin(this.wingPhase) * 0.5;
      for (const { group, side } of this.wings) {
        group.rotation.z = side * (0.2 - flap);
        group.rotation.x = Math.sin(this.wingPhase * 0.7) * 0.15;
      }
    }
  }

  // 加载失败时用几何体回退
  _useFallback() {
    // 延迟导入避免循环依赖
    import("../dinos/triceratops.js").then(({ Triceratops }) => {
      this.fallback = new Triceratops({ scale: 1 });
      this.group.add(this.fallback.group);
      this.loaded = true;
    });
  }
}
