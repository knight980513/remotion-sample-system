import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, kf} from '../repl/kit';
import {FontInjector, F_PIXEL, GrungeBg, SubW, Wm, type SubEntry} from './kit2';

/* ============================================================
   Repl2S2 — 复刻：折线竞赛（各国发电总量）
   逐帧校对版：
   · 图表仅占画面中部（终态 x[451,1472] y[217,818]）
   · 开场即 3.2x 特写跟拍中国线笔尖（1992 年起），笔尖保持在
     画面 (0.45-0.55W, 0.36-0.45H)，随爬升缓慢放大到 3.6x
   · 各国折线分时绘制：中国全程、美国 5.5s 起、欧盟/印度/
     俄罗斯在拉远阶段依次扫入
   · 10.1万亿 标签 3.4s 从上方落下并跟随笔尖，拉远时归位到
     右侧标签列；美国标签 8.1s 出现；其余在拉远中依次出现
   · 9.3-12.2s 平滑拉远 → 12.2s 标题+数据来源滑入
   ============================================================ */

export const REPL2_S2_DURATION = 910;

const Y0 = 1985;
const Y1 = 2026;
const PX0 = 451;
const PXY = 24.9; // px / 年
const PY0 = 818; // 0 Twh
const K_V = 0.057; // px / Twh

const xOf = (yr: number) => PX0 + (yr - Y0) * PXY;
const yOf = (v: number) => PY0 - v * K_V;

type Pt = [number, number];
const valAt = (pts: Pt[], yr: number): number => {
  if (yr <= pts[0][0]) return pts[0][1];
  const last = pts[pts.length - 1];
  if (yr >= last[0]) return last[1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, v0] = pts[i];
    const [x1, v1] = pts[i + 1];
    if (yr >= x0 && yr <= x1) return lerp(v0, v1, (yr - x0) / (x1 - x0));
  }
  return last[1];
};
const polyOf = (pts: Pt[]) => pts.map(([yr, v], i) => `${i === 0 ? 'M' : 'L'} ${xOf(yr)} ${yOf(v)}`).join(' ');

const CHINA: Pt[] = [
  [1985, 420], [1988, 500], [1991, 620], [1995, 1050], [1998, 1230], [2001, 1500],
  [2004, 2260], [2007, 3450], [2009, 3750], [2011, 4850], [2014, 5850], [2016, 6250],
  [2018, 7250], [2020, 7950], [2022, 9150], [2023, 9550], [2024, 9850], [2026, 10100],
];
const USA: Pt[] = [
  [1985, 3250], [1988, 3450], [1991, 3650], [1994, 3850], [1997, 3950], [2000, 4050],
  [2003, 4050], [2006, 4300], [2009, 4200], [2012, 4350], [2015, 4450], [2018, 4400],
  [2021, 4450], [2023, 4600], [2026, 4400],
];
const EU: Pt[] = [
  [1985, 2650], [1990, 2950], [1995, 3100], [2000, 3250], [2005, 3350], [2008, 3400],
  [2011, 3300], [2014, 3250], [2017, 3300], [2020, 2950], [2023, 2900], [2026, 2800],
];
const INDIA: Pt[] = [
  [1985, 300], [1990, 380], [1995, 470], [2000, 580], [2005, 750], [2010, 980],
  [2015, 1300], [2019, 1600], [2022, 1750], [2026, 2000],
];
const RUSSIA: Pt[] = [
  [1985, 1300], [1990, 1550], [1994, 1300], [1998, 1100], [2002, 1150], [2006, 1250],
  [2010, 1300], [2014, 1350], [2018, 1400], [2022, 1350], [2026, 1200],
];

/* 各线绘制窗口（帧） */
const RACE_END = 560;
const DRAW: Record<string, [number, number]> = {
  china: [0, RACE_END],
  usa: [330, 640],
  eu: [560, 700],
  india: [590, 730],
  russia: [620, 760],
};
const drawT = (key: string, f: number): number => {
  const [a, b] = DRAW[key];
  return lerp(key === 'china' ? 1992 : Y0, Y1, ss(clamp01((f - a) / (b - a))));
};

/* 相机路径：贴线飞行——机心在笔尖稍前上方，笔尖稳定在画面
   (0.33-0.55W, 0.2-0.47H)，0 轴与年份始终在画面下半部入画 */
const RACE_KEYS: [number, number][] = [
  [0, 1992], [60, 1994.2], [120, 1997], [180, 2001], [240, 2006.5],
  [300, 2011.5], [360, 2015.5], [420, 2019.2], [480, 2022.5], [530, 2025], [RACE_END, Y1],
];
const tipAt = (yr: number): [number, number] => [xOf(yr), yOf(valAt(CHINA, yr))];
const camKeysAt = (idx: 1 | 2): [number, number][] =>
  RACE_KEYS.map(([fr, yr]) => {
    const [tx, ty] = tipAt(yr);
    const p = fr / RACE_END;
    const s = lerp(3.4, 3.6, p);
    const ox = lerp(96, 20, p);
    const oy = lerp(9, 70, p);
    return [fr, idx === 1 ? tx + ox : ty + oy] as [number, number];
  });

const CAM_S: [number, number][] = [
  ...RACE_KEYS.map(([fr]): [number, number] => [fr, lerp(3.4, 3.6, fr / RACE_END)]),
  [RACE_END, 3.6],
  [730, 1.0],
  [910, 1.0],
];
const CAM_X: [number, number][] = [...camKeysAt(1), [RACE_END, tipAt(Y1)[0] + 20], [730, 963], [910, 963]];
const CAM_Y: [number, number][] = [...camKeysAt(2), [RACE_END, tipAt(Y1)[1] + 70], [730, 531], [910, 531]];

type LineDef = {
  key: string;
  pts: Pt[];
  color: string;
  width: number;
  value: string;
  name: string;
  labelAt: number; // 标签出现帧
  colY: number; // 右侧标签列 value 中心 y
};

const LINES: LineDef[] = [
  {key: 'russia', pts: RUSSIA, color: '#5d7a2c', width: 5, value: '1.2万亿', name: '俄罗斯', labelAt: 678, colY: 755},
  {key: 'india', pts: INDIA, color: '#6c8830', width: 5, value: '2万亿', name: '印度', labelAt: 624, colY: 685},
  {key: 'eu', pts: EU, color: '#7f9c3a', width: 5, value: '2.8万亿', name: '欧盟', labelAt: 744, colY: 600},
  {key: 'usa', pts: USA, color: '#9ab544', width: 5, value: '4.4万亿', name: '美国', labelAt: 486, colY: 497},
  {key: 'china', pts: CHINA, color: '#35d9a4', width: 8, value: '10.1万亿', name: '中国', labelAt: 204, colY: 172},
];

const COL_X = 1718;

/* 标签（含拖影）：中国标签先跟笔尖后归列，其余固定在右侧列 */
const GhostLabel: React.FC<{line: LineDef; f: number}> = ({line, f}) => {
  if (f < line.labelAt) return null;
  const isChina = line.key === 'china';
  const follow = isChina && f < 560;
  const mix = isChina ? ss(clamp01((f - 560) / 140)) : 1;
  const [tx, ty] = tipAt(valAt2Yr(f));
  const px = follow || mix < 1 ? lerp(tx, COL_X, mix) : COL_X;
  const py = follow || mix < 1 ? lerp(ty - 34, line.colY, mix) : line.colY;
  const pin = ss(clamp01((f - line.labelAt) / 12));
  const drop = isChina ? lerp(-90, 0, pin) : lerp(-30, 0, pin);

  const posAt = (lag: number): [number, number] => {
    const ff = Math.max(0, f - lag);
    const m2 = isChina ? ss(clamp01((ff - 560) / 140)) : 1;
    const [tx2, ty2] = tipAt(valAt2Yr(ff));
    const follow2 = isChina && ff < 560;
    return [follow2 || m2 < 1 ? lerp(tx2, COL_X, m2) : COL_X, follow2 || m2 < 1 ? lerp(ty2 - 34, line.colY, m2) : line.colY];
  };
  const racing = f > 560 && f < 740 || (isChina && f > 540 && f < 700);
  const lags = racing ? [3, 6] : [];
  const ops = [0.3, 0.15];

  return (
    <>
      {lags.map((lag, i) => {
        const [gx, gy] = posAt(lag);
        return (
          <div key={`g${i}`} style={{position: 'absolute', left: gx, top: gy + drop, transform: 'translate(-50%,-50%)', textAlign: 'center', opacity: ops[i], pointerEvents: 'none'}}>
            <LblBody line={line} boxed={false} />
          </div>
        );
      })}
      <div style={{position: 'absolute', left: px, top: py + drop, transform: 'translate(-50%,-50%)', textAlign: 'center', opacity: pin, pointerEvents: 'none'}}>
        <LblBody line={line} boxed={isChina && f > line.labelAt && f < 268} />
      </div>
    </>
  );
};

/* 由帧取中国线当前年份（与绘制进度一致） */
const valAt2Yr = (f: number): number => drawT('china', f);

const LblBody: React.FC<{line: LineDef; boxed: boolean}> = ({line, boxed}) => (
  <>
    <div
      style={{
        fontFamily: F_PIXEL,
        fontSize: 58,
        color: '#f0f0ee',
        letterSpacing: 2,
        whiteSpace: 'nowrap',
        lineHeight: 1.1,
        textShadow: '3px 3px 0 rgba(0,0,0,0.95), -2px 2px 0 rgba(0,0,0,0.8)',
      }}
    >
      {line.value}
    </div>
    <div
      style={{
        fontFamily: F_PIXEL,
        fontSize: 50,
        color: '#dcdcd8',
        letterSpacing: 6,
        marginTop: 2,
        whiteSpace: 'nowrap',
        textShadow: '3px 3px 0 rgba(0,0,0,0.95)',
        border: boxed ? '3px solid rgba(240,240,238,0.9)' : 'none',
        borderRadius: boxed ? 6 : 0,
        padding: boxed ? '0 10px' : 0,
        display: 'inline-block',
      }}
    >
      {line.name}
    </div>
  </>
);

export const Repl2S2: React.FC = () => {
  const f = useCurrentFrame();

  const s = kf(f, CAM_S);
  const cx = kf(f, CAM_X);
  const cy = kf(f, CAM_Y);
  const cam = `translate(${960}px, ${540}px) scale(${s}) translate(${-cx}px, ${-cy}px)`;

  const titleIn = ss((f - 732) / 26);
  const srcIn = ss((f - 748) / 26);

  const SUBS: SubEntry[] = [
    [4, 150, '中国自此成为地球Online开服以来'],
    [170, 300, '历史第一个达成这一成就的文明'],
    [320, 445, '而且毫无悬念登顶全球第一'],
    [465, 575, '排第二名的美国是4.4万亿'],
    [595, 662, '剩下的都是小卡拉米'],
    [668, 700, '印度2万亿'],
    [708, 745, '俄罗斯1.2万亿'],
    [762, 905, '欧盟打包加起来都只有2.8万亿'],
  ];

  return (
    <AbsoluteFill style={{backgroundColor: '#0e0e0e', overflow: 'hidden'}}>
      <FontInjector />
      <AbsoluteFill style={{transform: cam, transformOrigin: '0 0'}}>
        <GrungeBg base="#101010" cloud={0.13} seed={5} />
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', left: 0, top: 0}}>
          <defs>
            {LINES.map((l) => (
              <clipPath key={l.key} id={`s2c-${l.key}`}>
                <rect x={0} y={60} width={Math.max(0, xOf(drawT(l.key, f)) + 4)} height={1000} />
              </clipPath>
            ))}
          </defs>

          {/* 横向虚线网格 + 左侧刻度 */}
          {Array.from({length: 6}, (_, i) => i * 2000).map((v) => (
            <g key={v}>
              <line
                x1={PX0 - 14}
                y1={yOf(v)}
                x2={1472 + 14}
                y2={yOf(v)}
                stroke="rgba(255,255,255,0.5)"
                strokeWidth={2}
                strokeDasharray={v === 0 ? undefined : '13 11'}
              />
              <text x={PX0 - 26} y={yOf(v) + 10} textAnchor="end" fontFamily="Georgia, 'Times New Roman', serif" fontSize={30} fill="#c9c9c9">
                {v === 0 ? '0' : v.toLocaleString('en-US')} Twh
              </text>
            </g>
          ))}
          {/* X 轴 + 两排年份 */}
          <line x1={PX0 - 14} y1={PY0 + 10} x2={1472 + 16} y2={PY0 + 10} stroke="rgba(255,255,255,0.85)" strokeWidth={2.5} />
          {Array.from({length: 9}, (_, i) => 1985 + i * 5).map((yr) => (
            <g key={yr}>
              <line x1={xOf(yr)} y1={PY0 + 10} x2={xOf(yr)} y2={PY0 + 20} stroke="rgba(255,255,255,0.85)" strokeWidth={2} />
              <text x={xOf(yr)} y={PY0 + 56} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize={32} fill="#cfcfcf">
                {yr}
              </text>
              <text x={xOf(yr)} y={PY0 + 128} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize={30} fill="rgba(207,207,207,0.6)">
                {yr}
              </text>
            </g>
          ))}

          {/* 折线（分线渐进揭示） */}
          {LINES.filter((l) => l.key !== 'china').map((l) => (
            <g key={l.key} clipPath={`url(#s2c-${l.key})`}>
              <path d={polyOf(l.pts)} fill="none" stroke={l.color} strokeWidth={l.width} strokeLinejoin="round" strokeLinecap="round" opacity={0.95} />
            </g>
          ))}
          <g clipPath="url(#s2c-china)">
            <path d={polyOf(CHINA)} fill="none" stroke="#35d9a4" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
            {/* 亮色笔尖段 */}
            <path
              d={polyOf(CHINA)}
              fill="none"
              stroke="#aefce2"
              strokeWidth={8}
              strokeLinecap="round"
              pathLength={1000}
              strokeDasharray={`30 2000`}
              strokeDashoffset={-(clamp01((f - 0) / RACE_END) * 1000 - 30)}
              style={{display: f < RACE_END + 6 ? 'initial' : 'none'}}
            />
          </g>
        </svg>

        {/* 数值标签 */}
        {LINES.map((l, i) => (
          <GhostLabel key={i} line={l} f={f} />
        ))}
      </AbsoluteFill>

      {/* 固定 UI 层 */}
      <Wm />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 46,
          textAlign: 'center',
          opacity: titleIn,
          transform: `translateY(${(1 - titleIn) * -36}px)`,
        }}
      >
        <div style={{fontFamily: F_PIXEL, fontSize: 72, color: '#f3f3f0', letterSpacing: 8, textShadow: '3px 4px 0 rgba(0,0,0,0.9)'}}>
          各国家或地区发电总量
        </div>
        <div style={{marginTop: 12, fontFamily: F_PIXEL, fontSize: 28, color: '#9d9d9a', letterSpacing: 3, opacity: srcIn}}>
          数据来源：&nbsp;&nbsp;Ember(2026)；能源研究所 - 世界能源统计評論(2025)
        </div>
      </div>

      <SubW subs={SUBS} bottom={96} size={60} />
    </AbsoluteFill>
  );
};
