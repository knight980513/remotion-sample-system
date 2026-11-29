import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, staticFile, Audio, Sequence } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { CAT_PATH } from '../../数据/cat-single-path';

const STROKE_COLOR = '#2c3e50';
const SCALE = 3.644;
const OFFSET_X = 939;
const OFFSET_Y = 169;
const DURATION = 90;
const BRUSH_RADIUS = 3;

// 音效辅助组件：在指定帧播放音效库中的一条音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

export const TOTAL_FRAMES = DURATION + 1;

const catProps = new svgPathProperties(CAT_PATH);
const FULL_LENGTH = catProps.getTotalLength();
const NUM_PTS = 200;
const WAYPOINTS: { x: number; y: number }[] = [];
for (let i = 0; i < NUM_PTS; i++) {
  WAYPOINTS.push(catProps.getPointAtLength((FULL_LENGTH * i) / (NUM_PTS - 1)));
}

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

const PenHand: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{
    position: 'absolute', left: x, top: y, zIndex: 999, pointerEvents: 'none',
  }}>
    <img
      src={staticFile('pen-transparent.png')} alt=""
      style={{
        width: 180, height: 144,
        transformOrigin: '54px 49px',
        transform: 'translate(-54px, -49px) rotate(-10deg)',
        filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
      }}
    />
  </div>
);

const buildSweepPath = (pts: { x: number; y: number }[]): string => {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i].x} ${pts[i].y}`;
  }
  return d;
};

export const PaintingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const progress = Math.min(frame / DURATION, 1);
  const count = Math.max(2, Math.floor(progress * NUM_PTS));
  const trail = useMemo(() => WAYPOINTS.slice(0, count), [count]);
  const sweepPath = useMemo(() => buildSweepPath(trail), [trail]);

  const lastPt = trail[trail.length - 1];
  const handX = lastPt.x * SCALE + OFFSET_X;
  const handY = lastPt.y * SCALE + OFFSET_Y;

  return (
    <AbsoluteFill style={{ backgroundColor: '#fbf8f3', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.08,
        mixBlendMode: 'multiply', pointerEvents: 'none',
        backgroundImage: `url('https://www.transparenttextures.com/patterns/paper-fibers.png')`,
      }} />
      <SketchFilter />

      <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid meet"
        style={{ position: 'absolute', width: 1920, height: 1080 }}>
        <g transform={`translate(${OFFSET_X}, ${OFFSET_Y}) scale(${SCALE})`}>
          <defs>
            <mask id="cat-mask" maskUnits="userSpaceOnUse"
              x={-100} y={-100} width={300} height={400}>
              <rect x={-100} y={-100} width={300} height={400} fill="black" />
              <path d={sweepPath} stroke="white" strokeWidth={BRUSH_RADIUS * 2 + 1}
                strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </mask>
          </defs>
          <path d={CAT_PATH} fill={STROKE_COLOR} mask="url(#cat-mask)" filter="url(#handdrawn-sketch)" />
        </g>
      </svg>

      {frame > 0 && frame <= DURATION && <PenHand x={handX} y={handY} />}

      {/* 音效：笔尖落纸，起笔开始画猫 */}
      <音效 文件="05打字/typewriter-01.wav" 帧={1} 音量={0.3} />
      {/* 音效：收笔完成，线条画满笔尖提起 */}
      <音效 文件="03弹跳/pop-01.wav" 帧={88} 音量={0.35} />
    </AbsoluteFill>
  );
};
