# 手绘动画表现形式总表 + AI 生产线

> 调研时间：2026-12
> 目的：把手绘动画拆成可实现的「维度 → 参数 → 效果」，并对照本项目（白板App / Remotion 样本）给出已有能力与缺口。

---

## 0. 参考项目

| 项目 | 语言/栈 | 值得抄的点 |
|---|---|---|
| [gnipbao/whiteboard-video-engine](https://github.com/gnipbao/whiteboard-video-engine) | Python + FFmpeg | 30 套视觉配方、线稿 provider、轮廓感知上色、按块/整幅两种上色范围、4 种手 |
| [gnipbao/story-to-handdrawn-video](https://github.com/gnipbao/story-to-handdrawn-video) | Remotion | 297 画风 + 30 配色、逐层绘制（文字→黑白→彩色）、右下角翻书 |
| [masihsultani/whiteboard-animator](https://github.com/masihsultani/whiteboard-animator) | Python | 图片 → 手绘揭示视频，Kinoslide 的渲染内核 |
| [subroy13/handanim](https://github.com/subroy13/handanim) | Python | 程序化「人手风格」笔画生成（抖动、速度曲线） |
| [Rsverma/OpenDoodler](https://github.com/Rsverma/OpenDoodler) | C# WPF | 描线、手部皮肤、Ken Burns 镜头、场景模板 |
| [dai-shi/excalidraw-animate](https://github.com/dai-shi/excalidraw-animate) | JS | Excalidraw 场景 → 逐元素动画，按 order/duration 排程 |
| [excalimate/excalimate](https://github.com/excalimate/excalimate) | TS | 关键帧、相机、Magic Canvas、MCP 给 Agent 调用 |
| [eccentricnode/rough-remotion](https://github.com/eccentricnode/rough-remotion) | Remotion + rough.js | 代码生成手绘流程图 + 描线动画 + 分屏 |
| [roughjs/rough](https://github.com/roughjs/rough) | JS | 手绘线段/矩形/圆，roughness/bowing/hachure 参数 |
| [dai-shi/excalidraw-animate] 同源的 [Inkplainer](https://github.com/NadirWeb-App/Inkplainer-OS) | 浏览器 | 上传内容→选风格→导出 MP4/WebM |
| [DrawFlow](https://github.com/Zahoor-ishfaq/drawflow) | React/Electron | 真实手部素材、字幕、运动路径、无限纸面 |
| [storyboard skill: iart-ai/explainer-video-skills](https://github.com/iart-ai/explainer-video-skills) | Skill | `stroke-dashoffset` 描线、路径顺序、填色后置 |

关键结论（多家一致）：

1. **描线的本质**是 `stroke-dashoffset`（SVG）或像素显色（Canvas），不是真的画线。
2. **填色必须后置**：先描轮廓，再淡入/扫入填充，否则会盖住线。
3. **路径顺序决定像不像人画的**：长线优先、抬笔处断开、按「主体→细节」排序。
4. **线稿来源**可以本地模型（Informative Drawings / Anime2Sketch）或生图模型直出。
5. **风格不是滤镜**：它同时决定构图、线语言、配色、纸张、渲染参数。

---

## 1. 线条语言（Line Language）

| 表现形式 | 做法 | 可调参数 | 本项目 |
|---|---|---|---|
| 单线 / 等粗 | 一条固定 lineWidth | 宽度、颜色、端点 | ✅ `penStyle=marker` |
| 铅笔 | 低透明度 + 细抖动 + 叠两遍 | 抖动、粗糙、压感 | ✅ `pencil` |
| 粉笔 | 颗粒噪声 + 断点 | 颗粒密度、断笔率 | ✅ `chalk` |
| 毛笔 / 书法 | 压感宽度曲线 + 起收笔渐细 | taper、pressure、笔锋角 | ✅ `brush`（回退铅笔） |
| 双线 / 重描 | 同路径偏移 (1.6,1.1) 再描一次 | 偏移量、第二遍透明度 | ✅ `doubleLine` |
| 虚线 | dash pattern | 段长、间隔、偏移 | ✅ `dash` |
| 线宽层级 | 外轮廓粗、内部细节细 | 全局倍率 + 按长度分档 | 🟡 `strokeScale` |
| 压感 / 速度 | 按笔画速度改变宽度 | 压感强度、速度曲线 | 🟡 有字段，未完整映射 |
| 线抖动（boil） | 每帧/每几帧给控制点加确定性噪声 | 幅度、频率、帧率（on twos） | ❌ 缺 |
| 断笔 / 飞白 | 按弧长随机断开 | 断笔长度、概率 | ❌ 缺 |
| 抗锯齿软边 | 边缘 alpha 渐变 | 软边宽度 | ✅ 引擎内 |
| 手绘几何（rough.js） | roughness / bowing / hachure | 粗糙度、弯曲、填充线角度 | ❌ 未引入 |

**细化：line boil 的三种做法**

- 逐帧随机：每帧噪声不同 → 最强「手绘感」，也最闪
- on twos：每 2 帧换一次 → 经典 2D 动画质感（推荐默认）
- 低频呼吸：每 6~12 帧缓慢变形 → 安静、适合讲解

---

## 2. 上色 / 填充（Fill）

| 表现形式 | 做法 | 参数 | 本项目 |
|---|---|---|---|
| 轮廓感知涂色 | 洪水填充被线围住的区域 | 容差、是否只填闭合区 | 🟡 引擎有 region |
| 笔刷上色 | 笔刷沿墨迹走，近笔扩散 | 半径、补色开关、速度 | ✅ brush |
| 色块蛇形涂满 | 按块从上到下左右扫 | 块顺序、笔刷半径、重叠 | ✅ block |
| 整幅一次上色 | 全屏左→右渐变揭示 | 起始位置、渐变宽度 | ❌ 缺（whiteboard-engine 的 scene scope） |
| 先线后色 | 线画完再填 | 延迟比例 | ✅ `delayRatio` |
| 边画边色 | 线没画完就上色 | 重叠比例 | ✅ `direct` |
| 水彩 / 湿边 | 多层低透明度 + 边缘加深 | 层数、扩散、边缘色 | ❌ |
| 蜡笔 / 干刷 | 纹理笔刷 + 抖动 | 颗粒、压力、断色 | 🟡 block 的 crayon |
| 网点 / 半调 | 点阵遮罩 | 点距、角度 | ❌ |
| 高光 / 阴影 | 二次浅色层 + 偏移 | 偏移、透明度、模糊 | ❌ |

**细化：上色范围**

- `block`：每个自然物体单独上色，物体之间不串色（默认）
- `scene`：整幅画面作为一张注册图，从左到右统一揭示（适合风景/背景）
- `object`：识别主体（人/物）优先上色，背景最后

---

## 3. 笔与手（Hand / Tool）

| 表现形式 | 做法 | 参数 | 本项目 |
|---|---|---|---|
| 固定手素材 | PNG 手 + 锚点 | 手型、大小、旋转 | ✅ pen-hd.png |
| 多手型 | asian / black / children / white | 手型切换 | 🟡 只有一套 |
| 左右手 | 水平镜像 + 锚点翻转 | 镜像 | ❌ |
| 工具切换 | 铅笔/马克笔/橡皮 | 工具队列 | ❌ |
| 笔尖锁定 | 笔尖锚点对齐绘制点 | 锚点 x/y | ✅ |
| 手滑行（起笔→涂色） | 两阶段之间插值移动 | 帧数、缓动 | 🟡 部分引擎 |
| 抬笔 | 笔画之间手抬起 | 抬笔高度、时长 | 🟡 `drawGap` |
| 无手模式 | 只出画面 | — | ✅ `showPen=false` |

---

## 4. 纸张与材质（Paper）

| 表现形式 | 做法 | 参数 | 本项目 |
|---|---|---|---|
| 纯白纸 | 无纹理 | — | ✅ |
| 米色 / 暖纸 | 底色 + 细颗粒 | 颜色、颗粒 | ✅ paperCanvas |
| 牛皮纸 | 深底 + 纤维 | 纤维密度 | ✅ kraft |
| 黑板 | 深色底 + 白粉笔 | 粉笔颗粒 | ✅ black + chalk |
| 纸纹 / 布纹 | 平铺纹理 | 纹理强度、缩放 | ✅ texture |
| 暗角 | 径向渐变压暗 | 强度、范围 | ✅ vignette |
| 折痕 / 胶带 | 叠加装饰层 | 位置、旋转 | ❌ |
| 便签 / 拍立得 / 文件夹 | 卡片形状 | 圆角、阴影、内边距 | ✅ cardStyle |
| 网格 / 点阵背景 | 装饰图案 | 间距、颜色 | ✅ bgDesign |

---

## 5. 镜头与空间（Camera）

| 表现形式 | 做法 | 参数 | 本项目 |
|---|---|---|---|
| 固定机位 | 无相机 | — | ✅ 模式一 |
| 推近 / 拉远 | zoom 关键帧 | from/to、缓动 | ✅ lens |
| 平移 / 摇镜 | x/y 关键帧 | 距离、方向 | ✅ |
| 跟笔尖 | 相机跟随当前绘制点 | 强度、平滑、最大偏移 | ✅ lens.follow |
| 微动 / 呼吸 | 正弦缩放 + 轻微旋转 | 幅度、速度 | ✅ breath |
| 镜头框（多镜） | 世界坐标 + 无限幕布 | 位置、缩放 | ✅ 模式二 |
| 路线飞行 | 沿 SVG 路线弧长移动 | 路线、面包屑 | ✅ 模式三 |
| 环绕 / 侧拍 / 甩镜 | 旋转、skew、模糊 | 角度、模糊量 | ✅ 模式二/三，模式一近似 |
| 视差 | 背景层比内容移动慢 | 深度 0~100% | ✅ parallax |
| 分屏 / 蒙太奇 | 双画面 | 分割比例 | ❌ |

---

## 6. 入场 / 离场 / 转场（Transition）

| 表现形式 | 做法 | 本项目 |
|---|---|---|
| 淡入 / 淡出 | alpha | ✅ |
| 滑入 / 移出 | 位移 + 缓动 | ✅ |
| 弹入 / 缩走 | 缩放回弹 | ✅ |
| 擦除 | clip 推进 | ✅ |
| 模糊 | 模糊 + alpha | ✅ |
| 旋转 | rotate + scale | ✅ |
| 上浮 | 位移 + alpha | ✅ |
| 手绘入场 | 逐笔描线 | ✅ |
| 打字机 | 逐字出现 | ✅ |
| 墨迹扩散 | 不规则圆遮罩 | ✅（内容转场 ink） |
| 翻书 | 3D 卷页 | ❌ |
| 撕纸 / 剪纸 | 不规则边缘遮罩 | ❌ |
| 纸张滑动 / 镜框滑轨 | 卡片位移 | ✅ frameslide |
| 闪白 / 故障 / 分屏 | 全屏效果 | ✅ 内容转场 |

---

## 7. 文字与标注（Text & Annotation）

| 表现形式 | 做法 | 本项目 |
|---|---|---|
| 手写体 | 手写字体 | ✅ MaShanZheng / LongCang |
| 逐字书写 | 按字推进 | ✅ typewriter |
| 真实笔顺 | 汉字笔画数据 | ✅ chinese-strokes.json |
| 高亮 | 半透明色块扫过 | ✅ |
| 下划线 / 波浪线 | 路径绘制 | ✅ underlineWave |
| 圈选 / 箭头 / 方框 | 手绘图形 | 🟡 部分 |
| 标注气泡 | 手绘气泡 + 尾巴 | ✅ bubble |
| 放大镜 / 聚焦框 | 遮罩 + 放大 | ❌ |
| 贴纸 / 图钉 | 素材叠加 | ❌ |

---

## 8. 图形与图表（Diagram）

| 表现形式 | 做法 | 本项目 |
|---|---|---|
| 手绘箭头 | 曲线 + 箭头 | 🟡 |
| 流程图 | 节点 + 边，按顺序绘制 | 🟡 可手工搭 |
| 思维导图 | 放射状布局 | ❌ |
| 柱状 / 折线 / 饼图 | 逐条生长 | ✅ chart |
| 对比 / 前后 | 分屏或叠化 | ❌ |
| 进度条 / 计时器 | 数值动画 | ✅ 数字变化 |
| 地图高亮 | 区域路径 + 填充 | ✅ 地图系统 |

---

## 9. 角色与叙事（Character）

| 表现形式 | 做法 | 本项目 |
|---|---|---|
| 火柴人 | 关节 + 走路循环 | ❌ |
| 表情 / 口型 | 表情表切换 | ❌ |
| 逐帧动画 | 序列帧 | 🟡 视频素材 |
| 变形（morph） | 路径插值 | 🟡 morph 转场 |
| 角色入场 / 退场 | 位移 + 缩放 | ✅ |
| 角色跟随路线 | 路径 + 朝向 | ❌（有运动路径规划） |

---

## 10. 混合媒介 / 特殊（Hybrid）

| 表现形式 | 做法 | 本项目 |
|---|---|---|
| 照片 + 线稿 | 线稿叠加照片 | ✅ lineSvg relay |
| 图片自动抠图 | 去背景 / 透明 alpha | ✅ 新加 |
| 剪纸拼贴 | 不规则边缘 + 阴影 | ❌ |
| 3D 旗帜 / 布料 | 网格变形 | 🟡 flag-waving 技能 |
| 定格 / 逐帧 | 序列帧 | 🟡 |
| 真实视频嵌入 | 视频素材 | ✅ |

---

## 11. AI 生成管线（5 种）

### A. 文生图 → 线稿 → 描线

```
剧本 → 分镜 → 生图（含手写字）→ 线稿提取（Informative Drawings / Anime2Sketch）
→ 骨架追踪 → 路径排序 → 描线 → 轮廓上色 → 合成
```

- 优点：任何题材都能出线稿
- 风险：线稿不闭合、细节过密、文字变乱码
- 对应：`whiteboard-video-engine` 的 `render-photo`

### B. 生图直出「母图」→ 分层揭示

```
生图（文字+插画一体）→ 拆文字区/插画区 → 黑白层由彩色图派生 → 逐层揭示
```

- 优点：文字 100% 可控、构图稳定
- 缺点：不是逐笔，观感是「层揭示」而非「手绘」
- 对应：`story-to-handdrawn-video` 的逐层绘制

### C. ControlNet / scribble 约束

用线稿/涂鸦作为条件图，保持构图，再生成彩色版；线稿本身来自手绘或矢量化。

### D. 矢量化（potrace / VTracer）→ SVG 描线

位图 → SVG 路径 → `stroke-dashoffset` 逐段描线。
适合图标、线稿、logo；不适合复杂插画（路径碎）。

### E. SVG / 代码直接生成（LLM 友好）

用 rough.js / Excalidraw DSL / 自己的 DSL 生成图形，天然可描线、可编辑、可确定性渲染。
适合流程图、架构图、知识图；不适合写实插画。

**选型建议**

| 内容 | 管线 |
|---|---|
| 写实照片/插画 | A（Informative Drawings） |
| 绘本/故事页 | B（母图分层） |
| 品牌插画 | C（线稿约束 + 生图） |
| 图标/线稿/logo | D |
| 图表/流程/架构 | E |

---

## 12. 视觉风格体系（30 种精选，11 类）

> 来自 `story-to-handdrawn-video` 的 327 项资产与 `whiteboard-video-engine` 的 30 套配方，按画材归类。

1. **铅笔 / 石墨**：铅笔速写、石墨素描、建筑线稿、rough pencil
2. **彩铅**：彩铅日记、儿童蜡笔、干刷彩铅
3. **水彩**：旅行水彩、湿边水彩、淡彩速涂
4. **马克笔**：白板马克笔、POP 海报、双色重点
5. **墨水 / 钢笔**：钢笔墨线、漫画分镜、ligne claire
6. **剪纸 / 拼贴**：肌理剪纸、报纸拼贴、胶带拼贴
7. **粉笔 / 黑板**：黑板讲解、粉笔速写
8. **版画 / 网点**：木刻、丝网、半调网点
9. **极简线条**：单线图标、连续线描、一笔画
10. **复古 / 印刷**：旧教科书、Risograph、蓝晒
11. **数字 / 扁平**：扁平插画、2.5D 等距、霓虹线稿

每套风格建议字段：

```json
{
  "id": "colored-pencil-diary",
  "paper": "warm",
  "line": { "style": "pencil", "width": 1.2, "boil": "twos", "jitter": 1.5 },
  "fill": { "style": "crayon", "scope": "block", "opacity": 0.9 },
  "palette": ["#F4C542", "#E07A5F", "#3D405B"],
  "hand": "asian",
  "camera": { "ease": "out", "micro": true },
  "compat": "native"
}
```

---

## 13. 本项目现状矩阵

| 能力 | 状态 | 备注 |
|---|---|---|
| 描线（SVG/图片） | ✅ | 快速跟随 / 笔刷 / 色块 |
| 手部素材 + 笔尖锁定 | ✅ | pen-hd.png |
| 透明抠图 | ✅ | 三引擎 alpha |
| 线 boil | ❌ | 只有整体 lineShake |
| rough.js 几何 | ❌ | 未引入 |
| 整幅上色 / scene scope | ❌ | 只有按块 |
| 水彩 / 网点 / 高光 | ❌ | 未做 |
| 多手型 / 左右手 | ❌ | 只有一套 |
| 翻书 / 撕纸 | ❌ | 未做 |
| 模式一相机转场 | ✅ | 本轮补的近似 |
| 模式二/三相机 + 路线 | ✅ | |
| 视差 | ✅ | 转场时关闭 |
| 字幕 / 手写体 | ✅ | |
| 风格预设 | ❌ | 参数散落，未打包 |
| AI 线稿 provider | ❌ | 依赖外部模型 |
| 母图分层揭示 | ❌ | 未做 |

---

## 14. 建议优先级

**P0（直接提升观感，改动小）**

1. 线 boil（on twos，幅度可调）—— 手绘感提升最大
2. 风格预设（把现有参数打包成 8~12 套）
3. 整幅上色（scene scope）—— 风景/背景不再一块块出现

**P1（差异化）**

4. 多手型 / 左右手
5. 水彩 / 干刷填充
6. 翻书转场
7. 标注套件（圈选/箭头/放大镜）

**P2（工程量大）**

8. 火柴人 / 表情系统
9. AI 线稿 provider 接入
10. 母图分层揭示管线

---

## 15. 参数命名对照（建议统一）

| 概念 | 建议字段 | 本项目现有 |
|---|---|---|
| 线宽 | `line.width` | `strokeScale` |
| 线抖 | `line.boil` | `lineShake` |
| 压感 | `line.pressure` | `pressure` |
| 抬笔 | `line.lift` | `drawGap` |
| 上色方式 | `fill.style` | `mode` |
| 上色范围 | `fill.scope` | 无 |
| 笔刷半径 | `fill.radius` | `brushRadius` |
| 上色速度 | `fill.speed` | `colorSpeed` |
| 手型 | `hand.kind` | 无 |
| 纸 | `paper.type` | `paper` |
| 纸纹 | `paper.texture` | `paperTexture` |
| 相机 | `camera.*` | `lens` / `frame` |
| 风格 | `style.id` | 无 |

---

## 16. 一句话总结

手绘动画的「像」由四件事决定：**线的呼吸（boil）、填色的时机、路径的顺序、纸的质感**。
本项目已经解决了「能画、能描、能上色、能转场」，下一步最划算的是
**线 boil + 风格预设 + 整幅上色**，而不是继续堆转场类型。
