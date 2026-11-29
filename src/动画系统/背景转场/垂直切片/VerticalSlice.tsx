import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
  Audio,
  Sequence,
  staticFile,
} from 'remotion';

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

interface VerticalSliceProps {
  fromYear?: number;
  toYear?: number;
  fromTitle?: string;
  toTitle?: string;
  fromDesc?: string;
  toDesc?: string;
}

export const VerticalSliceRemotion: React.FC<VerticalSliceProps> = ({
  fromYear = 1996,
  toYear = 2020,
  fromTitle = '起源：探索时代',
  toTitle = '飞跃：智能时代',
  fromDesc = '从最早的技术萌芽到如今的全面智能化',
  toDesc = '人工智能深度融合，开启了全新的纪元',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const duration = 0.8 * fps;
  const halfWay = duration / 2;

  const translateProgress = interpolate(
    frame,
    [0, halfWay, duration],
    [0, 100, 0],
    {
      easing: Easing.bezier(0.8, 0, 0.2, 1),
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  const flashOpacity = interpolate(frame, [0, halfWay, duration], [0, 1, 0]);
  const flashScale = interpolate(frame, [0, halfWay, duration], [1, 1.2, 1]);

  // 跨越式滚动：从 fromYear 快速跳到 toYear（跨越整个动画时长）
  const displayYear = Math.round(
    interpolate(frame, [0, duration], [fromYear, toYear], {
      extrapolateRight: 'clamp',
    })
  );
  const currentTitle = frame < halfWay ? fromTitle : toTitle;
  const currentDesc = frame < halfWay ? fromDesc : toDesc;

  return (
    <AbsoluteFill style={{ backgroundColor: '#000', fontFamily: 'Arial Black' }}>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <h1 style={{ fontSize: '10vw', margin: 0, color: 'white' }}>{displayYear}</h1>
      </AbsoluteFill>

      <div style={{
        position: 'absolute', left: 0, width: '50%', height: '100%',
        backgroundColor: '#0a0a0a',
        transform: `translateY(${-translateProgress}%)`,
        zIndex: 2, borderRight: '1px solid #333'
      }} />

      <div style={{
        position: 'absolute', right: 0, width: '50%', height: '100%',
        backgroundColor: '#151515',
        transform: `translateY(${translateProgress}%)`,
        zIndex: 2
      }} />

      <AbsoluteFill style={{
        backgroundColor: '#fff',
        zIndex: 500,
        opacity: flashOpacity,
        mixBlendMode: 'difference',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        transform: `scale(${flashScale})`,
        pointerEvents: 'none'
      }}>
        <div style={{ fontSize: '15vw', color: '#000' }}>{displayYear}</div>
      </AbsoluteFill>

      <AbsoluteFill style={{ zIndex: 10, pointerEvents: 'none', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', opacity: interpolate(translateProgress, [0, 20], [1, 0]) }}>
          <h2 style={{ fontSize: '3vw' }}>{currentTitle}</h2>
          <p style={{ fontSize: '1.5vw', maxWidth: '600px' }}>{currentDesc}</p>
        </div>
      </AbsoluteFill>

      {/* 音效：两块半屏切片先推开再拉回（0-48帧完整开合，双段呼吸扫正好对应一开一合） */}
      <音效 文件="01转场/whoosh-08.wav" 帧={0} 音量={0.3} />
      {/* 音效：白闪定格瞬间，标题与年份切换 */}
      <音效 文件="04点击/click-04.wav" 帧={24} 音量={0.3} />
    </AbsoluteFill>
  );
};
