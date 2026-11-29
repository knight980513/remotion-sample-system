/**
 * S15 · 反常识数字冲击
 *
 * 效果：先把成都的轮廓铺满整个画面，然后一个巨大的数字从 0 滚到 14,330；
 *       紧接着「6.7 ×」带着过冲砸进画面，深圳的轮廓在同一比例尺下出现 ——
 *       视觉上「这么大一块地方，其实等于 6.7 个深圳」。
 *
 * 关键手法：
 *  数字冲击的节奏靠「分段 + 不同缓动」堆出来：
 *  计数用 easeOut（先快后慢，像刹住），倍数用 easeOutBack（砸进来带过冲）。
 *  轮廓用同一投影平面，所以深圳的比例是真实的，不是「感觉上很小」。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CHENGDU, CITIES} from '../data/boundaries';
import type {LngLat} from '../data/boundaries';
import {boundsOfAreas, createPlane, easeOutBack, mainRing, ringCentroid, ringToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, Counter, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const SZ = CITIES.find((c) => c.name.includes('深圳')) ?? CITIES[0];
const PLANE = createPlane(boundsOfAreas([CHENGDU]), {padding: 150});
const K = stageK(PLANE);

const CD_RING = mainRing(CHENGDU);
const CD_C = ringCentroid(CD_RING);
const SZ_C = ringCentroid(mainRing(SZ));
const SHIFT: LngLat = [CD_C[0] - SZ_C[0], CD_C[1] - SZ_C[1]];
const SZ_D = ringToPath(
  mainRing(SZ).map(([lng, lat]): LngLat => [lng + SHIFT[0], lat + SHIFT[1]]),
  PLANE.project
);
const RATIO = CHENGDU.areaKm2 / SZ.areaKm2;

export const S15FactShock: React.FC = () => {
  const frame = useCurrentFrame();

  const bgIn = interpolate(frame, [0, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const numberIn = interpolate(frame, [26, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ratioRaw = interpolate(frame, [156, 200], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ratioE = easeOutBack(ratioRaw, 1.9);
  const szIn = interpolate(frame, [196, 248], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const kicker = interpolate(frame, [266, 306], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.028)" gridId="s15">
      <MapStage plane={PLANE} scale={interpolate(frame, [0, 480], [1.05, 1.0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}>
        <path d={ringToPath(CD_RING, PLANE.project)} fill={C.accent} fillOpacity={0.05 * bgIn} />
        <path d={ringToPath(CD_RING, PLANE.project)} fill="none" stroke={C.accent} strokeOpacity={0.35} strokeWidth={2.6 / K} strokeLinejoin="round" />

        {szIn > 0 ? (
          <g opacity={szIn}>
            <path d={SZ_D} fill={C.amber} fillOpacity={0.3} />
            <path d={SZ_D} fill="none" stroke={C.amber} strokeWidth={4 / K} strokeLinejoin="round" />
          </g>
        ) : null}
      </MapStage>

      <LowerThird n={15} title="反常识数字冲击" sub="同一比例尺下的真实换算 · 行政区划查询 API" color={C.amber} />

      {/* 主数字 */}
      <div
        style={{
          position: 'absolute',
          left: PAD,
          top: 300,
          opacity: numberIn,
          transform: `translateY(${(1 - numberIn) * 24}px)`,
        }}
      >
        <div style={{fontSize: 22, color: C.faint, letterSpacing: 4, marginBottom: 10}}>
          {CHENGDU.name} · 市域面积
        </div>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 14}}>
          <Counter to={CHENGDU.areaKm2} start={30} end={144} size={168} color={C.ink} />
          <span style={{fontSize: 42, color: C.sub, fontFamily: MONO}}>km²</span>
        </div>
      </div>

      {/* 倍数 */}
      {ratioRaw > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: PAD,
            top: 528,
            opacity: Math.min(1, ratioRaw * 2.2),
            transform: `scale(${Math.max(0.3, ratioE)})`,
            transformOrigin: 'left center',
            display: 'flex',
            alignItems: 'baseline',
            gap: 18,
          }}
        >
          <span style={{fontFamily: MONO, fontSize: 140, fontWeight: 700, color: C.amber, letterSpacing: -6}}>
            {RATIO.toFixed(1)}×
          </span>
          <span style={{fontSize: 34, color: C.sub}}>
            = {SZ.name} 的 {RATIO.toFixed(1)} 倍
          </span>
        </div>
      ) : null}

      {/* 结论 */}
      <div
        style={{
          position: 'absolute',
          left: PAD,
          bottom: PAD + 96,
          opacity: kicker,
          transform: `translateY(${(1 - kicker) * 16}px)`,
          fontSize: 34,
          color: C.ink,
          letterSpacing: 1,
        }}
      >
        同样一片西南腹地，{SZ.name} 只有它的
        <span style={{color: C.amber, fontFamily: MONO, fontWeight: 700}}> {Math.round(100 / RATIO)}%</span>
      </div>

      {/* 右下角对照卡 */}
      <div
        style={{
          position: 'absolute',
          right: PAD,
          bottom: PAD + 90,
          opacity: interpolate(frame, [210, 250], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
          background: 'rgba(10,17,30,0.72)',
          border: `1px solid ${C.line}`,
          borderRadius: 14,
          padding: '18px 24px',
          backdropFilter: 'blur(12px)',
          textAlign: 'right',
        }}
      >
        <div style={{fontSize: 18, color: C.faint, letterSpacing: 2, marginBottom: 10}}>深圳</div>
        <div style={{fontFamily: MONO, fontSize: 40, fontWeight: 700, color: C.amber}}>
          {SZ.areaKm2.toLocaleString('en-US')}
          <span style={{fontSize: 20, color: C.sub}}> km²</span>
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S15_DURATION = DUR_8S;
