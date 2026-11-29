import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {lerp, ss, kf} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, GREEN, BLUE, YELLOW, hexLerp, Tag, win} from './shared';

/* S4 · 字形 morph＋翻转卡（2940–3900，汉字）：甲骨→篆→隶→楷→翻面释义 */
const GLYPHS = ['甲', '篆', '隶', '楷'];
const STAGE_T = [3050, 3250, 3450, 3650];
const SUBS: [number, number, string][] = [
  [2970, 3230, '三千年前，它被刻在龟甲上，瘦骨嶙峋'],
  [3250, 3450, '统一了度量衡，也统一了它的腰身'],
  [3470, 3650, '隶定楷成，一横一竖站成了今天的样子'],
  [3670, 3870, '反过来看，每一个笔画里都住着一个朝代'],
];
export const S04: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 2940, 3900);
  if (o <= 0.01) return null;
  const radius = kf(f, [[2940, 110], [3050, 110], [3250, 70], [3450, 45], [3650, 26], [3900, 26]]);
  const rot = kf(f, [[2940, 0], [3050, 0], [3250, 30], [3450, 60], [3650, 90], [3900, 90]]);
  const colP = kf(f, [[2940, 0], [3050, 0], [3250, 0.5], [3450, 0.8], [3650, 1], [3900, 1]]);
  const col = colP < 0.5 ? hexLerp(GREEN, BLUE, colP * 2) : hexLerp(BLUE, YELLOW, (colP - 0.5) * 2);
  const flip = ss((f - 3600) / 120); // 翻面 3600–3720
  return (
    <AbsoluteFill style={{opacity: o}}>
      {/* morph 体 */}
      <div
        style={{
          position: 'absolute', left: 480, top: 400, width: 230, height: 230,
          borderRadius: radius, background: col, transform: `rotate(${rot}deg)`,
          boxShadow: '0 14px 44px rgba(0,0,0,0.5)',
        }}
      />
      {/* 字形交叠（clip＋虚化 crossfade，读作 morph） */}
      {GLYPHS.map((g, i) => {
        const t0 = STAGE_T[i];
        const t1 = i < 3 ? STAGE_T[i + 1] : 3920;
        const pin = ss((f - t0) / 26);
        const pout = 1 - ss((f - (t1 - 30)) / 30);
        const op = pin * pout;
        if (op <= 0.01) return null;
        return (
          <div key={g} style={{position: 'absolute', left: 480, top: 400, width: 230, height: 230, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: F_PIXEL, fontSize: 150, color: INK, opacity: op, filter: `blur(${(1 - pin) * 10 + (1 - pout) * 10}px)`,
            transform: `scale(${lerp(1.25, 1, pin) * lerp(1, 0.85, 1 - pout)})`}}>
            {g}
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 480, top: 668, width: 230, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 38, color: DIM, letterSpacing: 4}}>
        甲骨 → 篆 → 隶 → 楷
      </div>
      {/* 翻转卡 */}
      <div style={{position: 'absolute', left: 1090, top: 330, width: 380, height: 500, perspective: '1200px'}}>
        <div style={{position: 'absolute', inset: 0, transform: `rotateY(${flip * 180}deg)`, transformStyle: 'preserve-3d'}}>
          <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', background: '#16233a', border: '3px solid rgba(90,167,255,0.6)', borderRadius: 24,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F_PIXEL, fontSize: 230, color: INK}}>
            楷
          </div>
          <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', background: '#3a2c12', border: '3px solid rgba(255,211,77,0.6)', borderRadius: 24,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18}}>
            <div style={{fontFamily: F_PIXEL, fontSize: 64, color: YELLOW, letterSpacing: 6}}>法度之书</div>
            <div style={{fontFamily: F_PIXEL, fontSize: 36, color: INK, letterSpacing: 4}}>一横一竖皆法度</div>
          </div>
        </div>
      </div>
      <SubW subs={SUBS} bottom={64} size={54} />
      <Tag f={f} a={2948} b={3900} no="04" name="字形 morph ＋ 翻面" />
    </AbsoluteFill>
  );
};
