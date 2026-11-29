import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  Video,
  staticFile,
  Audio,
  Sequence,
} from 'remotion';

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

export const FloatingFilmScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const floatingY = Math.sin(frame / 20) * 12;
  const rotateX = Math.sin(frame / 30) * 3;
  const rotateY = Math.cos(frame / 25) * 3;

  const entrance = spring({
    fps,
    frame,
    config: { damping: 14, mass: 0.8 },
  });

  const scale = interpolate(entrance, [0, 1], [0.8, 1]);
  const opacity = interpolate(entrance, [0, 1], [0, 1]);

  const sweepPosition = interpolate(
    frame % 90,
    [0, 30, 90],
    [-100, 200, 200]
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0a0a0a',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 600,
          height: 600,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(255, 180, 50, 0.4) 0%, transparent 60%)',
          filter: 'blur(60px)',
          transform: `translate(${Math.sin(frame / 40) * 100}px, ${Math.cos(frame / 30) * 50}px)`,
        }}
      />

      <div
        style={{
          width: 720,
          height: 405,
          opacity,
          transform: `perspective(1200px) scale(${scale}) translateY(${floatingY}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          background:
            'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%)',
          backdropFilter: 'blur(24px) saturate(120%)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          boxShadow: `
            0 30px 60px rgba(0, 0, 0, 0.4),
            inset 0 1px 1px rgba(255, 255, 255, 0.3)
          `,
          borderRadius: 20,
          overflow: 'hidden',
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            bottom: 0,
            width: '40%',
            background:
              'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.15), transparent)',
            transform: `skewX(-25deg) translateX(${sweepPosition}%)`,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />

        <div
          style={{
            width: '94%',
            height: '88%',
            borderRadius: 12,
            overflow: 'hidden',
            opacity: 0.95,
          }}
        >
          <Video
            src={staticFile('nature_landscape_1_pexels.mp4')}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      </div>

      {/* 音效：胶片卡片 spring 弹入定场（唯一离散物理事件，其余为持续漂浮氛围不配音） */}
      <音效 文件="03弹跳/pop-01.wav" 帧={0} 音量={0.25} />
    </AbsoluteFill>
  );
};
