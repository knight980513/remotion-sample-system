import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, backOut} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, GREEN, Tag, win} from './shared';

/* S10 · 收官演绎（8880–9900）：圆环＋字母 cascade＋白闪＋主题快闪 */
const RECAP = ['运河', '敦煌', '节气', '汉字'];
const SUBS: [number, number, string][] = [
  [8910, 9180, '河还是那条河，字还是那些字，看过山河看过星空'],
  [9200, 9500, '看过时间，看过文字，万象更新，下一个故事下一条河'],
];
export const S10: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 8880, 9900, 10, 1);
  if (o <= 0.01) return null;
  const prog = ss((f - 8900) / 70);
  const flash = f >= 9150 && f <= 9164 ? Math.sin(((f - 9150) / 14) * Math.PI) * 0.5 : 0;
  const sub = ss((f - 9580) / 30);
  return (
    <AbsoluteFill style={{opacity: o}}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
        <circle cx={960} cy={430} r={150} fill="none" stroke={GREEN} strokeWidth={12} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog} strokeLinecap="round" />
      </svg>
      {/* 主题快闪（缩放定位串烧） */}
      {RECAP.map((w, i) => {
        const t0 = 9200 + i * 70;
        const p = backOut(clamp01((f - t0) / 16));
        const out = 1 - ss((f - (t0 + 44)) / 14);
        if (p <= 0 || out <= 0) return null;
        return (
          <div key={w} style={{position: 'absolute', left: 0, right: 0, top: 600, textAlign: 'center',
            fontFamily: F_PIXEL, fontSize: 130, color: INK, letterSpacing: 20,
            transform: `scale(${lerp(1.6, 1, Math.min(1, p))})`, opacity: out,
            textShadow: '4px 5px 0 rgba(0,0,0,0.85)'}}>
            {w}
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', gap: 26, opacity: ss((f - 9480) / 20)}}>
        {'万象更新'.split('').map((ch, i) => {
          const p = backOut(clamp01((f - (9490 + i * 9)) / 18));
          if (p <= 0) return null;
          return (
            <span key={i} style={{fontFamily: F_PIXEL, fontSize: 110, color: INK, letterSpacing: 6, transform: `scale(${p})`, textShadow: '3px 4px 0 rgba(0,0,0,0.85)'}}>
              {ch}
            </span>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 42, color: DIM, letterSpacing: 8, opacity: sub}}>
        推镜 · 视差 · 变形 · 巡游 · 揭示 · 循环 —— 全片手法
      </div>
      <SubW subs={SUBS} bottom={64} size={54} />
      {flash > 0 && <AbsoluteFill style={{backgroundColor: '#fff', opacity: flash}} />}
      <Tag f={f} a={8888} b={9900} no="10" name="收官 ＋ 快闪" />
    </AbsoluteFill>
  );
};
