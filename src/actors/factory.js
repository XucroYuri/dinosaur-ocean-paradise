// Actor 工厂：根据角色类型创建 GltfActor 或 GeoActor
// 优先尝试加载 GLB 模型，不存在则用几何体

import { GltfActor } from "./gltfActor.js";
import { GeoActor } from "./geoActor.js";
import { Triceratops } from "../dinos/triceratops.js";
import { Pteranodon } from "../dinos/pteranodon.js";
import { Baolong } from "../dinos/baolong.js";
import { Siphonophore } from "../creatures/siphonophore.js";
import { Eel } from "../creatures/eel.js";
import { FishSchool } from "../creatures/fishSchool.js";

// 模型文件路径映射（相对于 web 根）
// 恐龙：triceratops/pteranodon/baolong 是 hideBase 会加载的三种
// 宝龙用下载的 dragon 模型（最像"海底龙"）
// 翼龙：Quaternius 包无翼龙，用副栉龙身体 + 染紫色 + 代码加翅膀（见 createDino）
const MODEL_PATHS = {
  triceratops: "vendor/models/dinos/triceratops.glb",
  pteranodon: "vendor/models/dinos/pteranodon.glb",   // 副栉龙身体 + 代码加翅膀
  baolong: "vendor/models/dinos/baolong.glb",          // = dragon（有 Flying 动画）
  plesiosaurus: "vendor/models/dinos/baolong.glb",     // 别名指向宝龙
  trex: "vendor/models/dinos/trex.glb",
  stegosaurus: "vendor/models/dinos/stegosaurus.glb",
  apatosaurus: "vendor/models/dinos/apatosaurus.glb",
  velociraptor: "vendor/models/dinos/velociraptor.glb",
  parasaurolophus: "vendor/models/dinos/parasaurolophus.glb",
  // 海洋配角
  fish: "vendor/models/creatures/fish.glb",
  fish2: "vendor/models/creatures/fish2.glb",
  // 以下保留几何体（没找到合适的带动画 GLB）
  siphonophore: null,
  eel: null,
};

// 几何体类映射（GLB 加载失败或无 GLB 时回退）
const GEO_CLASSES = {
  triceratops: { cls: Triceratops, color: 0x26de81 },
  pteranodon: { cls: Pteranodon, color: 0xa55eea },
  plesiosaurus: { cls: Baolong, color: 0x3498db },
  baolong: { cls: Baolong, color: 0x3498db },
};

// 缓存已检测过的模型可用性（避免重复探测）
const availabilityCache = {};

// 检测 GLB 文件是否存在（HEAD 请求，只要 200 即可用）
async function checkModelAvailable(url) {
  if (!url) return false;
  if (availabilityCache[url] !== undefined) return availabilityCache[url];
  try {
    const resp = await fetch(url, { method: "HEAD" });
    availabilityCache[url] = resp.ok;
    return resp.ok;
  } catch {
    availabilityCache[url] = false;
    return false;
  }
}

// 创建恐龙 Actor
// 翼龙：副栉龙身体 + 染紫色 + 代码加翅膀（Quaternius 包无真翼龙的混搭方案）
export async function createDino(type, opts = {}) {
  const url = MODEL_PATHS[type];
  const available = url ? await checkModelAvailable(url) : false;
  const soundType = type; // 叫声类型

  if (available) {
    // 翼龙：用副栉龙身体 + 染紫色 + 代码加翅膀（Quaternius 包无真翼龙，混搭实现）
    const isPtero = (type === "pteranodon");
    const tint = isPtero ? 0x9b59b6 : null;  // 紫色
    const actor = new GltfActor({ url, soundType, scale: opts.scale ?? 1, color: tint });
    await actor.load();
    // 给翼龙加翅膀（膜状、会拍动），让它真正像翼龙
    if (isPtero) {
      actor.addWings({ color: 0x8e44ad, opacity: 0.88 });
    }
    return actor;
  }
  // 回退到几何体
  const geo = GEO_CLASSES[type] || GEO_CLASSES.baolong;
  const actor = new GeoActor(geo.cls, { ...opts, soundType });
  await actor.load();
  return actor;
}

// 创建海洋配角
// fish/fish2 用下载的 GLB（带 Swim 动画），siphonophore/eel 仍用几何体（有自定义群体行为）
export async function createCreature(type, opts = {}) {
  const url = MODEL_PATHS[type];
  const available = url ? await checkModelAvailable(url) : false;

  // 几何体版海洋生物优先（这些类有自定义的群体/游动行为，比静态 GLB 更生动）
  // siphonophore（管水母群发光）、eel（电鳗放电）保留几何体
  const keepGeo = { siphonophore: Siphonophore, eel: Eel };
  if (keepGeo[type]) {
    return new (keepGeo[type])(opts);
  }
  // fish/fish2 用 GLB（单条鱼有动画，适合做主角鱼；鱼群仍用 FishSchool 几何体版）
  if (available && (type === "fish" || type === "fish2")) {
    const actor = new GltfActor({ url, scale: opts.scale ?? 0.5 });
    await actor.load();
    return actor;
  }
  // 默认 FishSchool 几何体版（群体行为）
  if (type === "fish" || type === "fishSchool") {
    return new FishSchool(opts);
  }
  return null;
}

// 预加载所有模型（主菜单时后台静默加载，加速首次进入游戏）
import { GLTFLoader } from "../../vendor/GLTFLoader.js";
const _preLoader = new GLTFLoader();

export async function preloadModels(onProgress) {
  const types = Object.keys(MODEL_PATHS);
  let done = 0;
  for (const type of types) {
    const url = MODEL_PATHS[type];
    const available = await checkModelAvailable(url);
    if (available) {
      // 真正加载一次到浏览器缓存
      try {
        await new Promise((resolve) => _preLoader.load(url, resolve, undefined, resolve));
      } catch {}
    }
    done++;
    onProgress && onProgress(done, types.length);
  }
}
