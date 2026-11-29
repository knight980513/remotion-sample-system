import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, backOut} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, YELLOW, Tag, win, polyPoint, Pt} from './shared';

/* S6 · 地图路线＋跟拍（4920–5940，运河北段）：路线生长，相机跟路线走 */
const ROUTE: Pt[] = [[1240, 300], [1300, 470], [1240, 640], [1150, 820]];
const CITIES = [
  {x: 1240, y: 300, name: '北京', sub: '漕粮进京', at: 5160},
  {x: 1300, y: 470, name: '天津', sub: '杨柳青画', at: 5410},
  {x: 1150, y: 820, name: '扬州', sub: '盐商点灯', at: 5650},
];
const SUBS: [number, number, string][] = [
  [4950, 5200, '出北京，向南，第一站通州，漕粮进京的码头，皇粮的国门口'],
  [5220, 5520, '天津杨柳青，年画里的娃娃笑，德州扒鸡香飘过运河'],
  [5540, 5900, '船行水上，城长两岸，一路向南，到扬州点灯'],
];
export const S06: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 4920, 5940);
  if (o <= 0.01) return null;
  const prog = ss((f - 5050) / 700); // 路线 5050–5750
  const tip = polyPoint(ROUTE, prog);
  // 相机跟拍路线点（事件段运动，其余静止）
  const hold = ss((f - 5750) / 150);
  const tx = lerp(tip[0], 960, hold);
  const ty = lerp(tip[1], 560, hold);
  const sc = lerp(lerp(1, 1.25, ss((f - 5050) / 700)), 1, hold);
  const panX = tx - (760 - 960) / sc;
  const panY = ty - (600 - 540) / sc;
  const bgShift = -160 * ss((f - 5050) / 700) * (1 - hold); // 背景反向视差
  const d = `M ${ROUTE[0][0]} ${ROUTE[0][1]} L ${ROUTE[1][0]} ${ROUTE[1][1]} L ${ROUTE[2][0]} ${ROUTE[2][1]} L ${ROUTE[3][0]} ${ROUTE[3][1]}`;
  return (
    <AbsoluteFill style={{opacity: o}}>
      <AbsoluteFill style={{transform: `translate(960px, 540px) scale(${sc}) translate(${-panX}px, ${-panY}px)`, transformOrigin: '0 0'}}>
        {/* 背景水系（反向慢移视差） */}
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', transform: `translateX(${bgShift}px)`}}>
          <g fill="none" stroke="rgba(90,167,255,0.28)" strokeWidth={26} strokeLinecap="round">
            <path d="M 200 100 C 500 300 300 700 600 1000" />
            <path d="M 1700 50 C 1500 350 1750 700 1550 1050" />
          </g>
          <g fill="#16263f" opacity={0.9}>
            <ellipse cx={400} cy={850} rx={220} ry={80} />
            <ellipse cx={1600} cy={200} rx={260} ry={90} />
          </g>
        </svg>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
          <path d={d} fill="none" stroke={YELLOW} strokeWidth={8} strokeLinecap="round" strokeDasharray="20 15" pathLength={1} strokeDashoffset={1 - prog} />
        </svg>
        {CITIES.map((c) => {
          const pop = backOut(clamp01((f - c.at) / 14));
          const lp = ss((f - (c.at + 12)) / 16);
          return (
            <React.Fragment key={c.name}>
              {pop > 0 && (
                <div style={{position: 'absolute', left: c.x - 13, top: c.y - 13, width: 26, height: 26, borderRadius: '50%',
                  background: YELLOW, boxShadow: '0 0 26px rgba(255,211,77,0.9)', transform: `scale(${pop})`}} />
              )}
              {lp > 0 && (
                <div style={{position: 'absolute', left: c.x + 26, top: c.y - 88 + lerp(22, 0, lp), opacity: lp, whiteSpace: 'nowrap'}}>
                  <div style={{fontFamily: F_PIXEL, fontSize: 48, color: INK, letterSpacing: 4, textShadow: '2px 3px 0 rgba(0,0,0,0.85)'}}>{c.name}</div>
                  <div style={{fontFamily: F_PIXEL, fontSize: 34, color: YELLOW, letterSpacing: 4}}>{c.sub}</div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
      <SubW subs={SUBS} bottom={64} size={54} />
      <Tag f={f} a={4928} b={5940} no="06" name="路线跟拍" />
    </AbsoluteFill>
  );
};
