import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { noise2D } from '@remotion/noise';

// 音效辅助组件：按全局帧号触发一次音效，不参与画面布局
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

// ---- TRANSCRIPT (first 5 sentences) ----
const TRANSCRIPT = [
  { word: '如果', start: 0, duration: 0.307, size: 80, color: '#333' },
  { word: '你', start: 0.307, duration: 0.153, size: 80, color: '#333' },
  { word: '愈', start: 0.46, duration: 0.18, size: 80, color: '#333' },
  { word: '入', start: 0.64, duration: 0.16, size: 80, color: '#333' },
  { word: '五千', start: 0.8, duration: 0.25, size: 100, color: '#007aff' },
  { word: '，', start: 1.05, duration: 0.11, size: 80, color: '#333' },
  { word: '那么', start: 1.6, duration: 0.28, size: 80, color: '#333' },
  { word: '恭喜', start: 1.88, duration: 0.3, size: 100, color: '#d4af37' },
  { word: '你', start: 2.18, duration: 0.15, size: 80, color: '#333' },
  { word: '，', start: 2.33, duration: 0.15, size: 80, color: '#333' },
  { word: '你', start: 2.86, duration: 0.1, size: 80, color: '#333' },
  { word: '已经', start: 2.96, duration: 0.09, size: 80, color: '#333' },
  { word: '超过', start: 3.14, duration: 0.36, size: 100, color: '#d4af37' },
  { word: '了', start: 3.5, duration: 0.06, size: 80, color: '#333' },
  { word: '95%', start: 3.58, duration: 0.18, size: 120, color: '#ff3b30' },
  { word: '的', start: 4.3, duration: 0.12, size: 80, color: '#333' },
  { word: '中国人', start: 4.42, duration: 0.44, size: 100, color: '#007aff' },
  { word: '了', start: 4.86, duration: 0.1, size: 80, color: '#333' },
  { word: '。', start: 4.96, duration: 0.1, size: 80, color: '#333' },
];

const WindyCloth: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const baseFrequency = useMemo(() => {
    const n = noise2D('wind', frame * 0.008, 0);
    return 0.008 + interpolate(n, [-1, 1], [0, 0.003]);
  }, [frame]);
  // subtle pulsating bulge of the whole cloth
  const bulge = spring({frame, fps, config:{damping:15, stiffness:80}});
  const scale = 1 + bulge * 0.02; // +/-2% size change
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(160deg, #e0e0e0, #c0c0c0)' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: 'center' }}>
        <svg width="100%" height="100%" style={{ filter: 'contrast(1.3) brightness(1.2)' }}>
          <filter id="clothFilter">
            <feTurbulence type="fractalNoise" baseFrequency={`${baseFrequency} 0.02`} numOctaves="4" seed={2} />
            <feDisplacementMap in="SourceGraphic" scale="70" />
          </filter>
          <rect width="100%" height="100%" fill="#d8d8da" filter="url(#clothFilter)" />
        </svg>
      </div>
      <AbsoluteFill style={{ opacity: 0.15, backgroundImage: `url('https://www.transparenttextures.com/patterns/stardust.png')`, mixBlendMode: 'overlay' }} />
    </AbsoluteFill>
  );
};

const KineticWord: React.FC<{ word: string; start: number; size: number; color: string; index: number }> = ({ word, start, size, color, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startFrame = Math.round(start * fps);
  const spr = spring({ frame: Math.max(frame - startFrame, 0), fps, config: { damping: 12, stiffness: 120 } });
  // tidy grid: 5 columns
  const cols = 5;
  const row = Math.floor(index / cols);
  const col = index % cols;
  const x = 20 + col * 15; // distribute across 20%‑80%
  const y = 30 + row * 20; // distribute vertically
  const rotation = useMemo(() => noise2D('rot', index, index) * 5, [index]); // less rotation
  const opacity = interpolate(frame - startFrame, [0, 5, 30, 60], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const visibleOpacity = frame < startFrame ? 0 : opacity;
  return (
    <div
      style={{
        position: 'absolute',
        left: `${x}%`,
        top: `${y}%`,
        fontSize: size,
        color,
        fontWeight: 900,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        transform: `translate(-50%, -50%) scale(${spr}) rotate(${rotation}deg)`,
        opacity: visibleOpacity,
        textShadow: '0 6px 20px rgba(0,0,0,0.2)',
        whiteSpace: 'nowrap',
      }}
    >
      {word}
    </div>
  );
};

export const KineticTypoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const camX = noise2D('camX', frame * 0.02, 0) * 10;
  const camY = noise2D('camY', 0, frame * 0.02) * 10;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <WindyCloth />
      <div style={{ position: 'absolute', width: '100%', height: '100%', transform: `translate(${camX}px, ${camY}px)` }}>
        {TRANSCRIPT.map((item, i) => (
          <KineticWord key={i} index={i} word={item.word} start={item.start} size={item.size} color={item.color} />
        ))}
      </div>
      <AbsoluteFill style={{ boxShadow: 'inset 0 0 200px rgba(0,0,0,0.05)', pointerEvents: 'none' }} />
      {/* 音效：首词"如果"spring 弹出 */}
      <音效 文件="03弹跳/pop-01.wav" 帧={0} 音量={0.3} />
      {/* 音效：蓝色强调词"五千"弹出 */}
      <音效 文件="03弹跳/pop-02.wav" 帧={48} 音量={0.35} />
      {/* 音效：金色强调词"恭喜"弹出 */}
      <音效 文件="03弹跳/pop-03.wav" 帧={113} 音量={0.35} />
      {/* 音效：全片最大号红字"95%"砸定（高潮） */}
      <音效 文件="02冲击/impact-01.wav" 帧={215} 音量={0.5} />
      {/* 音效：结尾强调词"中国人"弹出 */}
      <音效 文件="03弹跳/pop-04.wav" 帧={265} 音量={0.35} />
    </AbsoluteFill>
  );
};
