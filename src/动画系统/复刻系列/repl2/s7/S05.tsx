import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {lerp, ss} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, GREEN, hexLerp, Tag, win} from './shared';

/* S5 · 节气圆环旋转木马＋季节变色（3900–4920）：24 节气环转，当令弹出 */
const TERMS = ['立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒'];
const TERM_SUB = ['东风解冻', '雨水花开', '春雷惊蛰', '昼夜平分', '清明踏青', '雨生百谷', '夏天伊始', '麦粒渐满', '有芒可种', '白昼最长', '暑气渐盛', '一年最热',
  '秋天伊始', '暑气渐止', '鸿雁来宾', '昼夜再平', '寒露凝霜', '初霜降临', '冬藏之始', '地寒未雪', '大雪纷飞', '白昼最短', '岁末小寒', '一年最冷'];
const SEASONS = ['#2f8f5f', '#c0392b', '#d4a017', '#7fa8c9'];
const SUBS: [number, number, string][] = [
  [3930, 4200, '时间在中国，是圆的，一年二十四站，站站不落空'],
  [4220, 4520, '夏至这一站，白昼最长，蝉鸣最密，影子最短'],
  [4540, 4880, '春绿夏赤秋金冬玄，古人把一年过成了四季分明的颜色'],
];
export const S05: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 3900, 4920);
  if (o <= 0.01) return null;
  const rot = lerp(-25, 55, ss((f - 3950) / 920)); // 整环缓转 80°
  const cx = 960;
  const cy = 540;
  const rx = 640;
  const ry = 290;
  // 当令＝离顶部最近
  let best = 0;
  let bestD = 1e9;
  TERMS.forEach((_, i) => {
    const a = (i * 15 + rot - 90) * (Math.PI / 180);
    const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  const p = (f - 3900) / 1020;
  const season = p < 1 / 3 ? hexLerp(SEASONS[0], SEASONS[1], p * 3) : p < 2 / 3 ? hexLerp(SEASONS[1], SEASONS[2], (p - 1 / 3) * 3) : hexLerp(SEASONS[2], SEASONS[3], (p - 2 / 3) * 3);
  return (
    <AbsoluteFill style={{opacity: o}}>
      <AbsoluteFill style={{background: `radial-gradient(90% 90% at 50% 50%, ${season}26, transparent 70%)`}} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={3} />
      </svg>
      {TERMS.map((t, i) => {
        const a = ((i * 15 + rot) * Math.PI) / 180;
        const x = cx + rx * Math.cos(a);
        const y = cy + ry * Math.sin(a);
        const isBest = i === best;
        return (
          <div
            key={t}
            style={{
              position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)',
              fontFamily: F_PIXEL, fontSize: isBest ? 54 : 32,
              color: isBest ? GREEN : 'rgba(238,242,247,0.75)', letterSpacing: 4,
              textShadow: isBest ? '0 0 22px rgba(53,217,164,0.7)' : '2px 2px 0 rgba(0,0,0,0.7)',
              whiteSpace: 'nowrap',
            }}
          >
            {t}
          </div>
        );
      })}
      {/* 当令详卡 */}
      <div key={best} style={{position: 'absolute', left: cx - 260, top: cy - 110, width: 520, textAlign: 'center'}}>
        <div style={{fontFamily: F_PIXEL, fontSize: 120, color: INK, letterSpacing: 12, textShadow: '3px 4px 0 rgba(0,0,0,0.85)'}}>
          {TERMS[best]}
        </div>
        <div style={{fontFamily: F_PIXEL, fontSize: 40, color: GREEN, letterSpacing: 6, marginTop: 8}}>
          {TERM_SUB[best]}
        </div>
      </div>
      <SubW subs={SUBS} bottom={64} size={54} />
      <Tag f={f} a={3908} b={4920} no="05" name="旋转木马 ＋ 季节 morph" />
    </AbsoluteFill>
  );
};
