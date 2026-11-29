# 供应链演示 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 2 份相关文档的完整内容，未截断，凡用一点则全量保留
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

