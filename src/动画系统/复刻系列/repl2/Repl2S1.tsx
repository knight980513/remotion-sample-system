import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, nz, snz, kf, easeOutQuint, backOut} from '../repl/kit';
import {FontInjector, F_UI, SubY, type SubEntry} from './kit2';

/* ============================================================
   Repl2S1 — 复刻：TRT WORLD《VOLKSWAGEN MARKET SHARE》
   逐帧校对版：
   · 0-0.8s 亮蓝数字空间（VW logo 群漂浮 + 黑色尘粒）
   · 0.8s 背景压暗 + 标题横幅下落（TRT WORLD + 大标题）
   · 1.0-1.4s 坐标轴淡入 → 1.2s 起面积图按解说话速左→右生长
   · VW 白标志骑在折线尖端，8.2s 到 2026 后保持
   · 8.8-9.7s 水波撕裂转场（feDisplacementMap）收尾
   ============================================================ */

export const REPL2_S1_DURATION = 588;

const YEARS = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const DATA: [number, number][] = [
  [2019, 19.2],
  [2020, 15.4],
  [2021, 14.0],
  [2022, 13.5],
  [2023, 13.1],
  [2024, 12.8],
  [2025, 11.7],
  [2026, 11.2],
];

/* 图表几何（1920×1080，按原片比例测量） */
const X2019 = 526;
const DX_YR = 123;
const PLOT_X0 = 470;
const PLOT_X1 = 1425;
const Y20 = 279;
const Y10 = 594;
const Y0 = 910;

const xOf = (yr: number) => X2019 + (yr - 2019) * DX_YR;
const yOf = (v: number) => Y0 - (v / 20) * (Y0 - Y20);
const vAt = (yr: number): number => {
  if (yr <= DATA[0][0]) return DATA[0][1];
  if (yr >= DATA[DATA.length - 1][0]) return DATA[DATA.length - 1][1];
  for (let i = 0; i < DATA.length - 1; i++) {
    const [x0, v0] = DATA[i];
    const [x1, v1] = DATA[i + 1];
    if (yr >= x0 && yr <= x1) return lerp(v0, v1, (yr - x0) / (x1 - x0));
  }
  return DATA[DATA.length - 1][1];
};

/* 漂浮 logo 群（深浅两色，向左缓慢漂移） */
const LOGOS = Array.from({length: 30}, (_, i) => ({
  x: nz(i * 3 + 1) * 2100 - 60,
  y0: nz(i * 5 + 2) * 1500,
  size: 30 + nz(i * 7 + 3) * 118,
  speed: 6 + nz(i * 11 + 4) * 7,
  rise: 2 + nz(i * 13 + 5) * 3,
  light: nz(i * 17 + 6) > 0.68,
  op: 0.4 + nz(i * 19 + 7) * 0.55,
  blur: nz(i * 23 + 8) > 0.78 ? 2.5 + nz(i) * 3 : 0,
  rot: nz(i * 29 + 9) * 40 - 20,
  wobble: 14 + nz(i * 31 + 10) * 30,
}));

/* 黑色尘粒 + 数字微粒 */
const SPECKS = Array.from({length: 90}, (_, i) => ({
  x: nz(i * 37 + 11) * 1920,
  y0: nz(i * 41 + 12) * 1080,
  s: 1 + nz(i * 43 + 13) * 4,
  sq: nz(i * 47 + 14) > 0.6,
  speed: 4 + nz(i * 53 + 15) * 6,
  op: 0.25 + nz(i * 59 + 16) * 0.5,
}));
const DIGITS = Array.from({length: 26}, (_, i) => ({
  x: nz(i * 61 + 17) * 1920,
  y0: nz(i * 67 + 18) * 1080,
  ch: ['0', '1', '1', '0', '▪'][Math.floor(nz(i * 71 + 19) * 5)],
  size: 9 + nz(i * 73 + 20) * 10,
  speed: 3 + nz(i * 79 + 21) * 5,
  tw: nz(i * 83 + 22) * 100,
}));

const VW_MASK_URL = `url("${staticFile('repl2/vw.svg')}")`;
const VWLogoMask: React.FC<{size: number; color: string; opacity?: number; blur?: number; style?: React.CSSProperties}> = ({
  size,
  color,
  opacity = 1,
  blur,
  style,
}) => (
  <div
    style={{
      width: size,
      height: size,
      backgroundColor: color,
      maskImage: VW_MASK_URL,
      WebkitMaskImage: VW_MASK_URL,
      maskSize: 'contain',
      WebkitMaskSize: 'contain',
      maskRepeat: 'no-repeat',
      WebkitMaskRepeat: 'no-repeat',
      maskPosition: 'center',
      WebkitMaskPosition: 'center',
      opacity,
      filter: blur ? `blur(${blur}px)` : undefined,
      ...style,
    }}
  />
);

export const Repl2S1: React.FC = () => {
  const f = useCurrentFrame();

  /* 横幅 0.8s(f48) 下落 */
  const bannerP = easeOutQuint(clamp01((f - 48) / 15));
  const bannerY = f < 48 ? -130 : lerp(-130, 0, bannerP);
  /* 背景压暗同步 */
  const darkP = ss((f - 48) / 18);

  /* 数据推进（逐帧校对原片笔尖年速） */
  const T = kf(f, [
    [70, 2019],
    [120, 2020.2],
    [180, 2021.1],
    [240, 2022.1],
    [300, 2023.1],
    [360, 2024.2],
    [420, 2025.3],
    [480, 2025.9],
    [502, 2026],
    [588, 2026],
  ]);
  const tipX = xOf(T);
  const tipY = yOf(vAt(T));
  const markerPop = backOut(clamp01((f - 72) / 12), 1.8);

  const areaPts = YEARS.map((yr) => `${xOf(yr)},${yOf(vAt(yr))}`).join(' ');
  const areaPath = `M ${xOf(2019)} ${Y0} L ${areaPts.split(' ').join(' L ')} L ${xOf(2026)} ${Y0} Z`;
  const clipW = Math.max(0, tipX - X2019 + 10);

  const axisIn = ss((f - 58) / 24);
  const uiIn = ss((f - 68) / 18);
  const lineP = ss((f - 60) / 16);

  /* 结尾水波撕裂 */
  const glitchT = clamp01((f - 528) / 52);
  const glitchScale = glitchT <= 0 ? 0 : ss(glitchT) * 150 + nz(Math.floor(f / 3)) * 40 * glitchT;
  const flicker = glitchT > 0 ? nz(f * 7) * 0.05 * glitchT : 0;

  const SUBS: SubEntry[] = [
    [0, 126, '在2019年的巅峰时期'],
    [132, 402, '中国每卖出五辆新车，就有一辆来自大众集团'],
    [408, 540, '但从那以后，情况便急转直下'],
  ];

  return (
    <AbsoluteFill style={{backgroundColor: '#040e24', overflow: 'hidden'}}>
      <FontInjector />
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="s1tide">
          <feTurbulence type="turbulence" baseFrequency="0.012 0.085" numOctaves={2} seed={1 + Math.floor(f / 3)} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={glitchScale} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <AbsoluteFill style={{filter: glitchScale > 0.5 ? 'url(#s1tide)' : undefined}}>
        {/* 亮蓝数字空间 */}
        <AbsoluteFill style={{background: 'radial-gradient(115% 100% at 42% 40%, #3579dc 0%, #2c6ccb 45%, #1f56ad 100%)'}} />
        {/* 顶部细线 */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 38, height: 1, backgroundColor: 'rgba(200,225,255,0.35)'}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 60, height: 1, backgroundColor: 'rgba(200,225,255,0.22)'}} />

        {/* 漂浮 VW logo 群 */}
        {LOGOS.map((l, i) => {
          const y = (((l.y0 - f * l.rise * 0.5) % 1500) + 1500) % 1500 - 200;
          const x = (((l.x - f * l.speed) % 2100) + 2100) % 2100 - 90;
          return (
            <VWLogoMask
              key={`lg-${i}`}
              size={l.size}
              color={l.light ? 'rgba(150,198,248,0.34)' : 'rgba(9,40,96,0.92)'}
              opacity={l.op}
              blur={l.blur}
              style={{
                position: 'absolute',
                left: x + Math.sin(f / 85 + i) * l.wobble * 0.35,
                top: y,
                transform: `rotate(${l.rot + f * 0.01}deg)`,
              }}
            />
          );
        })}
        {/* 黑色尘粒 */}
        {SPECKS.map((m, i) => {
          const y = (((m.y0 - f * m.speed * 0.4) % 1250) + 1250) % 1250 - 90;
          return (
            <div
              key={`sp-${i}`}
              style={{
                position: 'absolute',
                left: m.x,
                top: y,
                width: m.s,
                height: m.sq ? m.s : m.s * 0.6,
                backgroundColor: 'rgba(4,14,36,0.85)',
                opacity: m.op,
              }}
            />
          );
        })}
        {/* 数字微粒 */}
        {DIGITS.map((m, i) => {
          const y = (((m.y0 - f * m.speed * 0.4) % 1250) + 1250) % 1250 - 90;
          const tw = 0.12 + Math.abs(snz(f / 16 + m.tw, i)) * 0.3;
          return (
            <div
              key={`dg-${i}`}
              style={{position: 'absolute', left: m.x, top: y, fontFamily: 'Consolas, monospace', fontSize: m.size, color: '#bcd4f6', opacity: tw}}
            >
              {m.ch}
            </div>
          );
        })}
        {/* 背景压暗 */}
        <AbsoluteFill style={{backgroundColor: 'rgb(8,30,72)', opacity: darkP * 0.72}} />

        {/* 图表 */}
        <AbsoluteFill style={{opacity: axisIn}}>
          <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
            <defs>
              <linearGradient id="s1fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(88,134,255,0.95)" />
                <stop offset="42%" stopColor="rgba(52,92,238,0.82)" />
                <stop offset="100%" stopColor="rgba(30,62,205,0.18)" />
              </linearGradient>
              <clipPath id="s1clip">
                <rect x={X2019 - 14} y={120} width={clipW} height={860} />
              </clipPath>
            </defs>
            {/* 网格线 20% / 10% */}
            <line x1={PLOT_X0} y1={Y20} x2={PLOT_X1} y2={Y20} stroke="rgba(235,243,255,0.9)" strokeWidth={1.6} />
            <line x1={PLOT_X0} y1={Y10} x2={PLOT_X1} y2={Y10} stroke="rgba(235,243,255,0.9)" strokeWidth={1.6} />
            {/* 0% 轴 + 年份刻度 */}
            <line x1={PLOT_X0} y1={Y0} x2={PLOT_X1} y2={Y0} stroke="rgba(235,243,255,0.95)" strokeWidth={2} />
            {YEARS.map((yr) => (
              <line key={yr} x1={xOf(yr)} y1={Y0} x2={xOf(yr)} y2={Y0 + 10} stroke="rgba(235,243,255,0.95)" strokeWidth={2} />
            ))}
            <g clipPath="url(#s1clip)">
              <path d={areaPath} fill="url(#s1fill)" />
              <polyline points={areaPts} fill="none" stroke="rgba(160,195,255,0.9)" strokeWidth={2.6} strokeLinejoin="round" />
            </g>
          </svg>
          {/* Y 轴刻度 */}
          {[20, 10, 0].map((v) => (
            <div
              key={v}
              style={{
                position: 'absolute',
                left: PLOT_X0 - 66,
                top: yOf(v) - 20,
                width: 52,
                textAlign: 'right',
                fontFamily: F_UI,
                fontSize: 32,
                fontWeight: 600,
                color: '#dfe9f8',
              }}
            >
              {v}%
            </div>
          ))}
          {/* X 轴年份 */}
          {YEARS.map((yr) => (
            <div
              key={yr}
              style={{
                position: 'absolute',
                left: xOf(yr) - 42,
                top: 942,
                width: 84,
                textAlign: 'center',
                fontFamily: F_UI,
                fontSize: 30,
                fontWeight: 600,
                color: '#dfe9f8',
              }}
            >
              {yr}
            </div>
          ))}
          {/* 骑线 VW 标志 */}
          {markerPop > 0 ? (
            <div
              style={{
                position: 'absolute',
                left: tipX - 30,
                top: tipY - 30,
                transform: `scale(${markerPop})`,
              }}
            >
              <VWLogoMask size={60} color="#f2f7ff" style={{filter: 'drop-shadow(0 0 10px rgba(190,215,255,0.65))'}} />
            </div>
          ) : null}
          {/* 来源 */}
          <div
            style={{
              position: 'absolute',
              left: 58,
              top: 998,
              fontFamily: F_UI,
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: 2,
              color: '#c2d2ea',
              opacity: uiIn,
            }}
          >
            SOURCE: VOLKSWAGEN
          </div>
          {/* NEXUS 角标 */}
          <div
            style={{
              position: 'absolute',
              right: 182,
              top: 972,
              backgroundColor: '#1e6cf5',
              borderRadius: 4,
              padding: '7px 22px',
              fontFamily: F_UI,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 3,
              color: '#fff',
              opacity: uiIn,
            }}
          >
            NEXUS
          </div>
        </AbsoluteFill>

        {/* 标题横幅 */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 118,
            transform: `translateY(${bannerY}px)`,
            background: 'linear-gradient(180deg, rgba(10,38,82,0.97) 0%, rgba(14,52,110,0.97) 100%)',
            borderBottom: '1px solid rgba(120,175,255,0.4)',
            overflow: 'hidden',
          }}
        >
          <div style={{position: 'absolute', left: 58, top: 16, fontFamily: 'Arial, sans-serif', fontSize: 27, fontWeight: 900, letterSpacing: 1, color: '#fff'}}>
            TRT <span style={{fontWeight: 300, letterSpacing: 2}}>WORLD</span>
          </div>
          <div
            style={{
              position: 'absolute',
              left: 56,
              top: 36,
              fontFamily: '"Arial Black", "Arial", sans-serif',
              fontSize: 88,
              fontWeight: 900,
              letterSpacing: 0.5,
              color: '#fff',
              whiteSpace: 'nowrap',
              lineHeight: 1.05,
            }}
          >
            VOLKSWAGEN MARKET SHARE
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 118,
            height: 2,
            width: 1920,
            background: 'linear-gradient(90deg, rgba(90,150,255,0.9), rgba(120,180,255,0.35))',
            transformOrigin: 'left center',
            transform: `scaleX(${lineP})`,
          }}
        />
      </AbsoluteFill>

      <SubY subs={SUBS} bottom={30} size={50} />

      {/* 撕裂时的亮度闪烁 + 收黑 */}
      <AbsoluteFill style={{backgroundColor: '#fff', opacity: flicker, zIndex: 60}} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: f > 576 ? (f - 576) / 12 : 0, zIndex: 70}} />
    </AbsoluteFill>
  );
};
