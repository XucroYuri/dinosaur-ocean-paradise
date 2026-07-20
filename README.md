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
- **真实 3D 模型**：Quaternius 卡通恐龙（带骨骼动画），风格统一
- **完全离线**：所有模型、音效、音乐本地化，无任何运行时联网
- **幼儿无障碍**：语音旁白 + 视觉手势引导 + 防误触 + 零挫败设计
- **增强音乐**：每游戏独立 BGM，音乐随游戏状态变化
- **恐龙叫声**：3 种恐龙各有独特叫声，可点按钮反复听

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
│   ├── GLTFLoader.js       # GLB 加载器（MIT）
│   ├── BufferGeometryUtils.js
│   └── models/             # 所有 GLB 模型（CC0）
│       ├── dinos/          # 8 只恐龙
│       └── creatures/      # 海洋鱼
└── src/
    ├── main.js             # 主菜单 + 游戏切换 + 防抖 + 二次确认
    ├── engine.js           # three.js 场景/相机/渲染封装
    ├── audio.js            # WebAudio 音效 + BGM + 恐龙叫声
    ├── voice.js            # 语音旁白引擎（Web Speech API）
    ├── guide.js            # 视觉引导（3D 手指指针 + 目标发光）
    ├── util.js             # 工具函数（缓动/补间）
    ├── actors/             # 角色抽象层
    │   ├── actor.js        # 基类（统一接口）
    │   ├── gltfActor.js    # GLB 模型（骨骼动画 + 自动加翅膀）
    │   ├── geoActor.js     # 几何体恐龙适配器
    │   └── factory.js      # 工厂（自动选 GLB 或几何体）
    ├── dinos/              # 几何体恐龙（GLB 回退方案）
    │   ├── dino.js         # 基类
    │   ├── triceratops.js  # 三角龙
    │   ├── pteranodon.js   # 翼龙
    │   └── baolong.js      # 宝龙（海底龙）
    ├── creatures/          # 几何体海洋生物（含群体行为）
    │   ├── siphonophore.js # 管水母（发光）
    │   ├── eel.js          # 电鳗（放电）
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

3D 模型来自免费 CC0 资源，可商用、无需署名。完整清单见 [ASSETS.md](ASSETS.md)。

- 恐龙：[Quaternius Animated Dinosaur Pack](https://quaternius.com/packs/animateddinosaurs.html)（CC0，带骨骼动画）
- 海洋鱼：[Poly Pizza](https://poly.pizza)（CC0）
- 自研：几何体恐龙/海洋生物、所有音效音乐、UI 代码

想替换为自己的模型？把 GLB 放进 `vendor/models/` 对应目录即可，代码自动加载，找不到自动回退几何体版。详见 `vendor/models/下载说明.md`。

## 🙏 致谢

- **[然然](https://github.com/XucroYuri)** — 游戏的总设计师（3 岁多），提出所有核心玩法和创意
- **[Quaternius](https://quaternius.com)** — 优秀的 CC0 卡通恐龙模型包
- **[Poly Pizza](https://poly.pizza)** — CC0 低多边形模型库
- **[three.js](https://threejs.org)** — 强大的 WebGL 3D 库

## 📄 许可证

- **代码**：[MIT License](LICENSE) — 可商用、修改、分发
- **3D 模型资产**：CC0 1.0 Universal（公有领域）— 详见 [ASSETS.md](ASSETS.md)

## 🤝 贡献

欢迎提 issue 和 PR！特别欢迎：
- 更多幼儿无障碍设计建议（然然会亲自测试）
- 新游戏模式（丢手绢、跷跷板等然然排队想要的功能）
- 更多 CC0 角色模型（特别是真正的翼龙）
- 国际化（更多语言的语音旁白）

---

🐚 **然然玩得开心！**

这个项目展示了 vibe coding 如何让一个不到 4 岁的小朋友也能参与游戏设计——她用中文描述想法，AI 实现代码，爸爸把关方向。孩子的创意 + AI 的执行力 = 无限可能。
