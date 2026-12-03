# 白板手绘动画 App · 开发方案（v1）

> 目标：把现有 Remotion 手绘系统的能力，做成手机端可交付的产品。
> 适用：Android / iOS / 鸿蒙（NEXT）。
> 本文是**决策文档**，不是讨论稿。标注「已定」的条目不再反复。

---

## 1. 产品定义（已定）

**一句话**：导入 SVG / 图片，排成若干"幕"，用一支笔逐笔画出，对齐人声与字幕，导出 MP4。

**两种模式，一个项目三选一**

| | A · 画布固定 | B · 幕布镜头 | C · 无限幕布 |
|---|---|---|---|
| 谁在动 | 素材进出场 | 镜头按幕平移 | **镜头跟着笔尖走** |
| 世界 | 等于屏幕 | 固定幕布 | 蛇形排布的大画布 |
| 转场 | 淡入/滑动 | 平移 + 拉远 | 连续跟随，无转场 |
| 现有对应 | 手绘滑动系统 | 无限平面手绘 | 路线镜头手绘 |

**同一引擎**：场景图 + 相机。A = 相机锁死；B = 场景锁死。不写两套。

**明确不做**：多轨自由剪辑、关键帧曲线、AI 生图、素材市场、字幕编辑器、翻书类花哨转场。

---

## 2. 竞品的时间模型（参考）

| 产品 | 时间粒度 | 对齐方式 |
|---|---|---|
| **VideoScribe** | 每个元素三个阶段：入画（Animate 时长）/ 暂停（Pause）/ 出场；相机有独立 pause + transition | 底部时间轴，把人声和画面手动对齐；音频可剪切 |
| **Doodly** | 每个元素有 draw time；每个场景有总时长 | 场景时长 + 旁白手动对 |
| 共同点 | **元素级时长 + 场景级总时长 + 时间轴对人声** | |

我们的适配：
- 幕 = 一个 SVG（几十~几百条路径）。**幕内路径时长自动按长度分配**，不暴露给用户。
- 幕级暴露 `draw / hold / transition`，这就是 VideoScribe 的"Animate / Pause / Transition"。
- 需要精调时，允许对单条路径覆盖时长（高级项，默认隐藏）。

---

## 3. 时间模型（核心设计）

### 3.1 基本单位

- **一切时长用「秒」（double，保留 3 位）**，绝不存帧。
- 渲染时 `frame = round(t × fps)`；预览和导出共用同一个 `render(t)`。
- 帧率是导出参数，改它不影响时间线。

### 3.2 幕的构成

```
幕 i 时长 = preDelay + draw + hold + transition
```

| 字段 | 默认 | 范围 | 说明 |
|---|---|---|---|
| `preDelay` | 0 s | 0–3 | 开画前空镜 |
| `draw` | 自动 | 0.5–120 | 绘制时长 |
| `hold` | 0.8 s | 0–10 | 画完停留（含素材淡入） |
| `transition` | 0.6 s | 0–4 | 转场；B 模式由距离推导 |

### 3.3 draw 的三种来源（用户在每幕上选）

| 模式 | 公式 | 用途 |
|---|---|---|
| **auto** | `draw = ΣL_i / penSpeed + travelGap ×(n−1)` | 没空精调，一键出片 |
| **manual** | 用户拖时长条直接给秒数 | "我自己控制绘制" |
| **audio** | `draw = sub_i.dur − preDelay − hold − transition` | 导入字幕时间戳 |

`penSpeed` 默认 900 px/s（以 1920 宽为基准），`travelGap` 默认 0.02 s/条。

### 3.4 总时长

| 情况 | 总时长 T |
|---|---|
| 有音频 | **T = 音频长度（锁定）**，用户只能分配，不能改总长 |
| 无音频 | `T = Σ 幕时长`，**不设上限** |

> "用户决定时长"的准确含义：有人声时，用户决定**每幕分到多少秒**；没人声时，用户通过加幕/改幕时长自然决定总长。UI 只显示预估（如「预计 3:24，编码约 1.5 分钟」），不做任何硬限制。

### 3.5 有音频时的分配算法

```
1. natural_i = ΣL_i / penSpeed
2. target_i  = sub_i.dur − hold − transition
3. if target_i ≥ natural_i:
       draw_i = target_i          # 画慢一点，余量归 hold
   else:
       speed_i = ΣL_i / target_i  # 画快一点，夹在 [penSpeed, 2.5×penSpeed]
       draw_i  = target_i
4. if target_i < ΣL_i / (2.5×penSpeed):   # 实在画不完
       overflow 策略：
         continue  → draw 延长，后续幕整体后移（音画会错位，提示用户）
         compress  → 丢弃尾部路径，快进到完成（默认）
         drop      → 不画，直接淡入
5. if Σ幕 < T: 差额按 hold 比例分摊；若全为 0 则全部给最后一幕
```

**笔速是结果，不是输入**：`penSpeed_i = ΣL_i / draw_i`。这样"文案长→画得久"自动成立，不会出现某一幕快得像闪现。

### 3.6 B 模式的转场时长由距离推导

```
transDur = clamp(dist(prev, next) / camSpeed, 0.6, 4.0)
```
`camSpeed` 默认 1200 px/s，用户可调（慢/中/快）。

---

## 4. 数据模型

```ts
type Project = {
  schemaVersion: 1
  mode: 'canvas' | 'world'
  canvas: { w: 1920; h: 1080; fps: 30 | 24 | 25 | 60 }
  paper:  { type: 'white' | 'kraft' | 'black'; texture: number }   // 0–1
  pen:    { style: number; scale: number; angle: number; hideOnEnd: boolean }
  stroke: { width: number; color: string; jitter: number; doubleStroke: boolean; smooth: boolean }
  audio?:      { src: string; offsetSec: number; gain: number }
  subtitles?:  { src: string; offsetSec: number; style: SubtitleStyle }
  scenes: Scene[]
}

type Scene = {
  id: string
  svgSrc: string
  imageSrc?: string
  world?: { x: number; y: number; scale: number }   // mode='world'
  timing: {
    mode: 'auto' | 'manual' | 'audio'
    drawSec?: number
    holdSec: number
    preDelaySec: number
    overflow: 'continue' | 'compress' | 'drop'
  }
  transition: { type: 'pan' | 'slide' | 'fade' | 'none'; sec?: number }
  reveal?:    { type: 'none' | 'hatch' | 'fade'; density?: number }
}
```

项目文件：`.wbs`（JSON）+ 同级 `assets/` 目录；素材用相对路径；含 `schemaVersion` 做迁移。

---

## 5. 渲染架构

### 5.1 管线

```
render(t):
  cam      = cameraAt(t)              // 预计算矩阵，查表
  viewport = cam.rect()
  visible  = cull(scenes, viewport, margin=200)
  tiles    = ensureBaked(visible)     // 已画完的内容 → ui.Image
  drawPaper()
  drawStatic(tiles)
  drawActive(scene, t)                // 最多 1 条路径在变
  drawPen()
  drawSubtitles()
```

### 5.2 大幕布的六条优化（按性价比）

1. **编译期预算**：导入时算好每条路径的长度、采样折线（≤100 点）、dash 数组、每帧 progress 表、相机每帧矩阵。播放时只查表。
2. **视口剔除**：只保留视口 +200px 的场景对象。
3. **静态层烘焙**：画完且离开视口的幕 → 烘成世界坐标 tile（2048²，LRU 8 块，约 128MB）。
4. **绘制/镜头互斥**：镜头动时不画；画时镜头不动。
5. **LOD**：远景/快速平移用 RDP 简化路径。
6. **分段预渲染**：完全静止的段（hold），导出时复用同一帧。

> 世界 11400×8000 全烘焙 = 346MB，所以必须 tile + LRU，不能整张。

### 5.3 渲染器形态

**不用 SVG DOM + CSS transform**（每帧重新光栅化整棵 DOM）。用 **Canvas/Skia 场景图**，自己做图层合成。

---

## 6. 技术标准（已定）

| 编号 | 标准 | 内容 |
|---|---|---|
| S1 | 坐标系 | 逻辑画布 1920×1080（或 1080×1920）；1 unit = 1 px @ zoom 1；世界坐标独立 |
| S2 | 时间 | 秒（double），`frame = round(t×fps)`；禁止存帧号 |
| S3 | 项目格式 | `.wbs` JSON + `assets/`，`schemaVersion` 必填 |
| S4 | SVG 契约 | 必须 `viewBox`；只处理 `<path>`；`stroke-width` 必填或由 `widths[]` 提供；忽略 `<text>/<image>/<filter>/<style>/<clipPath>`；`transform` 仅接受 translate/scale（导入时烘焙进坐标） |
| S5 | 图片 | PNG/JPG/WebP；长边 ≤2048；导入时压缩为 WebP |
| S6 | 音频 | M4A/AAC 48kHz stereo；导入时统一转码 |
| S7 | 字幕 | SRT（UTF-8）+ 内部 JSON 缓存；支持 `offsetSec` 整体偏移 |
| S8 | 视频输出 | MP4 / H.264 High@4.1 / yuv420p / 30fps / 1080p / 12 Mbps / AAC 128kbps / faststart |
| S9 | 代码分层 | `core`（纯逻辑，无 UI 依赖）/ `render`（Canvas）/ `ui` / `platform`（编码、文件） |
| S10 | 确定性 | 同一 `.wbs` 在任意设备导出结果逐帧一致；禁止 `Math.random()`，噪声用 `hash(seed, index)` |

---

## 7. 技术栈决策

### 7.1 候选矩阵

| 方案 | 三端 | 大幕布性能 | 时间轴 UI | 导出 | 复用现有 TS | 风险 |
|---|---|---|---|---|---|---|
| **Flutter** | A/iOS 原生 + Flutter-OH | 高（Skia） | **最高** | 3 个插件 | 低 | 鸿蒙插件生态 |
| RN + Skia | A/iOS + RNOH | 高 | 高 | 3 个插件 | **最高** | Skia 无 OHOS 构建 |
| Web + 3 壳 | 全 | 中 | 中 | WebCodecs（鸿蒙待验） | 高 | WebView 内存/性能上限 |
| C++ 内核 + 3 UI | 全 | 最高 | 低 | 原生 | 低 | 3 倍 UI 工作量 |

### 7.2 结论（已定）

**主方案：Flutter。**

理由（按权重）：
1. 本产品 60% 工作量在"自定义 2D 绘制 + 自定义 UI（时间轴/拖拽）"，Flutter 两项都是原生强项。
2. `CustomPainter` + `ui.Picture` 缓存 + `ui.Image` tile，能完整实现第 5 节的六条优化。
3. 一套代码覆盖 Android/iOS；鸿蒙走 Flutter-OH（官方季度跟版）。
4. 导出只写 3 个平台插件（`AVAssetWriter` / `MediaCodec` / `OH_AVCodec`），边界清晰。

**备选：RN + react-native-skia**——若团队只接受 TypeScript，且鸿蒙可延后。
**不选：Web 三壳**——5 分钟 1080p 导出 + 大幕布 + tile 缓存，WebView 的内存与稳定性会成为长期债。
**不选：C++ 内核 + 3 UI**——UI 占比太高，收益不匹配。

### 7.3 先做的两个 spike（1 周）

1. 大幕布 tile 渲染：24 幕世界，1080p，60fps，中端安卓机。
2. 三端导出：10 秒 1080p30 MP4，Android / iOS 各跑通；鸿蒙测 `OH_AVCodec`。

任一 spike 不过 → 回到第 7.1 重新选型，不硬扛。

---

## 8. 模块划分

| # | 模块 | 关键内容 |
|---|---|---|
| 1 | 项目 | `.wbs` 读写、自动保存、崩溃恢复、迁移 |
| 2 | 素材 | SVG 解析与校验、路径编译、图片/音频/字幕导入 |
| 3 | 编排 | 两种模式、幕列表排序、世界坐标摆放、进出场 |
| 4 | 时间 | 第 3 节模型、时长条、吸附、溢出策略 |
| 5 | 字幕 | SRT 解析、绑定、整体偏移、样式 |
| 6 | 参数 | 笔/线/抖动/纸纹/帧率（分级：常用 6 + 高级 20） |
| 7 | 预览 | 实时低清 / 渲染预览高清 / scrub |
| 8 | 导出 | 三端编码、队列、水印、进度 |

---

## 9. 里程碑（1 人 / 2 人）

| 阶段 | 内容 | 1 人 | 2 人 |
|---|---|---|---|
| P0 | 两个 spike | 1 周 | 1 周 |
| P1 | 核心引擎：解析、编译、求值、单幕渲染、笔 | 4 周 | 2.5 周 |
| P2 | 多幕 + 两模式 + 相机 + tile | 3 周 | 2 周 |
| P3 | 时间轴 + 字幕 + 音频 | 3 周 | 2 周 |
| P4 | 三端导出 + 项目保存 | 2 周 | 1.5 周 |
| P5 | 打磨 + 预设 + 上架 | 3 周 | 2 周 |
| P6 | 鸿蒙移植（Flutter-OH） | 2–4 周 | 1.5–2 周 |
| **合计** | | **18–20 周** | **12–13 周** |

MVP（P0–P2 + 简单导出）约 **8–9 周**。

---

## 10. 风险清单

| 风险 | 影响 | 对策 |
|---|---|---|
| 鸿蒙无成熟编码插件 | 导不出 | 自写 `OH_AVCodec` 插件；P0 先验证 |
| Flutter-OH 版本滞后 | 只能用旧版 API | 锁 3.27/3.35，避免新特性 |
| 大幕布 tile 内存 | 低端机 OOM | tile 2048² + LRU 6 块 + 降级到 1024² |
| 5 分钟以上长片导出 | 编码时间长/发热 | 分段编码 + 后台任务 + 进度提示 |
| SVG 多样性 | 导入失败 | S4 契约 + 明确报错，不猜 |
| 字体授权 | 上架风险 | 只用 OFL 字体（思源/霞鹜），不用系统手写体商用 |

---

## 11. 与现有代码的对应

| 现有 | 迁移方式 |
|---|---|
| `svg-draw-algorithm.ts` | 直接翻译成 Dart（`getDrawDuration`、采样、聚类） |
| `SketchPath` / `SketchHand` | 重写为 Canvas 绘制 + 查表 |
| `SketchFilter` | 改为导入时几何抖动，移除运行时滤镜 |
| `buildTimeline` | 改为第 3 节时间模型 |
| `CAROUSEL` / `seq` | 改为 `scenes[]` 数据 |
| `镜头感.ts` / `ROUTE` | 改为相机关键帧 |
| `字幕数据.ts` | 改为 SRT 导入 |
