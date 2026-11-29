/**
 * S08 · 通勤放射
 *
 * 效果：从同一个起点同时向三个方向画出真实驾车路线，
 *       每条线上标出终点与真实耗时，最后所有线路一起脉动。
 *
 * 关键手法：
 *  三条线共用同一个起点，用不同的开始延迟错开生长，
 *  读起来就是「从这里出发，能去哪里、要多久」——
 *  比一张静态地图更有说服力，而且每个数字都是高德路径规划算出来的。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AMAP_CENTER} from '../amap-config';
import {DISTRICTS} from '../data/boundaries';
import {pickLeg, TRIPS} from '../data/routes';
import {boundsOfAreas, createPlane, lineToPath, pointAt} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD, SERIES} from '../theme';

/** 把高德返回的长地址压成短地名 */
const shortName = (n: string) => {
  if (n.includes('东站')) return '成都东站';
  if (n.includes('机场')) return '双流机场';
  if (n.includes('春熙')) return '春熙路';
  return n.length > 8 ? `${n.slice(0, 8)}…` : n;
};

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 132});
const K = stageK(PLANE);

const LINES = TRIPS.map((t, i) => {
  const leg = pickLeg(t, 'driving');
  return {
    name: shortName(t.name),
    color: SERIES[i % SERIES.length],
    pts: leg.points.map(PLANE.project),
    d: lineToPath(leg.points, PLANE.project, 2),
    end: PLANE.project(leg.points[leg.points.length - 1]),
    km: leg.distance / 1000,
    min: leg.duration / 60,
    delay: 26 + i * 30,
  };
});

const A = PLANE.project(AMAP_CENTER);
const GROW = 96;

export const S08CommuteRadial: React.FC = () => {
  const frame = useCurrentFrame();
  const pdot = 1 + Math.sin(frame / 6) * 0.13;

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s08">
      <MapStage plane={PLANE}>
        {LINES.map((l) => {
          const g = interpolate(frame, [l.delay, l.delay + GROW], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const head = pointAt(l.pts, g);
          const mark = interpolate(frame, [l.delay + GROW, l.delay + GROW + 20], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <g key={l.name}>
              <path d={l.d} fill="none" stroke={l.color} strokeOpacity={0.14} strokeWidth={15 / K} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} />
              <path d={l.d} fill="none" stroke={l.color} strokeWidth={4 / K} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} />
              {g > 0.001 && g < 0.999 ? (
                <g transform={`translate(${head[0]} ${head[1]})`}>
                  <circle r={18 / K} fill={l.color} fillOpacity={0.2} />
                  <circle r={6.5 / K} fill="#FFFFFF" />
                </g>
              ) : null}
              {mark > 0 ? (
                <g transform={`translate(${l.end[0]} ${l.end[1]})`} opacity={mark}>
                  <circle r={(8 + 16 * (1 - mark)) / K} fill="none" stroke={l.color} strokeOpacity={mark * 0.7} strokeWidth={2 / K} />
                  <circle r={9 / K} fill={l.color} />
                  <text x={20 / K} y={-16 / K} fill={C.ink} fontSize={26 / K} fontWeight={600} fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif">
                    {l.name}
                  </text>
                  <text x={20 / K} y={16 / K} fill={l.color} fontSize={21 / K} fontFamily={MONO}>
                    {l.km.toFixed(1)} km · {l.min.toFixed(0)} 分钟
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}

        {/* 共同的起点 */}
        <g transform={`translate(${A[0]} ${A[1]})`}>
          <circle r={(56 / K) * pdot} fill={C.amber} fillOpacity={0.12} />
          <circle r={11 / K} fill={C.amber} />
          <text x={0} y={-34 / K} fill={C.ink} fontSize={27 / K} fontWeight={600} textAnchor="middle" fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif">
            天府广场
          </text>
        </g>
      </MapStage>

      <LowerThird n={8} title="通勤放射" sub="同一个起点，三个方向的真实驾车时间 · 路径规划 API" color={C.amber} />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          alignItems: 'flex-end',
        }}
      >
        {LINES.map((l, i) => {
          const op = interpolate(frame, [l.delay + GROW - 10, l.delay + GROW + 14], [0.15, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div
              key={l.name}
              style={{
                opacity: op,
                background: C.panel,
                border: `1px solid ${C.line}`,
                borderLeft: `4px solid ${l.color}`,
                borderRadius: 10,
                padding: '10px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                minWidth: 300,
                justifyContent: 'flex-end',
              }}
            >
              <span style={{fontSize: 20, color: C.ink}}>{l.name}</span>
              <span style={{fontFamily: MONO, fontSize: 28, fontWeight: 600, color: l.color}}>{l.min.toFixed(0)}′</span>
            </div>
          );
        })}
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S08_DURATION = DUR_8S;
