# 🦕 恐龙海底乐园

**给 3-4 岁小朋友的 three.js 3D 海底恐龙游戏，幼儿无障碍设计。**

一个 3 岁多（不到 4 岁）的小朋友**然然**用 vibe coding（自然语言指挥 AI）和爸爸一起做的游戏。然然提出了所有核心需求：恐龙要玩捉迷藏和转圈圈，捉迷藏要在不同的海底世界。

![License](https://img.shields.io/badge/code-MIT-blue) ![Assets](https://img.shields.io/badge/assets-CC0-green) ![three.js](https://img.shields.io/badge/three.js-r160-orange) ![kids](https://img.shields.io/badge/made%20for-kids%203--4-pink)

<!-- 📸 截图占位：发布后在此插入实际游戏截图
![游戏主菜单](docs/screenshot-menu.png)
![捉迷藏找到恐龙](docs/screenshot-found.png)
-->

---

## ✨ 特性

- **5 个小游戏**：3 种海底捉迷藏 + 2 种转圈圈
- **纯 Three.js 程序化建模**：所有恐龙/海洋生物均由 Three.js 几何体实时构建，无外部 GLB 依赖
- **完全离线**：所有模型、音效、音乐本地化，无任何运行时联网
- **幼儿无障碍**：语音旁白 + 视觉手势引导 + 防误触 + 零挫败设计
- **增强音乐**：每游戏独立 BGM，音乐随游戏状态变化
- **恐龙叫声**：3 种恐龙各有独特叫声，可点按钮反复听
- **贴纸收集册**：第一次完成每个小游戏获得发光贴纸，主菜单展示收集进度
- **全局 3D 气泡**：所有海底场景都有上升气泡，水下氛围更生动
- **语音独立开关**：可随时关闭/开启语音旁白
- **触觉反馈**：移动端支持轻震动，反馈更直观
- **后台自动暂停 BGM**：切走页面不吵人，回来自动继续

## 🎮 怎么玩

### 启动

```bash
git clone https://github.com/XucroYuri/dinosaur-ocean-paradise.git
cd dinosaur-ocean-paradise
python3 -m http.server 8765
```
浏览器打开 **http://localhost:8765**

> ⚠️ 不能直接双击 `index.html`（用了 ES Modules，浏览器要求 http 协议）。需用本地服务器。也可用 VS Code 的 "Live Server" 扩展。

### 5 个小游戏

| # | 游戏 | 玩法 |
|---|------|------|
| 🪼 | **管水母深海** | 4 个深海藏身处，找藏起来的恐龙，发光管水母漂浮 |
| ⚡ | **电鳗深海** | 5 个藏身处，电鳗游动放电 |
| 🐠 | **小鱼海底** | 6 个藏身处，成群彩色小鱼游来游去 |
| 🎪 | **手拉手转圈圈** | 3 只恐龙围圈转，越转越快，点击喷彩纸 |
| 💫 | **转头晕乎乎** | 让恐龙转圈，停下后晕乎乎倒地再爬起来 |

每局随机选一只恐龙藏起来——三角龙、翼龙、宝龙轮换。

## 🎈 幼儿无障碍设计

这是本项目最重要的设计理念——让**不识字、鼠标拿不稳、容易误触**的 3-4 岁孩子能**完全独立**玩通所有游戏。

- 🗣️ **语音旁白**：浏览器原生 Web Speech API（中英自动检测），所有提示都会"说"出来——"恐龙藏起来啦！找一找！"
- 👆 **3D 卡通手指指针**：会动的手指指向该点的地方，错 2 次后开始提示，错 6 次直接指出位置
- ✨ **目标发光跳动**：该点的藏身处脉动发光 + 缩放吸引点击
- 🏠 **返回二次确认**：第一次点 🏠 变 ❓ 抖动不退出，第二次才退出（防误触）
- 🛡️ **全局点击防抖**：所有按钮 0.8 秒冷却，防双击/连点导致状态错乱
- 💧 **空地点击反馈**：点水里冒气泡 + "咕嘟"水声，不再静默
- 🎈 **递进防挫败**：找错次数越多提示越强，保证最终能找到
- 📣 **大按钮 + emoji**：最小 64px，鲜艳颜色，不依赖识字
- 🔁 **无限循环**：找到就重新藏，可以一直玩

## 🏗️ 项目结构

```
dinosaur-ocean-paradise/
├── index.html              # 入口
├── style.css               # 幼儿友好大按钮样式
├── favicon.svg             # 图标
├── vendor/
│   ├── three.module.js     # three.js 核心（MIT，本地化）
│   └── BufferGeometryUtils.js
└── src/
    ├── main.js             # 主菜单 + 游戏切换 + 防抖 + 二次确认
    ├── engine.js           # three.js 场景/相机/渲染封装
    ├── audio.js            # WebAudio 音效 + BGM + 恐龙叫声
    ├── voice.js            # 语音旁白引擎（Web Speech API）
    ├── progress.js         # 贴纸收集/进度存档（localStorage）
    ├── guide.js            # 视觉引导（3D 手指指针 + 目标发光）
    ├── fx/                 # 特效（粒子、转场、水下气泡）
    ├── util.js             # 工具函数（缓动/补间）
    ├── actors/             # 角色抽象层
    │   ├── actor.js        # 基类（统一接口）
    │   ├── geoActor.js     # 程序化模型适配器
    │   └── factory.js      # 工厂（全部返回 Three.js 程序化模型）
    ├── dinos/              # 程序化恐龙（纯 Three.js 建模）
    │   ├── dino.js         # 基类
    │   ├── triceratops.js  # 三角龙
    │   ├── pteranodon.js   # 翼龙
    │   ├── baolong.js      # 宝龙（海底龙）
    │   └── moreDinos.js    # 霸王龙/剑龙/迷惑龙/迅猛龙/副栉龙
    ├── creatures/          # 程序化海洋生物（含群体行为）
    │   ├── siphonophore.js # 管水母（发光）
    │   ├── eel.js          # 电鳗（放电）
    │   ├── singleFish.js   # 单条小鱼
    │   └── fishSchool.js   # 小鱼群（boids 游动）
    └── games/              # 5 个小游戏
        ├── hideBase.js     # 捉迷藏基类（通用机制）
        ├── hideDeep1.js    # ① 管水母深海
        ├── hideDeep2.js    # ② 电鳗深海
        ├── hideShallow.js  # ③ 小鱼海底
        ├── spinRing.js     # ④ 手拉手转圈圈
        └── spinDizzy.js    # ⑤ 转头晕乎乎
```

## 🛠️ 技术栈

- **[three.js r160](https://threejs.org)** — 3D 渲染（本地化，离线）
- **原生 ES Modules** — 无构建步骤，无 bundler
- **WebAudio API** — 程序化合成所有音效和音乐，零音频文件
- **Web Speech API** — 浏览器原生语音旁白
- **纯 HTML/CSS/JS** — 无框架依赖

## 📦 模型与资产

本项目现在**不依赖任何外部 3D 模型文件**。所有角色、场景装饰均由 Three.js 几何体在运行时程序化构建：

- 恐龙：三角龙、翼龙、宝龙、霸王龙、剑龙、迷惑龙、迅猛龙、副栉龙
- 海洋生物：管水母、电鳗、小鱼、鱼群
- 环境：珊瑚、岩石、海葵、沉船、海草、贝壳、气泡等

这样带来的好处：完全离线、加载极快、风格统一、易于二次修改。

## 🙏 致谢

- **[然然](https://github.com/XucroYuri)** — 游戏的总设计师（3 岁多），提出所有核心玩法和创意
- **[three.js](https://threejs.org)** — 强大的 WebGL 3D 库，所有模型均由它程序化构建

## 📄 许可证

- **代码与程序化 3D 模型**：[MIT License](LICENSE) — 可商用、修改、分发
- 不再包含第三方 GLB/GLTF 模型资产

## 🤝 贡献

欢迎提 issue 和 PR！特别欢迎：
- 更多幼儿无障碍设计建议（然然会亲自测试）
- 新游戏模式（丢手绢、跷跷板等然然排队想要的功能）
- 更多 Three.js 程序化角色模型（特别是更多恐龙/海洋生物）
- 国际化（更多语言的语音旁白）

---

🐚 **然然玩得开心！**

这个项目展示了 vibe coding 如何让一个不到 4 岁的小朋友也能参与游戏设计——她用中文描述想法，AI 实现代码，爸爸把关方向。孩子的创意 + AI 的执行力 = 无限可能。
