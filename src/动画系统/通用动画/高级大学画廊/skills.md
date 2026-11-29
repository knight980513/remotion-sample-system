# 高级大学画廊 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 7 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：通用动画 | 生成：2026-09-01


---

## 来源：skills/animation/hand-drawn.md（43.7KB 完整）

# 手绘风动画（Hand-Drawn Animation）

完整的 Remotion 手绘风动画开发指南。涵盖白板动画、流程讲解、角色绘制、物理驱动等场景。

## 核心设计原则

1. **单元素原则**：每次只能有一个元素在变化。前一个元素的动画**完全结束**后，下一个元素才能开始
   - 不允许两个笔同时绘制
   - 不允许文字和路径同时出现
   - `startFrame` 必须严格累加：`每个元素 startFrame = 前一个元素 startFrame + 前一个元素 duration`
2. **笔跟随路径**：每段路径配一支笔，笔扫过时路径逐段出现
3. **每元素必配笔**：任何元素的出现（路径、文字、飞入等）都必须有 `SketchHand` 跟随，没有无笔的动画
4. **先内容后装饰**：圈重点必须先出现文字/图形，再画圈圈住它
5. **预计算帧号**：每个元素的 `startFrame` = 上一个元素的 `startFrame + duration`
6. **笔消失时机**：`frame >= startFrame && frame < startFrame + duration`
7. **笔固定朝向**：不跟随路径切线旋转，保持自然握笔角度 `-10deg`
8. **静态滤镜 seed**：`feTurbulence` seed 必须静态，否则 GPU 崩溃
9. **全画幅 SVG**：始终使用 1920×1080，避免裁切
10. **线条等粗**：所有手绘线条统一 strokeWidth=3px
11. **文字手写方案**（以 SupplyChainDemo 实现为准）：
    - **默认方案 — MedianMaskReveal**：通过 `getMedians()` 获取中线点阵，构建 SVG `<mask>` + 白圆逐点揭示字体，**支持任意字体，无需笔画 path 数据**
    - **进阶方案 — TextStrokeLine**：通过 `getStrokes()` + `getMedians()` 获取轮廓 path + 中线点，用 `fill="#000000"` 实心 + SVG `<mask>` 沿中线扫出，**手感最强但需要笔画 path 数据**
    - **时序强制单元素**：两种方案均须遵循原则 1，文字行之间必须串行播放，前一行完全结束后下一行才能开始
    - **无中线点数据时**：直接显示字符（不加遮罩），防止 mask 全黑导致字符不可见
12. **空间不叠加原则**：任何时刻都不要有任何元素互相叠加（重叠）
    - 除非底层元素已消失，否则新元素不能出现在同一位置
    - 元素消失后再显示新元素，或者新元素出现在完全不同的坐标位置

## 背景规范

### 方案 A：透明纹理 PNG（推荐，简洁可靠）

```tsx
<AbsoluteFill style={{
  backgroundColor: '#fbf8f3',
  overflow: 'hidden',
}}>
  {/* 纸张纹理叠加层 */}
  <div style={{
    position: 'absolute', inset: 0, opacity: 0.08,
    mixBlendMode: 'multiply', pointerEvents: 'none',
    backgroundImage: `url('https://www.transparenttextures.com/patterns/paper-fibers.png')`,
  }} />
  {/* 主内容 */}
</AbsoluteFill>
```

### 方案 B：SVG feDiffuseLighting 纸质纹理（备选，质感更丰富，如 WhiteboardV3）

使用 SVG 滤镜程序化生成纸纤维纹理，无需外部图片，质感更好：

```tsx
const PaperTexture: React.FC = () => (
  <svg style={{ position: 'absolute', width: '100%', height: '100%' }} pointerEvents="none">
    <defs>
      <filter id="paperTexture">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" result="noise" />
        <feDiffuseLighting in="noise" lightingColor="#fff" surfaceScale="2">
          <feDistantLight azimuth="45" elevation="60" />
        </feDiffuseLighting>
      </filter>
    </defs>
    <rect width="100%" height="100%" filter="url(#paperTexture)" />
  </svg>
);

// 使用
<AbsoluteFill style={{ backgroundColor: '#f9f6f0', overflow: 'hidden' }}>
  <PaperTexture />
  {/* 主内容 */}
</AbsoluteFill>
```

**参数说明：**

| 参数 | 值 | 作用 |
|------|-----|------|
| `baseFrequency` | 0.04 | 纤维密度（越大越细密） |
| `numOctaves` | 5 | 噪声细节层数（越大越丰富） |
| `surfaceScale` | 2 | 凹凸强度 |
| `backgroundColor` | #f9f6f0 | 暖白底色（可替换为 #fbf8f3） |

## 标准组件栈

```
1. SketchFilter         — SVG feTurbulence 滤镜
2. SketchPath           — 路径描边生长动画（统一 strokeWidth=3）
3. TextStrokeLine       — SVG 轮廓路径逐笔实心填充描画（getStrokes + getMedians）
4. MedianMaskReveal     — 字体中位线遮罩揭示（无 path 数据时，getMedians + 任意字体）
5. SketchHand           — 笔手跟随路径（两步 useMemo、-10deg 旋转）
6. 绘制后效果组件       — RotatingFan / DriftingParticle / 等
```

### 标准导入

```tsx
import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, staticFile } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
```

## 基础组件

### 1. SketchFilter — 手绘 SVG 滤镜

`feTurbulence` 使用静态 seed，不随帧变化。`scale` 值建议 1.5（过大路径会严重扭曲，过小无手绘质感）。

```tsx
const SketchFilter: React.FC = () => (
  <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
      <filter id="handdrawn-sketch">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);
```

### 2. SketchPath — 路径生长动画（统一 strokeWidth=3）

所有手绘线条统一 3px。提供 `fill` 和 `noFilter` 参数。

```tsx
const SketchPath: React.FC<{
  path: string; startFrame: number; duration: number;
  stroke?: string; strokeWidth?: number; fill?: string; noFilter?: boolean;
}> = ({ path, startFrame, duration, stroke = '#2d3436', strokeWidth = 3, fill = 'none', noFilter = false }) => {
  const frame = useCurrentFrame();
  const pathLength = useMemo(() => {
    try { return new svgPathProperties(path).getTotalLength(); }
    catch { return 1000; }
  }, [path]);
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  if (frame < startFrame) return null;
  return (
    <path d={path} fill={fill} stroke={stroke} strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round"
      filter={noFilter ? undefined : 'url(#handdrawn-sketch)'}
      strokeDasharray={pathLength} strokeDashoffset={pathLength * (1 - progress)} />
  );
};
```

**noFilter 使用规则**：

| 情况 | noFilter | 原因 |
|------|----------|------|
| 形状边框（流程图框、矩形） | `true` | 保持边缘清晰 |
| 细线（≤2px 如胡须、毛发） | `true` | 滤镜会扭曲细线到消失 |
| 文字、粗路径（≥3px） | `false` | 手绘质感 |

### 3. SketchHand — 笔手跟随

使用 **两步 useMemo** 避免每帧重建 `svgPathProperties`。笔手固定 `-10deg` 旋转。

```tsx
const SketchHand: React.FC<{ path: string; startFrame: number; duration: number }> = ({ path, startFrame, duration }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  // 第一步：缓存 svgPathProperties
  const properties = useMemo(() => {
    try { return new svgPathProperties(path); }
    catch { return null; }
  }, [path]);
  // 第二步：计算坐标
  const coords = useMemo(() => {
    if (!properties) return { x: 0, y: 0 };
    try { return properties.getPointAtLength(properties.getTotalLength() * progress); }
    catch { return { x: 0, y: 0 }; }
  }, [properties, progress]);
  if (frame < startFrame || frame > startFrame + duration) return null;
  return (
    <div style={{ position: 'absolute', left: coords.x, top: coords.y, zIndex: 999, pointerEvents: 'none' }}>
      <img src={staticFile('pen-transparent.png')} alt="hand"
        style={{ width: 180, height: 144, transformOrigin: '54px 49px',
          transform: 'translate(-54px, -49px) rotate(-10deg)',
          filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))' }} />
    </div>
  );
};
```

### 4. TextStrokeLine — SVG 路径逐笔手写（需笔画 path 数据）

> **⚠️ 核心事实：所有 path 数据均为封闭轮廓路径（以 `Z` 结尾），不是中心线。必须使用 FillMaskReveal 方式（`fill="#000000"` + mask 沿 medians 揭示），不能使用 `strokeDasharray`。**

#### 问题背景

`getStrokes()` 返回的 SVG path 是**封闭轮廓**（外圈+内圈），例如：

```
M 323 706 Q 325 699 ... Q 575 684 334 717 Q 321 719 323 706 Z
```

如果用 `fill="none" stroke="#000" strokeDasharray` 渲染，结果会是**双线镂空**——仅描了轮廓的外边和内边，中间空着。

**正确做法**：用 `fill="#000000"` 实心填充，同时用 SVG `<mask>` 沿 medians（中线点阵）逐点扫出，模拟笔画被"画"出来的效果。

#### 完整组件代码

```tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useCurrentFrame, delayRender, continueRender, staticFile } from 'remotion';
import { preloadAll, getStrokes, getMedians } from './src/handdrawn/data/stroke-data';

// ========== 常量 ==========
const STROKE_DURATION = 2;   // 每笔帧数（SupplyChainDemo 值）
const CHAR_GAP = 16;         // 字间距 px
const MASK_R = 24;           // 遮罩圆半径（1024-space 单位）

// ========== 类型 ==========
interface StrokeWithMedians {
  charIdx: number;
  path: string;
  medians: number[][];   // 中线点阵（与 path 同索引）
}

// ========== 组件 ==========
const TextStrokeLinesComp: React.FC<{
  text: string; x: number; y: number;
  fontSize: number; startFrame: number;
}> = ({ text, x, y, fontSize, startFrame }) => {
  const frame = useCurrentFrame();
  const textFrame = frame - startFrame;

  const scale = fontSize / 1024;          // Make Me a Hanzi → 屏幕像素
  const charStep = fontSize + CHAR_GAP;
  const svgH = fontSize + 20;             // 防止底部被裁切
  const totalW = charStep * text.length;

  // ---- Step 1: 展平笔画，strokes + medians 配对 ----
  const allStrokes = useMemo(() => {
    const result: StrokeWithMedians[] = [];
    text.split('').forEach((char, ci) => {
      const strokes = getStrokes(char);
      const mediansRaw = getMedians(char);
      if (strokes) {
        strokes.forEach((path, si) => {
          result.push({
            charIdx: ci,
            path,
            medians: mediansRaw?.[si] || [],
          });
        });
      }
    });
    return result;
  }, [text]);

  if (textFrame < 0) return null;

  // ---- Step 2: 确定当前画到哪一笔 ----
  const absIdx = Math.min(
    Math.floor(textFrame / STROKE_DURATION),
    Math.max(0, allStrokes.length - 1)
  );
  const localF = textFrame - absIdx * STROKE_DURATION;
  const drawing = localF < STROKE_DURATION;
  const prog = drawing
    ? Math.min(1, localF / (STROKE_DURATION - 1))
    : 1;

  // ---- Step 3: 从 medians 计算笔手位置 ----
  const stroke = allStrokes[absIdx];
  const medians = stroke?.medians || [];
  const cutIdx = Math.floor(prog * medians.length);
  const trailPoints = medians.slice(0, Math.max(1, cutIdx));
  const lastPt = trailPoints.length > 0
    ? trailPoints[trailPoints.length - 1]
    : null;

  let handX: number | null = null;
  let handY: number | null = null;
  if (drawing && lastPt) {
    handX = x + stroke.charIdx * charStep + lastPt[0] * scale;
    handY = y + (900 - lastPt[1]) * scale;
  }

  // ---- Step 4: 渲染 fill + mask ----
  return (
    <>
      <svg
        width={totalW} height={svgH}
        viewBox={`0 0 ${totalW} ${svgH}`}
        style={{ position: 'absolute', left: x, top: y }}
        filter="url(#handdrawn-sketch)"
      >
        {allStrokes.map((st, i) => {
          if (textFrame < i * STROKE_DURATION) return null;
          const hasMd = st.medians && st.medians.length > 0;
          const sLocalF = textFrame - i * STROKE_DURATION;
          const sProg = Math.min(1, sLocalF / (STROKE_DURATION - 1));
          const cut = Math.floor(sProg * st.medians.length);
          const trail = st.medians.slice(0, Math.max(1, cut));
          const hidden = sProg < 1 && hasMd;
          return (
            <g key={i}
              transform={`translate(${st.charIdx * charStep}, 0) scale(${scale}) scale(1, -1) translate(0, -900)`}>
              {hidden && (
                <defs>
                  <mask id={`fm-${startFrame}-${i}`}
                    maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
                    <rect x="0" y="0" width="1024" height="1024" fill="black" />
                    {trail.map(([mx, my], pi) => (
                      <circle key={pi} cx={mx} cy={my} r={MASK_R} fill="white" />
                    ))}
                  </mask>
                </defs>
              )}
              <path d={st.path} fill="#000000"
                mask={hidden ? `url(#fm-${startFrame}-${i})` : undefined} />
            </g>
          );
        })}
      </svg>
      {handX !== null && <PenHand x={handX} y={handY!} />}
    </>
  );
};
```

#### 坐标系统详解

TextStrokeLine 涉及三层坐标，理解这三层是正确渲染的关键：

```
第 1 层：数据源坐标（Make Me a Hanzi 原生）
  ┌──────────────────────────┐
  │ 原点: 左下角              │  (0,0)        (1024,0)
  │ 范围: 0～1024             │      ┌──────────┐
  │ y 轴: 向上为正             │      │          │
  │ stroke 数据: getStrokes()  │      │ 字在   │
  │ medians 数据: 同空间       │      │ 这里   │
  │                           │      └──────────┘
  │ mask 圆半径 MASK_R=24     │  (0,1024)    (1024,1024)
  │ 是在此空间的单位           │  原点
  └──────────────────────────┘

第 2 层：SVG viewBox 空间（屏幕像素）
  应用 transform 后：
    scale = fontSize / 1024
    translate(charOff, 0)
    scale(1, -1)              ← y 翻转
    translate(0, -900)        ← 将原点移到左上角

  笔手坐标换算公式：
    handX = x + charOff + mx * scale
    handY = y + (900 - my) * scale
    （其中 mx, my 是 medians 原始坐标）

第 3 层：绝对页面坐标
  SVG 的 style left/top + viewBox 映射
```

**关键原则**：
- mask 定义在 `<g transform="...">` 内部，使用原始数据空间坐标（1024×1024）
- `maskUnits="userSpaceOnUse"` 是**必须的**。SVG 默认 `objectBoundingBox` 会将 `<rect>` 的 width/height 解释为元素 bounding box 的百分比，导致遮罩覆盖错误
- `maskContentUnits="userSpaceOnUse"` 确保 circle 坐标也使用数据空间

#### 时序规划（多行串行动画）

```tsx
// 字级参数
const FRAMES_PER_CHAR = 6;    // MedianMaskReveal 每字帧数
const STROKE_DURATION = 2;    // TextStrokeLine 每笔帧数

// Step 1: 先规划 MedianMaskReveal 行的时序（从帧 30 开始）
const LINE_STARTS: number[] = [];
let s = 30;
LINES.forEach((line) => {
  LINE_STARTS.push(s);
  s += line.length * FRAMES_PER_CHAR + 10;   // 行间 +10 帧
});

// Step 2: TextStrokeLine 在 mask 行结束后启动
const strokeLineStarts = useMemo(() => {
  if (!mmhReady) return [0, 0];
  const lastLineEnd =
    LINE_STARTS[LINES.length - 1] +
    LINES[LINES.length - 1].length * FRAMES_PER_CHAR;
  const starts: number[] = [];
  let cur = lastLineEnd + 10;   // 最后一行 mask 结束后 +10 帧缓冲
  STROKE_LINES.forEach((line) => {
    starts.push(cur);
    line.split('').forEach((char) => {
      const strokes = getStrokes(char);
      cur += (strokes ? strokes.length : 0) * STROKE_DURATION;
    });
    cur += 10;                  // stroke 行间 +10 帧
  });
  return starts;
}, [mmhReady]);

// Step 3: 总帧数（用于 composition）
//        mask 行总帧数 + 2000 帧缓冲给 stroke 行
export const TOTAL_FRAMES = s + 30 + 2000;
```

**时序计算规则**（必须严格遵守单元素原则）：
1. 每个字符的笔画串行排列：`每一笔 = STROKE_DURATION 帧`
2. 每笔第 1 帧开始 reveal，第 `STROKE_DURATION` 帧完全显示
3. 行间缓冲 10 帧（纯等待，保证前一行最后一笔已完全显示）
4. TextStrokeLine 必须在所有 MedianMaskReveal 行完成后才开始

#### 数据加载与集成

```tsx
// 在父组件中管理数据预加载
const [mmhReady, setMmhReady] = useState(false);
useEffect(() => {
  const handle = delayRender();
  preloadAll().then(() => { setMmhReady(true); continueRender(handle); });
}, []);

// 渲染
<>
  {mmhReady && LINES.map((line, i) => (
    <LineReveal
      text={line}
      x={TEXT_X} y={TEXT_Y + i * LINE_GAP}
      fontSize={FONT_SIZE} fontFamily={fontFamily}
      startFrame={LINE_STARTS[i]}
      lineFrames={line.length * FRAMES_PER_CHAR}
      charMedians={charMedians}
      globalCharIdx={lineCharIndices[i]}
      charCount={line.length}
    />
  ))}
  {mmhReady && STROKE_LINES.map((line, i) => (
    <TextStrokeLinesComp
      text={line}
      x={TEXT_X}
      y={TEXT_Y + LINES.length * LINE_GAP + 10 + i * (FONT_SIZE + 20 + 4)}
      fontSize={FONT_SIZE}
      startFrame={strokeLineStarts[i]}
    />
  ))}
</>
```

#### 关键参数

| 参数 | SupplyChainDemo 值 | 含义 |
|------|--------------------|------|
| `STROKE_DURATION` | 2 | 每笔占用的帧数（越小越快） |
| `CHAR_GAP` | 16 | 字间距（px） |
| `MASK_R` | 24 | 遮罩圆半径（1024-space，约为笔画宽度的 1×） |
| `maskUnits` | `userSpaceOnUse` | **必须**，否则 SVG 错误解释坐标 |
| `maskContentUnits` | `userSpaceOnUse` | **必须**，同上 |
| `scale` | `fontSize / 1024` | Make Me a Hanzi → 屏幕像素 |
| 行间缓冲 | 10 帧 | 前一行完全显示后新一行启动前的等待 |

#### 边界情况

| 情况 | 行为 |
|------|------|
| `getMedians(char)` 返回 `null` | strokes 仍然渲染，但无 mask（全显示，无动画） |
| `medians[si]` 空数组 | 该笔无 mask，`fill="#000000"` 直接显示 |
| medians 长度 ≠ strokes 长度 | 取 `medians[si] ?? []`，缺失的笔无 mask |
| `allStrokes.length === 0` | 空内容，组件返回空 |
| `textFrame <= 0` | early return `null`，不渲染 |
| `getStrokes(char)` 有数据但 `getMedians()` 无 | strokes 不加 mask（不遮罩直接显示） |
| animCJK 数据 | 坐标系统不同（y 向下为正），使用时需调整 `scale(1,1) translate(0,0)` |

#### 常见陷阱（防止未来踩坑）

| # | 现象 | 原因 | 修复方法 |
|---|------|------|---------|
| 1 | 笔画镂空/双层 | 用 `strokeDasharray` 渲染封闭轮廓 | 改用 `fill="#000000"` + mask |
| 2 | mask 不生效，整字全黑 | `maskUnits` 默认 `objectBoundingBox` 导致坐标错误 | 加 `maskUnits="userSpaceOnUse"` |
| 3 | 遮罩圆太小，笔画出现锯齿状 | `MASK_R` 用了屏幕像素值但 mask 在 1024-space | `MASK_R` 应设为 20~30（1024-space） |
| 4 | 笔手位置与笔画不一致 | 手位置用了 `path.getPointAtLength()` 但路径是封闭轮廓 | 改用 medians 末端 |
| 5 | 文字下缘被裁切 | `viewBox` 高度 = `fontSize`，baseline 在底部 | `viewBox` 高度 = `fontSize + 20` |
| 6 | TextStrokeLine 和 MedianMaskReveal 同时运行 | 时序未串行 | 严格串行 `startFrame`，TextStrokeLine 在 mask 之后 |
| 7 | hooks 写在 early return 之后 | React 提示 "Rendered more hooks..." | 所有 hooks 移到 `if (textFrame < 0)` 之前 |
| 8 | SVG 滤镜（sketch）导致笔画抖动 | `feTurbulence` seed 随帧变化 | 使用静态 seed / 固定 baseFrequency |

#### 注意事项

- 所有使用 `getStrokes`/`getMedians` 的方式**必须**提前调用 `preloadAll()`
- `getStrokes` + `getMedians` 内部自动 fallback：Make Me a Hanzi → animCJK，坐标系统跟随数据源（前者 y 翻转，后者标准 SVG 坐标）
- 文字行之间必须遵守**单元素原则**（串行播放），前一行所有笔画完全显示后下一行才能开始
- 使用 `useMemo` 动态计算每行的 `startFrame`，依赖 `mmhReady` 状态
- 如果已知字符集是简体中文且不会用到繁体/生僻字，可以只加载 `preloadStrokeData()`（Make Me a Hanzi 覆盖 9574 字）
- `PenHand` 组件需要 `staticFile('pen-transparent.png')` 在 `public/` 目录

---

### 5. MedianMaskReveal — 中线点遮罩揭示（默认方案，支持任意字体）

直接渲染真实 `<text>` 字体字形，用 `getMedians()` 获取的中线点阵构建 SVG mask，沿中线点用 circle 逐点揭示文字。无笔画 path 数据时此方案是唯一选择，**支持任意字体**。

**核心组件：LineReveal（基于 SupplyChainDemo 实现）**

```tsx
import { preloadAll, getMedians } from './src/handdrawn/data/stroke-data';

const FONT_SIZE = 36;
const CHAR_GAP = 16;
const LINE_GAP = 56;
const TEXT_X = 100;
const TEXT_Y = 200;
const FRAMES_PER_CHAR = 6;  // 每个字的揭示帧数

interface LineRevealProps {
  text: string;
  x: number; y: number;
  fontSize: number;
  fontFamily: string;
  startFrame: number;              // 本行开始帧
  lineFrames: number;              // 本行总帧数
  charMedians: (number[][][] | null)[];
  globalCharIdx: number;           // 在当前文本中的起始字符索引
  charCount: number;
}

const LineReveal: React.FC<LineRevealProps> = ({
  text, x, y, fontSize, fontFamily, startFrame, lineFrames,
  charMedians, globalCharIdx, charCount,
}) => {
  const frame = useCurrentFrame();
  const textFrame = frame - startFrame;
  if (textFrame < 0) return null;

  const scale = fontSize / 1024;
  const charStep = fontSize + CHAR_GAP;
  const framesPerChar = Math.floor(lineFrames / Math.max(1, charCount));

  const curIdx = Math.min(Math.floor(textFrame / framesPerChar), charCount - 1);
  const charProg = Math.min(1, (textFrame - curIdx * framesPerChar) / framesPerChar);

  let trailPoints: { x: number; y: number }[] = [];
  const md = charMedians[globalCharIdx + curIdx];
  if (md) {
    const pts: { x: number; y: number }[] = [];
    md.forEach((stroke) => {
      stroke.forEach(([mx, my]) => {
        const vb = { x: mx * scale, y: (900 - my) * scale };
        pts.push({ x: curIdx * charStep + vb.x, y: vb.y });
      });
    });
    const cutIdx = Math.floor(charProg * pts.length);
    trailPoints = pts.slice(0, Math.max(1, cutIdx));
  }

  const lastPt = trailPoints.length > 0 ? trailPoints[trailPoints.length - 1] : null;
  const penX = lastPt ? x + lastPt.x : x;
  const penY = lastPt ? y + lastPt.y : y + fontSize * 0.5;
  const showPen = textFrame < lineFrames - 1 && charProg < 1;

  const svgH = fontSize + 20;
  return (
    <>
      <svg width={charStep * charCount} height={svgH}
        viewBox={`0 0 ${charStep * charCount} ${svgH}`}
        style={{ position: 'absolute', left: x, top: y }}>
        <defs>
          <mask id={`wmask-${startFrame}`}>
            <rect width="100%" height="100%" fill="black" />
            {trailPoints.length > 0 && (
              <circle cx={trailPoints[0].x} cy={trailPoints[0].y}
                r={fontSize * 0.45} fill="white" />
            )}
            {trailPoints.map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y}
                r={fontSize * 0.35} fill="white" />
            ))}
          </mask>
        </defs>
        {text.split('').map((char, idx) => {
          if (idx > curIdx) return null;
          const hasMd = charMedians[globalCharIdx + idx] !== null;
          return (
            <text key={idx} x={idx * charStep} y={fontSize + 6}
              fontFamily={fontFamily} fontSize={fontSize} fill="#000000"
              mask={idx === curIdx && hasMd && charProg < 1
                ? `url(#wmask-${startFrame})` : undefined}>
              {char}
            </text>
          );
        })}
      </svg>
      {showPen && penX > x && <PenHand x={penX} y={penY} small />}
    </>
  );
};
```

**数据加载 & 中线索引构建（SupplyChainDemo 模式）：**

```tsx
const [mmhReady, setMmhReady] = useState(false);
useEffect(() => {
  const handle = delayRender();
  preloadAll().then(() => { setMmhReady(true); continueRender(handle); });
}, []);

// 提前映射所有字符的中线数据（空数组→null 避免 mask 全黑）
const allChars = LINES.join('');
const charMedians = useMemo(() => {
  if (!mmhReady) return allChars.split('').map(() => null);
  return allChars.split('').map((char) => {
    const m = getMedians(char);
    return m && m.length > 0 ? m : null;
  });
}, [mmhReady]);
```

**时序规划：** 多行文字必须串行播放。

```tsx
// 自动计算每行 startFrame（单元素原则）
const LINE_STARTS: number[] = [];
let s = 30;  // 首行前留 30 帧缓冲
LINES.forEach((line) => {
  LINE_STARTS.push(s);
  s += line.length * FRAMES_PER_CHAR + 10;  // 每行 +10 帧间隙
});
export const TOTAL_FRAMES = s + 30;  // 末尾留 30 帧缓冲
```

**关键参数：**

| 参数 | SupplyChainDemo 值 | 作用 |
|------|--------------------|------|
| `FONT_SIZE` | 36 | 字号（px） |
| `CHAR_GAP` | 16 | 字间距 |
| `LINE_GAP` | 56 | 行间距 |
| `FRAMES_PER_CHAR` | 6 | 每个字揭示帧数 |
| `TEXT_X` / `TEXT_Y` | 100 / 200 | 首行左上坐标 |
| 行间隙 | 10 帧 | 行与行之间的空白缓冲 |
| 首尾缓冲 | 30 帧 | 首行前 / 末尾后的空白 |
| `viewBox` 高度 | `fontSize + 20` | 防止底部文字被裁切 |
| 圆半径（首） | `fontSize × 0.45` | 首笔遮罩圆较大 |
| 圆半径（续） | `fontSize × 0.35` | 后续笔遮罩圆 |

**常见陷阱（来自 SupplyChainDemo 实践）：**

| # | 现象 | 原因 | 修复 |
|---|------|------|------|
| 1 | 底部字被裁切 | `viewBox` 高度 = `fontSize`，baseline 在底部 | `viewBox` 高度改为 `fontSize + 20`，`y = fontSize + 6` |
| 2 | 部分字不出来 | `getMedians` 返回空数组 `[]`，`hasMd=true`，mask 有黑底无白圈 | 空数组映射为 `null`，无数据字符不遮罩 |
| 3 | 字出现后又消失 | `charProg ≥ 1` 时 `trailPoints` 为空，但 mask 仍在应用 | mask 条件加 `&& charProg < 1` |
| 4 | 整段文字消失 | 多行同时播放或 `startFrame` 未串行 | 遵循单元素原则，串行 `LINE_STARTS` |
| 5 | 文字不显示（hooks 错误） | hooks 写在 early return 之后 | 所有 hooks 移到 `if (textFrame < 0) return null` 之前 |

---

### 两种方式对比

| 对比项 | **MedianMaskReveal（默认）** | **TextStrokeLine（进阶）** |
|--------|-----------------------------|---------------------------|
| **先决条件** | 任意字体即可，需 `getMedians()` | 需笔画 path 数据（`getStrokes()`） |
| **呈现方式** | `<text>` + `<mask>` 圆形遮罩逐点揭示 | `<path fill="#000000">` + `<mask>` 沿 medians 扫出 |
| **字体自由度** | ⭐⭐⭐⭐⭐ 任意切换字体（Google Fonts / 本地） | ⭐⭐ 固定笔画形状，切换字体无效 |
| **手写真实感** | ⭐⭐⭐ 柔和（被遮罩"扫"出来的感觉） | ⭐⭐⭐⭐⭐ 强烈（笔画一笔笔画出） |
| **笔跟随方式** | 中线点位置 `(penX, penY)` | medians 末端位置 `(lastPt[0], lastPt[1])` |
| **路径长度测量** | 无需（方向点阵） | 无需（medians 天然带位置信息） |
| **性能开销** | 低（点阵 + mask circle） | 中高（路径解析 + 长度测量） |
| **坐标变换** | `mx * scale, (900 - my) * scale`（y 翻转） | `scale(${scale}) scale(1, -1) translate(0, -900)` |
| **默认笔每帧数** | `FRAMES_PER_CHAR = 6`（每字） | `STROKE_DURATION = 2`（每笔） |
| **适用场景** | 长文本、多行文字、需换字体 | 短文本（≤10 字）、追求极致手写感 |
| **典型实现** | `LineReveal` 组件（SupplyChainDemo） | `TextStrokeLinesComp` 组件 |

**选择指南：**

| 条件 | 推荐方案 |
|------|---------|
| 文字 5 行以上、使用自定义字体 | **MedianMaskReveal** |
| 重要标题、LOGO、短句，要强烈手写感 | **TextStrokeLine** |
| 无笔画 path 数据（如英文、标点、生僻字） | **MedianMaskReveal**（无数据字符直接显示） |
| 已有 `CHAR_DATA` 或 JSON 已加载 | 两者均可 |
| 需要精确控制笔顺 | **TextStrokeLine**（笔画顺序由数据决定） |

---

### 6. FillMaskReveal — SVG 填充路径遮罩揭示（Inkscape 填充分层图形）

当 SVG 路径是 `fill="#000000"` 的填充路径（如 Inkscape 绘制的实心图形）时，直接 `strokeDasharray` 描边会产生"两条线"（路径去程+回程），因为填充路径本质是图形边界轮廓。

**原理**：不描边，改为填充 + SVG `<mask>` 笔触轨迹揭示。沿路径采样 200 个点，构建一条白色 sweep path 作为遮罩，逐步显露下方填充图形，模拟一笔画填色效果。

**使用场景**：Inkscape 绘制的填充猫、实心图形、涂鸦填色等 `fill` 路径。

```tsx
import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, staticFile } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';

// 使用路径替换 YOUR_FILL_PATH
// const FILL_PATH = 'm ...'; // fill:#000000 的 Inkscape 路径

const SCALE = 3.644;
const OFFSET_X = 939;
const OFFSET_Y = 169;
const DURATION = 90;
const BRUSH_RADIUS = 3;

// 预计算 200 个路径采样点
const props = new svgPathProperties(FILL_PATH);
const FULL_LENGTH = props.getTotalLength();
const NUM_PTS = 200;
const WAYPOINTS: { x: number; y: number }[] = [];
for (let i = 0; i < NUM_PTS; i++) {
  WAYPOINTS.push(props.getPointAtLength((FULL_LENGTH * i) / (NUM_PTS - 1)));
}

const buildSweepPath = (pts: { x: number; y: number }[]): string => {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) d += ` L ${pts[i].x} ${pts[i].y}`;
  return d;
};

const FillMaskReveal: React.FC<{ startFrame?: number }> = ({ startFrame = 0 }) => {
  const frame = useCurrentFrame();
  const f = frame - startFrame;
  if (f < 0) return null;
  const progress = Math.min(f / DURATION, 1);
  const count = Math.max(2, Math.floor(progress * NUM_PTS));
  const trail = useMemo(() => WAYPOINTS.slice(0, count), [count]);
  const sweepPath = useMemo(() => buildSweepPath(trail), [trail]);

  const lastPt = trail[trail.length - 1];
  const handX = lastPt.x * SCALE + OFFSET_X;
  const handY = lastPt.y * SCALE + OFFSET_Y;

  return (
    <>
      <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', width: 1920, height: 1080 }}>
        <g transform={`translate(${OFFSET_X}, ${OFFSET_Y}) scale(${SCALE})`}>
          <defs>
            <mask id="fill-mask" maskUnits="userSpaceOnUse"
              x={-100} y={-100} width={300} height={400}>
              <rect x={-100} y={-100} width={300} height={400} fill="black" />
              <path d={sweepPath} stroke="white" strokeWidth={BRUSH_RADIUS * 2 + 1}
                strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </mask>
          </defs>
          <path d={FILL_PATH} fill="#2c3e50" mask="url(#fill-mask)"
            filter="url(#handdrawn-sketch)" />
        </g>
      </svg>
      {f > 0 && f <= DURATION && <PenHand x={handX} y={handY} />}
    </>
  );
};
```

**坐标计算**：遮罩定义在 `<g>` 内部（与路径同级），继承相同的 `translate/scale` 变换，因此遮罩内的 sweep path 使用原始 SVG 坐标，无需额外转换。

**参数调优**：

| 参数 | 作用 | 建议值 |
|------|------|--------|
| `DURATION` | 揭示总帧数 | 60–120（越长越慢） |
| `BRUSH_RADIUS` | 笔触宽度（SVG 单位） | 2–6（越小线越细） |
| `NUM_PTS` | 路径采样点数 | 150–300（越多越平滑） |
| `SCALE/OFFSET_X/OFFSET_Y` | 图形在画面中的位置 | 根据路径包围盒计算 |

**计算包围盒公式**：
```tsx
const nums = pathData.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g);
let minX, maxX, minY, maxY;
for (let i = 0; i < nums.length - 1; i += 2) {
  const x = parseFloat(nums[i]), y = parseFloat(nums[i+1]);
  // 更新 min/max
}
const centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
const svgW = maxX - minX, svgH = maxY - minY;
const SCALE = Math.min((1920 * 0.76) / svgW, (1080 * 0.76) / svgH);
const OFFSET_X = 960 - centerX * SCALE;
const OFFSET_Y = 540 - centerY * SCALE;
```

**注意**：
- 遮罩的 `maskUnits="userSpaceOnUse"` 必须设置，否则默认 `objectBoundingBox` 会扭曲
- 遮罩 `rect` 的 `x/y/width/height` 需覆盖图形包围盒
- 路径采样点不能太少（< 50 会产生跳跃感）
- 配合 `handdrawn-sketch` 滤镜产生手绘质感
- 此方法不适合多路径同时揭示（需按单元素原则逐条处理）

## 时序规划

```tsx
const timeline = [
  { path: PATH_TITLE, dur: 20, sw: 3 },
  { path: PATH_BOX, dur: 30, sw: 3 },
  { text: '用户信息', dur: 18, sx: 100, sy: 200, fs: 36 },
];

interface TimelineItem {
  path?: string; text?: string; dur: number; sw?: number;
  sx?: number; sy?: number; fs?: number; startFrame: number;
}
let computedTimeline: TimelineItem[] = [];
let currentFrame = 0;
timeline.forEach(item => {
  computedTimeline.push({ ...item, startFrame: currentFrame });
  currentFrame += item.dur;
});
export const TOTAL_FRAMES = currentFrame;
```

## 绘制后动画效果

> 以下组件用于路径**绘制完成后**的持续动画。这些组件的路径必须先在主时序中使用 `SketchPath` + `SketchHand` 绘制一遍，然后在此处引用已绘制路径进行动画（旋转、飘落等），**无需重复配笔**。

### RotatingFan — 风扇旋转

```tsx
interface FanBlade { path: string; cx: number; cy: number; }

const RotatingFan: React.FC<{
  blades: FanBlade[]; startFrame: number; rpm?: number; bladeColor?: string;
}> = ({ blades, startFrame, rpm = 60, bladeColor = '#2d3436' }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const angle = ((frame - startFrame) / (60 / rpm)) * 360;
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
      {blades.map((blade, i) => (
        <g key={i} transform={`rotate(${angle}, ${blade.cx}, ${blade.cy})`}>
          <path d={blade.path} fill="none" stroke={bladeColor} strokeWidth={3}
            strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
};
```

### DriftingParticle — 飘落粒子

```tsx
const calculateDrift = (
  pos: { x: number; y: number },
  frame: number,
  params: { amplitude: number; frequency: number; speed: number }
): { x: number; y: number } => {
  const { amplitude, frequency, speed } = params;
  return {
    x: pos.x + Math.sin(frame * frequency) * amplitude,
    y: pos.y + frame * speed,
  };
};

const DriftingParticle: React.FC<{
  path: string; startFrame: number; duration: number;
  driftParams: { amplitude: number; frequency: number; speed: number };
}> = ({ path, startFrame, duration, driftParams }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const local = frame - startFrame;
  const dx = Math.sin(local * driftParams.frequency) * driftParams.amplitude;
  const dy = local * driftParams.speed;
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
      <g transform={`translate(${dx}, ${dy})`}>
        <path d={path} fill="none" stroke="#2d3436" strokeWidth={3}
          strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
};
```

### Shockwave — 冲击波

```tsx
const Shockwave: React.FC<{
  cx: number; cy: number; startFrame: number; maxRadius?: number;
}> = ({ cx, cy, startFrame, maxRadius = 300 }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const progress = Math.min(1, (frame - startFrame) / 30);
  const r = progress * maxRadius;
  const opacity = 1 - progress;
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#2d3436"
        strokeWidth={3} opacity={opacity} />
    </svg>
  );
};
```

### DustCloud — 灰尘粒子群

```tsx
const DustCloud: React.FC<{
  originX: number; originY: number; startFrame: number; count?: number;
}> = ({ originX, originY, startFrame, count = 20 }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const local = frame - startFrame;
  const particles = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const speed = 1 + pseudoRandom(i * 3) * 3;
    const dist = local * speed;
    return { x: originX + Math.cos(angle) * dist, y: originY + Math.sin(angle) * dist, size: 2 + pseudoRandom(i) * 4 };
  });
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
      {particles.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.size} fill="#2d3436" opacity={0.5} />
      ))}
    </svg>
  );
};
```

### Debris — 碎片飞散

```tsx
interface DebrisFragment { path: string; vx: number; vy: number; rotation: number; }

const Debris: React.FC<{
  fragments: DebrisFragment[]; startFrame: number;
}> = ({ fragments, startFrame }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const local = frame - startFrame;
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
      {fragments.map((f, i) => (
        <g key={i} transform={`translate(${f.vx * local}, ${f.vy * local}) rotate(${f.rotation * local})`}>
          <path d={f.path} fill="none" stroke="#2d3436" strokeWidth={2} noFilter />
        </g>
      ))}
    </svg>
  );
};
```

### FloatingBalloon — 气球上升

```tsx
const FloatingBalloon: React.FC<{
  path: string; startFrame: number; duration: number;
  riseSpeed?: number; swingAmplitude?: number;
}> = ({ path, startFrame, duration, riseSpeed = 1.5, swingAmplitude = 8 }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const local = frame - startFrame;
  const swing = Math.sin(local * 0.05) * swingAmplitude;
  const rise = -local * riseSpeed;
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
      <g transform={`translate(${swing}, ${rise})`}>
        <path d={path} fill="none" stroke="#2d3436" strokeWidth={3}
          strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
};
```

## 性能优化

### useMemo 两步缓存

```tsx
// ✅ 正确：两步分开
const props = useMemo(() => new svgPathProperties(path), [path]);
const coords = useMemo(() => {
  if (!props) return { x: 0, y: 0 };
  return props.getPointAtLength(props.getTotalLength() * progress);
}, [props, progress]);

// ❌ 错误：每帧重建
const coords = useMemo(() => {
  return new svgPathProperties(path).getPointAtLength(...);
}, [path, progress]);
```

### 细线加 noFilter

```tsx
// ❌ 细线加滤镜会消失
<SketchPath path={linePath} strokeWidth={1.5} />

// ✅ 细线不加滤镜
<SketchPath path={linePath} strokeWidth={1.5} noFilter />
```

## 已知问题

| 问题 | 原因 | 解决 |
|------|------|------|
| 笔手重影 | 多个组件同时渲染笔 | 确保只有一个 SketchHand 激活 |
| 笔不消失 | 条件只用了 `frame >= startFrame` | 改为 `frame >= startFrame && frame < startFrame + duration` |
| 时序重叠 | 手动硬编码帧号 | 用程序化时序系统自动计算 |
| 滤镜 GPU 崩溃 | `feTurbulence` seed 随帧变化 | 使用静态 seed |
| 细线消失 | 滤镜扭曲细线 | 加 `noFilter` |
| SVG 裁切 | 小 viewport 放不下路径 | 用全画幅 1920×1080 |

### 8. 全部路径逐条手绘 + 按长度分配帧数

**不要用几何长度分类 major/minor。** 每个路径都手绘。但长路径和短路径不能共享同一帧数 — 一条 50000 单位的人物轮廓要 3 帧画完和闪现没有区别。

**长度决定绘制时长（不是分类跳过）：**

| 几何长度 | 分配帧数 | 可见效果 |
|---------|---------|---------|
| < 500 | 1 (33ms) | 碎片短笔触，一闪而过 |
| 500 ~ 2000 | 2 (66ms) | 短线条，快速画过 |
| 2000 ~ 10000 | 3 (100ms) | 中等长度，可见绘制 |
| > 10000 | 15 (500ms) | 人物全身轮廓，半秒描边 |

```tsx
function getDrawDuration(plen: number): number {
  if (plen < 500) return 1;
  if (plen < 2000) return 2;
  if (plen < 10000) return 3;
  return 15;
}

let curStart = firstPathStart;
const paths = page.paths.map(p => {
  const plen = getTotalLength(p.d);
  const dur = getDrawDuration(plen);
  return { d: p.d, plen, startFrame: curStart, duration: dur };
  curStart += dur;
});
```

## 反面教材（从实际错误中总结）

以下错误均来自 `VideoScribeScene` 的真实开发过程，写入 skill 以避免重蹈覆辙。

### 1. 空间分组替代逐路径绘制 ❌

**错误**：SVG 有 255 条路径，觉得"太多"→按 Y 坐标分成 8 组，组内同时绘制，手在组中心横扫。

```tsx
// ❌ 错误示例：组内路径同时 startFrame，手不同步追踪
const gStart = pt.groupsStart + gi * (PER_GROUP_DRAW + GROUP_GAP);
group.paths.forEach(p => <SketchPath d={p.d} startFrame={gStart} />);
// 手在组中心 L→R 横扫，不跟路径
const handX = lerp(groupXStart, groupXEnd, progress);
```

**后果**：路径从透明变为可见，但不是"一笔笔画出来的"；笔尖飞过的地方路径没出，笔没到的地方路径先显形。

**根源**：用"性能优化"替代"正确语义"。SVG 路径数据是离散的，每一条是独立的一笔。**空间分组等于把 3 笔画一个字拆成 5 组同时画**，违背了"一笔笔"的直觉。

**原则**：每一条 `d` 就是一笔，必须独立 startFrame + SketchHand 逐条追踪。255 条不可怕，每条 2~3 帧就是 26 秒手绘动画，时长合理。

### 2. 手不追踪路径，反而横扫组中心 ❌

**错误**：手的位置只用组中心坐标 + progress 线性插值，与路径笔迹无关。

```tsx
// ❌ 错误：手的位置和路径无关
const handX = interpolate(progress, [0, 1], [groupXStart, groupXEnd]);
const handY = groupY; // 固定 Y
```

**后果**：路径在画的时候，手在别处。观众看到笔在扫上面，下面的路径却在出现。

**正确做法**：`svgPathProperties(path).getPointAtLength(totalLength * progress)` 获取路径端点，手的位置等于路径当前绘制点。

```tsx
// ✅ 正确：手追踪路径端点
const props = new svgPathProperties(d);
const pt = props.getPointAtLength(props.getTotalLength() * progress);
// hand.position = pt
```

### 3. 路径先渲染才更新 progress ❌

**错误**：用 `frame >= gStart` 做条件渲染，路径在 progress 为 0 时就显示了（strokeDashoffset = plen 但路径 DOM 节点先 mount）。

**后果**：路径先闪现（全透明但占据空间），然后在 1 帧内跳变为 strokeDashoffset。

**正确做法**：不要条件渲染 `<path>` — 始终渲染所有路径，用 `strokeDashoffset` 控制可见性。最早 frame 时 progress=0，strokeDashoffset=plen，路径完全不可见。

### 4. 页间交叉淡入淡出无重叠 ❌

**错误**：上页 `pageEnd` = 下页 `firstPathStart`，中间有 15 帧 fade-out 空档。

```tsx
// ❌ 错误：两页之间有 15 帧空白
pageTiming.push({
  groupsStart: acc + FADE_IN,
  pageEnd: acc + totalDraw + PAGE_HOLD + FADE_IN,
});
// 下页 start = this.pageEnd → 中间隔了 FADE_IN 帧
```

**后果**：页面 A 从 83 帧开始 fade out → 98 帧完全消失，页面 B 从 98 帧才开始 fade in。观众看到半秒空白。

**正确做法**：下页 `firstPathStart` = 上页 `fadeOutStart`（不是 `pageEnd`）。fade-out 和 fade-in 同时进行，形成交叉淡入淡出。

```tsx
// ✅ 正确：下页从上页 fadeOutStart 开始
const firstPathStart = pi === 0 ? 0 : pageTiming[pi - 1].fadeOutStart;
const fadeOutStart = firstPathStart + totalDraw + PAGE_HOLD;
const pageEnd = fadeOutStart + FADE_IN;
```

### 5. SVG path 坐标解析用错正则 ❌

**错误**：`d.match(/^M\s+(\d+)/)` 假设 "M 后面有空格"。

**后果**：Potrace 输出的 SVG path 是 `M13524 12367`（M 后无空格）→ 正则不匹配 → 0 条路径 → 空场景。

**正确做法**：`/^M(-?\d+)\s+(-?\d+)/`（不假设空格，接受负号）。

### 6. 忽略 viewBox 到 pixel 的坐标映射 ❌

**错误**：直接在 SVG path 坐标空间放置笔手，忘记 SVG 有 `scale(0.1,-0.1)` + `translate(0,1534)` + `viewBox` 三重变换。

**正确做法**：笔手在 DOM pixel 空间（1920×1080），路径在 SVG 坐标空间。必须用同一套数学从 path 坐标 → viewBox → pixel：

```tsx
const vx = pt.x * 0.1;
const vy = VB_H - pt.y * 0.1;
const hx = vx * (1920 / VB_W);
const hy = vy * (1080 / VB_H);
```

### 7. 渲染时每帧创建 svgPathProperties ❌

**错误**：每次 render 都 `new svgPathProperties(d)`，255 条路径 × 30fps = 7650 次/秒。

**后果**：卡顿，帧率下降。

**正确做法**：模块初始化时预构建缓存 `Map<string, svgPathProperties>()`，渲染时只读。

### 8. 用几何长度分类路径，跳过短路径 ❌

**错误**：设定 `SHORT_GEOM` 阈值（300 或 500），几何长度低于阈值的路径自动出现（不画手绘）。

```tsx
// ❌ 错误示例：short paths auto-appear
const SHORT_GEOM = 500;
const isMajor = getTotalLength(d) >= SHORT_GEOM;
// 96 条路径被跳过 → 人物路径未画 → 用户不满
```

**后果**：人物路径被归为 minor，闪现而非手绘（几何长度 194~500 的人体笔画）。用户三次投诉"为什么不画人物路径"。

**根源**：认为"短路径不重要"是主观臆断。人物路径由各种长度笔画构成，没有一条可以跳过。

**原则**：**零条路径可以被跳过。** 但每条路径的绘制帧数必须与其几何长度成正比。

```tsx
// ✅ 正确：全部路径都画，但时长随长度增加
function getDrawDuration(plen: number): number {
  if (plen < 500) return 1;      // 碎片，一闪而过
  if (plen < 2000) return 2;     // 短线条，快速
  if (plen < 10000) return 3;    // 中等，可见
  return 15;                      // 人物大轮廓，半秒缓画
```

### 总结：VideoScribeScene 的正确架构

```
1. 提取 SVG path d 字符串 → 扁平数组
2. 排序：上→下，左→右（阅读顺序）
3. 每路径独立 startFrame，用 getDrawDuration(plen) 动态分配帧数
4. 每路径独立 strokeDasharray + Hand 追踪路径端点（getPointAtLength）
5. 逐页渲染（4 页），页间交叉淡入淡出
6. 预缓存路径长度 + svgPathProperties 对象
```

## VideoScribeScene 实战教训（从 8 轮迭代中总结）

### 核心结论

1. **零跳过** — 任何路径都不应被自动跳过（auto-appear）。用户期望看到**每一条**路径被手绘。

2. **时长与长度成正比** — 不能用统一帧数。人物轮廓（50000+ units）和碎片（200 units）共享 3 帧 = 轮廓闪现。用 `getDrawDuration(plen)` 分级：
   - `plen < 500`：1 帧 (33ms)
   - `500 ~ 2000`：2 帧 (66ms)
   - `2000 ~ 10000`：3 帧 (100ms)
   - `> 10000`：15 帧 (500ms) — 人物慢画

3. **不要替用户判断"重要"** — `SHORT_GEOM` 分类、proximity 分组、Y 轴分组都是试图替用户决定哪些路径"不重要"。每一次都被打回。正确的做法是**全部画，但按长度分配不同帧数**。

4. **人眼的可见阈值** — < 33ms（1帧@30fps）接近闪现。66ms 勉强看到画。100ms 清楚可见。人物轮廓需要 500ms 才能感到"一笔笔在画"。

5. **路径总时长公式** — `Σ getDrawDuration(plen) × 路径数 + 页过渡开销`。255 条路径 ≈ 850 帧 / 28 秒是用户能接受的平衡点。

### 调试流程

```
用户反馈"人物没画"
  → 检查原始 SVG 路径数 vs 提取数据（确认无丢失）
  → 检查每条路径的几何长度分布（找出阈值问题）
  → 检查 duration 分配（统一帧数 = 长路径太快）
  → 检查手坐标映射（viewBox → pixel 三重变换）
  → 检查 strokeDasharray 逻辑（所有路径用同一机制）
  → 预览帧序列逐帧看（确认每路径的 startFrame 和 progress）
```

### 关键数值速查

| 路径总数 | 255（4 页：20+54+166+15） |
|---------|--------------------------|
| 几何长度分布 | min=194, median=666, max=245597 |
| 合适阈值 | 不分 major/minor，全画 |
| 合适帧数 | 1~15 帧/条（碎片快，人物慢） |
| 总时长 | ~849 帧 / 28s（含页过渡） |
| 笔偏移 | `translate(-54px, -49px) rotate(-10deg)`，固定角度不随路径旋转 |
| 页过渡 | 10 帧交叉淡入淡出，下页 firstPathStart = 上页 fadeOutStart |

### 坐标转换（SVG → pixel）

```
原始 SVG: viewBox="0 0 2732 1534"，transform="translate(0,1534) scale(0.1,-0.1)"

path 坐标 → viewBox:  vx = pt.x * 0.1,           vy = 1534 - pt.y * 0.1
viewBox → pixel:      hx = vx * (1920 / 2732),   hy = vy * (1080 / 1534)
```

## 字体资源

### 免费可商用中文字体

| 字体 | 类型 | 协议 | 本地路径 | 说明 |
|------|------|------|----------|------|
| **思源黑体** (Source Han Sans) | OTF | SIL OFL 1.1 | `public/fonts/SourceHanSansCN-Regular.otf` | Adobe 出品，7 字重，简繁日韩全覆盖 |
| **思源宋体** (Source Han Serif) | OTF | SIL OFL 1.1 | `public/fonts/SourceHanSerifCN-Regular.otf` | Adobe 出品，7 字重 |
| **梦源字体** (Dream Han Sans) | TTF | SIL OFL 1.1 | `public/fonts/DreamHanSansCN-Regular.ttf` | 思源实例化，27 字重，行高已修复 |
| **霞鹜文楷** (LXGW WenKai) | TTF | SIL OFL 1.1 | `public/fonts/LXGWWenKai-Regular.ttf` | 基于 Klee One 的手写风格字体 |
| **文源黑体/宋体/圆体** | TTF | SIL OFL 1.1 | —（需从 [GitHub](https://github.com/takushun-wu/WenYuanFonts/releases) 下载） | 思源二次开发，简中优化 |
| **文津宋体** (WenJin Mincho) | TTF | SIL OFL 1.1 | `public/fonts/WenJinMincho-TTF.7z`（需解压至 `public/fonts/`） | 大字符集宋体，中国大陆字形 |
| **香萃刻宋** (Xiangcui Kesong) | TTF | SIL OFL 1.1 | `public/fonts/XiangcuiKesong-Regular.ttf` | 仿雕刻宋体，古风 |

### SVG 路径数据（逐笔画路径，适合手绘动画）

本项目已预下载两套完整笔画数据集到 `public/`：

| 数据集 | 文件 | 大小 | 覆盖 | 坐标系统 | 协议 |
|-------|------|------|------|---------|------|
| **Make Me a Hanzi** | `chinese-strokes.json` | 29 MB | 9574 简繁汉字 | y 翻转（需 `scale(1,-1) translate(0,-900)`） | ⚠️ Arphic 字体（免费商用） |
| **animCJK** | `animcjk-strokes.json` | 21 MB | 8014 简体汉字 | 标准 SVG（y 向下，无需翻转） | **MIT** |

两套数据互为补充——如果一个字的笔画在 Make Me a Hanzi 中缺失，会自动 fallback 到 animCJK。

### 使用方式

**方案 A：从 JSON 路径数据逐笔画绘制（推荐）**

在组件中异步加载：

```tsx
import { delayRender, continueRender } from 'remotion';
import { getStrokes, getMedians, preloadAll, preloadStrokeData, preloadAnimCJK } from './src/handdrawn/data/stroke-data';

// 推荐：preloadAll() 同时加载 Make Me a Hanzi + animCJK
const handle = delayRender();
preloadAll().then(() => continueRender(handle));

// 或按需加载：
// preloadStrokeData()          — Make Me a Hanzi 仅（9574 字）
// preloadAnimCJK()             — animCJK 仅（8014 字）
// Promise.all([preloadStrokeData(), preloadAnimCJK()])  — 同时（同 preloadAll）
```

加载后同步读取（自动 fallback：先查 Make Me a Hanzi，查不到则查 animCJK）：

```tsx
const strokes = getStrokes('猫'); // 来自 Make Me a Hanzi 或 animCJK
const medians = getMedians('猫');
```

逐笔画呈现：

```tsx
const strokes = getStrokes('猫');
strokes.map((path, i) => (
  <SketchPath key={i} path={path} startFrame={...} duration={8} strokeWidth={3} />
))
```

坐标说明：
- **Make Me a Hanzi**：1024×1024，y 翻转，需 `transform="scale(1, -1) translate(0, -900)"`
- **animCJK**：标准 SVG 坐标（y 向下），原点在左上角

**方案 B：从本地 SVG 文件加载笔画（7 字缓存）**

项目路径：`src/handdrawn/data/font-strokes/`

7 个单字 SVG 文件（小/猫/的/喝/水/日/常），每个文件包含该字的所有笔画路径，可直接在浏览器双击打开预览。

```tsx
import { CHAR_DATA, CHAR_TEXT } from './src/handdrawn/data/char-strokes';
// CHAR_DATA 是 { char, strokes[] } 数组（静态，7 字）
// CHAR_TEXT 是 "小猫的喝水日常"
```

> 如需更多汉字，使用方案 A 的 JSON 数据（9574 + 8014 字全覆盖），无需手动下载或提取。
> 如需自行构建数据：Make Me a Hanzi 访问 https://github.com/skishore/makemeahanzi 下载 `graphics.txt`；animCJK 访问 https://github.com/parsimonhi/animCJK 下载 `graphicsZhHans.txt`。

**方案 C：使用 TTF/OTF 字体文件**

本项目已预下载以下字体到 `public/fonts/`（直接在 Remotion 中用 `staticFile` 加载）：

| 文件名 | font-family 名称 | 风格 |
|--------|-----------------|------|
| `SourceHanSansCN-Regular.otf` | `'Source Han Sans CN'` | 黑体（无衬线） |
| `SourceHanSerifCN-Regular.otf` | `'Source Han Serif CN'` | 宋体（衬线） |
| `DreamHanSansCN-Regular.ttf` | `'Dream Han Sans CN'` | 黑体，27 字重 |
| `LXGWWenKai-Regular.ttf` | `'LXGW WenKai'` | 手写风格（霞鹜文楷） |
| `XiangcuiKesong-Regular.ttf` | `'Xiangcui Kesong'` | 仿雕刻宋体（香萃刻宋） |

在组件中加载字体：

```tsx
import { continueRender, delayRender, staticFile } from 'remotion';

// 在组件挂载时加载霞鹜文楷
const fontLoaded = delayRender();
new FontFace('LXGW WenKai', `url(${staticFile('fonts/LXGWWenKai-Regular.ttf')})`)
  .load().then(() => continueRender(fontLoaded));

// 使用
<div style={{ fontFamily: '"LXGW WenKai", serif', fontSize: 48 }}>
  小猫的喝水日常
</div>
```

如需加载思源黑体：

```tsx
const fontLoaded = delayRender();
Promise.all([
  new FontFace('Source Han Sans CN', `url(${staticFile('fonts/SourceHanSansCN-Regular.otf')})`).load(),
  new FontFace('Source Han Serif CN', `url(${staticFile('fonts/SourceHanSerifCN-Regular.otf')})`).load(),
]).then(() => continueRender(fontLoaded));
```

> 注意：Remotion 中不建议使用 `@remotion/google-fonts`（CDN 可能导致 `ERR_INSUFFICIENT_RESOURCES`）。优先使用 `public/` 本地字体文件或系统字体。

## 依赖与资源

| 依赖 | 用途 |
|------|------|
| `remotion` | 视频渲染框架 |
| `svg-path-properties` | 获取路径长度和坐标（⚠️ 部分格式解析失败时返回 0，推荐 DOM `getTotalLength()` 替代） |

| 资源文件 | 用途 |
|----------|------|
| `public/pen-transparent.png` | 笔手图片（625×500，笔尖在 186,169） |
| `public/chinese-strokes.json` | Make Me a Hanzi 完整笔画数据（9574 字，29 MB） |
| `public/animcjk-strokes.json` | animCJK 笔画数据（8014 字，21 MB，MIT 协议，标准 SVG 坐标） |
| `public/fonts/` | 免费商用中文字体（思源黑/宋、梦源、霞鹜文楷、香萃刻宋等） |
| `public/fonts/SourceHanSansCN-Regular.otf` | 思源黑体 Regular（简体中文子集） |
| `public/fonts/SourceHanSerifCN-Regular.otf` | 思源宋体 Regular（简体中文子集） |
| `public/fonts/DreamHanSansCN-Regular.ttf` | 梦源黑体 Regular（W7，简体中文子集） |
| `public/fonts/LXGWWenKai-Regular.ttf` | 霞鹜文楷 Regular |
| `public/fonts/XiangcuiKesong-Regular.ttf` | 香萃刻宋 Regular |
| `src/handdrawn/data/font-strokes/` | 7 个单字 SVG 文件（逐笔画路径数据） |
| `src/handdrawn/data/char-strokes.ts` | 笔画路径 TypeScript 数据（静态 7 字，`CHAR_DATA` + `CHAR_TEXT`） |
| `src/handdrawn/data/stroke-data.ts` | 笔画数据加载器（异步加载 `chinese-strokes.json` + `animcjk-strokes.json`，支持 9574 + 8014 字） |
| `src/handdrawn/data/graphics.txt` | Make Me a Hanzi 原始数据（每个 JSON 一行，30 MB，可删） |

### 推荐的工作流程

```
SupplyChainDemo（7 行文字）
├── 行 1-7: MedianMaskReveal（中线遮罩揭示，串行）
│   ├── 每行 framesPerChar = 6
│   ├── 行间缓冲 10 帧
│   └── 首行 startFrame = 30
├── 行 8-9: TextStrokeLine（逐笔画绘制，串行，等 mask 结束才启动）
│   ├── STROKE_DURATION = 2
│   └── charStep = fontSize + CHAR_GAP
└── TOTAL_FRAMES = 所有行帧数 + 首尾缓冲 30
```

这给出了一个可复用的模式：**先用 MedianMaskReveal 快速揭示长文本，再切到 TextStrokeLine 对特定行精细手写**。

### 相关文件

| 文件 | 用途 |
|------|------|
| `src/handdrawn/scenes/SupplyChainDemo.tsx` | 完整实现：全文字手绘动画（MedianMaskReveal + TextStrokeLine） |
| `src/Root.tsx` | 注册 SupplyChainDemo 到 "手绘风" Folder |
| `src/handdrawn/data/stroke-data.ts` | 笔画数据加载器（`getMedians`, `getStrokes`, `preloadAll`） |
| `src/handdrawn/data/char-strokes.ts` | 静态 7 字数据（仅供方案 B 参考） |

## 渲染命令

```bash
npx remotion render MyScene out/my-scene.mp4 --scale=1 --concurrency=1 --timeout=120000 --crf=12
```


---

## 来源：skills/animation/whiteboard-sketch.md（18.4KB 完整）

# 手绘白板动画（Whiteboard Sketch）

精细钢笔手绘风格的白板动画，带纸张背景、笔迹跟随、逐字抖动文字。适用于脑暴、思维导图、产品大纲等场景。支持多页滚动、照片排线涂色显现、知识树、流程图、地图填充。

## 核心设计原则

1. **严格顺序**：每个时刻只出现一个元素，不能同时有两个笔在动
2. **笔跟随文字**：`SketchTextWithHand` 自含底划线 + 笔，无需额外加 `<SketchHand>`
3. **先内容后装饰**：如圈重点，必须先出现文字，再画圈圈住它
4. **预计算帧号**：每个元素的 `startFrame` = 上一个元素的 `startFrame + duration`
5. **笔消失时机**：`frame >= startFrame && frame < startFrame + duration`（不是 `>= startFrame`）
6. **边框不抖动**：形状路径加 `noFilter`，只有文字加 `handdrawn-sketch` 滤镜
7. **笔固定朝向左下**：`translate(-54px, -49px) rotate(-10deg)`，不跟随路径切线
8. **静态滤镜 seed**：`feTurbulence` seed 必须静态（不随帧变化），否则 GPU 崩溃
9. **图片用排线涂色揭开**：预生成水平排线 + `clip-path: inset()` 从上往下揭示

## 架构模式

### 滚动式多页布局

```
SVG 画布 1920 × 6000px（6 页 × 1000px/页）
通过 transform: translateY(-scrollY) 滚动视口
纸张纹理背景固定不动
```

```tsx
const PAGE2_OFFSET = 1000;
const PAGE3_OFFSET = 2000;
const PAGE4_OFFSET = 3000;
const PAGE5_OFFSET = 4000;
const PAGE6_OFFSET = 5000;

const scrollY = interpolate(frame,
  [228, 260, 585, 615, 860, 890, 1090, 1120, 1510, 1540],
  [0, PAGE2_OFFSET, PAGE2_OFFSET, PAGE3_OFFSET, PAGE3_OFFSET,
   PAGE4_OFFSET, PAGE4_OFFSET, PAGE5_OFFSET, PAGE5_OFFSET, PAGE6_OFFSET],
  { extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.35, 0, 0.2, 1) },
);
```

### 页面结构

SVG 层画路径（SketchPath），HTML 层画文字 + 笔（SketchTextWithHand + SketchHand）：

```tsx
<svg width={1920} height={6000}>
  {/* Page 1 路径 */}
  <g transform="translate(0, 0)">
    <SketchPath ... />
  </g>
  <g transform={`translate(0, ${PAGE2_OFFSET})`}>
    <SketchPath ... />
  </g>
  {/* ... */}
</svg>

<div style={{ position: 'absolute', top: 0, left: 0 }}>
  {/* Page 1 文字 + 笔 */}
</div>
<div style={{ position: 'absolute', top: PAGE2_OFFSET, left: 0 }}>
  {/* Page 2 文字 + 笔 */}
</div>
```

---

## 完整辅助组件

### SketchFilter — 手绘 SVG 滤镜

```tsx
const SketchFilter: React.FC = () => (
  <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
      <filter id="handdrawn-sketch">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);
```

> **必须静态 seed** — 不能加 `seed={Math.floor(frame / 3)}`，否则 GPU 每帧重建滤镜导致崩溃

### SketchPath — 路径生长动画

```tsx
const SketchPath: React.FC<{
  path: string; startFrame: number; duration: number;
  stroke?: string; strokeWidth?: number; fill?: string; noFilter?: boolean;
}> = ({ path, startFrame, duration, stroke = '#2d3436', strokeWidth = 4, fill = 'none', noFilter = false }) => {
  const frame = useCurrentFrame();
  const pathLength = useMemo(() => {
    try { return new svgPathProperties(path).getTotalLength(); }
    catch { return 1000; }
  }, [path]);
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  if (frame < startFrame) return null;
  return (
    <path d={path} fill={fill} stroke={stroke} strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round"
      filter={noFilter ? undefined : 'url(#handdrawn-sketch)'}
      strokeDasharray={pathLength} strokeDashoffset={pathLength * (1 - progress)} />
  );
};
```

- 使用 `svgPathProperties` 获取路径长度
- `strokeDashoffset` 从 `pathLength` 降到 `0` 实现生长
- 形状路径加 `noFilter`（如流程图方框、树节点），文字路径加滤镜
- `useMemo` 缓存 `pathLength`，依赖只有 `[path]`

### SketchHand — 笔手势跟随路径

```tsx
const SketchHand: React.FC<{ path: string; startFrame: number; duration: number }> = ({ path, startFrame, duration }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const props = useMemo(() => new svgPathProperties(path), [path]);
  const coords = useMemo(() => {
    try { return props.getPointAtLength(props.getTotalLength() * progress); }
    catch { return { x: 0, y: 0 }; }
  }, [props, progress]);
  if (frame < startFrame || frame > startFrame + duration) return null;
  return (
    <div style={{ position: 'absolute', left: coords.x, top: coords.y, zIndex: 999, pointerEvents: 'none' }}>
      <img src={staticFile('pen-transparent.png')} alt="hand"
        style={{ width: 150, height: 120, transformOrigin: '54px 49px',
          transform: 'translate(-54px, -49px) rotate(-10deg)',
          filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.15))' }} />
    </div>
  );
};
```

> **性能关键**：`useMemo` 分两步 — 先缓存 `svgPathProperties` 实例（`[path]`），再取坐标（`[props, progress]`）。**不能**写 `new svgPathProperties(path)` 在 `useMemo` 里依赖 `[path, progress]` — progress 每帧变，导致每帧重建。

### SketchTextWithHand — 文字逐字 + 底划线 + 笔

```tsx
const textUnderline = (x: number, y: number, text: string, fontSize: number, isEnglish?: boolean): string => {
  const w = text.length * (isEnglish ? fontSize * 0.6 : fontSize * 0.9);
  return `M ${x},${y + fontSize + 6} L ${x + w},${y + fontSize + 6}`;
};

const SketchTextWithHand: React.FC<{
  text: string; x: number; y: number; fontSize?: number; color?: string;
  startFrame: number; duration?: number; isEnglish?: boolean;
}> = ({ text, x, y, fontSize = 28, color = '#2c3e50', startFrame, duration = 1, isEnglish = false }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const chars = text.split('');
  const charsToShow = duration <= 1 ? chars.length
    : Math.min(chars.length, Math.ceil(((frame - startFrame) / duration) * chars.length));
  const ulPath = textUnderline(x, y, text, fontSize, isEnglish);
  return (
    <>
      {frame < startFrame + duration && (
        <SketchHand path={ulPath} startFrame={startFrame} duration={duration} />
      )}
      <div style={{ position: 'absolute', left: x, top: y,
        fontFamily: isEnglish ? '"Segoe Print", "Comic Sans MS", cursive'
          : '"Microsoft YaHei", "PingFang SC", "SimHei", sans-serif',
        fontSize: `${fontSize}px`, color, letterSpacing: '0.05em',
        filter: 'url(#handdrawn-sketch)' }}>
        {chars.slice(0, charsToShow).map((char, i) => (
          <span key={i} style={{ display: 'inline-block',
            transform: `translate(${Math.round(pseudoRandom(startFrame + i * 7) * 1.5)}px, ${Math.round(pseudoRandom(startFrame + i * 13) * 1.5)}px) rotate(${Math.round(pseudoRandom(startFrame + i * 19) * 2) - 1}deg)` }}>
            {char}
          </span>
        ))}
      </div>
    </>
  );
};
```

> **重要 — 避免重影**：此组件**已内部渲染底划线 + 笔手**，使用时不需再额外加 `<SketchHand path="M x,y L x2,y2">`。否则会出现两支笔同时在画的效果。

### ImageShadeReveal — 图片排线涂色揭示

```tsx
const IMG_X = 1250, IMG_Y = 470, IMG_W = 260, IMG_H = 330;
const SHADE_LINES = buildLines(IMG_X - 5, IMG_Y - 5, IMG_W + 10, IMG_H + 10, 11);

const ImageShadeReveal: React.FC<{
  src: string; startFrame: number; duration: number;
}> = ({ src, startFrame, duration }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const revealPct = progress * 100;
  const clipInset = `inset(0 0 ${100 - revealPct}% 0)`;
  const penX = IMG_X + IMG_W / 2;
  const penY = IMG_Y + (progress * IMG_H);
  return (
    <>
      <div style={{ position: 'absolute', left: IMG_X, top: IMG_Y, width: IMG_W, height: IMG_H, clipPath: clipInset }}>
        <svg width={IMG_W + 10} height={IMG_H + 10} style={{ position: 'absolute', left: -5, top: -5, overflow: 'visible' }}>
          <path d={SHADE_LINES} fill="none" stroke="#8b7355" strokeWidth={1.5} strokeLinecap="round" />
        </svg>
        <img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0 }} />
      </div>
      {frame >= startFrame && frame < startFrame + duration && (
        <div style={{ position: 'absolute', left: penX, top: penY, zIndex: 999, pointerEvents: 'none' }}>
          <img src={staticFile('pen-transparent.png')} alt="hand"
            style={{ width: 150, height: 120, transformOrigin: '54px 49px',
              transform: 'translate(-54px, -49px) rotate(-10deg)',
              filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.15))' }} />
        </div>
      )}
    </>
  );
};
```

> **笔消失时机**：条件必须是 `frame >= startFrame && frame < startFrame + duration`。只用 `frame >= startFrame` 会导致笔永远不消失。

### CityDot / JiangsuBrushFill — 地图标注 & 填充

```tsx
const JiangsuBrushFill: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [start, start + 35], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  return (
    <g>
      <clipPath id="jiangsu-map-clip">
        <path d={JIANGSU_PATH} />
      </clipPath>
      <g clipPath="url(#jiangsu-map-clip)">
        <rect x="650" y="230" width="30" height={progress * 30} fill="#e74c3c" fillOpacity={0.55} />
      </g>
    </g>
  );
};
```

### TreeNodeCircle — 树节点缩放

```tsx
const TreeNodeCircle: React.FC<{ cx: number; cy: number; start: number; color: string }> = ({ cx, cy, start, color }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [start, start + 8], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  if (frame < start) return null;
  return <circle cx={cx} cy={cy} r={8} fill={color}
    transform={`scale(${s})`}
    style={{ transformOrigin: `${cx}px ${cy}px` }} />;
};
```

### LiveCounter — 动态数字标签

```tsx
const LiveCounter: React.FC<{ start: number; duration: number }> = ({ start, duration }) => {
  const frame = useCurrentFrame();
  const total = interpolate(frame, [start, start + duration], [120, 380], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  // 带气泡背景标签
  return (
    <div style={{ position: 'absolute', left: px, top: py, filter: 'url(#handdrawn-sketch)' }}>
      <svg width="100" height="40">
        <path d="M 0,25 C 10,5 60,0 80,10 C 90,20 70,35 40,35 C 10,35 2,28 0,25 Z" fill="#ffeaa7" stroke="#fdcb6e" strokeWidth={2} />
      </svg>
      <span style={{ fontFamily: '"Segoe Print", cursive', fontSize: 24, color: '#d63031' }}>
        ${Math.round(total)}k
      </span>
    </div>
  );
};
```

---

## 完整 6 页时序规划（1800 帧，30fps）

### 计算公式

**严格顺序，无间隙，无重叠**：
```
每个元素的 startFrame = 前一个元素的 startFrame + 前一个元素的 duration
```

**滚动区间**：
```
滚动帧数 ≈ 32 帧（约 1 秒）
```

### 全局时间线

```
Frame   0–228:   Page 1 — 脑暴画布
Frame 228–260:   滚动 → Page 2
Frame 260–585:   Page 2 — 增长趋势 + 技术演进
Frame 585–615:   滚动 → Page 3
Frame 615–860:   Page 3 — 雷军照片 + 齿轮 + 云朵 + 气球 + 放飞
Frame 860–890:   滚动 → Page 4
Frame 890–1090:  Page 4 — 生成式 AI 流程图
Frame 1090–1120: 滚动 → Page 5
Frame 1120–1510: Page 5 — 知识树 + 江苏地图
Frame 1510–1540: 滚动 → Page 6
Frame 1540–1800: Page 6 — 深度思考工具箱
```

**Scroll keyframes**：
```tsx
[228, 260, 585, 615, 860, 890, 1090, 1120, 1510, 1540]
```

### Page 1 — 独立开发者脑暴画布（帧 0–228）

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "独立开发者脑暴画布" | 0–10 | 标题文字 + 底划线笔 |
| 核心框 PATH_CORE_BOX | 10–25 | 圆角大框 + 笔 |
| "1. 核心定位: 移动端轻量级 IDE" | 25–38 | + 底划线笔 |
| "2. 目标平台: Android & iOS" | 38–51 | + 底划线笔 |
| "3. 核心卖点: 100% 离线编译运行" | 51–64 | + 底划线笔 |
| 箭头 PATH_ARROW | 64–80 | 指向右侧 + 笔 |
| "杀手级功能" | 80–93 | + 底划线笔 |
| 重点圈 PATH_CIRCLE | 93–118 | 绕圈标记 + 笔 |
| 波浪下划线 PATH_UNDERLINE | 118–133 | 装饰波浪 + 笔 |
| 气泡框 PATH_BUBBLE | 133–158 | 批注框 + 笔 |
| "* 优先跑通 C 语言与 Python" | 158–171 | + 底划线笔 |
| "不要一上来就搞复杂多语言架构！" | 171–184 | + 底划线笔 |
| 勾选框 PATH_CHECKBOX | 184–200 | + 笔 |
| "UI 框架原型设计 (Stitch 导出)" | 200–213 | + 底划线笔 |
| 打勾 PATH_CHECK | 213–228 | + 笔 |

### Page 2 — 营收趋势 + 技术演进（帧 260–585）

**左侧图表**：

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "上半年营收增长趋势" | 260–275 | 标题 |
| 坐标轴 | 275–295 | L 型轴线 + 笔 |
| 柱 1–6 | 295–385 | 每根 15 帧，间隔 5，共 90 帧 |
| X 轴标签 1–6 | 295–385 | 与柱同步 |
| 折线 | 385–445 | 贝塞尔平滑 + 笔 |
| LiveCounter | 385–445 | 数字 120→380 |

**右侧技术演进**：

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "核心技术演进路径" | 445–460 | 标题 |
| 火柴人 PATH_USER_A | 460–490 | 用户图标 + 笔 |
| "开发者需求" | 490 | 文字 |
| 电脑 PATH_COMP_B | 491–526 | 云电脑 + 笔 |
| "云端生产力" | 526 | 文字 |
| 连接箭头 PATH_CONNECT | 527–552 | + 笔 |
| 灵感气泡 PATH_THINK | 552–577 | + 笔 |
| "灵感碰撞" | 577–585 | 文字 |

### Page 3 — 雷军照片 + 齿轮 + 气球（帧 615–860）

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| 照片排线 ImageShadeReveal | 615–667 | clip-path 揭示 |
| 齿轮外圈 GEAR_OUTER | 667–697 | + 笔 |
| 齿轮内圈 GEAR_INNER | 697–712 | + 笔 |
| 云朵 CLOUD_PATH | 712–732 | + 笔 |
| 气球 BALLOON_OUTLINE | 740–762 | + 笔 |
| 气球绳 BALLOON_STRING | 762–770 | + 笔 |
| 气球篮 BALLOON_BASKET | 770–780 | + 笔 |
| "灵感放飞" | 780–792 | 文字 |

**气球飞行**（帧 780–860）：
```
balloonX = 960（固定，不水平漂移）
balloonY = 250 → -350（上升 600px）
swing = Math.sin(frame * 0.15) * 15（左右摇摆）
```

> 气球的初始绘制 y=250，飞行起点 y=250，**保持连续无跳跃**

### Page 4 — 生成式 AI 技术落地路径（帧 890–1090）

严格顺序，14 个元素依次出现：

| 元素 | 帧区间 |
|------|--------|
| "生成式 AI 技术落地路径" | 890–905 |
| 算力节点 FLOW_NODE_1 | 905–915 |
| "算力基础设施" | 915–921 |
| 桥接线 FLOW_BRIDGE | 921–929 |
| 右节点 FLOW_RNODE_1 | 929–937 |
| "GPU 集群 → 混合精度训练" | 937–943 |
| 箭头 FLOW_ARROW_1 | 943–953 |
| 节点 FLOW_NODE_2 | 953–963 |
| "基础大模型" | 963–969 |
| 右箭头 FLOW_RARROW_1 | 969–979 |
| 右节点 FLOW_RNODE_2 | 979–987 |
| "多模态理解 → 代码生成" | 987–993 |
| 箭头 FLOW_ARROW_2 | 993–1003 |
| 节点 FLOW_NODE_3 | 1003–1013 |
| "垂直行业应用" | 1013–1019 |
| 右箭头 FLOW_RARROW_2 | 1019–1029 |
| 右节点 FLOW_RNODE_3 | 1029–1037 |
| "智能客服 → 文档分析" | 1037–1043 |
| 箭头 FLOW_ARROW_3 | 1043–1053 |
| 节点 FLOW_NODE_4 | 1053–1063 |
| "用户体验重构" | 1063–1069 |

### Page 5 — 数字经济知识树 + 江苏地图（帧 1120–1510）

**知识树**（严格顺序）：

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "数字经济知识体系" | 1120–1130 | 标题 |
| "数字经济" | 1130–1137 | 根标签 |
| 树根 TREE_ROOT | 1137–1147 | + 笔 |
| 根节点 | 1147–1155 | 圆缩放 |
| 一级枝 TREE_L1 | 1155–1175 | + 笔 |
| 节点 1–3（260 层） | 1176–1200 | 间隔 8 帧 |
| "数字产业化" / "产业数字化" / "数字化治理" | 1192–1207 | 各 5 帧 |
| 二级枝 L2A TREE_L2A | 1207–1222 | + 笔 |
| 节点（370 层左） | 1223–1239 | 间隔 8 帧 |
| "芯片" / "通信" | 1240–1250 | 各 5 帧 |
| 二级枝 L2B TREE_L2B | 1250–1265 | + 笔 |
| 节点（370 层中） | 1266–1282 | 间隔 8 帧 |
| "金融" / "制造" | 1283–1293 | 各 5 帧 |
| 二级枝 L2C TREE_L2C | 1293–1308 | + 笔 |
| 节点（370 层右） | 1309–1325 | 间隔 8 帧 |
| "政务" / "安全" | 1326–1336 | 各 5 帧 |

**江苏省地图**：

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "江苏省数字经济版图" | 1338–1348 | 标题 |
| 江苏地图轮廓 JIANGSU_PATH | 1348–1388 | + 笔 |
| 填充 JiangsuBrushFill | 1388–1423 | clip-path 填充 |
| 城市点 1–6 | 1423–1453 | 间隔 5 帧 |
| "GDP 12.8万亿" | 1453–1458 | 数据 |
| "数字经济占比 >50%" | 1460–1465 | 数据 |
| "集成电路产量全国第一" | 1467–1472 | 数据 |
| "苏州: 电子信息产业基地" | 1475–1480 | 城市详情 |
| "南京: 软件信息服务业中心" | 1482–1487 | 城市详情 |
| "无锡: 物联网产业高地" | 1489–1494 | 城市详情 |
| "常州: 新能源产业新城" | 1496–1501 | 城市详情 |

### Page 6 — 深度思考工具箱（帧 1540–1800）

三个 lucide-react 图标卡片：

| 元素 | 帧区间 | 卡片 |
|------|--------|------|
| "深度思考工具箱" | 1545–1557 | 标题 |
| Card 1 边框 | 1560–1580 | 创新洞察（Lightbulb） |
| "创新洞察" | 1580–1588 | |
| "发现未被满足的需求" | 1592–1602 | |
| "从用户痛点出发，挖掘深层需求" | 1602–1612 | |
| Card 2 边框 | 1615–1635 | 深度调研（Search） |
| "深度调研" | 1635–1643 | |
| "从数据中挖掘真相" | 1647–1657 | |
| "定量分析 + 定性洞察，交叉验证" | 1657–1667 | |
| Card 3 边框 | 1670–1690 | 数据趋势（BarChart3） |
| "数据趋势" | 1690–1698 | |
| "用数据驱动决策" | 1702–1712 | |
| 数据行 1–4 | 1715–1753 | 单列 y=340/370/400/430 |

---

## 已知问题 & 解决记录

### 问题 1：笔手重影（两支笔同时画）

**症状**：Page 1 每段文字都有两支笔在画底划线。

**根因**：`SketchTextWithHand` 内部已经渲染底划线 + 笔手，但使用处又手动加了一个 `<SketchHand>` 画同一根线。

**修复**：删除所有多余的 `<SketchHand path="M x,y L x2,y2">`，形状路径（如 `PATH_CORE_BOX`、`PATH_ARROW` 等）的 `SketchHand` 保留。

**如何避免未来出现**：
- 文字用 `SketchTextWithHand`，**不再**跟 `<SketchHand>` 底划线
- 形状用 `SketchPath` + 单独的 `<SketchHand>`

### 问题 2：ImageShadeReveal 笔不消失

**症状**：雷军照片画完后，笔一直停在右下角。

**根因**：笔的显示条件为 `frame >= startFrame`，没有结束限制。

**修复**：改为 `frame >= startFrame && frame < startFrame + duration`。

**如何避免**：所有"仅在动画期间显示笔"的逻辑，必须同时检查上限。

### 问题 3：时序重叠（反复出现最难解决）

**症状**：多个元素同时画、文字和路径同时出现、后续内容因前序帧号改后未级联更新而错位。

**根因**：手动硬编码帧号，改一个不级联后续。

**频次**：Page 2（3 处）、Page 3（1 处）、Page 4（全部轮次重算）、Page 5（2 轮级联）。

**修复原则**：
```
每个元素的 startFrame = 前一个元素的 startFrame + 前一个元素的 duration
```
没有任何特殊例外（没有"这个延迟一点"、"那个提前一点"）。

**如何从根本上避免**：使用程序化时序系统：
```tsx
// 理想方案：对象数组 + 自动计算
const timeline = [
  { el: <Title />, dur: 10 },
  { el: <Path path={BOX} />, dur: 15 },
  { el: <Text text="..." />, dur: 13 },
];
let current = 0;
timeline.forEach(item => {
  item.startFrame = current;
  current += item.dur;
});
```

### 问题 4：气球飞行位置跳跃

**症状**：气球飞走瞬间从某个 y 跳到了画面中间。

**根因**：Page 3 绘制气球时 y=250，但飞行组件中记的起点 y=410。

**修复**：统一气球起点 y=250。

### 问题 5：SVG viewport 太小导致元素被裁

**症状**：画笔画出了路径，但路径不可见（只能看到笔在动）。

**根因**：把路径（如气球 `M 1450,300 ...`）放到一个很小的 SVG 里（如 `width=400 height=600`），路径坐标远远超出 viewport 范围被裁切。同时 `feDisplacementMap` 滤镜会让细线（strokeWidth ≤ 3）扭曲到几乎消失。

**修复**：始终使用全画幅 SVG（`width=1920 height=1080`）加负偏移（`left: -anchorX; top: -anchorY`）来容纳绝对坐标路径。细线加 `noFilter`。

```tsx
// ✅ 正确：全画幅 SVG + 偏移
<div style={{ position: 'absolute', left: 1450, top: 520 }}>
  <svg width={1920} height={1080}
    style={{ position: 'absolute', left: -1450, top: -520, overflow: 'visible' }}>
    <SketchPath path={BALLOON_OUTLINE} ... noFilter />
  </svg>
</div>

// ❌ 错误：小 SVG 裁掉路径
<div style={{ position: 'absolute', left: 1250, top: 220 }}>
  <svg width={400} height={600}>
    {/* 路径坐标 1450,300 超出 400×600 范围 */}
  </svg>
</div>
```

**如何避免**：
- 所有路径坐标基于 1920×1080 屏幕坐标系写绝对值
- 外层容器用 `position: absolute` + `left/top` 定位锚点
- SVG 用 `width=1920 height=1080` + `left: -anchorX; top: -anchorY` 偏移
- 细线（≤3px）加 `noFilter`，滤镜只会保留给粗线条或文字

### 问题 6：滚动区间与内容结束帧冲突

**症状**：Page 5 最后一条统计画到一半时页面开始滚走。

**根因**：滚动起始帧（1480）早于最后内容结束帧（1501）。

**修复**：滚动推迟到 [1510, 1540]，后续页面全部 +30 帧。

**如何避免**：先算完所有元素的总帧消耗，再定滚动区间。

### 问题 7：单文件 vs 多文件

**问题**：660 行单文件，所有组件和路径挤在一起。

**结论**：拆文件提升可读性，但解决不了"手动硬编码帧号"这个根因。**程序化时序比拆文件更重要**。

### 问题 8：字体选择

- **不要**用 `@remotion/google-fonts`（CDN 导致 `ERR_INSUFFICIENT_RESOURCES`）
- 用系统字体：中文 `"Microsoft YaHei","PingFang SC"`，英文 `"Segoe Print","Comic Sans MS"`
- 如需手写字体风格，下载 `.ttf` 文件放 `public/` 后用 `@font-face`

### 问题 8：x264 渲染崩溃

- 此机器 `malloc` 失败 → 使用 ProRes 4444 渲染
- 渲染命令：`npx remotion render WhiteboardV4 out/v4.mov --concurrency=2`
- Chromium 内存不足：用 `--concurrency=2` 防止多进程竞争

---

## 依赖

| 包 | 用途 |
|---|------|
| `remotion` | 视频渲染框架 |
| `svg-path-properties` | 获取 SVG 路径长度和点坐标 |
| `lucide-react` | Page 6 图标（Lightbulb, Search, BarChart3） |

## 资源文件

| 文件 | 用途 |
|------|------|
| `public/pen-transparent.png` | 笔手图片（625×500，笔尖 54,49） |
| `public/leijun-rmbg.png` | 雷军抠图照片 |

---

## 快速开始

```bash
# 1. 安装依赖
npm install remotion svg-path-properties lucide-react

# 2. 把 pen-transparent.png 放入 public/
# 3. 把 leijun-rmbg.png 放入 public/

# 4. 在 src/Root.tsx 中注册 WhiteboardV4：
<Composition
  id="WhiteboardV4"
  component={WhiteboardV4}
  durationInFrames={1800}
  fps={30}
  width={1920}
  height={1080}
/>

# 5. 预览
npm run dev

# 6. 渲染
npx remotion render WhiteboardV4 out/v4.mov --concurrency=2
```


---

## 来源：skills/workflow/whiteboard-pipeline.md（6.1KB 完整）

# 白板手绘动画全流程管线（Whiteboard Animation Pipeline）

三模块工作流：**分镜 → 生图 → 绘制与视频制作**

---

## 模块 1：分镜脚本

你是一个白板手绘动画的分镜脚本策划师，白板动画为单纯的黑白线稿。接收一段旁白文案后，需将其拆分为多个分镜，并为每个分镜写出详细的制作脚本。

### 全局统一规则

#### 要求
- 根据文案的语义自然断句、拆分镜号
- 分镜脚本要有画面感和节奏感
- 不需要每镜都采取这些效果，大概 3-5 个镜头采取一个效果即可

#### 一、基础规则
- **基础设定**：纯白白板背景，黑色马克笔手绘风格，绘制的边缘线条等要尽可能地少
- **分镜拆分**：按语义和核心信息点拆分，1 个分镜对应三句话以内，单镜时长控制在 5-15 秒
- **转场**：不需要任何转场
- **SVG 效果**：可选择 SVG 图像用手绘笔绘制出来的动画效果、各条散乱路径汇聚后拼接成完整图像效果、直接展示 SVG 的效果（类似直接显示图片）
- **人物形象**：已有专属的简笔画人物形象
- **SVG 绘制流程**：基本流程为 AI 生成图片，之后转为路径 SVG，最后使用手绘笔进行绘制，绘制出 SVG 后，SVG 部分路径或整体可以进行适度运动以增强观感

#### 二、特殊画面效果
| 效果 | 说明 |
|------|------|
| 脑内小剧场 | 闪入一个想象画面再切回来 |
| 弹幕吐槽 | 画面顶部飘过吐槽文字 |
| 脑袋上跳出对话气泡 | 用于对话、想象、吐槽等 |
| 画中画 | 小窗口弹出另一个画面做反应 |
| SVG 部分路径可适度运动 | 具体方式需要运动的路径，如手部、气泡等，可用特殊颜色在图片生成时期就标注出来 |

#### 三、镜头系列
- **全身**：人物完整出现
- **半身**：上半身特写，适合吐槽时
- **脸部特写**：放大表情，适合"无语"、"惊吓"
- **推镜头**：从远景推到面部特写，适合情绪升级
- **平滑放大 + 右移**
- **Y 轴自翻转**
- **聚焦眼睛**

#### 四、构图系列
- **分屏**：左右 / 上下对比
- **左右平移**：切换两个对比人物，适合"别人 vs 我"
- **从局部拉远**：先画细节再拉远看全貌
- **2D 倾斜 3D 透视**

#### 五、喜剧技巧
- **放大**：关键元素突然放大，强调
- **拟声词**：文字出现在画面上，如"啊？！"、"叮"
- **画外音箭头**：箭头从画面外指向元素
- **夸张比例**：某元素画得超比例大
- **适度添加浮动文字与符号**（不要每个分镜都有），增加吐槽感

#### 六、素材类型混搭
| 类型 | 用途 |
|------|------|
| SVG 手绘路径 | 主视觉，人物/元素用手绘 SVG |
| 图片 | 截图、表情包、真实照片 |
| 视频 | 屏幕录制、短视频嵌入 |
| 纯文字 | 大标题式文字占据画面，适合吐槽 |
| 箭头 + 标注 | 圈出重点，手写体文字 |

#### 七、画面小元素（elements）
浮动文字、简笔符号、吐槽弹窗、表情包线条、情绪符号

### 单分镜固定字段

每个分镜包含以下内容：

【镜号 X】
- **旁白/台词**：该镜对应的原文案
- **画面描述**：描述画面具体内容、构图、角色动作、布局、先画什么，再画什么、镜头运动方式等
- **素材建议**：需要什么类型与具体数量的详细图片、SVG、视频、音频，给出文件名建议
- **画面元素**：列出最终画面中会出现的所有视觉元素清单，如：人物角色、对话框、箭头、标题字、数据图表、图标等
- **音效建议**：背景音乐、音效拟声
- **制作备注**：注意事项或参考风格
- **给 AI 的提示词**：如果需要 SVG，则给 AI 生成对应 SVG 的提示词

---

## 模块 2：生图

### 固定风格前缀（每次生图必带）

```
纯白背景，白板简笔画，单黑色轮廓线条，
无填充色块，无阴影，无渐变，无纹理，无灰色杂边，
线条粗细均匀，线条闭合干净，
极简手绘风格，不规则随性线条，
高对比度，高清PNG，主体居中，四周留白充足，比例 3:4
```

### 可动部位颜色标注规则

需要运动的部位，从以下颜色中选择标注，不动的部位全部用黑色轮廓：

| 颜色 | 用途 |
|------|------|
| 纯红 `#FF0000` | 手、手臂等肢体运动 |
| 纯蓝 `#0000FF` | 嘴、面部表情变化 |
| 纯绿 `#00FF00` | 对话气泡、弹窗 |
| 纯橙 `#FFA500` | 箭头、标注线 |
| 纯紫 `#800080` | 需要单独强调或运动的元素 |

> 标注色必须用纯 RGB（如 255,0,0），不能有抗锯齿边缘，否则后续 convert-color.py 分色时会混入中间色导致分离失败。

### 负面提示词（每次必带）

```
负面提示：阴影、渐变、底色、纹理、多色彩、
粗细剧烈变化的线条、模糊边缘、灰色杂边、
抗锯齿边缘、填充色块、彩色填充、写实照片、
3D渲染、油画、水彩、线条交叉重叠、断线、
线条过细、线条过粗、构图杂乱、主体偏离中心、主体被裁切
```

### 提示词组装公式

```
[固定前缀]，[画面主体描述]，[构图角度]，[需要运动的部位用颜色标注]，[负面提示词]
```

### 完整示例

```
纯白背景，白板简笔画，单黑色轮廓线条，无填充色块，无阴影，无渐变，
无纹理，线条粗细均匀，极简手绘风格，不规则随性线条，高对比度，高清PNG，
主体居中，四周留白充足，比例 3:4

一个简笔画人举起左手，全身，左手用纯红标注

负面提示：阴影、渐变、底色、纹理、多色彩、粗细剧烈变化的线条、模糊边缘、
灰色杂边、填充色块、写实照片、3D渲染、构图杂乱
```

### 成对生成（线稿 + 彩色平涂版）

每个画面需要生成**两张相互对齐的图**：一张纯黑白线稿（用于提取中心线转 SVG），一张彩色平涂版（用于成品展示）。两张图同构图、同比例、结构完全一致。

**彩色平涂版提示词（在线稿基础上使用）**

```
手绘风格带鲜明的边缘线条：黑白单线手绘稿基础上平涂上色，
去除黑色外轮廓线条，填充柔和马卡龙纯色，轻微手绘涂抹质感，
涂色不溢出黑线，无渐变、无阴影、无立体效果，纯白纯色背景，
图形结构、比例、构图和原线稿完全一致，线条连续无断裂，画面干净无噪点
```

**成对组装公式**

```
同构图同比例生成两张图：第一张纯黑白单线稿，仅黑色轮廓无填充；
第二张保留清晰黑色轮廓、内部手绘平涂彩色，无阴影渐变；
纯白背景，线条干净无断线，两张图结构完全对齐
```

**一次生成一组或多组**

- 需要多个画面时，一次性要求 AI **依次生成多组**（每组两张），组与组之间构图、比例互相独立
- 组内两张必须严格对齐（同构图、同比例、同中心、同留白），便于线稿与彩色版一一映射
- 组内两张的命名字段相同，仅以 `_lineart` / `_color` 后缀区分，如 `scene_1_hand_lineart.png` / `scene_1_hand_color.png`

### 输出规范

| 字段 | 要求 |
|------|------|
| 分辨率 | 768×1024（3:4）或 1024×1366 |
| 格式 | PNG，纯白 #FFFFFF 背景 |
| 命名规则 | 绝对路径，`\` 替换为 `.`，如 `C:.Users.MINISFORUM.Desktop.ceshi.my_images.scene_1_hand.png` |

---

## 模块 3：绘制与视频制作

### 输入

| 输入 | 格式 | 来源 |
|------|------|------|
| 分镜 JSON | `{ name, scenes: [{ num, script, imgs[], svgs[], vids[], note, elements }] }` | 你手动写 |
| 时间戳 | Whisper 转录的 JSON 或 SRT（词级/句级） | 脚本转录 |
| SVG 文件 | 你手动处理好的 `.svg` 文件，含 `<path d="...">` | 你手动处理 |
| 图片素材 | PNG / JPG | 模块 2 生图 |
| 参考动画 | `ChannelFirstVideoV3.tsx` 代码 | 已有工程 |

### 自动化工作流

#### 步骤 1：读取分镜 JSON

解析 JSON，遍历 `scenes` 数组。每镜包含旁白文本、素材路径列表、备注等。

#### 步骤 2：对齐时间戳

读取 Whisper 转录结果，将每镜 `script` 与 whisper segment 的 `text` 做模糊匹配（按顺序一一对应，匹配不上就按顺序依次分配）。每镜 duration 计算公式：

```
duration = ceil((segment.end - segment.start) * fps)
```

`fps` 默认 30，可在配置中修改。

#### 步骤 3：遍历 scenes 生成 CAROUSEL 条目

每镜按素材类型生成一个或多个条目：

**关于 slot1（分镜时长）：**

V3 布局中，slot1（条目0）专门承载分镜的展示时长，即该镜头的总 `duration` 由分镜脚本决定。后续条目均进入 slot2，每帧自动推进一个条目。

**有 SVG 文件（svgs[] 非空）：**

读取 `.svg` 文件，用正则 `<path\s+d="([^"]+)"` 提取所有 path 的 `d` 字符串。生成一个 `'svg'` 类型条目：

```ts
{
  content: {
    type: 'svg',
    subpaths: [ /* 从 SVG 文件提取的所有 d 字符串 */ ],
    stroke: '#000',
    strokeWidth: 3,
  },
  duration: /* 该镜总 duration */,
  note: '第X镜 ' + script 前20字,
}
```

**有图片无 SVG（imgs[] 非空，svgs[] 为空）：**

每张图片生成一个 `'reveal'` 条目，按顺序轮播：

```ts
{
  content: {
    type: 'reveal',
    src: '/* 图片路径，\ 替换为 /，去掉盘符 */',
    dir: 'ltr',  // 默认从左到右揭开
  },
  duration: Math.round(该镜总duration / 图片数量),
  note: '第X镜 图片 N',
}
```

图片路径处理：从绝对路径中提取相对 `public/` 的路径（如 `C:\Users\...\my_images\img.png` → `my_images/img.png`）。

**有视频素材（vids[] 非空）：**

生成 `'pull-in'` 条目：

```ts
{
  content: {
    type: 'pull-in',
    src: '/* 视频路径 */',
    from: 'left',
  },
  duration: /* 该镜总 duration */,
}
```

**无素材（只有旁白）：**

跳过，不生成条目。旁白期间延续上一个镜头的画面。

#### 步骤 4：生成新场景文件

复制 `ChannelFirstVideoV3.tsx` 为新的场景文件（如 `CustomScene.tsx`），替换以下内容：

1. **文件顶部导出名**：组件名和 totalFrames 常量
2. **CAROUSEL 数组**：替换为步骤 3 生成的条目代码
3. **totalFrames 导出**：由 `buildCarousel` 自动计算，无需手动修改

新文件命名规则：`{视频名称}PipelineScene.tsx`

#### 步骤 5：注册到 index.ts

在 `love-animation/index.ts` 中添加新场景的导出：

```ts
export { CustomScene, CUSTOM_SCENE_TOTAL_FRAMES } from './scene/CustomScene';
```

#### 步骤 6：渲染

```bash
npx remotion render CustomScene out/output.mp4
```

### 动画形式说明

所有动画效果完全沿用 ChannelFirstVideoV3 的现有代码逻辑，不新增任何效果：

| 素材类型 | 动画形式 | 参考代码位置 |
|---------|---------|-------------|
| SVG 手绘 | 手绘笔逐条路径绘制（stroke-dasharray 动画） | V3.tsx 中 SketchPathFill |
| 图片 | `reveal` 揭幕（clip-path 从左到右展开） | V3.tsx 中 LoveReveal |
| 视频 | `pull-in` 从边缘滑入 | V3.tsx 中 LovePullIn |
| 镜头 | 三槽容器滑动（slideOffset + slotScale） | V3.tsx 中 slotGroups |
| 笔手 | 自动跟随绘制路径 | V3.tsx 中 PenHand |

### 配置参数

| 参数 | 默认值 | 说明 |
|------|--------|------|
| fps | 30 | 帧率 |
| slide_dur | 10 | 滑动过渡帧数 |
| init_delay | 20 | 初始延迟帧数 |
| content_type_image | 'reveal' | 图片默认动画类型 |
| content_type_video | 'pull-in' | 视频默认动画类型 |

### 常见情况处理

| 情况 | 处理方式 |
|------|---------|
| 一镜有多张 SVG | 合并所有 SVG 文件的 path 到同一个 `subpaths` 数组 |
| 一镜同时有 SVG + 图片 | SVG 先绘制，图片紧接着轮播 |
| 图片数超过 1 张 | 每张图均分该镜总 duration，依次 `reveal` |
| 无匹配时间戳 | 按顺序分配，每镜默认 60 帧 |
| SVG 文件不存在 | 跳过该 svgs[] 项，打印警告 |


---

## 来源：skills/animation/vox-slideshow.md（17.8KB 完整）

# Vox 风格纪录片动效（Image-Cutout Documentary Style）

Vox（Vox.com）风格的纪录片视频动效，核心特征是 **以图片为主体、抠图揭幕式入场**。不是文字卡片，而是**图片级视觉叙事**。

---

## 核心视觉语言

| 特征 | 实现方式 |
|------|---------|
| **图片揭幕** | 图片通过 clip-path strip / wipe / curtain 方式渐次揭示，不是 fade-in |
| **抠图合成** | 人物/物体去背景后浮在场景上，多层嵌套 |
| **CSS Mask 羽化** | `maskImage: linear-gradient(to right, black 30%, transparent 85%)` 软边缘 |
| **纸纹叠加** | `mixBlendMode: 'multiply'` 纸纹覆盖所有图层 |
| **3D 卡片** | `perspective() rotateY() translateZ()` 卡片立体感 |
| **黄色标线** | 从左到右展开的黄色高亮条（不是 stripe，是标注线） |
| **文字揭幕** | `clipPath: inset(0 X% 0 0)` 文字从左到右展开 |
| **15fps 阶梯** | 图形元素帧量化 `Math.floor(frame/2)*2`，角色元素保持 30fps |
| **快入慢出** | 前 20% 时间走 60% 距离，后 80% 慢着陆 |
| **视差漂移** | 背景图缓慢移动，前景固定 |

---

## 抠图揭幕（核心效果）

图片不是淡入，而是**像胶片被拉出一样先后露出来**。

### 技法 1：垂直 Strip Reveal（垂直条掀开）

```tsx
const clipReveal = (frame: number, delay: number, strips: number = 6): string => {
  const progress = Math.max(0, Math.min(1, (frame - delay) / 30));
  const stepped = Math.floor(progress * strips) / strips;
  // strips 条逐行揭开
  const heights: string[] = [];
  for (let i = 0; i < strips; i++) {
    const stripProgress = Math.max(0, Math.min(1, (progress - i / strips) * strips));
    const h = stripProgress * (100 / strips);
    heights.push(`${i * (100 / strips)}% ${i * (100 / strips) + h}%`);
  }
  return `polygon(${heights.map(h => `0% ${h}`).join(', ')}, 100% ${heights.map(h => `${h.split(' ')[1]}`).join(', ')})`;
};
```

效果：图片从顶部开始，像卷帘一样分 6 条逐段揭开，每条有阶梯延迟。

### 技法 2：水平 Wipe Reveal（横向擦入）

```tsx
const wipeReveal = (frame: number, delay: number): string => {
  const progress = Math.max(0, Math.min(1, (frame - delay) / 35));
  const stepped = Math.floor(progress * 8) / 8;
  return `inset(0 ${(1 - stepped) * 100}% 0 0)`;
};
```

效果：图片从左侧像胶片被拉出一样横向展开，8 步阶梯。

### 技法 3：Mask Gradient 羽化（软边缘）

```tsx
// 左边缘硬、右边缘渐变消失
maskImage: 'linear-gradient(to right, black 50%, transparent 90%)'

// 中心聚焦、边缘羽化
maskImage: 'radial-gradient(circle at 50% 50%, black 60%, transparent 100%)'

// 上下羽化
maskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)'
```

---

## 5 种 Slide 类型

### 1. `hero` — 全幅标题图

整张图片做背景，文字叠加其上。图片通过 strip reveal 入场。

```
┌──────────────────────────────────┐
│  █████████████████████████████  │  ← 图片逐条揭开
│  ██                          ██  │
│  ██   国产手机 十年 洗牌       ██  │  ← 大字叠加
│  ██   从中华酷联到华米OV       ██  │
│  ██                          ██  │
│  █████████████████████████████  │
│                                  │
│  深度数据  ← kicker (mono)      │
│                                  │
│  纸纹叠加 (multiply)  ░░░░░     │
└──────────────────────────────────┘
```

**实现**：`Img` + `clipPath: wipeReveal(frame, delay)` + 文字 `AbsoluteFill` 绝对定位叠加

### 2. `cutout` — 抠图人物/物体

背景图 + 去背景的人物/物体浮在场景上。可多个人物/物体分层。

```
┌──────────────────────────────────┐
│  ╱╲╱╲╱╲╱╲╱╲╱╲╱╲                │  ← 背景图（慢漂移）
│ ╱                            ╲   │
││      🧑  ← 抠图人物（浮层）     │  │
││                               │  │
││          🏭  ← 抠图物体        │  │
││  "说明文字..." ← 文字标注       │  │
│ ╲                            ╱   │
│  ╲╱╲╱╲╱╲╱╲╱╲╱╲╱                │
│                                  │
│  纸纹叠加 ░░░░░░░░░░░░░░░░      │
└──────────────────────────────────┘
```

**实现**：背景 `Img` 带 parallax 慢漂移 + 前景 `Img` 带透明 PNG（抠图好的素材）+ 文字 `clipPath` 展开 + 箭头/指示线动画

### 3. `dual` — 左右分屏

左图右文（或反），图片侧有 mask 渐变羽化边缘，文字侧是 3D 纸纹卡片。

```
┌──────────┬───────────────────────┐
│          │  ┌───────────────────┐ │
│  图片    │  │                   │ │
│   ~~~~   │  │  由于财阀的激进     │ │
│   mask   │  │  扩张以及金融监管    │ │
│  渐变边缘 │  │  的宽松...          │ │
│          │  │                    │ │
│          │  │  ██████████████    │ │  ← 黄色高亮条
│          │  └───────────────────┘ │
│          │  3D 透视卡片           │
├──────────┴───────────────────────┤
│  mix-blend-mode: multiply        │
└──────────────────────────────────┘
```

**实现**：左 55% `Img` + `maskImage: linear-gradient(to right, black 30%, transparent 85%)` + 右 45% 纸纹卡片带 `perspective rotateY translateZ`

### 4. `data` — 数据卡片

纸纹卡片 + 柱状图 + 数据标注。卡片从右侧滑入，柱子逐条升起。

```
┌──────────────────────────────────┐
│                                  │
│    ┌────┬────────────────────┐   │
│    │ ██ │ 2026 高端手机份额   │   │
│    │ ██ │                     │   │
│    │ ██ │  ███               │   │
│    │ ██ │ █ █ █  ← 逐条升起  │   │
│    │ ██ │ 42% 28% 22% 18%    │   │
│    │ ██ │ 华为 小米 OPPO vivo │   │
│    │ ██ │          Counterpoint│   │
│    └────┴────────────────────┘   │
│                          🧑👉   │  ← 火柴人指图
│                                  │
└──────────────────────────────────┘
```

**实现**：`VoxCard`（纸纹卡片容器）+ SVG `rect` 逐个 `interpolate` 高度 + `VoxText` 文字 + `VoxPerson` 角色

### 5. `quote` — 引文视图

大字号引文 + 底部来源，背景可以是纸纹/纯色/模糊图片。

```
┌──────────────────────────────────┐
│                                  │
│    ┌────────────────────────┐    │
│    │                        │    │
│    │  "未来五年每个国家      │    │
│    │   都需要自己的芯片      │    │
│    │   供应链"              │    │  ← 引文从左到右展开
│    │                        │    │
│    │  —— Semiconductor     │    │  ← 来源
│    │      Industry Assoc    │    │
│    └────────────────────────┘    │
│                                  │
│  ████████████  ← 黄色高亮线     │
└──────────────────────────────────┘
```

---

## 基础技术组件

### PaperTexture 纸纹（全局叠加）

```tsx
const PaperOverlay: React.FC<{opacity?: number}> = ({opacity = 0.12}) => (
  <div style={{
    position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 999,
    mixBlendMode: 'multiply',
    background:
      `radial-gradient(circle at 14% 18%, rgba(255,255,255,0.5), transparent 30%),
       radial-gradient(circle at 86% 20%, rgba(214,161,23,0.1), transparent 28%),
       repeating-linear-gradient(0deg, rgba(76,58,24,0.04) 0 1px, transparent 1px 58px),
       repeating-linear-gradient(90deg, rgba(76,58,24,0.03) 0 1px, transparent 1px 72px),
       radial-gradient(circle at 1px 1px, rgba(35,24,7,0.06) 1px, transparent 1.1px)`,
    backgroundSize: '100% 100%, 100% 100%, 58px 58px, 72px 72px, 9px 9px',
    opacity,
  }} />
);
```

### VoxText 文字（15fps + 阶梯展开）

```tsx
const VoxText: React.FC<{
  frame: number; delay?: number; dur?: number;
  style?: React.CSSProperties; children: React.ReactNode;
}> = ({frame, delay = 0, dur = 14, style, children}) => {
  const f = Math.floor(Math.max(0, frame - delay) / 2) * 2;
  const entry = voxEase(Math.min(1, f / dur));
  return (
    <div style={{
      ...style,
      opacity: entry < 0.3 ? entry / 0.3 : 1,
      transform: `translateY(${entry < 0.6 ? (1 - entry / 0.6) * 24 : 0}px)`,
      clipPath: `inset(0 ${(1 - Math.floor(entry * 6) / 6) * 100}% 0 0)`,
    }}>
      {children}
    </div>
  );
};
```

（完整 `voxEase` 见下方动画引擎）

### VoxCard 纸纹卡片

```tsx
const VoxCard: React.FC<{
  frame: number; delay?: number;
  style?: React.CSSProperties; children: React.ReactNode;
}> = ({frame, delay = 0, style, children}) => {
  const f = Math.floor(Math.max(0, frame - delay) / 2) * 2;
  const entry = voxEase(Math.min(1, f / 14));
  return (
    <div style={{
      backgroundColor: 'rgba(248,243,232,0.96)',
      border: '1px solid rgba(34,24,10,0.18)',
      boxShadow: '0 18px 40px rgba(0,0,0,0.24)',
      borderRadius: 0,
      opacity: entry < 0.3 ? entry / 0.3 : 1,
      transform: `translateX(${entry < 0.6 ? -28 + entry / 0.6 * 28 : 0}px)`,
      overflow: 'hidden', position: 'relative', zIndex: 1,
      ...style,
    }}>
      {children}
    </div>
  );
};
```

### VoxPerson 火柴人

SVG 火柴人，从右侧走入 + 可指图。完整源码同 `src/VoxExplainerScene.tsx`。

---

## 动画引擎

```tsx
// 15fps 量化
function gfx(raw: number): number {
  return Math.floor(raw / 2) * 2;
}

// 快入慢出缓动
function voxEase(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < 0.2) return (t / 0.2) * 0.6;
  const p = (t - 0.2) / 0.8;
  return 0.6 + 0.38 * (1 - Math.pow(1 - p, 2.4)) + 0.02 * Math.sin(p * Math.PI) * (1 - p);
}

// 带延迟的入口值
function vox(raw: number, delay: number, dur: number): number {
  return voxEase(Math.max(0, Math.min(1, (raw - delay) / dur)));
}
```

---

## 完整示例：抠图揭幕 + 人物浮层

```tsx
import React from 'react';
import {AbsoluteFill, Img, interpolate, useCurrentFrame, spring} from 'remotion';

const BG = '#f2efe8';
const INK = '#1f2937';

/* 纸纹 */
const PaperOverlay: React.FC = () => (
  <div style={{
    position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 999,
    mixBlendMode: 'multiply',
    background: `
      radial-gradient(circle at 14% 18%, rgba(255,255,255,0.5), transparent 30%),
      radial-gradient(circle at 86% 20%, rgba(214,161,23,0.1), transparent 28%),
      repeating-linear-gradient(0deg, rgba(76,58,24,0.04) 0 1px, transparent 1px 58px),
      repeating-linear-gradient(90deg, rgba(76,58,24,0.03) 0 1px, transparent 1px 72px),
      radial-gradient(circle at 1px 1px, rgba(35,24,7,0.06) 1px, transparent 1.1px)
    `,
    backgroundSize: '100% 100%, 100% 100%, 58px 58px, 72px 72px, 9px 9px',
    opacity: 0.12,
  }} />
);

/* Vox 缓动 */
function voxEase(t: number): number {
  if (t <= 0) return 0; if (t >= 1) return 1;
  if (t < 0.2) return (t / 0.2) * 0.6;
  const p = (t - 0.2) / 0.8;
  return 0.6 + 0.38 * (1 - Math.pow(1 - p, 2.4)) + 0.02 * Math.sin(p * Math.PI) * (1 - p);
}

/* 图片 Strip Reveal（6 条逐段揭开） */
function stripPolygon(frame: number, delay: number, strips = 6): string {
  const raw = Math.floor(Math.max(0, frame - delay) / 2) * 2;
  const prog = voxEase(Math.min(1, raw / 35));
  const parts: string[] = [];
  for (let i = 0; i < strips; i++) {
    const sp = Math.max(0, Math.min(1, (prog - i / strips) * strips));
    const y0 = (i / strips) * 100;
    const y1 = Math.min(100, y0 + sp * (100 / strips));
    parts.push(`0% ${y0}%, 100% ${y0}%, 100% ${y1}%, 0% ${y1}%`);
  }
  return `polygon(${parts.join(', ')})`;
}

/* 抠图揭幕场景 */
export const VoxCutoutScene: React.FC = () => {
  const frame = useCurrentFrame();
  const revealDelay = 0;
  const clipPath = stripPolygon(frame, revealDelay);

  // 火柴人走入
  const charWalk = spring({frame: Math.max(0, frame - 20), fps: 30, config: {damping: 50, stiffness: 90, mass: 1}});
  const charX = charWalk * 750 + 600;  // 走到画面中央附近

  // 图片漂移
  const bgOffset = interpolate(frame, [0, 150], [0, -20], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: BG, overflow: 'hidden'}}>
      {/* ── 背景图：带 strip reveal ── */}
      <div style={{position: 'absolute', inset: 0, clipPath}}>
        <Img
          src="data:image/svg+xml;base64,<...你的背景图 data URI...>"
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            transform: `translateX(${bgOffset}px) scale(1.05)`,
          }}
        />
      </div>

      {/* ── 抠图人物浮层 ── */}
      <Img
        src="data:image/svg+xml;base64,<...去背景的人物/物体...>"
        style={{
          position: 'absolute',
          left: '55%', top: '35%',
          width: '25%',
          opacity: interpolate(frame, [10, 25], [0, 1], {extrapolateRight: 'clamp'}),
          transform: `translateY(${interpolate(frame, [10, 25], [30, 0])}px)`,
        }}
      />

      {/* ── 文字叠加 ── */}
      <div style={{
        position: 'absolute', left: '6%', top: '18%', zIndex: 2,
        clipPath: `inset(0 ${interpolate(frame, [15, 40], [100, 0], {extrapolateRight: 'clamp'})}% 0 0)`,
      }}>
        <div style={{
          fontFamily: '"IBM Plex Mono", monospace', fontSize: 13, fontWeight: 700,
          letterSpacing: '0.12em', textTransform: 'uppercase',
          color: 'rgba(31,41,55,0.6)', marginBottom: 6,
        }}>
          深度数据
        </div>
        <div style={{
          fontFamily: '"Inter", sans-serif', fontSize: 44, fontWeight: 900,
          lineHeight: 1, letterSpacing: '-0.03em',
          color: INK,
        }}>
          国产手机十年洗牌
        </div>
      </div>

      {/* ── 火柴人 ── */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3}}>
        <g transform={`translate(${charX}, 620)`}>
          <circle cx={0} cy={-50} r={22} fill={INK} />
          <rect x={-12} y={-28} width={24} height={40} rx={4} fill={INK} />
          <line x1={-12} y1={-18} x2={-32} y2={-6} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <line x1={12} y1={-18} x2={42} y2={-24} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <line x1={-6} y1={12} x2={-6} y2={46} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <line x1={6} y1={12} x2={6} y2={46} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        </g>
      </svg>

      {/* ── 纸纹叠加（最上层） ── */}
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

---

## 5 种 Slide 实现模板

### 1. HeroSlide — 全幅标题图

```tsx
export const HeroSlide: React.FC<{
  frame: number; src: string; headline: string[]; kicker?: string;
}> = ({frame, src, headline, kicker}) => {
  const revealDelay = 0, textDelay = 10;
  const clipPath = stripPolygon(frame, revealDelay);
  return (
    <AbsoluteFill style={{bg: BG, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, clipPath}}>
        <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      {kicker && <VoxText frame={frame} delay={textDelay} dur={10} style={{position: 'absolute', left: 90, top: 160, fontFamily: 'mono', fontSize: 13, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(31,41,55,0.6)'}}>{kicker}</VoxText>}
      <div style={{position: 'absolute', left: 90, top: 200, display: 'flex', flexWrap: 'wrap', gap: '4px 8px'}}>
        {headline.map((chunk, i) => (
          <VoxText key={i} frame={frame} delay={textDelay + 6 + i * 5} dur={12}
            style={{fontFamily: '"Inter", sans-serif', fontSize: 46, fontWeight: 900, lineHeight: 0.92, letterSpacing: '-0.03em', color: INK}}>
            {chunk}
          </VoxText>
        ))}
      </div>
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

### 2. CutoutSlide — 抠图合成

```tsx
export const CutoutSlide: React.FC<{
  frame: number; bgSrc: string; cutouts: {src: string; x: string; y: string; w: string}[];
  texts?: {text: string; x: string; y: string}[];
}> = ({frame, bgSrc, cutouts, texts}) => {
  const clipPath = stripPolygon(frame, 0);
  return (
    <AbsoluteFill style={{bg: BG, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, clipPath}}>
        <Img src={bgSrc} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      {cutouts.map((c, i) => (
        <Img key={i} src={c.src}
          style={{
            position: 'absolute', left: c.x, top: c.y, width: c.w,
            opacity: interpolate(frame, [5 + i * 5, 20 + i * 5], [0, 1]),
            transform: `translateY(${interpolate(frame, [5 + i * 5, 20 + i * 5], [20, 0])}px)`,
          }}
        />
      ))}
      {texts?.map((t, i) => (
        <div key={i} style={{
          position: 'absolute', left: t.x, top: t.y,
          clipPath: `inset(0 ${interpolate(frame, [15 + i * 5, 35 + i * 5], [100, 0])}% 0 0)`,
          fontFamily: 'serif', fontSize: 18, color: INK,
        }}>{t.text}</div>
      ))}
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

### 3. DualSlide — 左右分屏

```tsx
export const DualSlide: React.FC<{
  frame: number; bgSrc: string; text: string; subtext?: string;
}> = ({frame, bgSrc, text, subtext}) => {
  const imgOpacity = interpolate(frame, [0, 30], [0, 1]);
  return (
    <AbsoluteFill style={{bg: '#1a1a2e', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', left: 0, top: 0, width: '55%', height: '100%',
        opacity: imgOpacity,
        maskImage: 'linear-gradient(to right, black 30%, transparent 90%)',
        WebkitMaskImage: 'linear-gradient(to right, black 30%, transparent 90%)',
      }}>
        <Img src={bgSrc} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <div style={{position: 'absolute', right: '5%', top: '15%', width: '38%'}}>
        <VoxCard frame={frame} delay={4}>
          <div style={{fontFamily: 'serif', fontSize: 20, fontWeight: 500, lineHeight: 1.4, color: INK}}>
            {text}
          </div>
          {subtext && <div style={{marginTop: 12, fontFamily: 'mono', fontSize: 11, color: 'rgba(31,41,55,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em'}}>{subtext}</div>}
        </VoxCard>
      </div>
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

### 4. DataSlide — 数据卡片

同 `src/VoxExplainerScene.tsx` 中的 `Phase2` 实现。柱状图逐条升起 + 标注 + 火柴人。

### 5. QuoteSlide — 引文

```tsx
export const QuoteSlide: React.FC<{
  frame: number; quote: string; source: string; bgColor?: string;
}> = ({frame, quote, source, bgColor = BG}) => {
  const clipReveal = `inset(0 ${interpolate(frame, [5, 40], [100, 0])}% 0 0)`;
  return (
    <AbsoluteFill style={{backgroundColor: bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{width: '70%', position: 'relative'}}>
        <div style={{fontFamily: 'serif', fontSize: 32, lineHeight: 1.5, color: INK, clipPath: clipReveal}}>
          "{quote}"
        </div>
        <div style={{
          position: 'absolute', left: 0, bottom: -8, height: 28,
          backgroundColor: '#ffeb3b', zIndex: -1,
          opacity: 0.35,
          width: interpolate(frame, [15, 45], [0, 100], {extrapolateRight: 'clamp'}) + '%',
        }} />
        <div style={{marginTop: 30, fontFamily: 'mono', fontSize: 12, color: 'rgba(31,41,55,0.5)', letterSpacing: '0.1em', opacity: interpolate(frame, [35, 50], [0, 1])}}>
          {source}
        </div>
      </div>
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

---

## 素材准备

| 素材类型 | 格式 | 说明 |
|---------|------|------|
| 背景图 | JPEG/PNG, 1920×1080 | 全幅图片，建议深色/中性色 |
| 抠图人物 | PNG 透明背景 | 人物去背景，浮层使用 |
| 抠图物体 | PNG 透明背景 | 产品/建筑/地图等 |
| SVG 图表 | inline SVG | 柱状图/饼图等 |

**抠图处理**：使用 `skills/media/remove-bg.md` 中的 rembg 流程。

---

## AGENTS.md 路由

```markdown
| "Vox 动效" / "纪录片风格" / "图片揭幕" / "抠图动画" / "vox documentary" | `skills/animation/vox-slideshow.md` |
```

---

## 快速工作流

1. 准备素材（背景图 + 抠图 PNG）
2. 按上述模板拼装 slide 组件
3. 在 `src/Root.tsx` 注册 `<Composition>`
4. `npm run dev` 预览
5. `npm run render <composition-id> out/output.mp4`


---

## 来源：skills/animation/apple-to-earth.md（3.3KB 完整）

# Apple To Earth — flubber 路径变形形态演化

两个闭合 SVG 路径之间的平滑形态变形，附带颜色过渡和特征元素淡入淡出。

## 文件结构

```
src/
├── AppleToEarth.tsx   # 主组件（AppleToEarth 导出, 60帧, 30fps, 1920×1080）
└── Root.tsx           # 注册 Composition
```

依赖：`flubber`

## 完整源码

### `AppleToEarth.tsx`

```tsx
import { useCurrentFrame, interpolate, interpolateColors } from 'remotion';
import { useMemo } from 'react';
import { interpolate as flubberInterpolate } from 'flubber';

const applePath = 'M100,45 C75,45 50,70 50,105 C50,150 75,175 100,175 C125,175 150,150 150,105 C150,70 125,45 100,45 Z';
const earthPath  = 'M100,40 A60,60 0 1,1 100,160 A60,60 0 1,1 100,40 Z';

export const AppleToEarth = () => {
  const frame = useCurrentFrame();

  const morphProgress = interpolate(frame, [15, 45], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pathInterpolator = useMemo(
    () => flubberInterpolate(applePath, earthPath, { maxSegmentLength: 2 }),
    [],
  );

  const currentPath = pathInterpolator(morphProgress);

  const fillColor = interpolateColors(morphProgress, [0, 1], ['#ff3b30', '#007aff']);

  const appleDetailOpacity = interpolate(frame, [10, 25], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const earthLineOpacity = interpolate(frame, [35, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f5f7' }}>
      <svg viewBox="0 0 200 200" width={300} height={300}>
        <path d={currentPath} fill={fillColor} stroke="#222" strokeWidth={2} strokeLinejoin="round" />

        <g opacity={appleDetailOpacity}>
          <path d="M100,45 L100,28" stroke="#795548" strokeWidth={3} strokeLinecap="round" />
          <path d="M100,32 Q118,22 128,35 Q115,45 100,32 Z" fill="#4cd964" stroke="#2e7d32" strokeWidth={1.5} />
        </g>

        <g opacity={earthLineOpacity}>
          <line x1="40" y1="100" x2="160" y2="100" stroke="white" strokeWidth={1.5} opacity={0.7} />
          <ellipse cx="100" cy="100" rx="60" ry="20" fill="none" stroke="white" strokeWidth={1.5} opacity={0.7} />
          <ellipse cx="100" cy="100" rx="20" ry="60" fill="none" stroke="white" strokeWidth={1.5} opacity={0.7} />
        </g>
      </svg>
    </div>
  );
};
```

## 核心机制

| 特性 | 实现 |
|------|------|
| 路径变形 | `flubber.interpolate(applePath, earthPath, { maxSegmentLength: 2 })` |
| 变形时间轴 | `interpolate(frame, [15, 45], [0, 1])`，第 15 帧开始，第 45 帧完成 |
| 颜色过渡 | `interpolate(morphProgress, [0,1], ['#ff3b30','#007aff'], 'rgb')` 红→蓝渐变 |
| 苹果细节 | 柄+叶子，第 10-25 帧淡出 |
| 地球细节 | 经纬线，第 35-50 帧淡入 |
| 精度控制 | `maxSegmentLength: 2`，路径拆分更细，变形更丝滑 |

## 渲染命令

```powershell
npx remotion render AppleToEarth out/apple-to-earth.mp4 --scale=1 --concurrency=1 --timeout=120000 --overwrite
```

## 可调参数

| 参数 | 说明 |
|------|------|
| `morphProgress` 的帧范围 `[15, 45]` | 控制变形起止时刻 |
| `maxSegmentLength` | 变形精度（默认 10，越小越细腻） |
| `applePath` / `earthPath` | 替换为其他闭合 SVG 路径即可复用 |
| `fillColor` 的目标色值 | 形状变形时同步颜色 |

## 扩展玩法

**循环变形：**
```tsx
const morphProgress = Math.abs(Math.sin(frame * 0.03));
```

**概念转场**（替换路径即可）：
- 灯泡→大脑
- 种子→大树
- 硬币→GDP图表
- 信封→消息图标

## 约束
- 需安装 flubber：`npm install flubber`
- 两个路径都必须是**单闭合路径**才能获得最佳效果
- 不要将细节特征（柄、叶子、经纬线）塞进变形路径中，应分层做透明度过渡


---

## 来源：skills/animation/stickman-runner.md（3.4KB 完整）

# MultiActionCharacter — 纯代码骨骼驱动13种动作的完整系统

基于 SVG 关节嵌套旋转 + 三角函数 + Remotion 缓动的骨骼动画系统。单角色居中，自动切换 13 种不同动作。

## 文件结构

```
src/
├── SkeletonRunner.tsx      # 主组件（MultiActionCharacter 导出, 920帧, 30fps, 1920×1080）
└── Root.tsx                # 注册 Composition
```

## 完整源码

### `SkeletonRunner.tsx`

```tsx
import { useCurrentFrame, interpolate, Easing } from 'remotion';

const SKELETON = {
  headRadius: 16, neckLength: 8, torsoLength: 60,
  upperArmLength: 35, lowerArmLength: 30,
  thighLength: 45, calfLength: 40, footLength: 12,
};

// 13 个动作函数：idle, walk, run, jump, sit, wave, bend, kick, clap, punch, moonwalk, think, exclaim
// 每个返回 { bodyY, bodyRotation, torsoAngle, headAngle,
//            leftUpperArm, rightUpperArm, leftLowerArm, rightLowerArm,
//            leftThigh, rightThigh, leftCalf, rightCalf }

const idlePose = (frame: number) => {
  const breath = Math.sin(frame * 0.12) * 2;
  return {
    bodyY: breath, bodyRotation: 0, torsoAngle: 0, headAngle: 0,
    leftUpperArm: -3, rightUpperArm: 3, leftLowerArm: 0, rightLowerArm: 0,
    leftThigh: 0, rightThigh: 0, leftCalf: 0, rightCalf: 0,
  };
};

// ...（完整源码见 src/SkeletonRunner.tsx）

const actionQueue = [
  { name: 'idle', fn: idlePose, duration: 60 },
  { name: 'walk', fn: walkPose, duration: 80 },
  { name: 'run', fn: runPose, duration: 80 },
  { name: 'jump', fn: jumpPose, duration: 90 },
  { name: 'sit', fn: sitPose, duration: 80 },
  { name: 'wave', fn: wavePose, duration: 70 },
  { name: 'bend', fn: bendPose, duration: 70 },
  { name: 'kick', fn: kickPose, duration: 60 },
  { name: 'clap', fn: clapPose, duration: 70 },
  { name: 'punch', fn: punchPose, duration: 60 },
  { name: 'moonwalk', fn: moonwalkPose, duration: 80 },
  { name: 'think', fn: thinkPose, duration: 60 },
  { name: 'exclaim', fn: exclaimPose, duration: 60 },
];

const getActionProgress = (frame: number) => {
  let elapsed = 0;
  for (let i = 0; i < actionQueue.length; i++) {
    const dur = actionQueue[i].duration;
    if (frame < elapsed + dur)
      return { action: actionQueue[i], localFrame: frame - elapsed, index: i };
    elapsed += dur;
  }
  const total = actionQueue.reduce((s, a) => s + a.duration, 0);
  return getActionProgress(frame % total);
};

export const MultiActionCharacter: React.FC = () => {
  const frame = useCurrentFrame();
  const { action, localFrame } = getActionProgress(frame);
  const pose = action.fn(localFrame);
  // ... SVG rendering
};
```

完整源码见 `src/SkeletonRunner.tsx`。

## 核心机制

| 特性 | 实现 |
|------|------|
| 13 个动作 | idle → walk → run → jump → sit → wave → bend → kick → clap → punch → moonwalk → think → exclaim |
| 动作队列 | `actionQueue` 数组按顺序播放，每动作独立时长 |
| 自动循环 | `getActionProgress` 总时长超出后取模循环 |
| 骨骼驱动 | SVG `<g>` 嵌套 + `rotate(angle, cx, cy)` |
| 12 种关节 | bodyY, bodyRotation, torsoAngle, headAngle, 双臂上下臂, 双腿大小腿 |

## 渲染命令

```powershell
npx remotion render MultiActionCharacter out/multi-action-character.mp4 --scale=1 --concurrency=1 --timeout=120000 --overwrite
```

## 动作列表

| 动作 | 时长(帧) | 描述 |
|------|---------|------|
| idle | 60 | 站立呼吸 |
| walk | 80 | 行走 |
| run | 80 | 跑步 |
| jump | 90 | 跳跃（四段缓动） |
| sit | 80 | 坐下 |
| wave | 70 | 挥手 |
| bend | 70 | 弯腰 |
| kick | 60 | 踢腿 |
| clap | 70 | 鼓掌 |
| punch | 60 | 出拳 |
| moonwalk | 80 | 太空步 |
| think | 60 | 抱臂沉思 |
| exclaim | 60 | 仰天感叹 |

## 扩展方法

1. 编写新函数 `const xxxPose = (frame: number) => ({ ...13个关节值 })`
2. 加入 `actionQueue` 数组：`{ name: 'xxx', fn: xxxPose, duration: 60 }`



---

## 来源：skills/animation/flag-waving.md（5.4KB 完整）

# 3D 旗帜飘扬动画

基于 `@remotion/three` + 真实国旗照片纹理的 3D 布料旗帜动画。

## 文件结构

```
src/FlagBackground/
├── FlagRealBg.tsx        # ThreeCanvas 入口
├── FlagRealScene.tsx     # Three.js 场景（核心）
└── {code}_flag.png       # 当前国旗图片
```

---

## 完整源码

### `FlagRealBg.tsx` — ThreeCanvas 入口

```tsx
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill } from 'remotion';
import { FlagRealScene } from './FlagRealScene';

export const FlagRealBg: React.FC = () => {
	return (
		<AbsoluteFill style={{ backgroundColor: '#000' }}>
			<ThreeCanvas
				width={1920}
				height={1080}
				gl={{
					alpha: false,
					antialias: true,
					powerPreference: 'high-performance',
					failIfMajorPerformanceCaveat: false,
				}}
				camera={{
					fov: 35,
					near: 0.1,
					far: 1000,
					position: [0, 0, 10],
				}}
			>
				<FlagRealScene />
			</ThreeCanvas>
		</AbsoluteFill>
	);
};
```

### `FlagRealScene.tsx` — Three.js 场景

```tsx
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import flagImage from './{code}_flag.png';

function hash21(px: number, py: number): number {
	const n = Math.sin(px * 127.1 + py * 311.7) * 43758.5453123;
	return n - Math.floor(n);
}

function smoothNoise2D(x: number, y: number): number {
	const ix = Math.floor(x);
	const iy = Math.floor(y);
	const fx = x - ix;
	const fy = y - iy;
	const ux = fx * fx * (3 - 2 * fx);
	const uy = fy * fy * (3 - 2 * fy);
	const a = hash21(ix, iy);
	const b = hash21(ix + 1, iy);
	const c = hash21(ix, iy + 1);
	const d = hash21(ix + 1, iy + 1);
	return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves: number): number {
	let value = 0;
	let amp = 0.5;
	let freq = 1;
	for (let i = 0; i < octaves; i++) {
		value += amp * smoothNoise2D(x * freq, y * freq);
		amp *= 0.5;
		freq *= 2;
	}
	return value;
}

export const FlagRealScene: React.FC = () => {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const meshRef = useRef<THREE.Mesh>(null);

	const texture = useMemo(() => {
		const t = new THREE.TextureLoader().load(flagImage);
		t.anisotropy = 16;
		t.minFilter = THREE.LinearMipmapLinearFilter;
		t.magFilter = THREE.LinearFilter;
		t.generateMipmaps = true;
		return t;
	}, []);

	const time = frame / fps;

	useMemo(() => {
		if (!meshRef.current) return;
		const geometry = meshRef.current.geometry as THREE.PlaneGeometry;
		const pos = geometry.attributes.position;

		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const y = pos.getY(i);

			const wave1 = Math.sin(x * 0.37 + time * 2.1) * 0.9;
			const wave2 = Math.sin(x * 1.13 + time * 1.7) * 0.5;
			const wave3 = Math.cos(y * 0.89 + time * 1.3) * 0.24;

			const turb = (fbm(x * 0.25 + time * 0.12, y * 0.25, 3) - 0.5) * 0.7;

			const gust = Math.max(0, Math.sin(time * 0.7)) *
			             Math.max(0, Math.sin(time * 0.23)) * 0.5;

			const strength = Math.pow(Math.max((x + 6) / 12, 0), 1.8);

			const z = (wave1 + wave2 + wave3 + turb + gust) * strength;

			pos.setZ(i, z);
		}
		pos.needsUpdate = true;
		geometry.computeVertexNormals();
	}, [time]);

	return (
		<>
			<hemisphereLight args={['#87ceeb', '#3d2b1f', 0.6]} />
			<directionalLight position={[8, 6, 12]} intensity={1.4} />
			<directionalLight position={[-6, 4, 8]} intensity={0.5} />

			<mesh ref={meshRef}>
				<planeGeometry args={[12, 7.5, 120, 80]} />
				<meshStandardMaterial
					map={texture}
					side={THREE.DoubleSide}
					roughness={0.88}
					metalness={0.02}
					envMapIntensity={0.15}
				/>
			</mesh>
		</>
	);
};
```

### `Root.tsx` 注册片段

```tsx
import {FlagRealBg} from './FlagBackground/FlagRealBg';
// ...
<Composition id="FlagAnimation" component={FlagRealBg} durationInFrames={300} fps={30} width={1920} height={1080} />
```

---

## 换国旗流程

### 第 1 步：下载目标国旗图片

从 `flagcdn.com` 下载（免费公共领域，无需授权）：

```powershell
Invoke-WebRequest -Uri "https://flagcdn.com/w2560/{code}.png" -OutFile "src/FlagBackground/{code}_flag.png"
```

常用国家代码：cn（中国）、us（美国）、gb（英国）、jp（日本）、kr（韩国）、fr（法国）、de（德国）、my（马来西亚）、sg（新加坡）、th（泰国）

### 第 2 步：更新 `FlagRealScene.tsx` 中的 import

```diff
- import flagImage from './kr_flag.png';
+ import flagImage from './cn_flag.png';
```

### 第 3 步：更新 `Root.tsx` 合成 ID（可选）

```diff
- <Composition id="UKFlagReal" ... />
+ <Composition id="CNFlag" ... />
```

---

## 参数调整

### 旗帜大小

`planeGeometry` 的 `width` / `height` 需匹配国旗宽高比。默认 `12, 7.5` 对应 2:3 比例（如韩国、日本）。

| 国旗比例 | 示例国家 | planeGeometry args |
|----------|---------|-------------------|
| 2:3（宽:高=1.5） | 韩、日、法 | `12, 8` |
| 1:2（宽:高=2） | 英国、香港 | `12, 6` |
| 3:5（宽:高=1.67） | 德国 | `12, 7.2` |

### 波浪幅度

调整 `FlagRealScene.tsx` 中波浪分量乘数（值越大越剧烈）：

```tsx
const wave1 = Math.sin(x * 0.37 + time * 2.1) * 0.9;   // 主波
const wave2 = Math.sin(x * 1.13 + time * 1.7) * 0.5;   // 次级波
const wave3 = Math.cos(y * 0.89 + time * 1.3) * 0.24;  // 横向波纹
const turb = (fbm(...) - 0.5) * 0.7;                     // 湍流
const gust = ... * 0.5;                                  // 阵风
```

### 旗杆侧

```tsx
const strength = Math.pow(Math.max((x + 6) / 12, 0), 1.8);
// 旗杆在左侧（x=-6 处振幅 0，x=6 处最大）
// 旗杆在右侧改为：Math.max((6 - x) / 12, 0)
// 指数越大，旗杆端越紧
```

### 面料质感

```tsx
<meshStandardMaterial
  roughness={0.88}        // 0-1，越大约粗糙
  metalness={0.02}        // 保持接近 0
  envMapIntensity={0.15}  // 环境反射
/>
```

---

## 依赖

- `@remotion/three` — ThreeCanvas 组件
- `three`（^0.184.0）
- 需在 `src/declarations.d.ts` 添加图片类型声明：

```ts
declare module '*.png' { const src: string; export default src; }
```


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

