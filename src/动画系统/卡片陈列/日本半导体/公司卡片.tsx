import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

interface Props {
  name: string;
  cn: string;
  delay: number;
  isMain?: boolean;
}

export const CompanyCard: React.FC<Props> = ({ name, cn, delay, isMain }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrance = spring({ frame: frame - delay, fps, config: { stiffness: 100, damping: 10 } });
  const opacity = interpolate(frame, [delay, delay + 10], [0, 1]);

  const w = isMain ? 480 : 260;
  const h = isMain ? 250 : 150;

  return (
    <div style={{
      opacity,
      transform: `scale(${entrance}) translateZ(${isMain ? '70px' : '30px'})`,
      width: w, height: h,
      backgroundColor: 'rgba(255,255,255,0.92)',
      borderRadius: 14,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 25px 60px rgba(0,0,0,0.25)',
      border: '1px solid rgba(255,255,255,0.3)',
      padding: 16,
    }}>
      <div style={{ fontSize: isMain ? 28 : 17, color: '#666', marginBottom: 8 }}>{cn}</div>
      <div style={{
        fontSize: isMain ? 52 : 32,
        fontWeight: 'bold',
        fontFamily: 'Arial Black, sans-serif',
        color: isMain ? '#004a99' : '#333',
        letterSpacing: '0.05em',
      }}>
        {name}
      </div>
    </div>
  );
};
