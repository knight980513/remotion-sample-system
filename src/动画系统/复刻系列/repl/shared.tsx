import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';

/* ============ 复刻系列共享工具 ============ */

// 字体（Windows 系统字体）
export const F_HEAD = '"STZhongsong","华文中宋","STSong","SimSun",serif';
export const F_BODY = '"SimSun","NSimSun",serif';
export const F_SUB = '"Microsoft YaHei","微软雅黑",sans-serif';
export const F_KAI = '"STKaiti","楷体","KaiTi",serif';
export const F_HEI = '"SimHei","黑体","Microsoft YaHei",sans-serif';

// 15fps 阶梯量化（图形元素）
export const gfx = (f: number) => Math.floor(f / 4) * 4;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// 快入慢出
export const voxEase = (t: number): number => {
  const x = clamp01(t);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x < 0.2) return (x / 0.2) * 0.6;
  const p = (x - 0.2) / 0.8;
  return 0.6 + 0.38 * (1 - Math.pow(1 - p, 2.4)) + 0.02 * Math.sin(p * Math.PI) * (1 - p);
};

// 阶梯步进
export const stepped = (p: number, steps: number) =>
  Math.floor(clamp01(p) * steps) / steps;

// 确定性伪随机
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// 区间线性插值（带 clamp）
export const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));

// 噪点纹理 data-uri
export const NOISE_URI = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='220' height='220' filter='url(%23n)' opacity='0.55'/></svg>")`;

/* 字幕轨：[起帧, 止帧, 文本] */
export const SubtitleBand: React.FC<{
  subs: [number, number, string][];
  bottom?: number;
  fontSize?: number;
}> = ({subs, bottom = 44, fontSize = 45}) => {
  const frame = useCurrentFrame();
  const active = subs.find(([t0, t1]) => frame >= t0 && frame < t1);
  if (!active) return null;
  const [t0, t1, text] = active;
  const enter = voxEase((gfx(frame) - t0) / 9);
  const exit = clamp01((t1 - frame) / 8);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom,
        zIndex: 80,
        display: 'flex',
        justifyContent: 'center',
        opacity: Math.min(enter < 1 ? enter : 1, exit),
        transform: `translateY(${(1 - enter) * 16}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(8,8,10,0.52)',
          padding: '9px 32px',
          borderRadius: 6,
          fontFamily: F_SUB,
          fontSize,
          fontWeight: 700,
          color: '#fff',
          letterSpacing: 2.5,
          textShadow: '0 0 7px rgba(0,0,0,0.9), 0 2px 2px #000',
          WebkitTextStroke: '0.8px #000',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </div>
  );
};

/* 颗粒 / 暗角 / 扫描线 */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.09}) => {
  const frame = useCurrentFrame();
  const j = Math.floor(frame / 3);
  return (
    <AbsoluteFill
      style={{
        zIndex: 97,
        pointerEvents: 'none',
        opacity,
        mixBlendMode: 'overlay',
        backgroundImage: NOISE_URI,
        backgroundSize: '220px 220px',
        transform: `translate(${(rand(j) - 0.5) * 7}px, ${(rand(j + 99) - 0.5) * 7}px)`,
      }}
    />
  );
};

export const Vignette: React.FC<{strength?: number}> = ({strength = 0.44}) => (
  <AbsoluteFill
    style={{
      zIndex: 96,
      pointerEvents: 'none',
      background: `radial-gradient(120% 105% at 50% 46%, transparent 56%, rgba(0,0,0,${strength}) 100%)`,
    }}
  />
);

export const PaperMultiply: React.FC = () => (
  <AbsoluteFill
    style={{
      zIndex: 94,
      pointerEvents: 'none',
      mixBlendMode: 'multiply',
      opacity: 0.08,
      background: `
        repeating-linear-gradient(0deg, rgba(76,58,24,0.05) 0 1px, transparent 1px 58px),
        repeating-linear-gradient(90deg, rgba(76,58,24,0.04) 0 1px, transparent 1px 72px),
        radial-gradient(circle at 1px 1px, rgba(35,24,7,0.07) 1px, transparent 1.1px)
      `,
      backgroundSize: '58px 58px, 72px 72px, 9px 9px',
    }}
  />
);
