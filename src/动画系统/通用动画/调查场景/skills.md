# 调查场景 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：通用动画 | 生成：2026-09-01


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

