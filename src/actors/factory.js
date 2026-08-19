// Actor 工厂：全部使用 Three.js 程序化建模，不依赖任何外部 GLB 模型。
// 所有恐龙/海洋生物都由几何体实时构建，离线、轻量、风格统一。

import { GeoActor } from "./geoActor.js";
import { Triceratops } from "../dinos/triceratops.js";
import { Pteranodon } from "../dinos/pteranodon.js";
import { Baolong } from "../dinos/baolong.js";
import {
  Trex,
  Stegosaurus,
  Apatosaurus,
  Velociraptor,
  Parasaurolophus,
} from "../dinos/moreDinos.js";
import { Siphonophore } from "../creatures/siphonophore.js";
import { Eel } from "../creatures/eel.js";
import { FishSchool } from "../creatures/fishSchool.js";
import { SingleFish } from "../creatures/singleFish.js";

// 恐龙类型 -> Three.js 程序化建模类
const DINO_CLASSES = {
  triceratops: Triceratops,
  pteranodon: Pteranodon,
  plesiosaurus: Baolong,
  baolong: Baolong,
  trex: Trex,
  stegosaurus: Stegosaurus,
  apatosaurus: Apatosaurus,
  velociraptor: Velociraptor,
  parasaurolophus: Parasaurolophus,
};

// 创建恐龙 Actor（全部为 Three.js 几何体模型）
export async function createDino(type, opts = {}) {
  const Cls = DINO_CLASSES[type] || Baolong;
  const actor = new GeoActor(Cls, { ...opts, soundType: type });
  await actor.load();
  return actor;
}

// 创建海洋配角（全部为 Three.js 几何体模型）
export function createCreature(type, opts = {}) {
  switch (type) {
    case "siphonophore":
      return new Siphonophore(opts);
    case "eel":
      return new Eel(opts);
    case "fish":
      return new SingleFish({ ...opts, color: 0xff7675 });
    case "fish2":
      return new SingleFish({ ...opts, color: 0x74b9ff });
    case "fishSchool":
      return new FishSchool(opts);
    default:
      return new FishSchool(opts);
  }
}

// 预加载：纯程序化建模无需加载外部资源，这里保留接口以便主流程无感兼容
export async function preloadModels(onProgress) {
  if (onProgress) onProgress(1, 1);
}
