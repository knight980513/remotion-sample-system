import React from 'react';
import { useCurrentFrame } from 'remotion';

export const WavingFlagBg: React.FC = () => {
  const frame = useCurrentFrame();
  const rows = 24;
  const rowH = 1080 / rows;
  const t = frame * 0.03;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <defs>
          {Array.from({ length: rows }).map((_, i) => {
            const baseY = i * rowH;
            const phase = i * 0.6;
            const waveL = 200 * Math.sin(t + phase) + 100 * Math.sin(t * 0.7 + phase * 1.3);
            const waveC = 240 * Math.sin(t + phase + 0.5) + 120 * Math.sin(t * 0.6 + phase * 1.5 + 1);
            const waveR = 180 * Math.sin(t + phase + 1) + 80 * Math.sin(t * 0.8 + phase * 1.1 + 2);
            const nextL = 200 * Math.sin(t + phase + 0.3) + 100 * Math.sin(t * 0.7 + (phase + 0.3) * 1.3);
            const nextC = 240 * Math.sin(t + phase + 0.8) + 120 * Math.sin(t * 0.6 + (phase + 0.3) * 1.5 + 1);
            const nextR = 180 * Math.sin(t + phase + 1.3) + 80 * Math.sin(t * 0.8 + (phase + 0.3) * 1.1 + 2);
            return (
              <clipPath key={i} id={`waveRow${i}`}>
                <path d={`M 0 ${baseY + waveL} C 480 ${baseY + waveC}, 1440 ${baseY + waveC}, 1920 ${baseY + waveR} L 1920 ${baseY + rowH + nextR} C 1440 ${baseY + rowH + nextC}, 480 ${baseY + rowH + nextC}, 0 ${baseY + rowH + nextL} Z`} />
              </clipPath>
            );
          })}
          <linearGradient id="silverShimmer" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d4d4d4" />
            <stop offset="30%" stopColor="#b0b0b0" />
            <stop offset="70%" stopColor="#c8c8c8" />
            <stop offset="100%" stopColor="#a0a0a0" />
          </linearGradient>
        </defs>
        {Array.from({ length: rows }).map((_, i) => (
          <rect key={i} x="0" y={i * rowH} width="1920" height={rowH + 1} fill={`hsl(0, 0%, ${60 + (i / rows) * 20}%)`} clipPath={`url(#waveRow${i})`} />
        ))}
        <rect x="0" y="0" width="1920" height="1080" fill="url(#silverShimmer)" opacity="0.3" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', backgroundColor: 'rgba(255,255,255,0.06)' }} />
    </div>
  );
};
