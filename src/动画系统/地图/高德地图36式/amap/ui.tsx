/**
 * 高德动画镜头库 · 共用 UI 组件
 * 所有镜头都套同一套「地图舞台 + 左下角字幕 + 右下角来源」的骨架，
 * 这样 30 多个镜头拼成一条片子时观感统一。
 */
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {BASE_NOTE, C, FONT, H, MONO, PAD, W} from './theme';

/* ---------------- 舞台 ---------------- */

export const GridLayer: React.FC<{
  size?: number;
  color?: string;
  opacity?: number;
  id?: string;
}> = ({size = 96, color = 'rgba(255,255,255,0.05)', opacity = 1, id = 'g'}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity}}>
    <defs>
      <pattern id={`grid-${id}`} width={size} height={size} patternUnits="userSpaceOnUse">
        <path d={`M${size} 0H0V${size}`} fill="none" stroke={color} strokeWidth={1} />
      </pattern>
    </defs>
    <rect width={W} height={H} fill={`url(#grid-${id})`} />
  </svg>
);

export const Vignette: React.FC<{strength?: number}> = ({strength = 0.55}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(120% 90% at 50% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: 'none',
    }}
  />
);

export const Backdrop: React.FC<{
  children?: React.ReactNode;
  bg?: string;
  grid?: boolean;
  gridColor?: string;
  gridSize?: number;
  vignette?: number;
  gridId?: string;
}> = ({children, bg = C.bg, grid = true, gridColor, gridSize, vignette = 0.5, gridId = 'main'}) => (
  <AbsoluteFill style={{background: bg, fontFamily: FONT, overflow: 'hidden'}}>
    {grid ? <GridLayer id={gridId} color={gridColor} size={gridSize} /> : null}
    {children}
    {vignette > 0 ? <Vignette strength={vignette} /> : null}
  </AbsoluteFill>
);

/* ---------------- 字幕 / 角标 ---------------- */

export const LowerThird: React.FC<{
  n: number | string;
  title: string;
  sub?: string;
  color?: string;
  start?: number;
}> = ({n, title, sub, color = C.accent, start = 8}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [start, start + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div
      style={{
        position: 'absolute',
        left: PAD,
        top: PAD - 24,
        opacity: p,
        transform: `translateX(${(1 - p) * -28}px)`,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        <div style={{width: 8, height: 46, background: color, borderRadius: 4}} />
        <div>
          <div
            style={{
              fontFamily: MONO,
              fontSize: 22,
              letterSpacing: 2,
              color,
              marginBottom: 6,
            }}
          >
            SHOT {String(n).padStart(2, '0')}
          </div>
          <div style={{fontSize: 46, fontWeight: 600, color: C.ink, letterSpacing: 1}}>{title}</div>
        </div>
      </div>
      {sub ? (
        <div style={{fontSize: 22, color: C.sub, marginTop: 12, marginLeft: 26}}>{sub}</div>
      ) : null}
    </div>
  );
};

export const SourceNote: React.FC<{text?: string; color?: string}> = ({text = BASE_NOTE, color = C.faint}) => (
  <div
    style={{
      position: 'absolute',
      right: PAD,
      bottom: PAD - 56,
      fontSize: 18,
      color,
      letterSpacing: 0.6,
    }}
  >
    {text}
  </div>
);

export const HudChips: React.FC<{
  items: {label: string; value: string; color?: string}[];
  start?: number;
  style?: React.CSSProperties;
}> = ({items, start = 20, style}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute',
        left: PAD,
        bottom: PAD - 56,
        display: 'flex',
        gap: 14,
        ...style,
      }}
    >
      {items.map((it, i) => {
        const p = interpolate(frame, [start + i * 6, start + i * 6 + 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return (
          <div
            key={it.label}
            style={{
              opacity: p,
              transform: `translateY(${(1 - p) * 14}px)`,
              background: C.panel,
              border: `1px solid ${C.line}`,
              borderRadius: 10,
              padding: '10px 18px',
              display: 'flex',
              alignItems: 'baseline',
              gap: 10,
            }}
          >
            <span style={{fontSize: 17, color: C.faint}}>{it.label}</span>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 26,
                fontWeight: 600,
                color: it.color ?? C.ink,
              }}
            >
              {it.value}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/* ---------------- 数字 ---------------- */

export const Counter: React.FC<{
  to: number;
  from?: number;
  start: number;
  end: number;
  decimals?: number;
  suffix?: string;
  color?: string;
  size?: number;
  thousands?: boolean;
}> = ({to, from = 0, start, end, decimals = 0, suffix = '', color = C.ink, size = 96, thousands = true}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eased = 1 - (1 - p) ** 3;
  const v = from + (to - from) * eased;
  const text = thousands
    ? v.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})
    : v.toFixed(decimals);
  return (
    <span style={{fontFamily: MONO, fontSize: size, fontWeight: 700, color, letterSpacing: -1}}>
      {text}
      {suffix}
    </span>
  );
};

/* ---------------- 容器 ---------------- */

export const Panel: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  tone?: 'dark' | 'light';
}> = ({children, style, tone = 'dark'}) => (
  <div
    style={{
      background: tone === 'dark' ? 'rgba(10,17,30,0.72)' : 'rgba(255,255,255,0.86)',
      border: `1px solid ${tone === 'dark' ? C.line : 'rgba(30,38,51,0.14)'}`,
      borderRadius: 16,
      padding: '20px 26px',
      backdropFilter: 'blur(14px)',
      ...style,
    }}
  >
    {children}
  </div>
);

export const Kicker: React.FC<{children: React.ReactNode; color?: string; style?: React.CSSProperties}> = ({
  children,
  color = C.accent,
  style,
}) => (
  <div
    style={{
      fontFamily: MONO,
      fontSize: 20,
      letterSpacing: 3,
      textTransform: 'uppercase',
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

/** 关键结论大字（镜头里用来「把话说死」） */
export const BigStat: React.FC<{
  value: React.ReactNode;
  unit?: string;
  note?: string;
  color?: string;
  align?: 'left' | 'center';
  style?: React.CSSProperties;
}> = ({value, unit, note, color = C.ink, align = 'left', style}) => (
  <div style={{textAlign: align, ...style}}>
    <div style={{display: 'flex', alignItems: 'baseline', gap: 12, justifyContent: align === 'center' ? 'center' : 'flex-start'}}>
      <span style={{fontFamily: MONO, fontSize: 104, fontWeight: 700, color, letterSpacing: -3}}>{value}</span>
      {unit ? <span style={{fontSize: 32, color: C.sub}}>{unit}</span> : null}
    </div>
    {note ? <div style={{fontSize: 22, color: C.sub, marginTop: 8}}>{note}</div> : null}
  </div>
);

/** 地图注记（地名标签，带白描边保证在任何底图上都可读） */
export const MapLabel: React.FC<{
  x: number;
  y: number;
  text: string;
  sub?: string;
  color?: string;
  size?: number;
  align?: 'left' | 'center' | 'right';
  opacity?: number;
}> = ({x, y, text, sub, color = C.ink, size = 26, align = 'center', opacity = 1}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: `translate(${align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0'}, -50%)`,
      textAlign: align,
      opacity,
      whiteSpace: 'nowrap',
    }}
  >
    <div
      style={{
        fontSize: size,
        fontWeight: 600,
        color,
        textShadow: '0 0 6px rgba(0,0,0,0.85), 0 0 18px rgba(0,0,0,0.6)',
      }}
    >
      {text}
    </div>
    {sub ? (
      <div
        style={{
          fontFamily: MONO,
          fontSize: Math.max(14, size * 0.55),
          color: 'rgba(241,245,251,0.72)',
          marginTop: 2,
          textShadow: '0 0 6px rgba(0,0,0,0.85)',
        }}
      >
        {sub}
      </div>
    ) : null}
  </div>
);
