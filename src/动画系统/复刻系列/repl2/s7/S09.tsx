import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, backOut} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, GREEN, YELLOW, Tag, win} from './shared';

/* S9 · 活字 MG 循环＋翻牌＋typo＋笔画（7860–8880）：敲击循环→聚合为印 */
const TYPES = ['毕', '昇', '活', '字', '印', '刷', '术', '传', '千', '秋', '万', '卷', '墨', '香', '宋', '韵'];
const GX = 500;
const GY = 280;
const CELL = 130;
const STROKES = [
  'M 350 30 q 8 12 0 22',
  'M 180 70 C 300 62 420 66 520 74',
  'M 350 70 L 350 185 q 0 12 -14 14',
  'M 340 105 C 285 140 245 170 212 202',
  'M 362 112 C 420 150 462 176 502 196',
];
const SUBS: [number, number, string][] = [
  [7890, 8120, '毕昇把汉字拆成单字，一个一个敲进历史，一版印千册千册印万卷'],
  [8140, 8420, '印是为了传，传是为了承，点横竖撇捺，永字八法一字即全部'],
  [8440, 8840, '万个活字来来去去，最后都落成这一个印'],
];
export const S09: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 7860, 8880);
  if (o <= 0.01) return null;
  const conv = ss((f - 8650) / 150); // 聚合（多变少）8650–8800
  const bigOp = ss((f - 8720) / 60) * (1 - ss((f - 8840) / 36));
  const count = Math.round(100000 * ss((f - 7900) / 700));
  return (
    <AbsoluteFill style={{opacity: o}}>
      {/* 活字盘 */}
      {TYPES.map((ch, i) => {
        const cx = i % 4;
        const cy = Math.floor(i / 4);
        const bx = GX + cx * CELL;
        const by = GY + cy * CELL;
        const loop = f < 8650 ? -22 * Math.abs(Math.sin((f - 7880) * 0.12 + i * 0.7)) : 0;
        const x = lerp(bx, 960 - 55, conv);
        const y = lerp(by + loop, 470 - 55, conv);
        const fade = 1 - ss((f - 8780) / 70);
        return (
          <div key={ch} style={{position: 'absolute', left: x, top: y, width: 110, height: 110, borderRadius: 14,
            background: 'linear-gradient(180deg, #33415c, #1a2438)', border: '2px solid rgba(150,180,220,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: F_PIXEL, fontSize: 64, color: INK, opacity: fade,
            boxShadow: '0 8px 20px rgba(0,0,0,0.5)', transform: `scale(${lerp(1, 1.6, conv)})`}}>
            {ch}
          </div>
        );
      })}
      {/* 聚合大印 */}
      {bigOp > 0.01 && (
        <div style={{position: 'absolute', left: 960 - 130, top: 470 - 130, width: 260, height: 260, borderRadius: 40,
          background: 'linear-gradient(180deg, #a33c2a, #7a2a1c)', border: '4px solid rgba(255,220,180,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: F_PIXEL, fontSize: 170, color: '#ffe9c8', opacity: bigOp,
          transform: `scale(${backOut(clamp01((f - 8720) / 22))})`, boxShadow: '0 0 70px rgba(210,80,40,0.55)'}}>
          印
        </div>
      )}
      {/* 印数翻牌 */}
      <div style={{position: 'absolute', left: 1230, top: 300, fontFamily: F_PIXEL}}>
        <div style={{fontSize: 40, color: DIM, letterSpacing: 6}}>印数</div>
        <div style={{fontSize: 96, color: YELLOW, letterSpacing: 4, textShadow: '0 0 26px rgba(255,211,77,0.4)'}}>
          {count.toLocaleString('en-US')}
        </div>
      </div>
      {/* 三字对飞 */}
      {['印', '传', '承'].map((w, i) => {
        const p = ss((f - (7950 + i * 60)) / 22);
        if (p <= 0) return null;
        const dir = i % 2 === 0 ? -1 : 1;
        return (
          <div key={w} style={{position: 'absolute', left: 1230 + lerp(420 * dir, 0, p), top: 500 + i * 120,
            fontFamily: F_PIXEL, fontSize: 100, color: i === 2 ? YELLOW : INK, letterSpacing: 8, opacity: p,
            textShadow: '3px 4px 0 rgba(0,0,0,0.85)'}}>
            {w}
          </div>
        );
      })}
      {/* 永字八法 */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 762, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 36, color: DIM, letterSpacing: 6, opacity: ss((f - 8080) / 24)}}>
        永字八法 · 笔笔有来历
      </div>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
        <g transform="translate(620,730) scale(0.85)" fill="none" stroke={GREEN} strokeWidth={10} strokeLinecap="round">
          {STROKES.map((d, i) => {
            const p = ss((f - (8100 + i * 95)) / 85);
            if (p <= 0) return null;
            return <path key={i} d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} style={{filter: 'drop-shadow(0 0 10px rgba(53,217,164,0.6))'}} />;
          })}
        </g>
      </svg>
      <SubW subs={SUBS} bottom={64} size={50} />
      <Tag f={f} a={7868} b={8880} no="09" name="活字循环 ＋ 翻牌" />
    </AbsoluteFill>
  );
};
