// GeoActor：把 Three.js 程序化建模的恐龙/海洋生物包装成 Actor 接口
// 所有角色现在都通过 GeoActor 使用，不再加载外部 GLB。

import { Actor } from "./actor.js";

export class GeoActor extends Actor {
  constructor(GeoClass, opts = {}) {
    super(opts);
    this.soundType = opts.soundType;
    this.dino = new GeoClass(opts);
    this.group.add(this.dino.group);
  }

  async load() {
    // 几何体恐龙在构造时就构建好了，无需异步加载
    this.loaded = true;
  }

  update(dt, t) {
    super.update(dt, t);
    this.dino.update(dt, t);
  }

  // 几何体恐龙没有骨骼动画，但可以触发一些视觉效果
  playAnim(name) {
    if (name === "cheer") {
      this.dino.setMouth && this.dino.setMouth(0.8);
      setTimeout(() => this.dino.setMouth && this.dino.setMouth(0), 800);
    } else if (name === "walk") {
      this.dino.walking = true;
    } else if (name === "idle") {
      this.dino.walking = false;
    }
  }

  setMouth(amount) {
    this.dino.setMouth && this.dino.setMouth(amount);
  }
}
