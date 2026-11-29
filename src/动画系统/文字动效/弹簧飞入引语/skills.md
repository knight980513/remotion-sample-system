# 弹簧飞入引语 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：文字动效 | 生成：2026-09-01


---

## 来源：skills/animation/flying-quotes.md（5.9KB 完整）

# Spring 刹车飞入动画（FlyingQuotes）

四句话从对角方向飞入，带 spring 过冲回弹、旋转衰减、运动模糊拖影。

---

## 完整源码

### `FlyingQuotesScene.tsx`

```tsx
import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

interface FlyingTextProps {
  text: string;
  fontSize: number;
  color: string;
  fontWeight?: number;
  startFrame: number;
  flyDuration: number;
  overshootFrames: number;
  direction: 'topRight' | 'bottomLeft';
  targetX: string;
  targetY: string;
  startOffset?: number;
  shadow?: boolean;
}

const FlyingText: React.FC<FlyingTextProps> = ({
  text, fontSize, color, fontWeight = 700,
  startFrame, flyDuration, overshootFrames,
  direction, targetX, targetY,
  startOffset = 40, shadow = true,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const relativeFrame = frame - startFrame;
  const totalDuration = flyDuration + overshootFrames;

  const effectiveProgress = spring({
    frame: relativeFrame, fps: 30,
    config: { stiffness: 180, damping: 14, mass: 1.2 },
    from: 0, to: 1, durationInFrames: totalDuration,
  });

  const targetPixelX = (parseFloat(targetX) / 100) * width;
  const targetPixelY = (parseFloat(targetY) / 100) * height;

  let startPixelX: number, startPixelY: number;
  if (direction === 'topRight') {
    startPixelX = width + (startOffset / 100) * width;
    startPixelY = -(startOffset / 100) * height;
  } else {
    startPixelX = -(startOffset / 100) * width;
    startPixelY = height + (startOffset / 100) * height;
  }

  const currentX = interpolate(effectiveProgress, [0, 1], [startPixelX, targetPixelX], { extrapolateRight: 'extend' });
  const currentY = interpolate(effectiveProgress, [0, 1], [startPixelY, targetPixelY], { extrapolateRight: 'extend' });

  const speed = Math.abs(1 - effectiveProgress);
  const isOvershooting = relativeFrame >= flyDuration && relativeFrame <= totalDuration;

  const opacity = interpolate(relativeFrame, [0, flyDuration * 0.15], [0, 1], { extrapolateLeft: 'clamp' });
  const rotation = interpolate(effectiveProgress, [0, 0.3, 0.7, 1],
    direction === 'topRight' ? [-8, -3, -0.5, 0] : [8, 3, 0.5, 0], { extrapolateLeft: 'clamp' });
  const scale = interpolate(effectiveProgress, [0, 0.5, 1], [1.05, 1.02, 1], { extrapolateLeft: 'clamp' });

  if (relativeFrame < -5) return null;

  return (
    <div style={{
      position: 'absolute', left: currentX, top: currentY,
      transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${scale})`,
      fontSize: `${fontSize}px`, fontWeight, color, opacity,
      whiteSpace: 'nowrap',
      textShadow: shadow ? `0 2px 4px rgba(0,0,0,0.3), 0 8px 16px rgba(0,0,0,0.15)${isOvershooting ? ', 0 0 8px rgba(255,255,255,0.4)' : ''}` : 'none',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      letterSpacing: '0.02em', zIndex: 10,
      filter: isOvershooting && speed > 0.1 ? `blur(${speed * 1.5}px)` : 'none',
      pointerEvents: 'none', userSelect: 'none',
    }}>
      {text}
    </div>
  );
};

// ============ 主组件 ============
interface FlyingQuotesSceneProps {
  line1?: string; line2?: string; line3?: string; line4?: string;
  startFrame?: number; staggerFrames?: number;
}

export const FlyingQuotesScene: React.FC<FlyingQuotesSceneProps> = ({
  line1 = '勇敢是心灵深处的火焰', line2 = '命运由自己书写',
  line3 = '每一刻都是新的起点', line4 = '光芒终将穿透黑暗',
  startFrame = 0, staggerFrames = 18,
}) => {
  const s1 = startFrame, s2 = s1 + staggerFrames, s3 = s2 + staggerFrames, s4 = s3 + staggerFrames;
  const flyDuration = 18, overshootFrames = 10;
  const positions = [
    { x: '28%', y: '22%', dir: 'topRight' as const },
    { x: '22%', y: '58%', dir: 'bottomLeft' as const },
    { x: '55%', y: '35%', dir: 'topRight' as const },
    { x: '48%', y: '72%', dir: 'bottomLeft' as const },
  ];
  const colors = ['#FFFFFF', '#FFE4B5', '#FFFFFF', '#FFD700'];
  const fontSizes = [52, 48, 50, 46];

  return (
    <div style={{
      width: '100%', height: '100%', position: 'relative', overflow: 'hidden',
      background: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 40%, #0d0d2b 100%)',
    }}>
      <div style={{
        position: 'absolute', width: '100%', height: '100%', opacity: 0.15,
        background: `
          radial-gradient(ellipse at 80% 20%, rgba(255,255,255,0.3) 0%, transparent 50%),
          radial-gradient(ellipse at 20% 80%, rgba(255,200,100,0.2) 0%, transparent 50%),
          radial-gradient(ellipse at 70% 70%, rgba(200,180,255,0.15) 0%, transparent 40%)
        `,
      }} />

      {[line1, line2, line3, line4].map((text, i) => (
        <FlyingText key={i} text={text} fontSize={fontSizes[i]} color={colors[i]}
          fontWeight={i % 2 === 0 ? 700 : 600}
          startFrame={[s1, s2, s3, s4][i]}
          flyDuration={flyDuration} overshootFrames={overshootFrames}
          direction={positions[i].dir} targetX={positions[i].x} targetY={positions[i].y}
          startOffset={i % 2 === 0 ? 35 : 38} />
      ))}

      <div style={{
        position: 'absolute', width: '100%', height: '100%', opacity: 0.03,
        backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
        backgroundSize: '60px 60px', pointerEvents: 'none',
      }} />
    </div>
  );
};

export default FlyingQuotesScene;
```

### `Root.tsx` 注册

```tsx
import {FlyingQuotesScene} from './FlyingQuotesScene';
// ...
<Composition id="FlyingQuotes" component={FlyingQuotesScene} durationInFrames={150} fps={30} width={1920} height={1080} />
```

---

## 核心效果

| 特性 | 实现方式 |
|------|---------|
| 过冲回弹 | spring（stiffness=180, damping=14, mass=1.2） |
| 运动模糊 | 飞行阶段根据 `speed` 叠加 blur |
| 旋转衰减 | 飞入时倾斜 8°，经 4 段插值平滑归零 |
| 入场淡入 | 前 15% 飞行时长从 0→1 |
| 缩放脉冲 | 1.05 → 1.02 → 1 |
| 光晕高亮 | 回弹阶段叠加白色 text-shadow |

## 自定义

- 修改 `line1`~`line4` 默认 props 换文案
- 调整 `staggerFrames` 控制间距（默认 18 帧）
- 修改 `flyDuration` / `overshootFrames` 控制速度与回弹时长
- 修改 `positions`、`colors`、`fontSizes` 控制布局配色

