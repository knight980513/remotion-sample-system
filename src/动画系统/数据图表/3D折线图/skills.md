# 3D折线图 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：数据图表 | 生成：2026-09-01


---

## 来源：skills/animation/continuous-svg-animation.md（12.7KB 完整）

# 连续手绘 SVG 动画完整架构（Remotion + SketchPath）

## 概述

本文档定义了在 Remotion 中使用 SketchPath（stroke-dasharray 手绘描边）制作**多页连续滚动** SVG 动画的完整架构。

适用场景：科普动画、手绘解说、多页幻灯片式逐绘、长时间连续绘制。

核心思想：同一套 SVG 在 200×200 坐标空间内定义；通过 Slot（槽位）+ Slide（滑动）实现多页连续滚动；通过 buildTimeline 自动构建帧级时间线；笔同步跟随当前绘制元素。

---

## 一、布局体系

所有布局常量定义在文件顶部，根据需求调整：

```
SLOT_W    = 640     # 每槽宽度（3 槽共 1920px）
SLOT_H    = 690     # 内容区高度（剩余留给字幕区）
TOP_OFFSET= 56      # 顶部偏移
SLIDE_DIST= 1280    # 每次滑动距离（2 槽 = 1280px，留 1 旧槽可见）
SLIDE_DUR = 30      # 滑动动画时长（帧）
GAP       = 12      # 轮次间隔
SVG_SZ    = 200     # SVG 坐标空间尺寸
SCALE     = 2.5     # SVG 放大倍数（200→500px）
```

### 布局计算

- 内容区 `TOP_OFFSET` 到 `TOP_OFFSET + SLOT_H`
- 每个 SVG 居中于槽内：偏移 `(SLOT_W - SVG_SZ*SCALE) / 2`
- 3 槽 x 轴位置：`slot * SLOT_W`
- SCALE 选取原则：`SVG_SZ * SCALE < SLOT_W - 安全边距`（建议 SCALE <= 2.5）

---

## 二、数据结构

### 类型定义

```typescript
type SlotIndex = 0 | 1 | 2;

interface SvgContent {
  type: 'svg';
  subpaths: string[];           // SVG path d 字符串数组
  stroke?: string;              // 描边颜色
  strokeWidth?: number;         // 描边宽度
  fillColor?: string;           // 填充色（可选）
}

interface RevealContent { type: 'reveal'; src: string; dir: 'ltr' | 'ttb'; }
interface PullInContent { type: 'pull-in'; src: string; from: 'left' | 'right' | 'top' | 'bottom'; tilt?: number; }
type SlotContent = SvgContent | RevealContent | PullInContent;

interface RoundItem {
  slot: SlotIndex;              // 目标槽位
  content: SlotContent;         // 内容
  duration: number;             // 总绘制帧数（含所有子路径）
}

interface Round {
  items: RoundItem[];           // 本轮所有绘制项
}

interface ItemInst {
  roundIndex: number;
  slot: SlotIndex;
  content: SlotContent;
  startFrame: number;           // 开始帧
  duration: number;             // 持续帧数
  fillReadyFrame: number;       // 填充就绪帧（仅对闭合路径+fillColor有效）
  isScribble?: boolean;         // 涂色跟踪路径（不渲染）
}

interface RoundMeta {
  startFrame: number;
  contentEnd: number;           // 绘制结束帧（之后开始 slide）
  slideEnd: number;             // 滑动结束帧
}
```

---

## 三、时间线系统

### 3.1 buildTimeline

```typescript
function buildTimeline(rounds: Round[]) {
  const items: ItemInst[] = [];
  const roundsMeta: RoundMeta[] = [];
  let cur = 20; // 起始延迟

  rounds.forEach((r, ri) => {
    const roundStart = cur;
    r.items.forEach((it) => {
      if (it.content.type === 'svg') {
        const svgC = it.content as SvgContent;
        const subs = svgC.subpaths;
        const durs = splitDur(it.duration, subs.length);

        if (svgC.fillColor) {
          // 有填充色 → 追加涂色阶段
          const bbox = computeBBox(subs);
          const scribblePath = genScribbleZigzag(bbox, SCRIBBLE_PASSES);
          const scribbleEnd = cur + it.duration + SCRIBBLE_EXTRA;

          // 原始子路径：fillReadyFrame = scribbleEnd（涂色完成后才显示填色）
          subs.forEach((sp, spi) => {
            items.push({ ..., startFrame: cur, duration: durs[spi], fillReadyFrame: scribbleEnd });
            cur += durs[spi];
          });

          // 涂色跟踪路径：不渲染，仅驱动笔
          items.push({
            ..., subpaths: [scribblePath],
            startFrame: cur, duration: SCRIBBLE_EXTRA,
            fillReadyFrame: Infinity,
            isScribble: true,
          });
          cur += SCRIBBLE_EXTRA;
        } else {
          // 无填充：直接分配
          subs.forEach((sp, spi) => {
            const sf = cur, sd = durs[spi];
            items.push({ ..., startFrame: sf, duration: sd, fillReadyFrame: sf + sd });
            cur += sd;
          });
        }
      } else {
        items.push({ ...it, startFrame: cur, fillReadyFrame: cur + it.duration });
        cur += it.duration;
      }
    });
    roundsMeta.push({ startFrame: roundStart, contentEnd: cur, slideEnd: cur + SLIDE_DUR });
    cur += SLIDE_DUR + GAP;
  });
  return { items, roundsMeta, totalFrames: cur + 10 };
}
```

### 3.2 帧均摊（splitDur）

```typescript
function splitDur(total: number, parts: number): number[] {
  const base = Math.floor(total / parts);
  const extra = total - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0));
}
```

将总帧数尽量均匀地分给各个子路径。适用于多段线、复合 SVG 的逐笔绘制。

### 3.3 时间线节奏

```
[起始延迟 20f] →
  每轮：→ items 顺序绘制（子路径均摊总帧数）→ slide 30f → GAP 12f → 下一轮
```

---

## 四、滑动系统

### 4.1 滑动偏移计算

```typescript
function computeSoff(frame: number, roundsMeta: RoundMeta[]): number {
  let soff = 0;
  for (const rm of roundsMeta) {
    if (frame < rm.contentEnd) break;
    if (frame < rm.slideEnd) {
      return soff + interpolate(frame, [rm.contentEnd, rm.slideEnd], [0, SLIDE_DIST], {
        easing: Easing.bezier(0.4, 0, 0.2, 1),
      });
    }
    soff += SLIDE_DIST;
  }
  return soff;
}
```

### 4.2 可见性过滤

```typescript
const vis = items.filter((it) => {
  if (frame < it.startFrame) return false;
  const ax = it.slot * SLOT_W - soff + it.roundIndex * SLIDE_DIST;
  return ax > -SLOT_W * 2 && ax < 1920; // 不超出屏幕太远
});
```

### 4.3 连续性规则

- `SLIDE_DIST=1280`（2 槽宽度）而非 1920（全屏）
- 滑动后旧内容落在 `x=0`，始终可见
- **第一轮用 3 槽（0、1、2）。从第二轮起跳过槽 0，只画槽 1、2**
- 槽 0 留作旧内容的"视觉锚点"，不覆盖

---

## 五、SVG 准备规范

### 5.1 坐标空间

- 所有路径限定在 **200×200** 坐标空间内
- 超出范围会被 SCALE 放大后溢出槽位
- 圆使用辅助函数：
  ```typescript
  function circ(cx: number, cy: number, r: number): string {
    const k = r * 0.55;
    return `M ${cx} ${cy - r} C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} ... Z`;
  }
  ```

### 5.2 路径格式

- 必须为纯路径 `d` 字符串，`fill="none"` + `stroke="color"`
- 不能用 SMIL 动画、`<line>`、`<circle>`、`<polygon>` 等
- 闭合形状必须以 `Z` 结尾（用于自动判断是否需要填充）
- 多段线/复合图形拆分为 subpaths 数组

### 5.3 填充规则

| 图形类型 | 路径格式 | 填充行为 |
|---------|---------|---------|
| 封闭形状（圆、盾牌、心形） | 以 Z 结尾 | 可设 fillColor |
| 开放线条（勾尾、灯丝） | 不以 Z 结尾 | 自动忽略 fillColor（stroke-only） |
| 标注线（X、FACT 框） | 不以 Z 结尾 | 不设 fillColor |

---

## 六、填充系统：方案选型

### 方案对比

| | 方案 A（双层） | 方案 B（单层·最终采用） |
|--|---------------|----------------------|
| 结构 | 填充 `<path>` + 描边 `SketchPath` 两个独立元素 | 单个 `<path>`，同时控制 fill + stroke |
| 渲染 | 填充层在底层，描边层在上层 | 同一元素 `fill={color}` + `stroke={color}` + `strokeDasharray` |
| 优点 | 填充层可独立做 opacity 淡入，不影响描边 | 代码简洁，无重复路径 |
| 缺点 | 两份 SVG 路径，DOM 多一倍 | 填色淡入需用 `fillOpacity`（SVG 特有属性） |
| 填色时机 | 描边完成后填充层 opacity 0→1 | stroke-dasharray 动画完成后 fill fillOpacity 0→1 |

**最终采用方案 B**：用一个 `<path>` 替代 SketchPath，内联 stroke-dasharray 逻辑，同时通过 `fillOpacity` 控制填色淡入。

### 组件实现（SketchPathFill）

取代 SketchPath，实现方案 B：

```tsx
const SketchPathFill: React.FC<{
  path: string; startFrame: number; duration: number;
  stroke: string; strokeWidth: number;
  fillColor?: string; fillReadyFrame: number;
}> = ({ path, startFrame, duration, stroke, strokeWidth, fillColor, fillReadyFrame }) => {
  const frame = useCurrentFrame();
  const pathLength = useMemo(() => {
    try { return new svgPathProperties(path).getTotalLength(); }
    catch { return 1000; }
  }, [path]);

  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });

  const isClosed = /Z\s*$/i.test(path);
  const fillOpacity = fillColor && isClosed
    ? interpolate(frame, [fillReadyFrame - SCRIBBLE_EXTRA, fillReadyFrame], [0, 1], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      })
    : 1;
  const fill = fillColor && isClosed ? fillColor : 'none';
  const strokeOffset = pathLength * (1 - progress);

  if (frame < startFrame) return null;

  return (
    <path
      d={path}
      fill={fill}
      fillOpacity={fillOpacity}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={pathLength}
      strokeDashoffset={strokeOffset}
    />
  );
};
```

实现要点：
- stroke-dasharray/stroke-dashoffset 驱动描边动画（复刻 SketchPath 逻辑）
- `fillOpacity` 独立控制填色透明度，不影响描边
- `fill` 始终设为 `fillColor`（闭合路径）或 `'none'`（开放路径）
- 非填充项 `fillOpacity=1` 但不设 fillColor → fill='none'，无副作用

## 七、涂色填充系统

### 7.1 涂色路径生成

```typescript
function genScribbleZigzag(bbox, passes: number): string {
  const xMin = bbox.minX, xMax = bbox.maxX;
  const step = (bbox.maxY - bbox.minY) / (passes + 1);
  let d = `M ${xMin} ${bbox.minY + step}`;
  for (let i = 0; i < passes; i++) {
    const y = bbox.minY + step * (i + 1);
    d += ` L ${xMax} ${y}`;          // 水平向右
    if (i + 1 < passes) {
      d += ` L ${xMin} ${bbox.minY + step * (i + 2)}`;  // 对角线向左下
    }
  }
  return d;
}
```

生成一条连续 zigzag 路径，笔从左到右（水平），斜向下折返，再向右，如此反复。

### 7.2 涂色不渲染

`isScribble: true` 标记的 ItemInst 在 SVG `<svg>` 中被跳过：

```tsx
{vis.map((it, idx) => {
  if (it.content.type !== 'svg') return null;
  if (it.isScribble) return null; // ← 涂色轨迹不画线
  ...
})}
```

### 7.3 填色淡入

在 `SketchPathFill` 组件中（取代 SketchPath，内联 stroke-dasharray 逻辑）：

```typescript
const isClosed = /Z\s*$/i.test(path);
const fillOpacity = fillColor && isClosed
  ? interpolate(frame, [fillReadyFrame - SCRIBBLE_EXTRA, fillReadyFrame], [0, 1], {
      extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    })
  : 1;
const fill = fillColor && isClosed ? fillColor : 'none';
```

- `fillReadyFrame` = `scribbleEnd` = 所有子路径画完 + 涂色阶段结束
- 填色从涂色第一笔开始淡入，涂色最后一笔结束时完全显现
- 描边绘制期间 `extrapolateLeft='clamp'` 保证 fillOpacity=0

### 7.4 填色时机验证

填色淡入起点必须是 `fillReadyFrame - SCRIBBLE_EXTRA`（涂色开始），而非 `startFrame + duration`（单条子路径画完）。否则多子路径 SVG 的早期子路径会在后期子路径还没画完时就开始填色。

---

## 八、笔同步

### 8.1 当前绘制项检测

```typescript
const drawingItem = useMemo(() => {
  const sliding = tl.roundsMeta.some((rm) => frame >= rm.contentEnd && frame < rm.slideEnd);
  if (sliding) return null;
  for (let i = vis.length - 1; i >= 0; i--) {
    if (frame < vis[i].startFrame + vis[i].duration) return vis[i];
  }
  return null;
}, [vis, frame, tl.roundsMeta]);
```

- 滑动期间笔不显示（`penShow = false`）
- 从后往前找最后一个还在绘制中的元素

### 8.2 笔位置计算

```typescript
if (drawingItem) {
  const ax = absX(drawingItem.slot, drawingItem.roundIndex);
  const p = interpolate(frame, [drawingItem.startFrame, drawingItem.startFrame + drawingItem.duration], [0, 1], {
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const path = drawingItem.content.subpaths[0];
  const props = new svgPathProperties(path);
  const len = props.getTotalLength();
  const pt = props.getPointAtLength(len * p);
  const ox = (SLOT_W - SVG_SZ * SCALE) / 2;
  const oy = (SLOT_H - SVG_SZ * SCALE) / 2;
  penX = ax + ox + pt.x * SCALE;
  penY = oy + pt.y * SCALE;
}
```

---

## 九、完整创建流程

### Step 1：定义 SVG 路径

在文件顶部定义 SVG 路径常量。每条 SVG 是一个字符串数组（subpaths）。坐标在 200×200 范围内。闭合形状以 Z 结尾。

### Step 2：编写场景内容（ROUNDS）

```typescript
const ROUNDS: Round[] = [
  { items: [
    { slot: 0, content: { type: 'svg', subpaths: SVG_A, stroke: '#333' }, duration: 50 },
    { slot: 1, content: { type: 'svg', subpaths: SVG_B, stroke: '#e63946', strokeWidth: 6 }, duration: 80 },
    { slot: 2, content: { type: 'svg', subpaths: SVG_C, stroke: '#f4d03f', fillColor: '#fef9e7' }, duration: 45 },
  ]},
  // 后续轮次跳过 slot 0
  { items: [
    { slot: 1, content: { type: 'svg', subpaths: SVG_D, stroke: '#457b9d' }, duration: 55 },
    { slot: 2, content: { type: 'svg', subpaths: SVG_E, stroke: '#2a9d8f', fillColor: '#d5f5e3' }, duration: 60 },
  ]},
  // ...
];
```

- 第一轮用满 3 槽，后续轮次跳过槽 0
- `fillColor` 只在闭合路径上有效，开放路径自动忽略
- 有 `fillColor` 会自动追加涂色阶段（+18 帧 zigzag 涂色）

### Step 3：导出并注册

```typescript
// love-animation/index.ts
export { MyScene } from './scene/MyScene';

// src/Root.tsx
import { MyScene } from '../love-animation';
<Composition id="MyScene" component={MyScene} durationInFrames={1500} fps={30} width={1920} height={1080} />
```

**帧数计算**：每添加一个带 `fillColor` 的 SVG 项，总时长增加 18 帧（涂色阶段）。Root.tsx 中的 `durationInFrames` 必须足够大。建议用比 buildTimeline 计算的 totalFrames 多 5% 的余量。

### Step 4：预览

```
npx remotion studio
```

访问 http://localhost:3000 选择对应 Composition。

---

## 十、常见陷阱

| # | 问题 | 现象 | 原因 | 解决 |
|---|------|------|------|------|
| 1 | SVG 是用 fill 色块而非 stroke | 无法使用 SketchPath | 第一次创建 SVG 时用了 fill+SMIL | 重写为 `fill="none"` + `stroke="color"` 纯路径 |
| 2 | 路径坐标超出 200×200 | 放大后溢出槽位 | 路径用了 Y=260 等 | 约束在 0~200 范围内 |
| 3 | SCALE 太大 | SVG 互相挤压重叠 | SCALE=2.8 时 560×560 > 640 槽 | 降到 2.5，配 70px 边距 |
| 4 | SLIDE_DIST=1920 全屏滑 | 旧内容全部消失，无衔接 | 误用全屏滑动 | 改为 1280，留 1 槽可见 |
| 5 | 新轮用槽 0 | 和旧槽 2 残留重叠 | 每轮都从槽 0 开始 | 首轮后跳过槽 0，只用 1、2 |
| 6 | filter 隐藏旧内容 | 失去连续性 | 用 curRoundIdx 过滤 | 保留所有可见内容，不过滤 |
| 7 | 填色在多子路径 SVG 中提前出现 | 路径没画完就填色 | fillOpacity 起点是单条子路径完成 | 改为 `fillReadyFrame - SCRIBBLE_EXTRA` |
| 8 | 嵌入了字幕渲染 | 用户无法控制字幕 | 在 Scene 内加了字幕逻辑 | Scene 只画 SVG+笔，不碰文字 |
| 9 | 涂色横线可见 | 笔动时出线 | 渲染了涂色路径 | 加 `isScribble` 跳过渲染 |
| 10 | 涂色路径断开 | 画一条消失再画下一条 | 用多条独立路径 | 改为一条连续 zigzag 路径 |
| 11 | durationInFrames 不够 | 后面几页没画完被截断 | 加了涂色阶段后总帧数增加 | 计算 totalFrames 后在 Root.tsx 设足够余量 |

---

## 十一、性能注意事项

- `computeBBox` 仅在 `buildTimeline` 时执行一次（非每帧），性能无影响
- `SketchPathFill` 的 `pathLength` 用 `useMemo` 缓存
- `vis` 和 `drawingItem` 用 `useMemo` 避免重复计算
- 每帧只重绘可见 SVG 元素的数量 = vis 数组长度 × 单路径渲染

---

## 十二、关键源码（SexEdScene.tsx）

完整参考实现见 `love-animation/scene/SexEdScene.tsx`。该文件包含了：

- 布局常量
- SVG 路径定义（12+ 组图形）
- 8 轮场景内容映射
- `buildTimeline` + `computeSoff`
- `computeBBox` + `genScribbleZigzag`
- `SketchPathFill` 组件（手绘描边 + fillOpacity 淡入）
- 笔同步
- 渲染输出

创作新场景时，复制该文件模板，替换 SVG 路径和 ROUNDS 数据即可。


---

## 来源：skills/animation/svg-stroke-width-design.md（完整）

# SVG 描边粗细设计规范（Stroke Width Design for SVG Animation）

SexEdSceneV2 中所有 SVG 绘制内容的描边粗细设计经验，确保不同 fitScale 下粗细一致，避免反复调试。

---

## 核心概念

### fitScale

SVG 原始坐标范围不同，通过 `fitScale` 缩放到统一的槽位（640×690）：

```
fitScale = Math.min(SLOT_W / itemW, SLOT_H / itemH) * 0.85
```

| 数据源 | 坐标范围 | fitScale | 说明 |
|--------|---------|----------|------|
| REFERENCE_PATHS | ~2000×1123 | ~0.27 | 缩小到 27% |
| LINEART_16 | ~1500×1800 | ~0.27 | 缩小到 27% |
| SVG_LINEART_13 | ~110×173 | ~3.39 | 放大到 339% |
| FILL_PATH_NORM | ~200×200 | ~1.5 | 适当缩放 |

**视觉粗细 = strokeWidth(SVG坐标) × fitScale**

相同 `strokeWidth: 1`：
- REFERENCE_PATHS 屏幕：`1 × 0.27 = 0.27px`（极细）
- SVG_LINEART_13 屏幕：`1 × 3.39 = 3.39px`（正常）

### sw 自动补偿

```ts
sw = Math.max(1, Math.round(STROKE_PX / fitScale))
// STROKE_PX = 10 (目标屏幕像素)
```

`sw` 是在 SVG 坐标空间中，能使描边在屏幕上达到 ≈10px 的 strokeWidth 值。

| fitScale | sw | 屏幕像素 |
|----------|----|---------|
| 0.27 | 37 | 10px |
| 1.5 | 7 | 10.5px |
| 3.39 | 3 | 10.2px |

---

## 决策流程

```
                              ┌──────────────────┐
                              │  新 CAROUSEL 条目  │
                              └────────┬─────────┘
                                       │
                                       ▼
                     ┌──────────────────────────────────┐
                     │ 内容类型是 seq-clustered-svg 吗？  │
                     └────────────────┬─────────────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    ▼                                    ▼
           ┌──────────────────┐            ┌─────────────────────────┐
           │ 是 seq-clustered  │            │ 其他类型(svg/wave-svg 等) │
           └────────┬─────────┘            └────────────┬────────────┘
                    │                                    │
                    ▼                                    ▼
     ┌──────────────────────────────┐    ┌─────────────────────────────┐
     │ 走通用规则(见下方)             │    │ 用现有 handler 的默认逻辑    │
     │ strokeWidth: sC.strokeWidth  │    │ (通常有 renderStrokeWidth   │
     │               ?? sw          │    │  自动补偿)                   │
     └──────────────┬───────────────┘    └─────────────────────────────┘
                    │
                    ▼
     ┌──────────────────────────────────────────┐
     │ fitScale 是偏小(≤0.5) 还是偏大(≥1.5)？    │
     └──────────────────┬───────────────────────┘
            ┌───────────┴───────────┐
            ▼                        ▼
   ┌──────────────┐        ┌──────────────────┐
   │ fitScale 小   │        │  fitScale 大      │
   │ (放大坐标系)   │        │  (缩小坐标系)      │
   └──────┬───────┘        └────────┬─────────┘
          │                         │
          ▼                         ▼
  ┌──────────────────┐    ┌──────────────────┐
  │ 设 strokeWidth: 1│    │ 不设 strokeWidth  │
  │ 屏幕 ≈ fitScale px│   │ 走 sw 自动补偿    │
  │ (REFERENCE_PATHS │    │ 屏幕 ≈ 10px      │
  │  屏幕 0.27px)     │    │                 │
  │                  │    │ (SVG_LINEART_13  │
  │ 如需更粗 → 反算   │    │  默认 3px 合适)   │
  └──────────────────┘    └──────────────────┘
```

### 通用规则

| fitScale 范围 | 特征 | strokeWidth 设置 | 原因 |
|-------------|------|-----------------|------|
| `≤ 0.5` | 坐标系大(2000×2000)，缩小显示 | 显式设 `1` 或 `3` | `sw` 可达 37~100，屏幕 10px 太粗 |
| `0.5 ~ 1.5` | 中等缩放 | 不设，走 `sw` | 自动补偿到 ~10px |
| `≥ 1.5` | 坐标系小(100×200)，放大显示 | 显式设 `1` | `sw` 约 3~7，配合放大保持精细 |

### 显式 vs 默认对照

| 设置方式 | 效果 | 适用场景 |
|---------|------|---------|
| 不设 `strokeWidth` | 走 `sw`，屏幕 ≈10px | fitScale 中等，希望统一粗细 |
| 设 `strokeWidth: N` | 屏幕 = N × fitScale | 需要特定粗细时反算 |

**反算公式**：`strokeWidth = 期望屏幕像素 / fitScale`

---

## 现状一览

| 条目 | 数据源 | fitScale | strokeWidth | 屏幕像素 | 理由 |
|------|--------|----------|------------|---------|------|
| 0 (svg) | REFERENCE_PATHS | 0.27 | 3 | 0.81 | 精细线稿，细线合适 |
| 3 (svg) | SVG_LINEART_13 | 3.39 | 1 | 3.39 | 小图放大，细线精细 |
| 4 (seq) | REFERENCE_PATHS | 0.27 | 1 | 0.27 | 聚类分组，多路径同时可见需细线 |
| 9 (svg) | PAGE0_PATHS | ~0.5 | 3 | ~1.5 | 中等线稿 |
| 10 (seq) | LINEART_16 | 0.27 | 不设→sw≈37 | 10 | 聚类分组，配合颜色可接受 |
| 11 (seq) | SVG_LINEART_13 | 3.39 | 1 | 3.39 | 小图放大，细线精细 |

---

## 常见错误

### 1. 颜色浅=strokeWidth 细

**现象**：LINEART_16 颜色看起来"浅"。

**误判**：删除 `lineart16ColorMap` 改用纯黑。  
**实际**：strokeWidth 太细（3→1），屏幕 0.27px 导致颜色不可见。恢复颜色 + 合适 strokeWidth 即可。

### 2. 统一绝对值

**现象**：所有 seq-clustered 条目统一 `strokeWidth: 1`。

**误判**：认为绝对值一致则视觉一致。  
**实际**：fitScale 0.27 vs 3.39，屏幕差 12.5 倍。

### 3. 用 sw 解决所有问题

**现象**：所有条目去掉显式 strokeWidth，全走 `sw`。

**误判**：10px 屏幕对所有内容都合适。  
**实际**：10px 在 640px 槽位中较粗；精细线稿（REFERENCE_PATHS、LINEART_16）需更细（1~3px）。

### 4. 修改 strokeWidth 前不查 fitScale

**现象**：直接改数字，反复调试。

**正确做法**：先查目标条目的 fitScale → 用反算公式 → 一次性设对。

---

## 复现保证

要确保粗细可复现：

1. **所有 seq-clustered-svg handler 的 strokeWidth 逻辑固定**：
   ```ts
   strokeWidth: sC.strokeWidth ?? sw
   ```
   不依赖全局变量或魔法数字（除 `STROKE_PX = 10`）。

2. **CAROUSEL 条目明确记录显式值**：
   - 设了 `strokeWidth` → 有注释说明原因
   - 不设 → 走 `sw`，已知屏幕 ≈10px

3. **fitScale 可重现**：
   - 由 `computeBBox(subs)` + 槽位尺寸 + 0.85 系数决定
   - 相同数据源 → 相同 fitScale → 相同屏幕粗细

4. **修改流程**：
   ```
   确定目标条目 → 查 fitScale（看同类条目参考值）
   → 是否需要非标准粗细？→ 反算 strokeWidth → 写入条目
   ```

