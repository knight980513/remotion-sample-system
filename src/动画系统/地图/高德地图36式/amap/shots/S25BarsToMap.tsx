/**
 * S25 · 条形图入图
 *
 * 效果：先是一张干干净净的横向条形图（面积前 8 的区县），
 *       然后每一根条依次「起飞」——从图表位置飞向地图上它自己的位置，
 *       收缩成一根立在区县上的柱子，条形图就这样原地变成了一张地图。
 *
 * 关键手法：
 *  1) 图与地不是两张图拼在一起，而是同一批图元在两组坐标之间插值：
 *     每根条有「图表坐标」和「地图坐标」两套 (x, y, w, h)，
 *     中间只做一次 lerp —— 所以它一定是连续变形，不会有任何跳变。
 *  2) 地图坐标由「平面 → 屏幕」换算得到：
 *       screen = 画面中心 + 缩放系数 × (平面坐标 − 平面中心)
 *     只要这个换算跟 MapStage 用的是同一套参数，柱子就会精准落在地上，
 *     哪怕后面你改地图的缩放/平移，柱子也自动跟着走。
 *  3) 每根条错开 14 帧起飞，观众才来得及把「哪根条 → 哪个区」对应上。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, createPlane, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, Counter, HudChips, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, SERIES, W} from '../theme';

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 130});
const BASE = 860;
const K = stageK(PLANE, BASE);
const CX = W / 2;
const CY = H / 2;

const toScreen = (p: [number, number]): [number, number] => [
  CX + K * (p[0] - PLANE.plane / 2),
  CY + K * (p[1] - PLANE.plane / 2),
];

const TOP = [...DISTRICTS].sort((a, b) => b.areaKm2 - a.areaKm2).slice(0, 8);
const MAX = TOP[0].areaKm2;

const SPACING = 138;
const BW = 78;
const BASE_Y = 824;
const BAR_MAX = 372;
const START_X = CX - (SPACING * (TOP.length - 1) + BW) / 2;

const ITEMS = TOP.map((d, i) => {
  const gx = START_X + i * SPACING;
  const gh = (d.areaKm2 / MAX) * BAR_MAX;
  const s = toScreen(PLANE.project(d.center));
  return {
    d,
    color: SERIES[i % SERIES.length],
    from: {x: gx, y: BASE_Y - gh, w: BW, h: gh},
    to: {x: s[0] - 17, y: s[1] - 46, w: 34, h: 46},
    label: {fx: gx + BW / 2, fy: BASE_Y + 34, tx: s[0], ty: s[1] + 34},
    delay: 152 + i * 14,
  };
});

export const S25BarsToMap: React.FC = () => {
  const frame = useCurrentFrame();

  const chartIn = interpolate(frame, [6, 74], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const mapIn = interpolate(frame, [138, 232], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const axisOut = interpolate(frame, [170, 250], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  /** 条形图的框架（坐标轴 / 网格）在变形开始后退场 */
  const chartFrame = Math.min(chartIn, axisOut);

  const settled = interpolate(frame, [372, 430], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.028)" gridId="s25">
      <MapStage plane={PLANE} base={BASE} opacity={mapIn}>
        <path
          d={ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project)}
          fill="#101B2C"
          fillOpacity={0.9}
          stroke="rgba(255,255,255,0.14)"
          strokeWidth={1.3 / K}
        />
        {ITEMS.map((it) => (
          <ellipse
            key={it.d.adcode}
            cx={it.to.x + 17}
            cy={it.to.y + 47}
            rx={26}
            ry={9}
            fill={it.color}
            fillOpacity={mapIn * 0.22}
          />
        ))}
      </MapStage>

      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {/* 图表坐标轴 */}
        <g opacity={chartFrame}>
          <line x1={244} y1={BASE_Y + 1} x2={W - 244} y2={BASE_Y + 1} stroke="rgba(255,255,255,0.2)" strokeWidth={1.4} />
          {[0, 100, 200, 300, 400].map((v) => {
            const h = (v / MAX) * BAR_MAX;
            return (
              <g key={v}>
                <line
                  x1={244}
                  y1={BASE_Y - h}
                  x2={W - 244}
                  y2={BASE_Y - h}
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth={1}
                />
                <text x={232} y={BASE_Y - h + 6} textAnchor="end" fontSize={17} fill={C.faint} fontFamily={MONO}>
                  {v.toLocaleString('en-US')}
                </text>
              </g>
            );
          })}
        </g>

        {ITEMS.map((it) => {
          const raw = interpolate(frame, [it.delay, it.delay + 104], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const e = raw < 0.5 ? 4 * raw ** 3 : 1 - (-2 * raw + 2) ** 3 / 2; // easeInOutCubic
          const x = it.from.x + (it.to.x - it.from.x) * e;
          const y = it.from.y + (it.to.y - it.from.y) * e;
          const w = it.from.w + (it.to.w - it.from.w) * e;
          const h = it.from.h + (it.to.h - it.from.h) * e;

          const lx = it.label.fx + (it.label.tx - it.label.fx) * e;
          const ly = it.label.fy + (it.label.ty - it.label.fy) * e;

          const grew = interpolate(frame, [6 + 10, 6 + 60], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const show = e > 0 ? 1 : chartIn;

          return (
            <g key={it.d.adcode} opacity={show}>
              <rect
                x={x}
                y={e > 0 ? y : BASE_Y - it.from.h * grew}
                width={w}
                height={e > 0 ? h : it.from.h * grew}
                rx={Math.max(2, 7 * (1 - e))}
                fill={it.color}
                fillOpacity={0.92 - 0.12 * e}
              />
              {/* 柱顶高光 */}
              <rect
                x={x}
                y={e > 0 ? y : BASE_Y - it.from.h * grew}
                width={w}
                height={3}
                fill="#FFFFFF"
                opacity={0.4 - 0.25 * e}
              />
              {/* 数值：变形过程中淡出 */}
              <text
                x={it.from.x + it.from.w / 2}
                y={it.from.y - 14}
                textAnchor="middle"
                fontFamily={MONO}
                fontSize={20}
                fontWeight={600}
                fill={it.color}
                opacity={(1 - e) * chartIn}
              >
                {Math.round(it.d.areaKm2).toLocaleString('en-US')}
              </text>
              {/* 名称：跟着走到底 */}
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                fontSize={20}
                fontWeight={600}
                fill={e > 0.6 ? C.ink : C.sub}
                opacity={chartIn}
                stroke="rgba(3,8,16,0.8)"
                strokeWidth={e > 0.5 ? 4 : 0}
                style={{paintOrder: 'stroke'}}
              >
                {it.d.name}
              </text>
            </g>
          );
        })}
      </svg>

      <LowerThird n={25} title="条形图入图" sub="图表坐标 ⇄ 地图坐标 · 一次线性插值" color={SERIES[0]} />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 152,
          textAlign: 'center',
          opacity: chartFrame,
        }}
      >
        <div style={{fontSize: 22, color: C.faint, letterSpacing: 4}}>面积（km²）· 前 8 名</div>
      </div>

      <div
        style={{
          position: 'absolute',
          right: 160,
          top: 620,
          opacity: mapIn,
          textAlign: 'right',
        }}
      >
        <div style={{fontSize: 19, color: C.faint, letterSpacing: 2}}>前 8 名合计</div>
        <div style={{marginTop: 6}}>
          <Counter
            to={TOP.reduce((s, d) => s + d.areaKm2, 0)}
            start={250}
            end={400}
            suffix=" km²"
            size={44}
            color={C.ink}
          />
        </div>
      </div>

      <HudChips
        start={392}
        items={[
          {label: '最大值', value: `${Math.round(MAX).toLocaleString('en-US')} km²`, color: SERIES[0]},
          {label: '展示数', value: `${TOP.length} / ${DISTRICTS.length}`, color: C.sub},
          {label: '状态', value: settled > 0.5 ? '已入图' : '变形中', color: settled > 0.5 ? C.teal : C.amber},
        ]}
      />

      <SourceNote />
    </Backdrop>
  );
};

export const S25_DURATION = DUR_8S;
