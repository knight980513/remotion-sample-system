import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {lerp, ss} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, GREEN, Tag, win} from './shared';

/* S3 · 九宫格壁画墙（1920–2940，九色鹿）：九格独立游走 → 第5格放大焦点（多变少） */
const CELLS = [
  {c1: '#3a2c18', c2: '#7a5a2a', ch: '鹿', gx: 0, gy: 0},
  {c1: '#1d3a2a', c2: '#3f7a52', ch: '虎', gx: 60, gy: -40},
  {c1: '#2a1d3a', c2: '#5a3f7a', ch: '佛', gx: -50, gy: 50},
  {c1: '#12303f', c2: '#2a6a8f', ch: '山', gx: 50, gy: 60},
  {c1: '#3f2a12', c2: '#a06a2a', ch: '鹿', gx: 0, gy: 0},
  {c1: '#0f2a22', c2: '#2a6a55', ch: '水', gx: -60, gy: -50},
  {c1: '#33141d', c2: '#7a2a3a', ch: '云', gx: 40, gy: -60},
  {c1: '#1d2a3a', c2: '#3f5a7a', ch: '月', gx: -40, gy: 40},
  {c1: '#2d3314', c2: '#6a7a2a', ch: '星', gx: 55, gy: 55},
];
const SUBS: [number, number, string][] = [
  [1950, 2250, '九幅画，九个前世今生：舍身饲虎的王子，跃入火中的白鹿'],
  [2270, 2600, '请看这一格，九色鹿本生，鹿蹄之下是溺水的人心'],
  [2620, 2900, '美，先从一个故事讲起，再铺满整面墙'],
];
export const S03: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 1920, 2940);
  if (o <= 0.01) return null;
  const drift = ss((f - 1940) / 940);
  const focus = ss((f - 2700) / 130); // 第5格放大
  const dimOthers = 1 - ss((f - 2700) / 110);
  const cell = 400;
  const gap = 28;
  const x0 = 960 - ((cell * 3 + gap * 2) / 2);
  const y0 = 540 - ((cell * 3 + gap * 2) / 2) - 20;
  return (
    <AbsoluteFill style={{opacity: o}}>
      {CELLS.map((c, i) => {
        const cx = i % 3;
        const cy = Math.floor(i / 3);
        const isCore = i === 4;
        // 各自游走（裁剪窗口感）
        const px = x0 + cx * (cell + gap) + c.gx * drift;
        const py = y0 + cy * (cell + gap) + c.gy * drift;
        const iz = 1 + 0.18 * drift;
        if (isCore) {
          // 焦点：放大铺满＋归位中心
          const s = lerp(1, 4.4, focus);
          const fx = lerp(px, 960 - (cell * s) / 2, focus);
          const fy = lerp(py, 540 - (cell * s) / 2, focus);
          return (
            <div key={i} style={{position: 'absolute', left: fx, top: fy, width: cell * s, height: cell * s, overflow: 'hidden', borderRadius: 18, boxShadow: '0 20px 60px rgba(0,0,0,0.6)'}}>
              <div style={{position: 'absolute', inset: -60 * s, background: `radial-gradient(circle at 40% 35%, ${c.c2}, ${c.c1} 75%)`}} />
              <div style={{position: 'absolute', left: 0, right: 0, top: '32%', textAlign: 'center', fontFamily: F_PIXEL, fontSize: 150 * s, color: 'rgba(255,250,235,0.92)'}}>{c.ch}</div>
            </div>
          );
        }
        return (
          <div key={i} style={{position: 'absolute', left: px, top: py, width: cell, height: cell, overflow: 'hidden', borderRadius: 18, opacity: dimOthers, boxShadow: '0 14px 40px rgba(0,0,0,0.5)'}}>
            <div style={{position: 'absolute', left: -60 + c.gx * drift * 0.4, top: -60 + c.gy * drift * 0.4, width: cell + 120, height: cell + 120, transform: `scale(${iz})`, background: `radial-gradient(circle at 40% 35%, ${c.c2}, ${c.c1} 75%)`}} />
            <div style={{position: 'absolute', left: 0, right: 0, top: '30%', textAlign: 'center', fontFamily: F_PIXEL, fontSize: 150, color: 'rgba(255,250,235,0.92)'}}>{c.ch}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 118, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 58, color: INK, letterSpacing: 10, opacity: ss((f - 1940) / 26)}}>
        九色鹿 · 本生故事
      </div>
      <SubW subs={SUBS} bottom={64} size={54} />
      <Tag f={f} a={1928} b={2940} no="03" name="九宫格 ＋ 多变少" />
    </AbsoluteFill>
  );
};
