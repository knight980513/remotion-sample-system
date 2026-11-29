/**
 * S01 · 边界一笔生长
 *
 * 效果：成都市域轮廓像被一支笔描出来，笔尖带光点沿边界行走；
 *       描完后区县中心点依次亮起，左下角同步报出面积与边界长度。
 *
 * 关键手法：
 *  1. 用 SVG 的 pathLength={1} 把周长归一化，
 *     于是 strokeDasharray="1 1" + strokeDashoffset={1 - 进度} 就能画线，
 *     完全不用关心真实周长是多少。
 *  2. 笔尖位置用 pointAt() 在平面坐标里按弧长插值求得，和描边进度严格同步。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CHENGDU, DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, cumLengths, easeInOut, fmt, mainRing, createPlane, pointAt, projectRing} from '../geo';
import {MapStage, stageK} from '../stage';
import {C, DUR_6S, PAD} from '../theme';
import {Backdrop, Counter, LowerThird, SourceNote} from '../ui';

const AREA = CHENGDU;
const RING = mainRing(AREA);
const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 90});
const PTS = projectRing(RING, PLANE.project);
const CLOSED = [...PTS, PTS[0]];
const D = `M${PTS.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join('L')}Z`;
const PERIM_KM = cumLengths(CLOSED).total * PLANE.kmPerUnit;
const K = stageK(PLANE);

const DRAW_A = 18;
const DRAW_B = 262;

export const S01BoundaryDrawOn: React.FC = () => {
  const frame = useCurrentFrame();

  const raw = interpolate(frame, [DRAW_A, DRAW_B], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const draw = easeInOut(raw);
  const done = raw >= 0.999;

  const scale = interpolate(frame, [0, 300], [1.07, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const tip = pointAt(CLOSED, draw);
  const tipOn = raw > 0.001 && !done;
  const pulse = 1 + Math.sin(frame / 5) * 0.12;

  const km = interpolate(frame, [DRAW_A, DRAW_B], [0, PERIM_KM], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.045)" gridId="s01">
      <MapStage plane={PLANE} scale={scale}>
        {/* 外发光底衬 */}
        <path
          d={D}
          fill="none"
          stroke={C.accent}
          strokeOpacity={0.16}
          strokeWidth={16}
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - draw}
        />
        {/* 主线 */}
        <path
          d={D}
          fill="none"
          stroke={C.accent}
          strokeWidth={4}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - draw}
        />
        {/* 已描部分淡淡填充，避免画面太空 */}
        <path
          d={D}
          fill={C.accent}
          fillOpacity={interpolate(raw, [0, 0.75, 1], [0, 0.05, 0.09], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - draw}
        />

        {/* 笔尖 */}
        {tipOn ? (
          <g transform={`translate(${tip[0]} ${tip[1]})`}>
            <circle r={26 / K / pulse} fill={C.accent} fillOpacity={0.16} />
            <circle r={13 / K} fill={C.accent} fillOpacity={0.35} />
            <circle r={6.5 / K} fill="#FFFFFF" />
          </g>
        ) : null}

        {/* 描完后：区县中心依次亮起 */}
        {DISTRICTS.map((d, i) => {
          const p = interpolate(frame, [266 + i * 3, 288 + i * 3], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (p <= 0) return null;
          const c = PLANE.project(d.center);
          return (
            <g key={d.adcode} transform={`translate(${c[0]} ${c[1]})`}>
              <circle r={(4 + 6 * (1 - p)) / K} fill={C.amber} fillOpacity={p} />
            </g>
          );
        })}
      </MapStage>

      <LowerThird
        n={1}
        title="边界一笔生长"
        sub="成都市域轮廓 · 高德行政区划查询 API"
        color={C.accent}
      />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 30,
          textAlign: 'right',
          opacity: interpolate(frame, [40, 70], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2}}>市域面积</div>
        <Counter to={AREA.areaKm2} start={40} end={150} suffix=" km²" color={C.ink} size={64} />
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2, marginTop: 22}}>边界长度</div>
        <span
          style={{
            fontFamily: '"JetBrains Mono",Consolas,monospace',
            fontSize: 64,
            fontWeight: 700,
            color: C.teal,
            letterSpacing: -1,
          }}
        >
          {fmt(km)}
          <span style={{fontSize: 26, color: C.sub}}> km</span>
        </span>
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2, marginTop: 22}}>下辖区县</div>
        <span
          style={{
            fontFamily: '"JetBrains Mono",Consolas,monospace',
            fontSize: 64,
            fontWeight: 700,
            color: C.amber,
            letterSpacing: -1,
          }}
        >
          {DISTRICTS.length}
          <span style={{fontSize: 26, color: C.sub}}> 个</span>
        </span>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S01_DURATION = DUR_6S;
