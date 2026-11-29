/**
 * S07 · 路线生长 + 彗尾流光
 *
 * 效果：一条真实驾车路线从起点一笔生长到终点，描完后两道流光沿路线反复划过；
 *       起点终点有标记与地名，右下角报出真实里程与耗时。
 *
 * 关键手法：
 *  生长与流光都建立在 pathLength={1}（周长归一化）之上：
 *   - 生长：strokeDasharray="1 1"，dashoffset 从 1 → 0
 *   - 流光：strokeDasharray="尾巴长 1"，dashoffset 从 1 → -尾巴长，光带就会整条跑过去
 *  流光的头部再叠一个实心亮点，位置用 pointAt() 按弧长求，和光带严格对齐。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AMAP_CENTER} from '../amap-config';
import {DISTRICTS} from '../data/boundaries';
import {pickLeg, TRIPS} from '../data/routes';
import {boundsOfAreas, createPlane, lineToPath, pointAt} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_6S, MONO, PAD} from '../theme';

const TRIP = TRIPS[0];
const LEG = pickLeg(TRIP, 'driving');
const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 150});
const K = stageK(PLANE);
const PTS = LEG.points.map(PLANE.project);
const D = lineToPath(LEG.points, PLANE.project, 2);
const A = PLANE.project(AMAP_CENTER);
const B = PTS[PTS.length - 1] ?? A;
const KM = LEG.distance / 1000;
const MIN = LEG.duration / 60;

const GROW_A = 24;
const GROW_B = 168;

export const S07RouteComet: React.FC = () => {
  const frame = useCurrentFrame();

  const grow = interpolate(frame, [GROW_A, GROW_B], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const tail = 0.13;
  const flow = (offset: number) => {
    const p = ((frame - GROW_B - 20) / 92 + offset) % 1;
    const t = p < 0 ? 0 : p;
    return interpolate(t, [0, 1], [1, -tail], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  };
  const showFlow = frame > GROW_B + 20;

  const head = pointAt(PTS, grow);
  // 两道流光的头部位置：匀速循环 0→1，第二道错开半个周期
  const flowT = ((frame - GROW_B - 20) / 92) % 1;
  const cometA = flowT;
  const cometB = (flowT + 0.5) % 1;

  return (
    <Backdrop gridColor="rgba(255,255,255,0.035)" gridId="s07">
      <MapStage plane={PLANE}>
        {/* 底衬轮廓，给路线一个空间参照 */}
        <path
          d={DISTRICTS.flatMap((d) => d.rings)
            .slice(0, 24)
            .map((r) => `M${r.map((p) => PLANE.project(p).map((n) => n.toFixed(1)).join(' ')).join('L')}Z`)
            .join('')}
          fill="none"
          stroke={C.ink}
          strokeOpacity={0.09}
          strokeWidth={1.4 / K}
        />

        {/* 路线：外发光 */}
        <path d={D} fill="none" stroke={C.teal} strokeOpacity={0.16} strokeWidth={16 / K} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - grow} />
        {/* 路线主体 */}
        <path d={D} fill="none" stroke={C.teal} strokeWidth={4.5 / K} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - grow} />

        {/* 流光 */}
        {showFlow ? (
          <>
            <path d={D} fill="none" stroke="#FFFFFF" strokeOpacity={0.95} strokeWidth={7 / K} strokeLinecap="round" pathLength={1} strokeDasharray={`${tail} 1`} strokeDashoffset={flow(0)} />
            <path d={D} fill="none" stroke={C.accent} strokeOpacity={0.7} strokeWidth={10 / K} strokeLinecap="round" pathLength={1} strokeDasharray={`${tail * 0.7} 1`} strokeDashoffset={flow(0.45)} />
          </>
        ) : null}

        {/* 生长中的笔头 */}
        {grow > 0.001 && grow < 0.999 ? (
          <g transform={`translate(${head[0]} ${head[1]})`}>
            <circle r={22 / K} fill={C.teal} fillOpacity={0.2} />
            <circle r={7 / K} fill="#FFFFFF" />
          </g>
        ) : null}

        {/* 起终点 */}
        <g transform={`translate(${A[0]} ${A[1]})`}>
          <circle r={16 / K} fill={C.amber} fillOpacity={0.25} />
          <circle r={8 / K} fill={C.amber} />
          <text x={0} y={-30 / K} fill={C.ink} fontSize={24 / K} fontWeight={600} textAnchor="middle" fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif">
            天府广场
          </text>
        </g>
        {grow > 0.6 ? (
          <g transform={`translate(${B[0]} ${B[1]})`} opacity={interpolate(grow, [0.6, 1], [0, 1])}>
            <circle r={16 / K} fill={C.coral} fillOpacity={0.25} />
            <circle r={8 / K} fill={C.coral} />
            <text x={0} y={-30 / K} fill={C.ink} fontSize={24 / K} fontWeight={600} textAnchor="middle" fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif">
              成都东站
            </text>
          </g>
        ) : null}

        {/* 流光头部 */}
        {showFlow
          ? [cometA, cometB].map((c, i) => {
              const pt = pointAt(PTS, Math.min(Math.max(c, 0), 1));
              const op = interpolate(c, [0, 0.06, 0.94, 1], [0, 1, 1, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return (
                <g key={i} transform={`translate(${pt[0]} ${pt[1]})`} opacity={op}>
                  <circle r={26 / K} fill={C.accent} fillOpacity={0.16} />
                  <circle r={9 / K} fill="#FFFFFF" />
                </g>
              );
            })
          : null}
      </MapStage>

      <LowerThird n={7} title="路线生长 + 彗尾流光" sub="天府广场 → 成都东站 · 高德路径规划 API（驾车）" color={C.teal} />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 40,
          textAlign: 'right',
          opacity: interpolate(frame, [GROW_B - 30, GROW_B + 10], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2}}>路线里程</div>
        <div style={{fontFamily: MONO, fontSize: 72, fontWeight: 700, color: C.ink, letterSpacing: -2}}>
          {KM.toFixed(1)}
          <span style={{fontSize: 28, color: C.sub}}> km</span>
        </div>
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2, marginTop: 18}}>预计耗时</div>
        <div style={{fontFamily: MONO, fontSize: 72, fontWeight: 700, color: C.teal, letterSpacing: -2}}>
          {MIN.toFixed(0)}
          <span style={{fontSize: 28, color: C.sub}}> 分钟</span>
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S07_DURATION = DUR_6S;
