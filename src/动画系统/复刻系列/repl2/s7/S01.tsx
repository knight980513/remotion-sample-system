import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {lerp, ss} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, GREEN, Tag, win} from './shared';

/* S1 · 开场推镜＋打字机（0–960，运河）：鸟瞰长卷推入，标题打出 */
export const S01: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 0, 960, 10, 40);
  if (o <= 0.01) return null;
  const push = lerp(0.85, 1.1, ss(f / 900));
  const zin = ss((f - 30) / 40);
  const typed = '运河中国'.slice(0, Math.floor((f - 120) / 7) + 1);
  const line = ss((f - 220) / 60);
  const sub = ss((f - 420) / 30);
  const SUBS: [number, number, string][] = [
    [40, 300, '从燕山脚下出发，一条人工开凿的河，向南流过两千五百年'],
    [320, 600, '它叫京杭大运河，世界上里程最长、开凿最早的人工河'],
    [620, 900, '两千七百公里，贯通五大水系，接下来，我们顺流而下'],
  ];
  return (
    <AbsoluteFill style={{opacity: o}}>
      {/* 长卷：宽波浪带推镜 */}
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '960px 620px'}}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
          <defs>
            <linearGradient id="s7river" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d3a5f" />
              <stop offset="100%" stopColor="#0e1c33" />
            </linearGradient>
          </defs>
          <path d="M -100 620 C 400 560 700 700 1100 640 S 1700 560 2050 640 L 2050 1080 L -100 1080 Z" fill="url(#s7river)" />
          <path d="M -100 620 C 400 560 700 700 1100 640 S 1700 560 2050 640" fill="none" stroke="rgba(120,190,255,0.5)" strokeWidth={5} />
          <g stroke="rgba(120,190,255,0.22)" strokeWidth={3}>
            <path d="M -100 700 C 400 650 700 770 1100 720 S 1700 650 2050 720" fill="none" />
            <path d="M -100 790 C 400 745 700 850 1100 810 S 1700 745 2050 810" fill="none" />
          </g>
        </svg>
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center',
          fontFamily: F_PIXEL, fontSize: 150, color: INK, letterSpacing: 26,
          opacity: zin, transform: `scale(${lerp(1.5, 1, zin)})`,
          textShadow: '0 8px 40px rgba(0,0,0,0.85)',
        }}
      >
        {typed}
      </div>
      <div style={{position: 'absolute', left: 960 - 300 * line, top: 540, width: 600 * line, height: 4, background: GREEN, boxShadow: '0 0 18px rgba(53,217,164,0.8)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 590, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 44, color: DIM, letterSpacing: 8, opacity: sub}}>
        世界上里程最长的人工运河
      </div>
      <SubW subs={SUBS} bottom={64} size={54} />
      <Tag f={f} a={8} b={960} no="01" name="推镜 ＋ 打字机" />
    </AbsoluteFill>
  );
};
