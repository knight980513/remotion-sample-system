import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

const CARD_CENTERS = [200, 560, 960, 1360, 1720];
const END_X = 960;
const START_Y = 370;
const END_Y = 690;

export const FlowLines: React.FC = () => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [40, 80], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
      <defs>
        <linearGradient id="lineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(200, 30, 30, 0.2)" />
          <stop offset="100%" stopColor="rgba(200, 30, 30, 0.8)" />
        </linearGradient>
      </defs>
      {CARD_CENTERS.map((x, i) => {
        const cx = (x + END_X) / 2;
        const cy = (START_Y + END_Y) / 2;
        const d = `M ${x} ${START_Y} Q ${cx} ${START_Y + 80}, ${cx} ${cy} Q ${cx} ${END_Y - 80}, ${END_X} ${END_Y}`;
        const pathLength = 1000;
        return (
          <path key={i} d={d} fill="none" stroke="url(#lineGrad)" strokeWidth={i === 2 ? 44 : 36} strokeLinecap="round"
            style={{ strokeDasharray: pathLength, strokeDashoffset: pathLength * (1 - progress), filter: 'blur(2px)' }} />
        );
      })}
    </svg>
  );
};
