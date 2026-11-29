# 世界地图城市高亮 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 2 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：地图 | 生成：2026-09-01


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

## 来源：docs/map-highlight-city-localization.md（4.4KB 完整）

# MapHighlightScene：如何在 SVG 中国地图上定位城市

本文说明 `MapHighlightScene` 如何把「城市名」对应到 `public/china-with-taiwan.svg` 上的正确像素位置，以及镜头、标注、省级高亮三者如何分工。

---

## 1. 地图数据长什么样

- 文件：`public/china-with-taiwan.svg`
- 坐标系：`viewBox="0 0 800 772"`（单位是 SVG 用户空间像素，不是经纬度）
- **注意**：该 SVG 画布接近正方形，且未做「纬度越高、经度间距越小」的投影校正，直接显示时公鸡轮廓会偏瘦高；成片在 `MapHighlightScene` 里对东西向做了 `MAP_LNG_STRETCH` 拉伸，并使用横版 16:9 合成 + 4:3 镜头取景框
- 结构：每个省级行政区一条 `<path id="省名" d="M ... L ... Z" />`
- **没有**单独的「杭州市」「南京市」路径，只有「浙江省」「江苏省」等省级多边形

因此：**不能**指望 `querySelector('#杭州市')`；城市点必须自己算或标定。

---

## 2. 为什么不能直接用「省中心」当城市

早期做法是对 `浙江省`、`江苏省` 的 path 做包围盒中心（bbox center），再用手写偏移 `x-8`、`x-14` 当作杭州、南京。

问题在于：

| 概念 | 含义 |
|------|------|
| 省 bbox 中心 | 整块省轮廓的几何中心，偏向省域内部 |
| 城市真实位置 | 如杭州在浙北、南京在苏西南，与省中心往往差几十到上百像素 |

标注写的是**城市名**，高亮的是**省**，镜头若跟省中心走，就会出现「字是杭州，点在浙江中部」的错位。

**结论：** 城市钉、镜头中心 → 用城市坐标；省级高亮 → 仍用 `provinceId` 对应 path。

---

## 3. 城市坐标的来源：WGS84 经纬度

每个城市的经纬度采用常见 WGS84 值（可与 OpenStreetMap / 高德拾取坐标对照）：

| 城市 | 经度 (lng) | 纬度 (lat) | 说明 |
|------|------------|------------|------|
| 上海市 | 121.4737 | 31.2304 | 市中心附近 |
| 杭州市 | 120.1551 | 30.2741 | 市政府一带 |
| 南京市 | 118.7969 | 32.0603 | 市中心一带 |

代码里写在 `HIGHLIGHT_EVENTS` 的 `lngLatToSvg(lng, lat)` 调用中。

---

## 4. 核心方法：两点线性校准（lng/lat → SVG x/y）

SVG 没有附带投影元数据，所以需要**用已知点对反推**仿射关系。本图采用最简单的形式（在中国东部小范围内足够用）：

```
x = a × lng + b
y = c × lat + d
```

### 4.1 选两个锚点

1. **上海市** — 在 SVG 里有独立 path `id="上海市"`，面积小，其 bbox 中心 ≈ 城市位置  
2. **北京市** — `id="北京市"`，同样可用 bbox 中心作锚点  

从 path 数据解析包围盒中心（与代码中 `getCentroid` 相同算法）得到近似像素：

- 上海锚点：约 `(668, 253)`
- 北京锚点：约 `(661, 212)`

对应经纬度：

- 上海：`(121.4737, 31.2304)`
- 北京：`(116.4074, 39.9042)`

### 4.2 解出系数 a、b、c、d

**经度 → x（两条方程）：**

```
668 = a × 121.4737 + b
661 = a × 116.4074 + b
```

相减：`7 = a × 5.0663` → `a ≈ 1.3816`  
代入：`b = 668 - 1.3816 × 121.4737 ≈ 500.34`

**纬度 → y（屏幕 y 向下，故 c 为负）：**

```
253 = c × 31.2304 + d
212 = c × 39.9042 + d
```

相减：`41 = c × (-8.6738)` → `c ≈ -4.726`  
代入：`d ≈ 400.6`

### 4.3 得到转换函数

实现见 `MapHighlightScene.tsx`：

```ts
const lngLatToSvg = (lng: number, lat: number) => ({
  x: 1.3816 * lng + 500.34,
  y: -4.726 * lat + 400.6,
});
```

**杭州示例：**

```
lng=120.1551, lat=30.2741
→ x ≈ 666.4, y ≈ 257.6
```

**南京示例：**

```
lng=118.7969, lat=32.0603
→ x ≈ 664.5, y ≈ 249.1
```

### 4.4 这种方法的假设与误差

- 假设：在华东一片区域内，经纬度与像素近似**线性**（相当于局部等距圆柱 / 简化墨卡托）
- 误差来源：真实地图可能是 Albers 或其它投影；省界 SVG 与标准底图也可能有 1～3 像素偏差
- 适用范围：长江三角洲等中部偏东城市；新疆、西藏等需重新选锚点或改用正式投影库（如 d3-geo）

---

## 5. 上海市的特殊处理

上海是**直辖市**，SVG 里 `id="上海市"` 的多边形就是市域本身，bbox 中心比线性外推更准。

代码逻辑：

```ts
if (e.provinceId === '上海市' && centroids['上海市']) {
  position = centroids['上海市']; // 来自 path 解析
} else {
  position = lngLatToSvg(...);     // 杭州、南京等
}
```

---

## 6. `getCentroid` 在做什么

对每条 path 的 `d` 属性：

1. 用正则提取所有数字对 `(x, y)`
2. 求 `minX, maxX, minY, maxY`
3. 返回 `((minX+maxX)/2, (minY+maxY)/2)`

这是**轴对齐包围盒中心**，不是面积加权质心，但对省界标注足够快、够稳定。

---

## 7. 镜头如何「对准」城市

镜头不移动 DOM，而是改 SVG `viewBox`：

```
可见宽 w = 800 / zoom
可见高 h = 772 / zoom
viewBox = `${cx - w/2} ${cy - h/2} ${w} ${h}`
```

- `cx, cy`：视野中心，设为城市的 `position.x / position.y`
- `zoom` 越大，视野越小，**镜头越近**（当前城市特写约 `CITY_ZOOM = 7.5`）

关键帧在 `TIMELINE` 里配置：每个城市 `arrive`～`holdEnd` 之间保持同一 `cx, cy, zoom`，实现停留。

---

## 8. 标注与高亮如何对应

| 元素 | 数据字段 | 作用 |
|------|----------|------|
| 省级高亮 | `provinceId` | 给对应 `<path>` 提高亮透明度 |
| 标注钉 | `position` | `translate(px, py)` 画圆点 |
| 标签上行 | `regionName` | 省/直辖市名 |
| 标签下行 | `name` | 城市名 |

这样「浙江省 + 杭州市」与「高亮浙江省」在语义上一致，点落在杭州经纬度转换后的位置。

---

## 9. 如何验证与微调

1. **Studio 预览**：打开 composition `MapHighlight`，逐帧看钉是否落在省界内合理位置  
2. **对照在线地图**：用同一经纬度在 OSM 上打点，看相对省界是否一致  
3. **若整体偏东/西**：调整 `a`、`b`（经度系数）  
4. **若整体偏南/北**：调整 `c`、`d`（纬度系数）  
5. **若仅某一城不准**：改该城 `lng/lat` 小数位，或对该城单独加 `{x: dx, y: dy}` 偏移  

可选脚本（本地运行）：

```bash
node -e "
const f=(lng,lat)=>({x:1.3816*lng+500.34,y:-4.726*lat+400.6});
console.log('上海',f(121.4737,31.2304));
console.log('杭州',f(120.1551,30.2741));
console.log('南京',f(118.7969,32.0603));
"
```

---

## 10. 更严谨的方案（未采用，供扩展）

若城市很多或覆盖全国：

1. 用 **d3-geo** + 已知 `geoProjection`（与制图方一致）做 `projection([lng, lat])`
2. 或 SVG 内嵌/附带 `transform` 与 GeoJSON 源数据
3. 或使用带地级市 path 的 GeoJSON（Natural Earth、DataV 等）直接 `path.centroid`

当前项目只有 3 个点 + 固定 SVG，**两点线性校准 + 上海 path 修正** 是成本与精度之间的平衡。

---

## 11. 相关代码位置

| 文件 | 内容 |
|------|------|
| `src/MapHighlightScene.tsx` | `lngLatToSvg`、`TIMELINE`、`getCentroid`、镜头与标注 |
| `public/china-with-taiwan.svg` | 省级 path 与 `id` |
| `src/Root.tsx` | `MapHighlight` 合成时长 `durationInFrames` |

镜头节奏常量：`TIMELINE`、`CITY_ZOOM`、`CLUSTER_ZOOM`。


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

