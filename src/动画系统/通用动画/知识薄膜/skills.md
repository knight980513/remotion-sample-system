# 知识薄膜 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：通用动画 | 生成：2026-09-01


---

## 来源：skills/animation/knowledge-membrane.md（12.4KB 完整）

# Knowledge Membrane — 有机悬浮薄膜动画

3D 透视悬浮薄膜 + SVG 动态贝塞尔边缘波浪 + 传送带垂直视频滚动，纯 CSS / SVG / Remotion 实现，无需 WebGL。

## 文件结构

```
src/
├── KnowledgeMembrane.tsx   # 主组件
└── Root.tsx                # 注册 Composition（320帧, 30fps, 1920×1080）
public/
├── city_street_night_1_pexels_540p.mp4
├── city_street_day_1_pexels_540p.mp4
└── market_street_crowd_1_pexels_540p.mp4
```

## 完整源码

### `KnowledgeMembrane.tsx`

```tsx
import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  Video,
  staticFile,
} from 'remotion';

const MembraneContent: React.FC<{
  src: string;
  title: string;
  subtitle: string;
  desc: string;
  translateY: number;
  index: number;
  total: number;
}> = ({ src, title, subtitle, desc, translateY, index, total }) => {

  if (translateY <= -100 || translateY >= 100) {
    return null;
  }

  return (
    <AbsoluteFill style={{ transform: `translateY(${translateY}%)`, overflow: 'hidden' }}>
      <div style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        clipPath: 'url(#membrane-outer-clip)',
        overflow: 'hidden'
      }}>
        <Video
          src={src}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.85,
          }}
          muted
          loop
        />
      </div>

      <AbsoluteFill
        style={{
          padding: '55px 60px',
          color: '#ffffff',
          fontFamily: '"SF Pro Display", -apple-system, sans-serif',
          pointerEvents: 'none',
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(to top, rgba(10,16,26,0.75) 0%, transparent 50%, rgba(10,16,26,0.3) 100%)',
          clipPath: 'url(#membrane-outer-clip)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: 0.9 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 6, height: 6, backgroundColor: '#ffae00', borderRadius: '50%', boxShadow: '0 0 8px #ffae00' }} />
            <span style={{ fontSize: 11, letterSpacing: 2, fontWeight: 500, textTransform: 'uppercase' }}>FLEXIBLE BIO-CELL SYSTEM v2.5</span>
          </div>
          <span style={{ fontSize: 11, fontFamily: 'monospace', letterSpacing: 1 }}>INDEX // 0{index + 1}</span>
        </div>

        <div style={{ maxWidth: 520, textAlign: 'left', marginBottom: 15 }}>
          <span style={{ fontSize: 10, letterSpacing: 5, color: '#ffae00', textTransform: 'uppercase', display: 'block', marginBottom: 6, fontWeight: 600 }}>
            {subtitle}
          </span>
          <h1 style={{ fontSize: 34, fontWeight: 400, margin: '0 0 12px 0', letterSpacing: 2, textShadow: '0 2px 14px rgba(0,0,0,0.8)' }}>
            {title}
          </h1>
          <p style={{ fontSize: 13, opacity: 0.85, lineHeight: 1.8, margin: 0, fontWeight: 300, textShadow: '0 1px 6px rgba(0,0,0,0.5)' }}>
            {desc}
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', opacity: 0.9 }}>
          <div style={{ fontFamily: 'monospace', fontSize: 11, letterSpacing: 1, lineHeight: 1.5 }}>
            <div>SURFACE TEMP // 24.3 °C</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, fontFamily: 'monospace' }}>0{index + 1} / 0{total}</span>
            <div style={{ width: 60, height: 1, backgroundColor: 'rgba(255,255,255,0.3)', position: 'relative' }}>
              <div style={{
                position: 'absolute', left: 0, top: 0, bottom: 0,
                width: `${((index + 1) / total) * 100}%`,
                backgroundColor: '#ffae00',
                boxShadow: '0 0 8px #ffae00'
              }} />
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const KnowledgeMembrane: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const membraneWidth = 1200;
  const membraneHeight = (membraneWidth * 9) / 16;

  const STAY_DURATION = 90;
  const SWIPE_DURATION = 22;
  const CYCLE_DURATION = STAY_DURATION + SWIPE_DURATION;

  const activeIndex = Math.floor(frame / CYCLE_DURATION);
  const frameInCycle = frame % CYCLE_DURATION;

  let scrollProgress = activeIndex;
  if (frameInCycle > STAY_DURATION) {
    const swipeFrame = frameInCycle - STAY_DURATION;
    const springProgress = spring({
      fps,
      frame: swipeFrame,
      config: { damping: 14, mass: 0.4, stiffness: 85 },
    });
    scrollProgress += springProgress;
  }

  const waveSpeed = frame / (1.5 * fps);

  const topSag = 12 + Math.sin(waveSpeed) * 3;
  const bottomWave = Math.cos(waveSpeed * 1.2) * 5;
  const leftWave = 0.01 + Math.sin(waveSpeed * 0.9) * 0.005;
  const rightWave = 0.99 + Math.cos(waveSpeed * 1.1) * 0.005;

  const dynamicOuterClipPath = `
    M ${leftWave},0.04
    C 0.3,${topSag / 100} 0.7,${topSag / 100} ${rightWave},0.04
    C 0.96,0.3 0.95,0.7 0.99,0.94
    C 0.7,${1 + bottomWave / 100} 0.3,${1 + bottomWave / 100} 0.01,0.94
    C 0.04,0.7 0.04,0.3 ${leftWave},0.04
    Z
  `;

  const breatheRotateX = Math.sin(frame / (2 * fps)) * 1.0;
  const breatheRotateY = Math.cos(frame / (2.5 * fps)) * 1.0;

  const BASE_ROTATE_X = 14;
  const BASE_ROTATE_Y = -18;
  const BASE_ROTATE_Z = -2.5;

  const driftingY = Math.sin(frame / (3 * fps)) * 5;
  const driftingX = Math.cos(frame / (3.5 * fps)) * 3;

  const contents = [
    {
      src: staticFile('city_street_night_1_pexels_540p.mp4'),
      title: '都市夜巡 · 霓虹之下',
      subtitle: 'URBAN CHRONICLE',
      desc: '深夜的街道依然人流不息。城市的脉搏在霓虹灯影中跳动，每一个擦肩而过的身影，都是这座不夜城最真实的注脚。',
    },
    {
      src: staticFile('city_street_day_1_pexels_540p.mp4'),
      title: '街头即景 · 人潮涌动',
      subtitle: 'STREET LIFE',
      desc: '白昼的街头，行人如织。快节奏之都市生活中，每个人都在奔赴各自的方向，编织着这座城市的日常图景。',
    },
    {
      src: staticFile('market_street_crowd_1_pexels_540p.mp4'),
      title: '市井烟火 · 众生百态',
      subtitle: 'MARKETPLACE',
      desc: '热闹的集市里，烟火气扑面而来。这里没有排好的剧本，每一个瞬间都是未经修饰、最鲜活的真实人间故事。',
    }
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: '#cdd5df', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>

      <div style={{
        position: 'absolute', top: 0, width: '100%', height: '50%',
        background: 'linear-gradient(180deg, #ffffff 60%, rgba(255,255,255,0) 100%)',
        zIndex: 0,
        opacity: 0.6
      }} />

      <div style={{
        position: 'absolute',
        bottom: '4%',
        width: membraneWidth * 0.85,
        height: 65,
        background: 'radial-gradient(ellipse at center, rgba(15, 22, 38, 0.38) 0%, rgba(0,0,0,0) 70%)',
        filter: 'blur(28px)',
        transform: `translateX(${driftingX}px) scale(${1 + Math.sin(waveSpeed)*0.02})`,
        zIndex: 1,
      }} />

      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <clipPath id="membrane-outer-clip" clipPathUnits="objectBoundingBox">
            <path d={dynamicOuterClipPath} />
          </clipPath>
        </defs>
      </svg>

      <div style={{
        width: membraneWidth,
        height: membraneHeight + 60,
        transform: `
          perspective(1100px)
          translateX(${driftingX}px)
          translateY(${driftingY}px)
          rotateX(${BASE_ROTATE_X + breatheRotateX}deg)
          rotateY(${BASE_ROTATE_Y + breatheRotateY}deg)
          rotateZ(${BASE_ROTATE_Z}deg)
        `,
        transformStyle: 'preserve-3d',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 2,
      }}>

        <div style={{
          width: '130%', height: 4,
          position: 'absolute', top: 12,
          background: 'linear-gradient(90deg, transparent, #111317 15%, #3a4450 50%, #111317 85%, transparent)',
          boxShadow: '0 4px 8px rgba(0, 0, 0, 0.25)',
          zIndex: 10,
        }} />

        <div style={{ width: 16, height: 42, backgroundColor: '#111317', border: '1.5px solid #3a4450', position: 'absolute', top: 6, left: '17%', zIndex: 11, borderRadius: 2, boxShadow: '0 4px 8px rgba(0,0,0,0.4)' }} />
        <div style={{ width: 16, height: 42, backgroundColor: '#111317', border: '1.5px solid #3a4450', position: 'absolute', top: 6, right: '17%', zIndex: 11, borderRadius: 2, boxShadow: '0 4px 8px rgba(0,0,0,0.4)' }} />

        <div style={{
          width: membraneWidth,
          height: membraneHeight,
          marginTop: 35,
          clipPath: 'url(#membrane-outer-clip)',
          background: 'linear-gradient(135deg, rgba(245, 237, 219, 0.98) 0%, rgba(237, 226, 201, 0.96) 50%, rgba(224, 211, 182, 0.98) 100%)',
          backdropFilter: 'blur(30px)',
          overflow: 'hidden',
          boxShadow: 'inset 0 0 50px rgba(255,255,255,1), 0 32px 75px rgba(12, 22, 43, 0.3)',
          position: 'relative',
        }}>

          <AbsoluteFill style={{
            background: 'rgba(245, 235, 215, 0.15)',
            mixBlendMode: 'color-burn',
            zIndex: 1,
            pointerEvents: 'none'
          }} />

          <AbsoluteFill style={{ transformStyle: 'preserve-3d', zIndex: 2 }}>
            {contents.map((item, index) => {
              const computedTranslateY = (index - scrollProgress) * 100;
              return (
                <MembraneContent
                  key={index}
                  src={item.src}
                  title={item.title}
                  subtitle={item.subtitle}
                  desc={item.desc}
                  translateY={computedTranslateY}
                  index={index}
                  total={contents.length}
                />
              );
            })}
          </AbsoluteFill>

          <AbsoluteFill style={{
            background: `linear-gradient(${65 + Math.sin(waveSpeed)*6}deg, rgba(255,255,255,0.6) 0%, transparent 45%, rgba(255,255,255,0.2) 100%)`,
            mixBlendMode: 'overlay',
            pointerEvents: 'none',
            zIndex: 10
          }} />

          <AbsoluteFill style={{
            boxShadow: 'inset 0 0 0 4px rgba(255,255,255,0.98), inset 0 0 12px rgba(224, 211, 182, 0.5)',
            clipPath: 'url(#membrane-outer-clip)',
            pointerEvents: 'none',
            zIndex: 11
          }} />
        </div>

        <div style={{
          position: 'absolute', top: 34, left: -1, right: -1, bottom: -1,
          zIndex: -1,
          clipPath: 'url(#membrane-outer-clip)',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(180, 200, 225, 0.4) 100%)',
          pointerEvents: 'none',
        }} />

      </div>
    </AbsoluteFill>
  );
};
```

## 核心机制

### 传送带滚动（替代 `<Series>`）
```
STAY_DURATION = 90帧（停留）
SWIPE_DURATION = 22帧（弹簧滑动）
CYCLE_DURATION = 112帧/循环
scrollProgress = activeIndex + spring(swipeFrame)
每个卡片 translateY = (index - scrollProgress) * 100%
```

### SVG 动态边缘波浪
SVG `<clipPath>` 使用 `clipPathUnits="objectBoundingBox"`，通过 `Math.sin`/`Math.cos` 驱动贝塞尔控制点：
- 顶部 sag：`12 + sin(waveSpeed) * 3`
- 底部 wave：`cos(waveSpeed * 1.2) * 5`
- 左右边缘：`± 0.005` 微幅摆动

### 3D 透视呼吸
```
perspective(1100px)
rotateX(14° + sin(frame/2fps)*1.0°)
rotateY(-18° + cos(frame/2.5fps)*1.0°)
driftingX = cos(frame/3.5fps) * 3px
driftingY = sin(frame/3fps) * 5px
```

### 色彩与材质
- 薄膜：米黄色渐变 `rgba(245,237,219,0.98)` → `rgba(224,211,182,0.98)`
- 背景冷灰 `#cdd5df`
- `mix-blend-mode: color-burn` 底图层让视频浸染薄膜材质
- 视频 `opacity: 0.85` 透出薄膜纤维感
- 顶挂钢缆 + 金属夹：4px 渐变线 + 16×42px 金属夹

## 渲染方法（CRF=12 高清版）

**总耗时：~2 分钟，输出 ~12.7MB**

```powershell
# 确定渲染（推荐 — CRF=12 高清）
npx remotion render KnowledgeMembrane out/km-crf12-1080p.mp4 --scale=1 --concurrency=1 --timeout=180000 --overwrite --crf=12
```

**注意：**
- 必须使用 `<Video>`（非 `OffthreadVideo`），此机器 Rust 合成器会 OOM
- `--scale=1` 输出 1920×1080
- `--concurrency=1` 避免 iGPU 内存竞争
- CRF=12 是此机器捆绑 FFmpeg 能稳定渲染的最高质量
- 如需更高 CRF（如 1~10），用系统 ffmpeg 重编码：`ffmpeg -i out/km-crf12-1080p.mp4 -c:v libx264 -crf 8 -preset slow -pix_fmt yuv420p out/km-ultra-1080p.mp4`

## 视频源替换

在 `KnowledgeMembrane.tsx` 的 `contents` 数组中替换：
```ts
const contents = [
  {
    src: staticFile('your_video_540p.mp4'),
    title: '你的标题',
    subtitle: 'SUBTITLE',
    desc: '你的描述文字。',
  },
  // ...最多建议 3~4 个
];
```

视频需放在 `public/` 目录，建议 960×540 `libx264` `-preset ultrafast -crf 24` 以降低解码消耗。

## 关键约束
- **此机器无法使用 WebGL/R3F** — `chrome-headless-shell` 不能捕获 WebGL
- **`staticFile()` 必须用于所有本地资源** — 外部 URL 返回 403
- **Remotion Studio 端口 3001**，渲染端口 3000 — 不能同时运行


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

