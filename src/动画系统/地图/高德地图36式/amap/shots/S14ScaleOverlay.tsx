/**
 * S14 · 同比例尺叠合
 *
 * 效果：两座城市的轮廓按「同一个比例尺」叠在画面正中，重心对齐，
 *       大的一方把所有空白都吃满，小的一方缩在中心 —— 尺寸差距一眼可见。
 *
 * 关键手法：
 *  两个城市共用同一个投影平面（由大的一方定范围），
 *  再把小的一方整体平移，使其重心与大的一方重合。
 *  平移量是一个经纬度常量偏移 —— 纬向用墨卡托 Y 表达，所以位移在两城之间保持一致。
 *  这个镜头和 S13 的分屏是互补的：分屏比形状，叠合比大小。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CHENGDU, CITIES} from '../data/boundaries';
import {boundsOfAreas, createPlane, mainRing, ringCentroid, ringToPath} from '../geo';
import type {LngLat} from '../data/boundaries';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const SZ = CITIES.find((c) => c.name.includes('深圳')) ?? CITIES[0];

const PLANE = createPlane(boundsOfAreas([CHENGDU]), {padding: 124});
const K = stageK(PLANE);

const CD_RING = mainRing(CHENGDU);
const SZ_RING = mainRing(SZ);
const CD_C = ringCentroid(CD_RING);
const SZ_C = ringCentroid(SZ_RING);
const SHIFT: LngLat = [CD_C[0] - SZ_C[0], CD_C[1] - SZ_C[1]];
const SZ_SHIFTED = SZ_RING.map(([lng, lat]): LngLat => [lng + SHIFT[0], lat + SHIFT[1]]);

const CD_D = ringToPath(CD_RING, PLANE.project);
const SZ_D = ringToPath(SZ_SHIFTED, PLANE.project);
const RATIO = CHENGDU.areaKm2 / SZ.areaKm2;

export const S14ScaleOverlay: React.FC = () => {
  const frame = useCurrentFrame();

  const cdIn = interpolate(frame, [18, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const szIn = interpolate(frame, [112, 176], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pulse = 1 + Math.sin(frame / 9) * 0.05;
  const szPulse = 1 + Math.sin(frame / 7) * 0.09;

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s14">
      <MapStage plane={PLANE}>
        {/* 大的一方：成都 */}
        <path d={CD_D} fill={C.accent} fillOpacity={0.06 * cdIn} />
        <path d={CD_D} fill="none" stroke={C.accent} strokeOpacity={0.16} strokeWidth={18 / K} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - cdIn} />
        <path d={CD_D} fill="none" stroke={C.accent} strokeWidth={4 / K} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - cdIn} />

        {/* 小的一方：深圳（重心对齐） */}
        <g transform={`translate(${PLANE.project(CD_C)[0]} ${PLANE.project(CD_C)[1]}) scale(${szIn > 0.999 ? szPulse : 1}) translate(${-PLANE.project(CD_C)[0]} ${-PLANE.project(CD_C)[1]})`}>
          <path d={SZ_D} fill={C.amber} fillOpacity={0.22 * szIn} />
          <path d={SZ_D} fill="none" stroke={C.amber} strokeOpacity={0.2} strokeWidth={14 / K} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - szIn} />
          <path d={SZ_D} fill="none" stroke={C.amber} strokeWidth={4.5 / K} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - szIn} />
        </g>

        {/* 重心标记 */}
        {szIn > 0.6 ? (
          <g transform={`translate(${PLANE.project(CD_C)[0]} ${PLANE.project(CD_C)[1]})`} opacity={interpolate(szIn, [0.6, 1], [0, 1])}>
            <circle r={(42 / K) * pulse} fill="#FFFFFF" fillOpacity={0.07} />
            <circle r={5 / K} fill="#FFFFFF" />
            <text x={0} y={-26 / K} fill={C.sub} fontSize={19 / K} textAnchor="middle" fontFamily={MONO}>
              重心对齐
            </text>
          </g>
        ) : null}
      </MapStage>

      <LowerThird n={14} title="同比例尺叠合" sub="重心对齐，按同一比例尺比较面积" color={C.amber} />

      <div style={{position: 'absolute', right: PAD, top: PAD + 26, textAlign: 'right'}}>
        <div style={{fontSize: 19, color: C.faint, letterSpacing: 2}}>面积比</div>
        <div style={{fontFamily: MONO, fontSize: 86, fontWeight: 700, color: C.ink, letterSpacing: -3}}>
          {RATIO.toFixed(1)}
          <span style={{fontSize: 34, color: C.sub}}> : 1</span>
        </div>
        <div style={{marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end'}}>
          <div style={{display: 'flex', gap: 12, alignItems: 'center'}}>
            <span style={{fontSize: 20, color: C.sub}}>{CHENGDU.name}</span>
            <span style={{fontFamily: MONO, fontSize: 28, fontWeight: 600, color: C.accent}}>
              {CHENGDU.areaKm2.toLocaleString('en-US')}
            </span>
          </div>
          <div style={{display: 'flex', gap: 12, alignItems: 'center'}}>
            <span style={{fontSize: 20, color: C.sub}}>{SZ.name}</span>
            <span style={{fontFamily: MONO, fontSize: 28, fontWeight: 600, color: C.amber}}>
              {SZ.areaKm2.toLocaleString('en-US')}
            </span>
          </div>
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S14_DURATION = DUR_8S;
