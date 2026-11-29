import React from 'react';
import {AbsoluteFill} from 'remotion';
import {clamp01, lerp, ss} from '../../repl/kit';
import {F_PIXEL} from '../kit2';

/* 《万象》共享层：调色 / 小工具 / 覆膜 / 幕签 / 过桥点 */

export const INK = '#eef2f7';
export const DIM = '#9fb4d8';
export const GREEN = '#35d9a4';
export const BLUE = '#5aa7ff';
export const YELLOW = '#ffd34d';
export const RED = '#e2492f';

export const hexLerp = (a: string, b: string, t: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
};

/* 确定性伪随机 0..1 */
export const hash = (i: number): number => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* 窗口不透明度（进出各缓） */
export const win = (f: number, a: number, b: number, ip = 14, op = 18): number =>
  ss((f - a) / ip) * (1 - ss((f - (b - op)) / op));

/* 三次贝塞尔取点 */
export type Pt = [number, number];
export const cubic = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};

/* 折线等参取点（路线跟拍用） */
export const polyPoint = (pts: Pt[], t: number): Pt => {
  const tt = clamp01(t);
  const segs: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segs.push(L);
    total += L;
  }
  let d = tt * total;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i] || i === segs.length - 1) {
      const k = segs[i] === 0 ? 0 : d / segs[i];
      return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
    }
    d -= segs[i];
  }
  return pts[pts.length - 1];
};

/* 全片覆膜：颗粒 ＋ 暗角（静态，零逐帧开销） */
const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='240' height='240' filter='url(%23n)' opacity='0.5'/></svg>")`;
export const Grain: React.FC = () => (
  <>
    <AbsoluteFill style={{opacity: 0.14, mixBlendMode: 'overlay', backgroundImage: NOISE, backgroundSize: '240px 240px'}} />
    <AbsoluteFill style={{background: 'radial-gradient(120% 100% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)', pointerEvents: 'none'}} />
  </>
);

/* 左上幕签 */
export const Tag: React.FC<{f: number; a: number; b: number; no: string; name: string}> = ({f, a, b, no, name}) => {
  const op = win(f, a, b);
  if (op <= 0.01) return null;
  return (
    <div style={{position: 'absolute', left: 56, top: 44, opacity: op, fontFamily: F_PIXEL, zIndex: 90}}>
      <span style={{fontSize: 34, color: GREEN, letterSpacing: 4}}>{no}</span>
      <span style={{fontSize: 34, color: DIM, letterSpacing: 6, marginLeft: 18}}>{name}</span>
    </div>
  );
};

/* 幕间过桥 morph 点：位置＋半径＋淡入淡出（位置姿态平滑转换的基本单元） */
export const MorphDot: React.FC<{
  f: number; a: number; b: number;
  x0: number; y0: number; r0: number;
  x1: number; y1: number; r1: number;
  color?: string;
}> = ({f, a, b, x0, y0, r0, x1, y1, r1, color = YELLOW}) => {
  if (f < a || f > b) return null;
  const e = ss((f - a) / (b - a));
  const op = ss((f - a) / 8) * (1 - ss((f - (b - 8)) / 8));
  if (op <= 0.01) return null;
  const x = lerp(x0, x1, e);
  const y = lerp(y0, y1, e);
  const r = lerp(r0, r1, e);
  return (
    <div
      style={{
        position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2,
        borderRadius: '50%', background: color, opacity: op,
        boxShadow: `0 0 40px ${color}`, zIndex: 80,
      }}
    />
  );
};
