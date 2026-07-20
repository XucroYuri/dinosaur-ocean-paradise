# 资产版权与致谢 📦

本项目混合使用了自研代码（MIT）和第三方资产（CC0）。所有第三方资产均来自免费开源资源，可商用、无需署名，但在此致谢以示尊重。

## 3D 模型（全部 CC0 - 公有领域）

### 恐龙 - Quaternius Animated Dinosaur Pack

| 文件 | 角色 | 动画 |
|------|------|------|
| `vendor/models/dinos/triceratops.glb` | 三角龙 | Idle / Walk / Run / Jump / Attack / Death |
| `vendor/models/dinos/trex.glb` | 霸王龙 | 同上 |
| `vendor/models/dinos/velociraptor.glb` | 迅猛龙 | 同上 |
| `vendor/models/dinos/stegosaurus.glb` | 剑龙 | 同上 |
| `vendor/models/dinos/parasaurolophus.glb` | 副栉龙 | 同上 |
| `vendor/models/dinos/apatosaurus.glb` | 迷惑龙 | 同上 |
| `vendor/models/dinos/pteranodon.glb` | 翼龙（副栉龙顶替 + 代码加翅膀） | 同上 |
| `vendor/models/dinos/baolong.glb` | 宝龙（海底龙，Dragon 模型） | Flying / Attack / Hit / Death |

- **来源**：[quaternius.com](https://quaternius.com/packs/animateddinosaurs.html) / [itch.io](https://quaternius.itch.io/animated-lowpoly-dinosaurs)
- **作者**：Quaternius
- **许可**：CC0 1.0 Universal（公有领域，可商用，无需署名）

### 海洋生物 - Poly Pizza

| 文件 | 角色 | 动画 |
|------|------|------|
| `vendor/models/creatures/fish.glb` | 小丑鱼（Clownfish） | Attack / Death / Out of Water 等 |
| `vendor/models/creatures/fish2.glb` | 配角鱼 | Swim |

- **来源**：[poly.pizza](https://poly.pizza)
- **许可**：CC0 1.0 Universal

### 关于翼龙

Quaternius 恐龙包不含翼龙。当前 `pteranodon.glb` 是副栉龙副本，游戏代码（`src/actors/factory.js`）会自动：
1. 将其染成紫色（与原版副栉龙区分）
2. 用代码追加膜状翅膀（`GltfActor.addWings()`）并驱动拍动动画

未来如有真正的 CC0 翼龙模型，命名为 `pteranodon.glb` 覆盖即可。

## 库

### three.js

- **用途**：3D 渲染引擎（核心库 + GLTFLoader + BufferGeometryUtils addons）
- **文件**：`vendor/three.module.js`、`vendor/GLTFLoader.js`、`vendor/BufferGeometryUtils.js`
- **版本**：r160
- **许可**：MIT
- **来源**：[threejs.org](https://threejs.org)

## 自研资产

以下资产为本项目原创（按 MIT 许可随代码发布）：

- 几何体恐龙模型代码（`src/dinos/*.js`）- 作为 GLB 加载失败时的回退
- 几何体海洋生物（`src/creatures/*.js`）- 管水母、电鳗、鱼群（含自定义群体行为）
- 所有音效与音乐（`src/audio.js`）- WebAudio 程序化合成，零音频文件
- 语音旁白（`src/voice.js`）- 浏览器原生 Web Speech API
- 所有 UI 与场景代码

---

如发现任何资产版权标注错误，欢迎提 issue 指出。
