# 恋爱手绘动画场景开发（Love Hand-Drawn Scene）

手绘笔 + 三槽位轮播 + 多内容类型（SVG 路径绘制 / 图片遮罩揭开 / 图片拉入）的 Remotion 场景开发记录。

## 适用场景

- 恋爱/情感类短视频片头
- 手绘笔跟随动画（SVG 路径、图片揭示、图片拉入）
- 多回合轮播 + 滑动转场
- 纯白背景 + 顶部标签 + 底部字幕

## 前置依赖

```json
{
  "dependencies": {
    "remotion": "^4.x",
    "svg-path-properties": "^1.x"
  }
}
```

需要现有组件：`SketchFilter`、`SketchPath`（位于 `src/handdrawn/components/`）。

---

## 一、笔图片处理（Image Processing for Custom Pen）

### 问题

用户提供的手拿笔照片（3248×3200）经过 `rembg` 去背景后，仍然非常大且包含大量透明区域。需要找到笔尖位置，以便在动画中精确对齐。

### 解决方案

用 Python（PIL + numpy）分析 alpha 通道：

```python
from PIL import Image
import numpy as np

img = Image.open('hand-pen-rmbg.png')
arr = np.array(img)
alpha = arr[:,:,3]

# 1. 找到不透明像素的包围盒
rows = np.any(alpha > 10, axis=1)
cols = np.any(alpha > 10, axis=0)
ymin, ymax = np.where(rows)[0][[0, -1]]
xmin, xmax = np.where(cols)[0][[0, -1]]
# 原图 3248×3200，内容实际在 (1120,581)-(3069,3199)

# 2. 裁剪到内容区
cropped = img.crop((xmin, ymin, xmax, ymax))

# 3. 找出笔尖（最细的突出部分）
# 通过分析顶部区域宽度：y=0 时宽度=3 像素 → 笔尖在左上角
ys, xs = np.where(alpha > 10)
cy, cx = np.mean(ys), np.mean(xs)  # 质心
# 距质心最远的边界点即为笔尖 → (1, 0)

# 4. 等比例缩放到合理尺寸
cropped = cropped.resize((223, 300), Image.LANCZOS)  # 保持 0.74 比例
```

### 关键发现

- 笔尖在裁剪后的图片中位于 **(1, 0)**（左上角）
- 图片比例约 **0.74:1**（宽:高）
- 最终显示尺寸 110×149（等比缩放）

### 笔的样式配置

```tsx
const PenHand: React.FC = () => (
  <img
    src={staticFile('hand-pen-rmbg.png')}
    style={{
      width: 110, height: 149,
      transformOrigin: '1px 0px',     // 笔尖位置
      transform: 'translate(-1px, 0px)', // 对齐笔尖
      filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
      flexShrink: 0,
    }}
  />
);
```

---

## 二、场景架构（Scene Architecture）

### 布局

```
1920×1080 合成
├── 内容区 (1920×720) — 3 个槽位，每个 640×720
│   ├── Slot 0：x=0
│   ├── Slot 1：x=640
│   └── Slot 2：x=1280
├── 笔层 (单独 overflow:visible 层)
└── 字幕区 (1920×360, y=720)
```

### 数据模型

```ts
type SlotIndex = 0 | 1 | 2;

// 三种内容类型
interface SvgContent {
  type: 'svg';
  subpaths: string[];   // 子路径数组（每个元素一条独立路径）
  stroke?: string;
  strokeWidth?: number;
}

interface RevealContent {
  type: 'reveal';
  src: string;
  dir: 'ltr' | 'ttb';  // left-to-right / top-to-bottom
}

interface PullInContent {
  type: 'pull-in';
  src: string;
  from: 'left' | 'right' | 'top' | 'bottom';
  tilt?: number;        // 拉入时的旋转角度
}

// 回合定义
interface RoundItem {
  slot: SlotIndex;
  content: SlotContent;
  duration: number;       // 总时长（多子路径时平分）
}

interface Round {
  items: RoundItem[];
}
```

---

## 三、核心时序与串行绘制（Timeline & Sequential Drawing）

### 单一元素原则

每次只能有一个元素在变化。前一个元素的动画**完全结束**后，下一个元素才能开始。不允许两个笔同时绘制。

### buildTimeline 实现

```ts
function buildTimeline(rounds: Round[]) {
  const items: ItemInst[] = [];
  const roundsMeta: RoundMeta[] = [];
  let cur = 30;  // 首帧延迟

  rounds.forEach((r, ri) => {
    const roundStart = cur;
    r.items.forEach((it) => {
      if (it.content.type === 'svg') {
        // SVG 子路径拆分为独立 ItemInst
        const svgC = it.content as SvgContent;
        const subs = svgC.subpaths;
        const durs = splitDur(it.duration, subs.length);
        subs.forEach((sp, spi) => {
          items.push({
            roundIndex: ri,
            slot: it.slot,
            content: { type: 'svg', subpaths: [sp], ... },
            startFrame: cur,
            duration: durs[spi],
          });
          cur += durs[spi];  // startFrame 严格累加
        });
      } else {
        items.push({ roundIndex: ri, ...it, startFrame: cur });
        cur += it.duration;
      }
    });
    // 记录回合元信息
    roundsMeta.push({
      startFrame: roundStart,
      contentEnd: cur,
      slideEnd: cur + SLIDE_DUR,
    });
    cur += SLIDE_DUR + GAP;
  });

  return { items, roundsMeta, totalFrames: cur + 10 };
}
```

### 子路径时长分配

```ts
// 将总 duration 尽可能均匀地分给 N 个子路径
function splitDur(total: number, parts: number): number[] {
  const base = Math.floor(total / parts);
  const extra = total - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0));
}
```

### 典型时间线

```
Round 0:
  子路径1 (心形): f30–75
  拉入 (图片):    f75–115
  子路径1 (外圈): f115–138
  子路径2 (十字): f138–160
  滑动转场:       f160–184
  间隔:           f184–192

Round 1:
  子路径1 (星形): f192–232
  揭开 TTB:       f232–282
  滑动转场:       f282–306
  间隔:           f306–314

Round 2:
  子路径1 (信封三角): f314–359
  子路径2 (信封矩形): f359–404…  <!-- 注意：这里的实际帧数需要根据 splitDur 计算 -->
  揭开 LTR:       接下来...
```

---

## 四、滑动系统（Slide System）

### 问题

画完一轮后，页面需左移 2 个槽位（1280px），第三项占据最左侧空间。旧元素不能消失，而是自然左移。

### 核心公式

```ts
const SLIDE_DIST = 1280;  // 2 个槽位宽

// 元素绝对 X 位置
//   slot * 640     — 槽位基准
//   - soff          — 累计滑动偏移
//   + roundIndex * 1280  — 回合补偿
const absX = (slot: number, ri: number) =>
  slot * SLOT_W - soff + ri * SLIDE_DIST;
```

### 累计偏移计算

```ts
function computeSoff(frame: number, roundsMeta: RoundMeta[]): number {
  let soff = 0;
  for (const rm of roundsMeta) {
    if (frame < rm.contentEnd) break;     // 在本轮内容阶段，soff 不变
    if (frame < rm.slideEnd) {
      // 滑动中：插值
      return soff + interpolate(..., [0, SLIDE_DIST]);
    }
    soff += SLIDE_DIST;  // 滑动完成，累加
  }
  return soff;
}
```

### 滑动效果

```
滑动前（soff=0）:
  Slot 0: 0     Slot 1: 640    Slot 2: 1280

滑动后（soff=1280）:
  Slot 0: -1280（出屏）  Slot 1: -640（左边缘）
  Slot 2: 0（占据最左侧）  ✓
```

### 可见性过滤

```ts
const vis = tl.items.filter((it) => {
  if (frame < it.startFrame) return false;
  const ax = it.slot * SLOT_W - soff + it.roundIndex * SLIDE_DIST;
  return ax > -SLOT_W && ax < 1920;  // 部分可见就保留
});
```

---

## 五、内容类型与笔追踪（Content Types & Pen Tracking）

### 通用笔计算

```ts
const drawingItem = vis 中最后一个未完成的元素（倒序遍历）;
// 滑动期间不显示笔
if (sliding) return null;
```

`drawingItem` 使用 `useMemo` 依赖 `[vis, frame, sliding]`，每帧重新计算。

### 5.1 SVG 路径绘制

笔与 `SketchPath` 使用**完全相同的 `startFrame` 和 `progress`**，笔始终位于已绘制路径的末端。

**为什么不加延迟？**
- 尝试过 `PEN_LEAD=0.06`（笔领先 6%）→ 用户反馈「笔快路径慢」
- 尝试过 `LEAD=8` 帧（路径晚 8 帧）→ 同样问题
- **最终方案**：完全同步，笔自然在绘制尖端

```ts
if (drawingItem.content.type === 'svg') {
  const path = drawingItem.content.subpaths[0];
  const props = new svgPathProperties(path);
  const len = props.getTotalLength();
  const p = interpolate(frame, [startFrame, startFrame + duration], [0, 1]);
  const pt = props.getPointAtLength(len * p);
  penX = ax + pt.x;
  penY = pt.y;
}
// SketchPath 使用完全相同的 startFrame / duration
<SketchPath startFrame={it.startFrame} duration={it.duration} .../>
```

### 5.2 图片遮罩揭开（Reveal）

笔位于遮罩边缘，随着 `progress` 移动。

| 方向 | 笔 X | 笔 Y |
|------|------|------|
| LTR | `ax + PAD + iw * p` | `PAD + ih/2` |
| TTB | `ax + PAD + iw/2` | `PAD + ih * p` |

```ts
const clip = dir === 'ltr'
  ? `inset(0 ${100 - pct}% 0 0)`    // 从右向左裁剪
  : `inset(0 0 ${100 - pct}% 0)`;   // 从下向上裁剪
```

### 5.3 图片拉入（Pull-in）

笔追踪**图片中心**（随图片一起滑动）。

```ts
if (from === 'left') {
  penX = ax + PAD + (1-p)*(-SLOT_W) + iw/2;  // 图片中心 X
  penY = PAD + ih/2;                           // 垂直居中
}
if (from === 'right') {
  penX = ax + PAD + (1-p)*SLOT_W + iw/2;
}
if (from === 'top') {
  penY = PAD + (1-p)*(-SLOT_H) + ih/2;
}
if (from === 'bottom') {
  penY = PAD + (1-p)*SLOT_H + ih/2;
}
```

拉入过程中图片有倾角（tilt → 0 恢复）：

```tsx
const rotate = tilt * (1 - p);
<div style={{ transform: `rotate(${rotate}deg)` }}>
```

---

## 六、遮罩方向数学（Clip Direction）

CSS `clip-path: inset(top right bottom left)`：

| 效果 | 公式 | 说明 |
|------|------|------|
| 从左到右 | `inset(0 ${100-pct}% 0 0)` | 裁剪掉右侧，显示左侧 |
| 从上到下 | `inset(0 0 ${100-pct}% 0)` | 裁剪掉底部，显示顶部 |

**踩坑**：`inset(${100-pct}% 0 0 0)` 裁剪掉的是顶部，图片从底部出现，方向反了。

---

## 七、笔的独立渲染层（Prevent Clipping）

**问题**：`AbsoluteFill` 默认 `display: flex`，笔作为 flex 子项可能被拉伸；`overflow: hidden` 会裁剪超出边界的笔。

**解决**：笔放在独立的 `overflow: visible` 层：

```tsx
<div style={{
  position: 'absolute', left: 0, top: 0,
  width: 1920, height: 720,
  overflow: 'visible',
  pointerEvents: 'none',
  zIndex: 999,
}}>
  {penShow && (
    <div style={{ position: 'absolute', left: penX, top: penY }}>
      <PenHand />
    </div>
  )}
</div>
```

---

## 八、常见问题与解决方案

### 问题 1：笔变形变窄

**现象**：图片揭开时笔图片被压扁。

**原因**：
1. `AbsoluteFill` 的 `display: flex` 可能影响子元素
2. 笔尺寸过大（140×189）超出视口边界被裁剪

**解决**：
- 笔缩小至 110×149
- 移入独立 `overflow: visible` 层
- 添加 `flexShrink: 0`

### 问题 2：拉入后图片闪烁消失

**现象**：图片从画面外拉入后突然消失，然后重新揭开。

**原因**：之前将 `pullIn` 作为 `reveal` 的 flag，拉入结束后立即进入 clip=0% 的揭示阶段。

**解决**：将 `pull-in` 和 `reveal` 拆为**独立内容类型**，互不转换。

### 问题 3：多子路径 SVG 同时绘制

**现象**：戒指（外圈 + 内十字）、信封（三角 + 矩形）的子路径同时出现。

**原因**：`SketchPath` 用 `strokeDasharray` 动画，所有子路径共享同一个 dash 进度。

**解决**：在 `buildTimeline` 中按 `M` 拆分子路径，生成独立 `ItemInst`，串行绘制。

### 问题 4：滑动后左侧空间空白

**现象**：一轮结束后滑动，左侧空间是空白，没有元素占据。

**原因**：尝试用 `activeRound` 过滤只显示当前回合，旧元素被强制隐藏。

**解决**：
- 改用**位置过滤**（`ax > -SLOT_W && ax < 1920`）
- 累计滑动偏移，旧元素自然左移
- 滑动距离 1280px（2 槽位），slot 2 元素左移 1280px 后正好在 x=0

### 问题 5：SVG 路径先出现，笔后绘制

**现象**：路径已经可见，笔才姗姗来迟。

**原因分析**：
- 笔与 `SketchPath` 使用相同的 `progress`，但笔按视觉感知来说应该「领先」
- 尝试百分比领先（6%）和帧领先（8帧）→ 导致笔快路径慢，不自然

**最终结论**：**完全同步最好** — 笔就在已绘制路径的末端，这是最自然的「手绘」效果。之前用户感觉「路径先出现」是因为旧元素未隐藏造成的错觉。修复滑动可见性后，问题自然解决。

---

## 九、完整数据流

```
Round[] 定义
    │
    ▼
buildTimeline()
    ├── 展开子路径 → ItemInst[]（startFrame 严格累加）
    └── RoundMeta[]（startFrame, contentEnd, slideEnd）
    │
    ▼
每帧计算：
    computeSoff(frame, RoundMeta[]) → soff
    vis = items.filter(started && ax 在视口内)
    drawingItem = vis 中最后一个未完成的 item
    penPosition(drawingItem, progress)
    │
    ▼
渲染：
    SVG: <SketchPath> + 笔在路径末端
    Reveal: <LoveReveal> + 笔在遮罩边缘
    PullIn: <LovePullIn> + 笔在图片中心
    笔层: position:absolute + overflow:visible
```

---

## 十、关键常量

### SexEdSceneV2（CAROUSEL 轮播版）

| 常量 | 值 | 说明 |
|------|-----|------|
| `SLOT_W` | 640 | 每槽宽度 |
| `SLOT_H` | 690 | 每槽高度 |
| `STROKE_PX` | 10 | 目标视觉描边粗细(px) |
| `PAD` | 40 | 槽位内边距 |
| `SCRIBBLE_EXTRA` | 18 | 涂鸦填充额外帧数 |
| `SLIDE_DUR` | 10 | 页面滑动持续时间 |
| `INITIAL_DELAY` | 20 | 初始延迟帧数 |
| `ENTRY_GAP` | 15 | 子动画间间隔帧数 |
| `CLUSTER_HOLD` | 10 | 聚类绘制后停留帧数 |
| `SHAKE_AFTER` | 90 | 线稿抖动持续帧数 |
| `SLIDE_DIST` | 1280 | 滑动距离（`SLOT_W * 2`） |
| `PEN_W` | 110 | 笔宽 |
| `PEN_H` | 149 | 笔高 |

### 绘制帧数自动计算

所有 `type: 'svg'` / `type: 'wave-svg'` 入口的 `duration` 自动设为 `totalDraw`（逐笔总帧数），按路径长度分档：

| 路径长度分位 | 每路径帧数 |
|-------------|-----------|
| 最短 20% | 1 帧 |
| 20%–80% | 2 帧 |
| 最长 20% | 3 帧 |

---

### 聚类算法（Clustered-Svg）

路径数多的 SVG 可通过 `buildAnimPlan(..., 'clustered', ...)` 空间聚类分组绘制：

1. 按长度排序，取前 25% 为「主干路径」，`ensureGridCoverage` 覆盖 3×3 空间网格
2. 主干按 `startX` 从左到右排列
3. 每条主干分配最近邻的次要路径（`perMajor ≈ 14` 条）
4. 每组依次绘制，组内路径同时出现
5. LINEART_16 配置：`targetGroups: 25`, `groupDuration: 5`

### 逐路径颜色

对于带 stroke 色的 SVG，提取时解析颜色并存储平行数组 `strokes: string[]`，构建时 `svgC.strokes?.[spi] ?? svgC.stroke` 逐路径指定颜色。聚类模式下通过 `lineart16ColorMap: Record<string, string>` 映射。

---

## 十一、注册到 Root.tsx

（LoveHandScene 已删除）

> 注：`skills/animation/carousel-lineart-timeline.md` 包含 CAROUSEL 平铺系统、聚类算法、逐路径颜色等更详细的实现说明。
