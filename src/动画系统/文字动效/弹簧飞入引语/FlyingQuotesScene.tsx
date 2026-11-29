import React from 'react';
import { Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring } from 'remotion';

// 音效辅助组件：按全局帧号触发一次音效，不参与画面布局
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

// ============ 单句飞入组件 ============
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
  text,
  fontSize,
  color,
  fontWeight = 700,
  startFrame,
  flyDuration,
  overshootFrames,
  direction,
  targetX,
  targetY,
  startOffset = 40,
  shadow = true,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const relativeFrame = frame - startFrame;
  const totalDuration = flyDuration + overshootFrames;

  const springConfig = {
    stiffness: 180,
    damping: 14,
    mass: 1.2,
  };

  const effectiveProgress = spring({
    frame: relativeFrame,
    fps: 30,
    config: springConfig,
    from: 0,
    to: 1,
    durationInFrames: totalDuration,
  });

  const targetPixelX = (parseFloat(targetX) / 100) * width;
  const targetPixelY = (parseFloat(targetY) / 100) * height;

  let startPixelX: number;
  let startPixelY: number;

  if (direction === 'topRight') {
    startPixelX = width + (startOffset / 100) * width;
    startPixelY = - (startOffset / 100) * height;
  } else {
    startPixelX = - (startOffset / 100) * width;
    startPixelY = height + (startOffset / 100) * height;
  }

  const currentX = interpolate(
    effectiveProgress,
    [0, 1],
    [startPixelX, targetPixelX],
    { extrapolateLeft: 'clamp', extrapolateRight: 'extend' }
  );
  const currentY = interpolate(
    effectiveProgress,
    [0, 1],
    [startPixelY, targetPixelY],
    { extrapolateLeft: 'clamp', extrapolateRight: 'extend' }
  );

  const speed = Math.abs(1 - effectiveProgress);
  const isOvershooting = relativeFrame >= flyDuration && relativeFrame <= totalDuration;

  const opacity = interpolate(
    relativeFrame,
    [0, flyDuration * 0.15],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const rotation = interpolate(
    effectiveProgress,
    [0, 0.3, 0.7, 1],
    direction === 'topRight' ? [-8, -3, -0.5, 0] : [8, 3, 0.5, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const scale = interpolate(
    effectiveProgress,
    [0, 0.5, 1],
    [1.05, 1.02, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  if (relativeFrame < -5) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: currentX,
        top: currentY,
        transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${scale})`,
        fontSize: `${fontSize}px`,
        fontWeight,
        color,
        opacity,
        whiteSpace: 'nowrap',
        textShadow: shadow
          ? `
            0 2px 4px rgba(0,0,0,0.3),
            0 8px 16px rgba(0,0,0,0.15),
            ${isOvershooting ? `0 0 8px rgba(255,255,255,0.4)` : ''}
          `
          : 'none',
        fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
        letterSpacing: '0.02em',
        zIndex: 10,
        filter: isOvershooting && speed > 0.1
          ? `blur(${speed * 1.5}px)`
          : 'none',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      {text}
    </div>
  );
};

// ============ 主组件 ============
interface FlyingQuotesSceneProps {
  line1?: string;
  line2?: string;
  line3?: string;
  line4?: string;
  startFrame?: number;
  staggerFrames?: number;
}

export const FlyingQuotesScene: React.FC<FlyingQuotesSceneProps> = ({
  line1 = '勇敢是心灵深处的火焰',
  line2 = '命运由自己书写',
  line3 = '每一刻都是新的起点',
  line4 = '光芒终将穿透黑暗',
  startFrame = 0,
  staggerFrames = 18,
}) => {
  const { width, height } = useVideoConfig();

  const s1 = startFrame;
  const s2 = s1 + staggerFrames;
  const s3 = s2 + staggerFrames;
  const s4 = s3 + staggerFrames;

  const flyDuration = 18;
  const overshootFrames = 10;

  const positions = [
    { x: '28%', y: '22%', dir: 'topRight' as const },
    { x: '22%', y: '58%', dir: 'bottomLeft' as const },
    { x: '55%', y: '35%', dir: 'topRight' as const },
    { x: '48%', y: '72%', dir: 'bottomLeft' as const },
  ];

  const colors = ['#FFFFFF', '#FFE4B5', '#FFFFFF', '#FFD700'];
  const fontSizes = [52, 48, 50, 46];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 40%, #0d0d2b 100%)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          opacity: 0.15,
          background: `
            radial-gradient(ellipse at 80% 20%, rgba(255,255,255,0.3) 0%, transparent 50%),
            radial-gradient(ellipse at 20% 80%, rgba(255,200,100,0.2) 0%, transparent 50%),
            radial-gradient(ellipse at 70% 70%, rgba(200,180,255,0.15) 0%, transparent 40%)
          `,
        }}
      />

      <FlyingText
        text={line1}
        fontSize={fontSizes[0]}
        color={colors[0]}
        fontWeight={700}
        startFrame={s1}
        flyDuration={flyDuration}
        overshootFrames={overshootFrames}
        direction={positions[0].dir}
        targetX={positions[0].x}
        targetY={positions[0].y}
        startOffset={35}
      />

      <FlyingText
        text={line2}
        fontSize={fontSizes[1]}
        color={colors[1]}
        fontWeight={600}
        startFrame={s2}
        flyDuration={flyDuration}
        overshootFrames={overshootFrames}
        direction={positions[1].dir}
        targetX={positions[1].x}
        targetY={positions[1].y}
        startOffset={38}
      />

      <FlyingText
        text={line3}
        fontSize={fontSizes[2]}
        color={colors[2]}
        fontWeight={700}
        startFrame={s3}
        flyDuration={flyDuration}
        overshootFrames={overshootFrames}
        direction={positions[2].dir}
        targetX={positions[2].x}
        targetY={positions[2].y}
        startOffset={35}
      />

      <FlyingText
        text={line4}
        fontSize={fontSizes[3]}
        color={colors[3]}
        fontWeight={600}
        startFrame={s4}
        flyDuration={flyDuration}
        overshootFrames={overshootFrames}
        direction={positions[3].dir}
        targetX={positions[3].x}
        targetY={positions[3].y}
        startOffset={38}
      />

      <div
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          opacity: 0.03,
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          pointerEvents: 'none',
        }}
      />

      {/* 音效：首句"勇敢是心灵深处的火焰"从右上飞入 */}
      <音效 文件="01转场/whoosh-01.wav" 帧={0} 音量={0.3} />
      {/* 音效：收尾金色引语"光芒终将穿透黑暗"从左下上扬飞入 */}
      <音效 文件="01转场/whoosh-05.wav" 帧={54} 音量={0.3} />
      {/* 音效：收尾引语弹簧落定收束（到达目标位） */}
      <音效 文件="02冲击/impact-01.wav" 帧={72} 音量={0.5} />
    </div>
  );
};

export default FlyingQuotesScene;
