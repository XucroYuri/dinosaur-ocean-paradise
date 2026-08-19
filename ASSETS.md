# 资产说明 📦

本项目已全面转向 **Three.js 程序化建模**，不再依赖任何外部 3D 模型文件（GLB/GLTF）。

## 当前 3D 资产

所有角色、场景装饰均在运行时由 Three.js 几何体实时构建：

### 恐龙（`src/dinos/`）
- 三角龙 `triceratops.js`
- 翼龙 `pteranodon.js`
- 宝龙 / 蛇颈龙 `baolong.js`
- 霸王龙 / 剑龙 / 迷惑龙 / 迅猛龙 / 副栉龙 `moreDinos.js`

### 海洋生物（`src/creatures/`）
- 管水母 `siphonophore.js`
- 电鳗 `eel.js`
- 单条小鱼 `singleFish.js`
- 小鱼群 `fishSchool.js`

### 场景装饰
- 珊瑚、岩石、海葵、沉船、海草、贝壳、气泡等，全部由 `src/games/*` 与 `src/fx/*` 中的 Three.js 几何体构建。

## 第三方库

- **three.js**（MIT）：核心 3D 渲染库，本地化在 `vendor/three.module.js`
- `vendor/BufferGeometryUtils.js`：Three.js 官方辅助工具（MIT）
- `vendor/GLTFLoader.js` 与 `vendor/models/` 已随旧版 GLB 建模一并移除，不再需要

## 自研资产

- 所有程序化 3D 模型代码（MIT）
- 所有音效与音乐（WebAudio 程序化合成，零音频文件）
- 所有 UI 与游戏逻辑

---

如发现任何版权标注错误，欢迎提 issue 指出。
