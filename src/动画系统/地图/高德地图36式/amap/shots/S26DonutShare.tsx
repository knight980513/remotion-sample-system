/**
 * S26 · 环图占比
 *
 * 效果：左边一个环图，扇区按面积从大到小依次展开；每展开一块，
 *       右边地图上对应的区县就亮起来，并有引线把扇区和地块连上；
 *       环心显示当前这一块的名称与占比。
 *
 * 关键手法：
 *  1) 扇区不是「贴图」，而是用极坐标直接算出来的 SVG 路径（外弧 + 内弧 + 两条边）。
 *     展开动画做在「结束角」上：a1 = a0 + (a1 - a0) × p，
 *     所以它天然是从起点边长出来的，不需要任何遮罩。
 *  2) 「一块扇区 → 一个区县」的绑定靠两件事：同一个颜色 + 一条引线。
 *     引线的终点直接用「平面 → 屏幕」换算，落点和地块中心严格一致。
 *  3) 挑选高亮时，小扇区（不到 1%）会挤在一起看不清，所以统一归成「其他」，
 *     保证每一块都能被口播点名 —— 讲解类内容里，能叫出名字比图表完整更重要。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, createPlane, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD, SERIES} from '../theme';

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 110});
const MAP_BASE = 620;
const DX = 400; // 地图整体右移，给左边环图让位
const K = stageK(PLANE, MAP_BASE);

const DONUT_CX = 458;
const DONUT_CY = 540;
const R_OUT = 196;
const R_IN = 124;

const toScreen = (p: [number, number]): [number, number] => [
  960 + DX + K * (p[0] - PLANE.plane / 2),
  540 + K * (p[1] - PLANE.plane / 2),
];

/** 面积前 6 + 「其他」 */
const RANKED = [...DISTRICTS].sort((a, b) => b.areaKm2 - a.areaKm2);
const TOP6 = RANKED.slice(0, 6);
const REST = RANKED.slice(6);
const SLICES = [
  ...TOP6.map((d, i) => ({name: d.name, value: d.areaKm2, color: SERIES[i], districts: [d]})),
  {
    name: `其他 ${REST.length} 个区县`,
    value: REST.reduce((s, d) => s + d.areaKm2, 0),
    color: SERIES[6],
    districts: REST,
  },
];
const TOTAL = SLICES.reduce((s, x) => s + x.value, 0);

const polar = (a: number, r: number): [number, number] => [
  DONUT_CX + Math.cos(a) * r,
  DONUT_CY + Math.sin(a) * r,
];

const donutSlice = (a0: number, a1: number) => {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = polar(a0, R_OUT);
  const [x1, y1] = polar(a1, R_OUT);
  const [x2, y2] = polar(a1, R_IN);
  const [x3, y3] = polar(a0, R_IN);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${R_OUT} ${R_OUT} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(
    2
  )}L${x2.toFixed(2)} ${y2.toFixed(2)}A${R_IN} ${R_IN} 0 ${large} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
};

/** 每个扇区的角度区间 */
let acc = -Math.PI / 2;
const SECTORS = SLICES.map((s, i) => {
  const a0 = acc;
  const a1 = a0 + (s.value / TOTAL) * Math.PI * 2;
  acc = a1;
  const mid = (a0 + a1) / 2;
  const hit = s.districts
    .map((d) => toScreen(PLANE.project(d.center)))
    .reduce((best, p) => (p[0] < best[0] ? p : best), [Infinity, 0] as [number, number]);
  return {...s, a0, a1, mid, i, anchor: hit};
});

export const S26DonutShare: React.FC = () => {
  const frame = useCurrentFrame();

  /** 第 i 块的高亮窗口 */
  const win = (i: number) => {
    const s = 96 + i * 40;
    return {
      on: interpolate(frame, [s, s + 14], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }) *
        (1 -
          interpolate(frame, [s + 30, s + 44], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })),
      start: s,
    };
  };

  const activeIdx = Math.max(
    0,
    Math.min(SECTORS.length - 1, Math.floor((frame - 96) / 40))
  );
  const active = SECTORS[activeIdx];

  return (
    <Backdrop gridColor="rgba(255,255,255,0.028)" gridId="s26">
      <MapStage plane={PLANE} base={MAP_BASE} dx={DX}>
        <path
          d={ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project)}
          fill="#0F1A2B"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={1.2 / K}
        />
        {SECTORS.map((s) =>
          s.districts.map((d) => {
            const w = win(s.i);
            return (
              <path
                key={d.adcode}
                d={ringsToPath(d.rings, PLANE.project)}
                fill={s.color}
                fillOpacity={0.12 + w.on * 0.62}
                stroke={s.color}
                strokeOpacity={0.25 + w.on * 0.75}
                strokeWidth={(1 + w.on * 2.6) / K}
                strokeLinejoin="round"
              />
            );
          })
        )}
      </MapStage>

      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {/* 引线 */}
        {SECTORS.map((s) => {
          const w = win(s.i);
          if (w.on < 0.05) return null;
          const [lx, ly] = polar(s.mid, R_OUT + 18);
          const tx = 960 + DX + K * (s.anchor[0] - PLANE.plane / 2);
          const ty = 540 + K * (s.anchor[1] - PLANE.plane / 2);
          const midX = (lx + tx) / 2;
          return (
            <path
              key={`l-${s.i}`}
              d={`M${lx} ${ly}L${midX} ${ly}L${tx} ${ty}`}
              fill="none"
              stroke={s.color}
              strokeOpacity={w.on * 0.75}
              strokeWidth={1.8}
              strokeDasharray="7 6"
            />
          );
        })}

        {/* 环图 */}
        {SECTORS.map((s) => {
          const p = interpolate(frame, [10 + s.i * 7, 74 + s.i * 7], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const e = 1 - (1 - p) ** 3;
          const w = win(s.i);
          const off = w.on * 18;
          const a1 = s.a0 + (s.a1 - s.a0) * e;
          if (e <= 0) return null;
          return (
            <g key={`d-${s.i}`} transform={`translate(${Math.cos(s.mid) * off} ${Math.sin(s.mid) * off})`}>
              <path
                d={donutSlice(s.a0, a1)}
                fill={s.color}
                fillOpacity={0.34 + w.on * 0.6}
                stroke={s.color}
                strokeWidth={1.4}
              />
            </g>
          );
        })}

        {/* 环心读数 */}
        <circle cx={DONUT_CX} cy={DONUT_CY} r={R_IN - 8} fill="rgba(6,11,20,0.88)" />
        <text
          x={DONUT_CX}
          y={DONUT_CY - 46}
          textAnchor="middle"
          fontFamily={MONO}
          fontSize={19}
          fill={C.faint}
          letterSpacing={3}
        >
          SHARE
        </text>
        <text
          x={DONUT_CX}
          y={DONUT_CY + 22}
          textAnchor="middle"
          fontFamily={MONO}
          fontSize={62}
          fontWeight={700}
          fill={active?.color}
        >
          {((active?.value / TOTAL) * 100).toFixed(1)}%
        </text>
        <text x={DONUT_CX} y={DONUT_CY + 68} textAnchor="middle" fontSize={24} fill={C.ink}>
          {active?.name}
        </text>
      </svg>

      <LowerThird n={26} title="环图占比" sub="面积构成 · 扇区与地块逐块对应" color={SERIES[1]} />

      <div
        style={{
          position: 'absolute',
          left: PAD,
          top: 206,
          fontFamily: MONO,
          fontSize: 19,
          letterSpacing: 3,
          color: C.faint,
        }}
      >
        面积构成 · {DISTRICTS.length} 个区县
      </div>

      <div
        style={{
          position: 'absolute',
          left: PAD,
          bottom: PAD - 40,
          opacity: interpolate(frame, [420, 460], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div style={{fontSize: 18, color: C.faint, letterSpacing: 2}}>全域合计</div>
        <div style={{fontFamily: MONO, fontSize: 38, fontWeight: 700, color: C.ink, marginTop: 4}}>
          {Math.round(TOTAL).toLocaleString('en-US')} km²
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S26_DURATION = DUR_8S;
