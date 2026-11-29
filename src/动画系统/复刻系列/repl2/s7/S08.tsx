import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, backOut} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, GREEN, YELLOW, Tag, win} from './shared';

/* S8 · 图层揭示＋圈画＋脉冲＋星火（6900–7860，壁画修复） */
const SUBS: [number, number, string][] = [
  [6930, 7200, '一千年的烟火，把颜色熏成了黑色，修复师的棉签擦过去'],
  [7220, 7500, '底下是盛唐的青绿，看这里，九色鹿的眼睛，画龙点睛的睛'],
  [7520, 7820, '有些目光，穿越千年，还在发光'],
];
const SPARKS = Array.from({length: 12}, (_, i) => (i * 30 * Math.PI) / 180);
export const S08: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 6900, 7860);
  if (o <= 0.01) return null;
  const peel = ss((f - 6950) / 200); // 表层自下而上剥落
  const draw = ss((f - 7200) / 130); // 圈画
  const redraw = ss((f - 7340) / 70); // 重播描一遍
  const pulse = 1 + 0.5 * Math.sin(ss((f - 7420) / 60) * Math.PI); // 单次脉冲
  const pulseOp = f >= 7420 && f <= 7480 ? 1 : 0;
  const sparkP = ss((f - 7480) / 120); // 星火迸溅（少变多）
  const ex = 1110;
  const ey = 480;
  return (
    <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', left: 660, top: 170, fontFamily: F_PIXEL, fontSize: 56, color: INK, letterSpacing: 10, opacity: ss((f - 6920) / 24)}}>
        壁画修复 · 剥落见真容
      </div>
      {/* 底稿（盛唐青绿） */}
      <div style={{position: 'absolute', left: 660, top: 260, width: 900, height: 560, borderRadius: 20, overflow: 'hidden',
        background: 'radial-gradient(circle at 55% 45%, #3f8f6a, #173a2c 70%, #0b1f17)'}}>
        <svg width={900} height={560} viewBox="0 0 900 560" style={{position: 'absolute'}}>
          <g fill="none" stroke="rgba(240,230,200,0.85)" strokeWidth={7} strokeLinecap="round">
            <path d="M 300 380 Q 400 300 450 320 Q 500 300 520 220 Q 560 260 600 250" />
            <circle cx={450} cy={210} r={26} />
            <path d="M 200 460 Q 450 420 700 460" />
          </g>
          <ellipse cx={450} cy={210} rx={60} ry={44} fill="rgba(240,230,200,0.25)" />
        </svg>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 26, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 36, color: 'rgba(240,230,200,0.9)', letterSpacing: 6}}>
          九色鹿本生 · 底稿
        </div>
      </div>
      {/* 斑驳表层（静态噪点罩面，自下而上剥落揭示） */}
      <div style={{position: 'absolute', left: 660, top: 260, width: 900, height: 560, borderRadius: 20, overflow: 'hidden',
        clipPath: `inset(0 0 ${peel * 100}% 0)`, background: '#141210'}}>
        <svg width={900} height={560} viewBox="0 0 900 560" style={{position: 'absolute', opacity: 0.5}}>
          <filter id="s7mottle">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="3" seed="11" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.13  0 0 0 0 0.1  0 0 0 0.9 0" />
          </filter>
          <rect width={900} height={560} filter="url(#s7mottle)" />
        </svg>
      </div>
      {/* 圈画（画两遍＝重播强调） */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
        <circle cx={ex} cy={ey} r={120} fill="none" stroke={YELLOW} strokeWidth={9} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} strokeLinecap="round"
          style={{filter: 'drop-shadow(0 0 14px rgba(255,211,77,0.8))'}} />
        <circle cx={ex} cy={ey} r={120} fill="none" stroke="#fff" strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - redraw} strokeLinecap="round" opacity={0.85} />
      </svg>
      {/* 脉冲辉光 */}
      {pulseOp > 0 && (
        <div style={{position: 'absolute', left: ex - 90 * pulse, top: ey - 90 * pulse, width: 180 * pulse, height: 180 * pulse,
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,240,200,0.9), transparent 70%)'}} />
      )}
      {/* 星火迸溅 */}
      {SPARKS.map((a, i) => {
        if (sparkP <= 0 || sparkP >= 1) return null;
        const d = 260 * sparkP;
        const x = ex + Math.cos(a) * d;
        const y = ey + Math.sin(a) * d;
        return (
          <div key={i} style={{position: 'absolute', left: x - 7, top: y - 7, width: 14, height: 14, borderRadius: '50%',
            background: '#ffe9b8', boxShadow: '0 0 16px rgba(255,220,150,0.9)', opacity: 1 - sparkP}} />
        );
      })}
      {/* 修复笔 */}
      <div style={{position: 'absolute', left: 1560, top: 700 + lerp(60, 0, ss((f - 6930) / 60)), fontFamily: F_PIXEL, fontSize: 36, color: DIM, letterSpacing: 4, opacity: ss((f - 6930) / 24)}}>
        棉签 → 青绿
      </div>
      <SubW subs={SUBS} bottom={64} size={54} />
      <Tag f={f} a={6908} b={7860} no="08" name="揭示 ＋ 圈画" />
    </AbsoluteFill>
  );
};
