import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {lerp, ss} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, GREEN, YELLOW, Tag, win} from './shared';

/* S7 · 一镜到底长卷＋站点轮播＋抽拉条（5940–6900，漕运）：长卷滚动，四站淡入 */
const STOPS = [
  {x: 720, ch: '沧', name: '沧州', line: '铁狮子蹲岸，看运河一千年', at: 6080},
  {x: 2160, ch: '临', name: '临清', line: '明朝税银，在此上岸', at: 6280},
  {x: 3600, ch: '济', name: '济宁', line: '南北漕运的心脏', at: 6480},
  {x: 5040, ch: '扬', name: '扬州', line: '盐商点灯，瘦西湖亮', at: 6680},
];
const SUBS: [number, number, string][] = [
  [5970, 6250, '船过沧州，铁狮子还在岸上蹲着，看了运河一千年'],
  [6270, 6550, '临清钞关，明朝的税银在这里上岸，济宁是南北漕运的心脏'],
  [6570, 6860, '到扬州，盐商的灯把瘦西湖点亮，一卷展开半部运河史'],
];
export const S07: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 5940, 6900);
  if (o <= 0.01) return null;
  const e = ss((f - 5960) / 880); // 长卷 5960–6840
  const sx = lerp(0, -3840, e);
  return (
    <AbsoluteFill style={{opacity: o}}>
      {/* 长条（3 倍宽，一镜滚动） */}
      <div style={{position: 'absolute', left: sx, top: 0, width: 5760, height: 1080}}>
        <svg width={5760} height={1080} viewBox="0 0 5760 1080" style={{position: 'absolute'}}>
          <path d="M 0 640 C 900 580 1500 700 2400 640 S 4200 580 5760 640" fill="none" stroke="rgba(90,167,255,0.5)" strokeWidth={10} />
          <path d="M 0 760 C 900 710 1500 810 2400 760 S 4200 710 5760 760" fill="none" stroke="rgba(90,167,255,0.22)" strokeWidth={6} />
        </svg>
        {STOPS.map((s) => {
          const p = ss((f - s.at) / 26) * (1 - ss((f - (s.at + 220)) / 30));
          if (p <= 0.01) return null;
          return (
            <div key={s.name} style={{position: 'absolute', left: s.x - 200, top: 300, width: 400, textAlign: 'center', opacity: p}}>
              <div style={{fontFamily: F_PIXEL, fontSize: 190, color: INK, lineHeight: 1, textShadow: '4px 5px 0 rgba(0,0,0,0.85)'}}>{s.ch}</div>
              <div style={{fontFamily: F_PIXEL, fontSize: 56, color: YELLOW, letterSpacing: 8, marginTop: 10}}>{s.name}</div>
              <div style={{fontFamily: F_PIXEL, fontSize: 34, color: DIM, letterSpacing: 3, marginTop: 8, whiteSpace: 'nowrap'}}>{s.line}</div>
            </div>
          );
        })}
      </div>
      {/* 抽拉进度条 */}
      <div style={{position: 'absolute', left: 360, right: 360, bottom: 190, height: 8, background: 'rgba(255,255,255,0.18)', borderRadius: 4}}>
        <div style={{position: 'absolute', inset: 0, background: GREEN, borderRadius: 4, transformOrigin: 'left center', transform: `scaleX(${e})`, boxShadow: '0 0 16px rgba(53,217,164,0.7)'}} />
      </div>
      <SubW subs={SUBS} bottom={64} size={54} />
      <Tag f={f} a={5948} b={6900} no="07" name="一镜长卷 ＋ 抽拉" />
    </AbsoluteFill>
  );
};
