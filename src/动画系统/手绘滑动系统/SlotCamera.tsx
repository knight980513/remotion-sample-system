import React from 'react';
import { useCurrentFrame, interpolate } from 'remotion';

interface Props {
  children: React.ReactNode;
  width: number;
  height: number;
  from: { x: number; y: number; scale: number };
  to: { x: number; y: number; scale: number };
  duration: number;
  startFrame?: number;
  clipId?: string;
}

export const SlotCamera: React.FC<Props> = ({
  children, width, height, from, to, duration, startFrame = 0, clipId = 'slotClip',
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const x = interpolate(progress, [0, 1], [from.x, to.x]);
  const y = interpolate(progress, [0, 1], [from.y, to.y]);
  const scale = interpolate(progress, [0, 1], [from.scale, to.scale]);
  return (
    <svg width={width} height={height} style={{ overflow: 'hidden' }}>
      <defs>
        <clipPath id={clipId}>
          <rect width={width} height={height} rx={12} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${width / 2}, ${height / 2}) scale(${scale}) translate(${-width / 2 + x}, ${-height / 2 + y})`}>
          {children}
        </g>
      </g>
    </svg>
  );
};
