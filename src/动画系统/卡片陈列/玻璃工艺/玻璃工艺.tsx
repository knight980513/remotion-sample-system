import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig, staticFile } from 'remotion';

// 音效辅助组件：在指定全局帧播放一次音效，不参与画面布局
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

interface GlassCardProps {
  title: string;
  index: number;
  delay: number;
  x: number;
  y: number;
}

const GlassCard: React.FC<GlassCardProps> = ({ title, index, delay, x, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({ frame: frame - delay, fps, config: { stiffness: 80, damping: 12 } });
  const fadeIn = interpolate(frame, [delay, delay + 12], [0, 1], { extrapolateLeft: 'clamp' });

  return (
    <div style={{
      position: 'absolute',
      left: x, top: y,
      opacity: fadeIn,
      transform: `scale(${entrance}) translateY(${(1 - entrance) * 30}px)`,
      filter: entrance < 1 ? 'blur(4px)' : 'none',
    }}>
      <div style={{
        width: 240, height: 130,
        background: 'rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRadius: 18,
        border: '1px solid rgba(255,255,255,0.18)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 8,
        boxShadow: '0 20px 60px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05) inset',
        color: '#fff',
        fontSize: 20,
        fontWeight: 600,
        fontFamily: 'sans-serif',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 50%)', borderRadius: 18 }} />
        <div style={{ position: 'absolute', inset: '1px', borderRadius: 17, border: '1px solid rgba(255,255,255,0.06)' }} />
        <div style={{ fontSize: 32, opacity: 0.6, position: 'relative', zIndex: 1 }}>0{index + 1}</div>
        <div style={{ position: 'relative', zIndex: 1, letterSpacing: 2 }}>{title}</div>
      </div>
    </div>
  );
};

const ConnectingLineAnimated: React.FC<{
  x1: number; y1: number; x2: number; y2: number;
  delay: number; order: number;
}> = ({ x1, y1, x2, y2, delay, order }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [delay + order * 5, delay + 20 + order * 5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const dashOffset = interpolate(progress, [0, 1], [300, 0]);
  const opacity = interpolate(progress, [0, 0.3, 1], [0, 0.2, 0.6]);

  return (
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="8 6"
        strokeDashoffset={dashOffset}
        opacity={opacity}
      />
    </svg>
  );
};

export const GlassProcess: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const cards = [
    { title: '需求分析', delay: 0, x: width * 0.08, y: height * 0.18 },
    { title: '方案设计', delay: 18, x: width * 0.36, y: height * 0.18 },
    { title: '开发实现', delay: 36, x: width * 0.64, y: height * 0.18 },
    { title: '测试验证', delay: 54, x: width * 0.22, y: height * 0.55 },
    { title: '部署上线', delay: 72, x: width * 0.50, y: height * 0.55 },
  ];

  const cardW = 240;
  const cardH = 130;

  return (
    <AbsoluteFill style={{
      background: 'linear-gradient(160deg, #0f0c29 0%, #1a1a3e 30%, #302b63 60%, #24243e 100%)',
      overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 60% at 30% 20%, rgba(100,80,200,0.12) 0%, transparent 60%)' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 60% 50% at 70% 80%, rgba(80,150,255,0.08) 0%, transparent 60%)' }} />

      <div style={{
        width: '100%', height: '100%',
        perspective: '1600px',
      }}>
        <div style={{
          width: '100%', height: '100%',
          transformStyle: 'preserve-3d',
          transform: 'rotateX(18deg) translateY(-30px)',
        }}>
          <ConnectingLineAnimated x1={width * 0.08 + cardW} y1={height * 0.18 + cardH / 2} x2={width * 0.36} y2={height * 0.18 + cardH / 2} delay={10} order={0} />
          <ConnectingLineAnimated x1={width * 0.36 + cardW} y1={height * 0.18 + cardH / 2} x2={width * 0.64} y2={height * 0.18 + cardH / 2} delay={25} order={1} />
          <ConnectingLineAnimated x1={width * 0.64 + cardW / 2} y1={height * 0.18 + cardH} x2={width * 0.64 + cardW / 2} y2={height * 0.55} delay={40} order={2} />
          <ConnectingLineAnimated x1={width * 0.64 + cardW / 2} y1={height * 0.55} x2={width * 0.22 + cardW} y2={height * 0.55} delay={55} order={3} />

          {cards.map((card, i) => (
            <GlassCard key={i} title={card.title} index={i} delay={card.delay} x={card.x} y={card.y} />
          ))}
        </div>
      </div>

      {/* 音效层：5 张同类玻璃卡只配首尾两个关键点，连接线配第一条 */}
      {/* 帧0 第一块玻璃卡片 spring 弹入落位 */}
      <音效 文件="15材质/glass-01.wav" 帧={0} 音量={0.5} />
      {/* 帧10 第一条连接线开始划出 */}
      <音效 文件="01转场/whoosh-03.wav" 帧={10} 音量={0.25} />
      {/* 帧72 最后一张"部署上线"卡片弹入，流程闭环 */}
      <音效 文件="15材质/glass-01.wav" 帧={72} 音量={0.5} />
    </AbsoluteFill>
  );
};
