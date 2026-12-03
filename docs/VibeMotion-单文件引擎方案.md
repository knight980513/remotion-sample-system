# VibeMotion 单文件引擎 · 方案 v2

> 日期：2026-12-02
> 目标：在手机 / WebView 里，不装 Node、不跑服务器、不引入 Remotion，做出可编辑、可导出、可单文件分享的 VibeMotion 级动画。
> 依据：`白板App/docs/功能全集.md`、`技术参数与实现说明.md`、`动画效果分类库.md`、`高级动效总结与实施方案.md`，以及 VibeMotion 官方 Features/FAQ、`vibe-motion` GitHub 组织。
> **本文第 11 节合并了此前两次对话的结论，是最终建议；前面章节作为技术细节保留。若与第 11 节冲突，以第 11 节为准。**

---

## 0. 先回答三个问题

### 0.1 只能做文档里的 342 条吗？

不是。342 条是“已有实现索引”，不是“能力上限”。

真正的上限由三件事决定：

1. **原语数量**：变换、文字、路径、粒子、相机、滤镜、3D、音频。
2. **代码运行时的表达能力**：能不能让生成代码组合原语、写自定义数学和 shader。
3. **领域包 / 镜头库的积累**：产品演示、数据解读、Logo、社交模板、白板、3D。

用“原语 + 代码 + 领域包”，可以覆盖远超 342 条。**但不要靠枚举效果**，否则会变成 1000 个写死的开关，维护不动。

### 0.2 是不是应该做 Canvas？Remotion 代价是不是很大？

是。**Canvas 是正确方向，但不建议只用 Canvas2D。**

推荐：

```
Canvas2D（内容） + WebGL2（后处理 / 3D） + WebCodecs（导出）
```

Remotion 在 App 内的代价：

| 项 | 代价 |
|---|---|
| React runtime | 包体、内存、启动时间 |
| bundler / Node | 手机上无法自然存在，必须预编译或塞服务器 |
| DOM 截图 | 每帧重排重绘，移动端慢且不确定 |
| 跨端字体 / CSS | Android WebView、iOS Safari 表现不一致 |
| 4K / 长片 | DOM + 截图内存峰值高 |
| 生态依赖 | 每个 npm 包都要能进 WebView |

你的白板App 已经用 **Canvas2D + WebCodecs** 跑通了 720/1080/1440 导出、96 个测试、1 秒 480p 约 634ms。这条底座不要推翻。

**Remotion 的正确位置**：桌面端的“效果实验室 / 参考实现”，不是 App 的运行时。

### 0.3 Vibe 层需要什么？代码动画不就是写代码运行代码吗？

对，代码动画就是**写代码、运行代码**。

关键不是“要不要代码”，而是：

1. 代码跑在哪？（主线程会卡死，必须 Worker / 沙箱）
2. 代码能碰什么？（不能碰 DOM、网络、文件系统、`Math.random`）
3. 怎么保证每一帧可复现？（时间、随机、资源都必须是确定的）
4. 代码写错了怎么办？（校验、超时、回退、自动修复）
5. 代码怎么变成预览和 MP4？（同一套 `renderFrame`）

所以 Vibe 层不是“一个 JSON 模板库”，而是：

```
代码生成 + 运行契约 + 沙箱 + 校验 + 预览/导出 + 修复循环
```

上一轮我说“别让 AI 写代码”，在你的目标下是错的。正确说法是：**别让 AI 写没有契约的代码。**

---

## 1. VibeMotion 真正在做什么

官方能力页把创作分成 6 个模块：

1. Dynamic Infographics（动态信息图）
2. Text Animation（文字动画）
3. Logo Animation（Logo 动效）
4. Animated Presentations（动态演示）
5. Social Media Content（社交内容）
6. Poster Animation（海报动效）

它的技术链路是：

```
自然语言
  → Claude 生成 Remotion 代码
  → 浏览器实时预览
  → 对话式修改
  → 4K / 60fps MP4
```

它的护城河不是“渲染器”，而是：

- **代码生成质量**（能稳定写出可运行的动效）
- **镜头库 / 模板**（让常见需求不用从零生成）
- **上下文记忆与迭代**（改颜色、改节奏不用重来）
- **确定性输出**（文字不糊、可 4K）

`vibe-motion` 组织还展示了更大的版图：

- 2D：`create-vibe-motion`（Remotion 脚手架）
- 3D：`create-vibe-motion-3d`（Three.js + Puppeteer）
- Skills：colorize、Logo 转 SVG、鱼眼推镜等
- `auto-motion`：SRT → 自动分镜 → 生成 → 拼接
- `sound`：音效检索与混音
- `remotion-code-motion-explainer`：63 个镜头条目、65 个 composition

这说明：**VibeMotion 是一个“代码动画生产系统”，不是一组特效。** 你要做的是把这套系统搬进手机和单文件，而不是复刻它的 UI。

---

## 2. 为什么不在 App 里用 Remotion

### 2.1 运行时对比

| 维度 | Remotion in App | 自研 Canvas 运行时 |
|---|---|---|
| 渲染 | React → DOM → 浏览器绘制 | 直接 Canvas2D / WebGL2 |
| 包体 | React + 生态 + bundler 产物 | 100–250KB 运行时 |
| 启动 | JS 解析 + React 挂载 | 直接 boot |
| 每帧成本 | 组件树 diff + 样式重算 + 绘制 | 一次场景求值 + 绘制 |
| 确定性 | 受字体 / CSS / DOM 影响 | 自己控制 |
| 移动端 | WebView 内存 / 发热 | 可 OffscreenCanvas + Worker |
| 4K | DOM 截图内存高 | 分块 / WebGL |
| 服务器 | 常需要 Node 渲染 | 不需要 |

### 2.2 你的现状

`技术参数与实现说明.md` 里的实测：

- 1 秒 480p 导出：634ms，156KB
- H.264 `avc1.640028` / AAC 128kbps
- 720 / 1080 / 1440p
- 175 个控件、52 个 Style 字段
- 13 种镜头微动、8 种转场、7 类素材
- 96 个 Playwright 用例通过
- 同时保活 3 路视频、48 张图片 LRU
- 工程 `.wb2.json` + IndexedDB 自动保存

这已经是一个**离线、确定性、可导出**的动画引擎。它缺的不是“再引入一个框架”，而是“把专用白板渲染器抽象成通用动画运行时”。

### 2.3 结论

- **不引入 Remotion。**
- **保留 Canvas2D 作为内容层。**
- **加 WebGL2 作为后处理 / 3D 层。**
- **把 Remotion 留在桌面端做参考和效果移植。**

---

## 3. 渲染架构：Canvas2D + WebGL2 混合

### 3.1 分层

```
┌─────────────────────────────────────────────┐
│ 4. 输出层  Canvas / OffscreenCanvas          │
│    → WebCodecs VideoFrame → MP4              │
├─────────────────────────────────────────────┤
│ 3. 后处理层  WebGL2                          │
│    blur / glow / grain / chromatic /         │
│    displacement / liquid glass / vignette    │
├─────────────────────────────────────────────┤
│ 2. 空间层  3D projector / WebGL              │
│    rotateX/Y/Z / perspective / extrude /     │
│    card stack / GLTF（可选包）               │
├─────────────────────────────────────────────┤
│ 1. 内容层  Canvas2D                          │
│    text / path / image / video / chart /     │
│    particles / svg / bubble                  │
├─────────────────────────────────────────────┤
│ 0. 场景层  scene(frame) → Node[]             │
│    transform / opacity / mask / blend /      │
│    camera / sequence / transition            │
└─────────────────────────────────────────────┘
```

### 3.2 为什么不是纯 Canvas2D

Canvas2D 的短板：

- 没有真正的 `backdrop-filter` / 复杂混合
- 没有真实 3D
- 大面积 blur / displacement 很慢
- 没有自定义 shader

所以：**内容用 Canvas2D，全屏效果和 3D 用 WebGL2。** 两层通过 `ImageBitmap` / 纹理合成。

### 3.3 为什么不是纯 WebGL

- 文字排版、CJK 断行、字距、描边在 WebGL 里要自己做 SDF / 图集，成本高。
- SVG / 路径 / 图表用 Canvas2D 更快出效果。
- 调试和 AI 生成都更简单。

### 3.4 为什么不用 DOM / SVG 做运行时

- DOM 每帧重排，移动端不稳。
- CSS 动画 / transition 不可逐帧控制。
- 不同 WebView 的字体、滤镜、混合结果不一致。
- 但**编辑器 UI** 可以用 DOM，渲染层不要。

### 3.5 文字

文字是整套系统最容易翻车的地方：

- **字体子集**：按工程实际字符生成子集，CJK 全量 5–15MB。
- **逐字布局**：自己算字宽、字距、行高、断行，不依赖 DOM。
- **导出转路径**：需要绝对一致时，导出前把文字转 `Path2D`。
- **兜底**：缺字回退字体，缺字体回退系统字体，并提示。

### 3.6 确定性

- 时间：`frame / fps`，不存帧号，不用 `Date.now()`。
- 随机：`rand(seed)` / `noise(seed, t)`，禁用 `Math.random()`。
- 资源：按 hash 引用，不按路径顺序。
- 渲染：同一 `scene(frame)` + 同一资源 → 同一像素。
- 校验：同一工程在 3 台设备上抽帧 hash 对比。

---

## 4. Vibe 层：代码动画运行时

这是整套方案的核心。Vibe 层不是 UI，也不是模板库，而是**让生成代码安全、稳定、可预览、可导出**的一整套工具链。

### 4.1 运行契约

生成的代码是一个纯函数：

```js
// 一个镜头 = 一个 scene 函数
export default function scene(f) {
  const p = spring({ frame: f.frame, fps: f.fps, damping: 14 });

  return [
    { type: 'rect', x: 0, y: 0, w: f.w, h: f.h, fill: '#0b1020' },

    {
      type: 'text',
      text: 'VIBE MOTION',
      x: 120,
      y: 420,
      size: 96,
      weight: 800,
      fill: '#ffffff',
      anim: {
        type: 'charStagger',
        p,
        stagger: 0.035,
        from: { y: 40, opacity: 0, blur: 12 }
      }
    },

    {
      type: 'shader',
      fragment: 'grain',
      uniforms: { amount: 0.04 }
    }
  ];
}
```

规则：

- **纯函数**：只依赖 `f`，不读外部状态。
- **返回 Node[]**：运行时就地绘制、合成、缓存。
- **允许 `custom` 逃生舱**：需要任意 Canvas2D 时，返回 `{ type: 'custom', draw(ctx, f) {} }`。
- **禁止**：`import`、`require`、`fetch`、`document`、`window`、`Date`、`Math.random`、`eval`、`Function`、定时器、存储。
- **资源**：通过 `f.assets.image('logo')` 拿 `ImageBitmap`，不直接读文件。

### 4.2 Runtime API（给 AI 的“小抄”）

```text
time      frame, fps, t, duration
math      lerp, clamp, map, interpolate, interpolateColors
easing    linear, easeIn, easeOut, easeInOut, cubicBezier, expoOut, backOut
spring    spring({ frame, fps, damping, stiffness, mass })
random    rand(seed), rand2(seed, x, y), noise(seed, t)
sequence  seq([...]), stagger(n, each)
layer     group, transform, opacity, blend, mask, clip
content   text, richText, rect, circle, path, svg, image, video, chart, particles
camera    push, pull, pan, focus, handheld, parallax
fx        blur, glow, grain, vignette, chromatic, displacement, liquidGlass
3d        project, rotateX/Y/Z, extrude, card3d, gltf(optional)
audio     track, beat, waveform
```

这份 API 要：

- 小而稳定（v1 控制在 60–80 个函数 / 节点类型）
- 每个都有示例
- 每个都有参数 schema
- 每个都能被 AST 校验

### 4.3 沙箱

```
主线程
  │  postMessage({ frame, assets })
  ▼
Web Worker
  │  OffscreenCanvas
  │  scene(f) → Node[] → 绘制
  ▼
  │  transferToImageBitmap()
  ▼
主线程 canvas
```

硬约束：

| 项 | 限制 |
|---|---|
| 网络 | 禁止 |
| DOM | 禁止 |
| 文件系统 | 禁止 |
| 时间 | 只能 `f.frame / f.fps` |
| 随机 | 只能 `rand(seed)` |
| 单帧预算 | 预览 16ms / 导出 100ms（可调） |
| 画布 | 最大 4096×4096 |
| 粒子 | 最大 20,000 |
| 图层 | 最大 200 |
| 内存 | 超限终止并报错 |

超时处理：

- 预览：丢弃该帧，显示上一帧 + 错误提示。
- 导出：终止 Worker，从上一个安全帧重启，标记该镜头失败。
- 连续失败：回退到模板/上一个版本。

### 4.4 校验与编译

生成代码不能直接 `eval`。流程：

```
源码字符串
  → acorn 解析 AST
  → 白名单检查（标识符、成员访问、调用）
  → 禁止列表检查
  → 资源引用检查
  → 包裹成 ES Module
  → Blob URL import()
  → 缓存（code hash + asset hash）
```

为什么用 AST：

- 拦住 `window['fe'+'tch']` 这类绕过。
- 拦住死循环（配合运行时超时）。
- 给出可读错误，回传给 LLM 修复。
- 统计复杂度，超限直接拒绝。

可选：如果以后要支持 TS / JSX，用 `esbuild-wasm`（约 1MB）做 transform；v1 先用纯 JS + JSDoc。

### 4.5 预览调度

- `requestAnimationFrame` 驱动时钟。
- 每帧向 Worker 请求 `frame`，只保留最新请求，旧请求取消。
- 拖动时间轴时降分辨率（0.5x）预览，停手后恢复。
- 静态镜头缓存 `ImageBitmap`，LRU。
- 音频单独时钟，画面以音频为主时钟对齐。

### 4.6 导出调度

复用 `白板App/src/v2/export.ts` 的思路：

```
for frame in range:
  bitmap = worker.render(frame)
  videoFrame = new VideoFrame(bitmap, { timestamp })
  encoder.encode(videoFrame)
  if queue > N: await flush
audio: decode → mix → AudioEncoder → mux
mp4-muxer: finalize
```

要点：

- 导出和预览共用同一个 `scene(frame)`。
- 分块导出，支持中断/续跑。
- 1080p 默认，4K 可选；4K 用分块渲染 + 拼接。
- iOS WebCodecs 编码支持晚，保留原生编码插件兜底。

### 4.7 LLM 编排（未来可选，手机端当前阶段不启用）

> 用户澄清：手机端目前**完全离线**，代码由用户在电脑上设计/生成后粘贴进来；未来才可能接入 API。因此本节在手机端 v1 不实现，保留为未来联网/端侧模型的可选层。第 12 节给出离线版实际方案。


```
用户一句话
  → Planner：分镜 JSON
      { duration, shots: [{ goal, elements, motion, transition }] }
  → Coder：每个镜头生成 scene(f)
  → Validator：AST + schema + 资源引用
  → Sandbox：渲染 0..N 帧
  → Critic：抽帧检查溢出、对比度、节奏、安全区
  → Repair：错误 + 代码 + 帧 回传模型
  → Accept：存入版本历史
```

关键设计：

- **系统提示词里放 Runtime API 小抄 + 10–20 个标准示例。**
- 只允许输出一个文件，不允许 import。
- 编辑用 diff（“标题大一点”“换深蓝”），新镜头才用完整生成。
- 每个镜头独立缓存，只重渲染改动镜头。
- 失败回退：先用模板，再让 AI 修；不要给用户白屏。
- 成本控制：项目级 token 预算、镜头复用、常见需求走本地模板。

### 4.8 版本与可编辑

- 每次生成 = 一个版本（代码 + 资源 + 参数）。
- 支持 diff、回滚、复制镜头。
- 用户可以直接改代码，也可以只用参数面板。
- 代码、参数、时间轴三视图共享同一份工程。

### 4.9 单文件打包

```
vibe.html
  <style>...</style>
  <script>/* runtime ~100–250KB */</script>
  <script type="text/vibe" id="scene">export default function scene(f) {...}</script>
  <script type="application/json" id="manifest">{ assets... }</script>
  <script>Vibe.mount(...)</script>
```

- 打包在 App 内完成：字符串拼接 + Blob，不需要服务器。
- 小资源 base64；大视频用 `.vibe` zip 或外链。
- 打开即播；有 WebCodecs 就能导出 MP4。
- 两种单文件：
  - `.vibe.html`：一个作品
  - `.vibeshot`：一个镜头 / 预设，App 读取后拼进工程

### 4.10 质量与确定性

- 同一工程抽 3 帧，在 3 台设备上 hash 对比。
- 每个镜头有“代表帧”截图，回归时对比。
- 导出前跑一次 `validate()`：资源、字体、超限、空镜头。
- 记录每帧耗时，超预算的镜头在编辑器里标红。

---

## 5. 能力版图：不止 342 条

不是把 342 条都做成开关，而是做 **14 个家族 + 原语 + 代码**。每个家族先做 5–10 个高质量镜头，后续靠代码和模板扩展。

| # | 家族 | 代表能力 | 靠什么原语 |
|---|---|---|---|
| 1 | 动态文字 | 逐字、逐词、逐行、遮罩、路径文字、3D 文字、故障、解码 | text / path / stagger / shader |
| 2 | Logo 与品牌 | 描边、粒子聚合、液态、挤出、光扫、定格 | path / particles / 3d / fx |
| 3 | 数据信息图 | 柱、折、饼、雷达、地图、桑基、计数器、时间轴 | chart / path / text |
| 4 | 产品与 UI 演示 | 手机框、浏览器框、光标、点击、滚动、代码窗、终端 | rect / image / video / cursor |
| 5 | 讲解与图解 | 流程图、箭头、标注、放大镜、地图、时间线 | path / text / camera |
| 6 | 3D 与空间 | 卡片纵深、等距、挤出、环绕、GLTF、真实透视 | project / webgl / gltf |
| 7 | 粒子与物理 | 彩带、烟花、流体、XPBD、破碎、碰撞 | particles / physics |
| 8 | Shader 与转场 | 鱼眼、液态玻璃、色差、颗粒、置换、 morph | webgl / mask |
| 9 | 社交模板 | 9:16、字幕、Hook、CTA、进度条、贴纸 | text / chart / layout |
| 10 | 海报动效 | 分层、景深、文字揭示、产品浮出 | image / parallax / camera |
| 11 | 音频可视化 | 波形、频谱、节拍、口播对齐 | audio / chart / particles |
| 12 | 生成式视觉 | 网格、L-system、流场、Chladni、递归 | path / shader / math |
| 13 | 白板手绘 | 现有全部能力 | 现有 render.ts |
| 14 | 电影感 | 运镜、景深、光、颗粒、遮幅、手持 | camera / fx |

这套版图远超 342 条，但 v1 不需要全做。**先做 1、3、4、5、8、13**，这六个覆盖大多数商业需求。

---

## 6. 与现有白板App 的融合

不要重写白板App。加一个 **Vibe 模式**，共享底层。

### 6.1 双引擎

```
Project
  ├─ engine: "whiteboard"  → compile.ts + render.ts（现有）
  └─ engine: "vibe"        → vibe-runtime（新增）
```

共享：

- 时间轴 / 镜头 / 相机模型
- 素材库 / 字体 / 音频 / 字幕
- `export.ts`（WebCodecs + mp4-muxer）
- `store.ts`（IndexedDB）
- 撤销 / 重做 / 工程迁移

### 6.2 UI

- 顶栏加「Vibe」入口。
- 左侧：对话 / 分镜。
- 中间：预览。
- 右侧：代码 / 参数 / 资源。
- 底部：现有时间轴，可微调镜头时长、转场、音频。

### 6.3 工程格式

- `.wb2.json` 继续支持。
- 新格式 `.vibe.json`：`{ engine, scenes, assets, code, versions }`。
- 导入旧工程：`engine = "whiteboard"`，行为不变。

---

## 7. 路线图

### P0 · 2 周 · 验证

- `vibe-runtime`：`scene(f) → Node[]`、8 个原语、Worker 沙箱。
- 8 个演示镜头：逐字标题、柱状图、粒子、3D 卡片、路径 morph、玻璃卡、wipe 转场、手绘。
- 1080p 30fps 导出，Android 中端机实测。
- 产出：`vibe-player.html` 单文件。
- 决策点：预览 ≥ 24fps、导出 ≥ 1.2× 实时，继续；否则换方案。

### P1 · 6 周 · 核心

- 30–40 个原语。
- 场景图、相机、遮罩、混合、缓存。
- 预览 / 拖拽 / 代码编辑器。
- 素材管线、字体子集、单文件打包。
- 20 个高质量镜头。

### P2 · 8 周 · Vibe

- Planner + Coder + Validator + Repair。
- 60–100 个镜头、6 个领域包。
- 版本 / diff / 回滚。
- 模板 + 参数面板 + 代码三视图。

### P3 · 持续

- 3D / WebGL 包、GLTF。
- 音频可视化、口播对齐。
- 4K、长片、分块导出。
- 模板市场 / 团队协作。

### 团队与周期

- 1 名渲染工程师 + 1 名动效设计师 + 1 名 AI/全栈。
- 4–6 个月到可用 v1；12 个月到“品类覆盖”。
- 真正的长尾是**镜头库和领域包**，不是渲染器。

### 验收指标

| 指标 | 目标 |
|---|---|
| 1080p 预览 | ≥ 30fps（中端 Android） |
| 1080p 导出 | ≥ 1.5× 实时 |
| 冷启动 | < 2s |
| 单文件 | 30s 文字/图形项目 < 10MB |
| 确定性 | 3 台设备抽帧 hash 一致 |
| 稳定性 | 崩溃率 < 0.5% |
| AI 首次生成可用率 | > 70%，修复后 > 90% |

---

## 8. 风险与边界

| 风险 | 影响 | 对策 |
|---|---|---|
| LLM 代码质量 | 生成跑不起来 | 小 API、示例、AST 校验、修复循环、模板兜底 |
| 手机 GPU / 发热 | 4K / 长片卡 | 1080p 默认、分块、WebGL 可选、降级 |
| 字体 / CJK | 文字不一致 / 包大 | 子集、嵌入、导出转路径 |
| 代码安全 | 死循环 / 越权 | Worker、AST、超时、禁网、内存上限 |
| iOS WebCodecs | 无法导出 | 原生编码插件兜底 |
| 3D / GLTF | 包体和性能 | 可选包，按需加载 |
| 内容库 | 做不完 | 先 6 个领域，靠代码和用户模板扩展 |
| 版权 / 素材 | 商用风险 | 只用 OFL 字体、CC0 音效，记录来源 |

**明确不做：**

- 不在 App 内跑 Remotion / React / Node。
- 不做多轨自由剪辑 NLE。
- 不做像素级 AI 视频生成（那是另一条模型管线）。
- 不追求 100% AE 插件兼容。

---

## 9. 第一刀

如果只做一件事，做这个：

```
vibe-runtime（约 2,000 行）
  + 8 个原语
  + Worker 沙箱
  + 8 个镜头
  + vibe-player.html 单文件
  + Android 1080p 导出
```

它同时验证四件事：

1. 代码动画能不能在手机上跑。
2. 单文件能不能自包含。
3. Canvas2D + WebGL2 的性能底线。
4. AI 生成的代码有没有可控的运行契约。

这四件事过了，再谈 342 条之外的大版图。

---

## 10. 一句话总结

> **不做 Remotion-in-App，做“手机上的代码动画运行时”。**
> Canvas2D 负责内容，WebGL2 负责质感，WebCodecs 负责出片；
> Vibe 层负责把自然语言变成可校验、可沙箱运行、可修复的代码；
> 单文件是交付形态，不是编辑形态。
> 真正的护城河是镜头库 + 领域包 + 代码契约，不是渲染器。

---

## 11. 两套方案合并：面向大多数人的最终架构

> 本节合并两次历史对话的结论：
> - `ses_dd87e197`（2026-12-01）：代码动画工作台、`meta/params/renderFrame`、overrides、双后端、多轨 clip。
> - `ses_dd77fd2`（2026-11-30）：MG 原语、`mgElements`、纯函数 `renderFrame` + WebCodecs 天然适配。
> - 本文件前面章节：Vibe 运行时、沙箱、AST、LLM 修复循环、单文件交付。

### 11.1 两套方案各自合理的地方

| 来源 | 合理之处 | 为什么重要 |
|---|---|---|
| 旧方案 | **从现有 `renderFrame(ctx, project, compiled, t)` 纯函数出发** | 白板App 的预览和导出本来就共用它，接代码动画不用改导出管线 |
| 旧方案 | **`params` 导出 → 自动生成右侧控件** | 这是“大部分人不用写代码”的关键：代码作者负责暴露参数，用户只拖滑块 |
| 旧方案 | **overrides 与源码分离** | 用户拖拽只存覆盖层，不写回代码；代码可升级、可复用、可分享 |
| 旧方案 | **代码必须暴露 layers 才可拖** | 诚实划清边界：没暴露图层的代码只能整体调参 |
| 旧方案 | **Canvas 优先、HTML/Remotion 后置** | 确定性、导出速度、平板性能、可视化编辑都更好 |
| 旧方案 | **多轨 clip 模型** | 代码动画和视频/音频/文字/特效平级，用户的心理模型就是“剪映式轨道” |
| 新方案 | **Vibe 层 = 生成 + 沙箱 + 校验 + 修复循环** | 这是 VibeMotion 的真正魔法；没有它，用户还是得自己写代码 |
| 新方案 | **Node[] 场景图** | 比裸 `ctx` 更适合选中、拖动、缓存、分层特效、序列化 |
| 新方案 | **Worker + OffscreenCanvas + AST 白名单 + 预算** | 手机上跑生成代码的安全底线 |
| 新方案 | **Canvas2D + WebGL2 混合** | 补上 Canvas2D 缺失的 blur / glow / 色差 / 真 3D |
| 新方案 | **单文件 `.vibe.html`** | 直击“不用电脑、不用服务器、不用装依赖”的痛点 |
| 新方案 | **原语 + 领域包，不枚举效果** | 用 30–40 个原语覆盖远超 342 条，且可持续扩展 |

**两套方案不冲突**：旧方案解决“用户导入代码 → 识别 → 可视化编辑 → 导出”，新方案解决“意图 → 生成代码 → 安全运行 → 单文件交付”。缺一不可。

### 11.2 面向“大部分人”的三层入口

“适配大部分人”不是让所有人写代码，而是**同一引擎、三种入口、逐级上升**：

| 层级 | 用户占比（估） | 用户做什么 | 是否需要代码 / AI |
|---|---|---|---|
| **L1 模板 / 预设** | 80% | 选一个镜头模板（产品发布、数据报告、社交标题、手绘讲解…），填文字和数据，拖几个滑块，导出 | 不需要；完全离线 |
| **L2 可视化编辑** | 15% | 在预览里拖图层、改位置/缩放/透明度、加文字/图片/形状覆盖层、改时长 | 不需要；只改 params 和 overrides |
| **L3 代码导入** | 5% | 把在电脑上写/生成的代码粘贴进来，诊断识别、可视化微调、导出单文件 | 不需要设备端 AI；代码来自电脑或用户自己写（详见第 12 节） |

**关键**：L1 必须在完全离线状态下可用且高质量。AI 是增强，不是前提。否则“不用服务器”的承诺落空。

### 11.3 统一数据模型与代码契约

把旧方案的 `params/overrides/layers` 和新方案的场景图合并成一种 clip：

```ts
type CodeClip = {
  id: string
  source: string                  // 代码文本
  params: ParamSchema             // 由代码导出，自动生成控件
  overrides: Record<string, any>  // 用户视觉修改，不写回源码
  layers: LayerBounds[]           // 运行时自动记录
  duration: number
  codeHash: string
  version: number
}
```

代码契约（推荐形式，兼顾 AI 生成和人类编写）：

```ts
export const meta = { width: 1920, height: 1080, fps: 30, duration: 6 }

export const params = {
  title: { type: 'text', default: 'VIBE MOTION' },
  accent: { type: 'color', default: '#7C5CFF' },
  x: { type: 'number', default: 960, min: 0, max: 1920 },
}

// d 是“记录式绘制上下文”：每次绘制都同时记录图层边界
export function renderFrame(d, f, p) {
  d.rect(0, 0, f.w, f.h, { fill: '#0b1020' })
  d.text('title', p.title, {
    x: p.x, y: f.h / 2, size: 96, fill: p.accent,
    anim: { type: 'charStagger', stagger: 0.035 },
  })
  d.shader('grain', { amount: 0.04 })
}
```

这个合并解决了双方各自的短板：

- **旧方案**“layers 要手动暴露” → `d.text(id, ...)` 自动记录边界，AI 和人工都不用额外声明。
- **新方案**“Node[] 由代码返回” → Node[] 改由运行时生成，代码仍然是最简单的 immediate 风格。
- **旧方案**“params 生成控件” → 保留，成为 L2 的主要交互面。
- **新方案**“场景图便于编辑” → 保留在运行时，不暴露给用户代码。

同时保留逃生舱：`d.raw(ctx)` 允许任意 Canvas2D，但该图层标记为“仅参数可调，不可拖”。

### 11.4 渲染与导出

```
代码 / 模板 → params + overrides
  → renderFrame(d, frame, params)  →  运行时生成 Node[] + 图层边界
  → Canvas2D 内容层  →  WebGL2 后处理层  →  合成
  → VideoFrame → WebCodecs → MP4
```

预览和导出调用**同一个 `renderFrame`**，这是旧方案最正确的判断，必须保留。

### 11.5 质量策略（决定“最好质量”）

1. **确定性**：虚拟帧时钟、种子随机、禁真实时间；同工程多设备抽帧 hash 一致。
2. **字体**：按工程字符子集化；CJK 缺字回退；需要逐像素一致时导出转路径。
3. **质感层**：WebGL2 提供 grain / glow / chromatic / displacement / liquid glass / fisheye / colorize，这些是“vibe 感”的主要来源。
4. **镜头语言**：push/pull/pan/focus/handheld/parallax + 13 种现有微动，复用白板App 已有能力。
5. **音频**：WebAudio 混流 + 节拍对齐；AAC 进 MP4。
6. **镜头库**：由人工筛选、参数化、审核过的 preset 才是质量下限；AI 负责生成新镜头，不负责兜底质量。
7. **QA**：代表帧截图、溢出/对比度/安全区检查、AI critic 抽样、发布前 `validate()`。
8. **分级分辨率**：1080p30 默认；4K 可选分块；平板不硬扛。

### 11.6 明确延后，避免拖垮质量

| 延后项 | 原因 |
|---|---|
| 任意 HTML / React / 完整 Remotion 兼容 | 需要无头浏览器、构建链、沙箱极复杂，与手机离线冲突 |
| 完整多轨 NLE | 先把 CodeClip + 覆盖层 + 镜头模型做稳；多轨是第二阶段 |
| 14 家族 200+ 原语全做 | v1 只做 30–40 原语 + 20–30 个精选 preset |
| 拖拽写回源码 | overrides 已足够；写回只做简单数字替换，作为加分项 |
| 端侧大模型 | 先模板离线 + 联网 API；端侧模型质量不足以撑“最好质量” |

### 11.7 修订后的落地顺序

| 阶段 | 内容 | 周期 |
|---|---|---|
| P0 | 代码动画工作台：`meta/params/renderFrame(d,f,p)` + 记录式图层 + overrides + WebCodecs 导出；复用现有白板App | 2–3 周 |
| P1 | 20–30 个精选 preset（L1）+ 参数面板 + 拖图层 + 覆盖层；跑通“大部分人”路径 | 4–6 周 |
| P2 | Vibe 层：prompt → 分镜 → 代码 → AST/沙箱 → 修复；单文件打包 | 6–8 周 |
| P3 | WebGL2 质感层、音频节拍、4K 分块、多轨 clip | 持续 |

**判断标准**：P1 结束时，一个不会写代码的人能不能在离线状态下，用模板做出一条可用的 1080p 视频。能，则方向正确；不能，先别做 AI。

---

## 12. 手机端现实约束：完全离线、代码靠粘贴

> 用户澄清：电脑上 VibeMotion 是与 AI 对话生成代码；**手机端目前只能让用户自己设计代码（或在电脑上生成）然后粘贴进来，完全离线，未来才可能接 API。**
> 因此第 4.7 节的 LLM 编排、第 11 节 L3 中的“AI 生成”，在手机端当前阶段**不成立**，全部标记为未来可选。

### 12.1 Vibe 层重新定义

| 环境 | Vibe 层是什么 |
|---|---|
| 电脑（现状） | 对话 → Claude 生成 Remotion 代码 → 预览 → 导出 |
| **手机（本项目现状）** | **代码粘贴 → 识别/适配 → 沙箱运行 → 可视化微调 → 导出/单文件分享** |
| 手机（未来） | 可选接入 API 或端侧模型，恢复“对话生成” |

所以手机端当前要做的不是“AI 写代码的运行时”，而是：

```
代码导入器 + 契约适配 + 诊断 UI + 沙箱执行 + 覆盖层编辑 + 导出
```

### 12.2 代码从哪里来

1. **电脑端 AI 生成**：用户在电脑上用 Claude Code / Remotion skills / HyperFrames 生成代码，复制后粘贴进手机 App。
2. **用户手写**：懂代码的用户直接写原生契约。
3. **App 内置模板**：L1/L2 用户根本不接触代码。

最重要的产品动作：**发布一份“电脑侧提示词 + 契约模板”**。用户在电脑 AI 里带上这份模板，生成出来的代码天然符合手机端的 `meta / params / renderFrame(d, f, p)` 契约，粘贴即可用。这是离线条件下连接“电脑对话”和“手机离线”的桥。

### 12.3 必须支持的四种输入（按优先级）

| 输入 | 支持方式 | 可编辑程度 |
|---|---|---|
| **原生契约** `meta/params/renderFrame(d,f,p)` | 直接运行，参数自动生成控件，图层自动记录 | 最高：拖、缩放、透明度、参数 |
| **Remotion / TSX 子集** | 静态适配器：识别 `useCurrentFrame`、`interpolate`、`spring`、简单 JSX，映射到运行时 | 中：识别到的属性可拖 |
| **HTML/CSS 子集** | 静态适配器：`data-layer`、文字/图片/矩形/simple transform → 场景图 | 中 |
| **任意 JS / 裸 ctx** | Worker 沙箱 + 虚拟帧运行 | 低：只能整体调参，标记“不可拖图层” |

**没有设备端 AI，就不能指望“自动理解任意代码”。** 必须配一个诊断 UI：

```
识别到：duration=6s, fps=30, params=[title, accent, x], layers=[title, bg]
未识别：第 42 行 Math.sin 内联表达式 → 此图层不可单独拖动
[手动绑定] 选一个变量 → 生成滑块
```

识别失败的要有明确报错和手动绑定入口，不能静默。

### 12.4 适配大部分人的最终形态（离线版）

```
L1 模板 / 预设（80%）  ── 完全离线、无需代码、无需 AI
L2 参数 + 覆盖层（15%） ── 拖滑块、拖图层、加覆盖元素
L3 粘贴代码（5%）      ── 代码来自电脑或手写，App 只负责运行/适配/微调
                         （无设备端 AI；AI 生成是未来可选层）
```

### 12.5 产品闭环

```
电脑：Claude / Remotion skills + 契约模板 → 生成代码
  ↓ 复制
手机：粘贴 → 诊断 → 预览 → 拖图层/调参 → 加覆盖元素
  ↓
导出 MP4 / 打包 .vibe.html 单文件 → 分享
```

模板库本身就是离线资产：L1 的 preset 直接内置在 App 里，不依赖任何网络。

### 12.6 修订后的路线（离线优先）

| 阶段 | 内容 | 周期 |
|---|---|---|
| P0 | 代码粘贴 + 原生契约 + 沙箱 + 记录式图层 + overrides + WebCodecs 导出 | 2–3 周 |
| P1 | 内置模板库（20–30 个）+ 参数面板 + 拖图层 + 覆盖层；跑通“大部分人”离线路径 | 4–6 周 |
| P2 | 适配器：Remotion/TSX 子集、HTML 子集、诊断与手动绑定 UI | 6–8 周 |
| P3（未来） | 可选 API / 端侧模型，恢复对话生成；WebGL2 质感、4K、多轨 | 视条件 |

**第一优先级不是 AI，是离线模板质量。** 一个不会写代码、不联网的人，能不能靠内置模板做出一条可用的 1080p 视频，是这个产品成立与否的唯一硬指标。
