/**
 * S05 · 半径扫描
 *
 * 效果：以天府广场为圆心，一圈 5 公里地向外扫描，
 *       每扫到一处的点位就点亮，左下角同步报出「5/10/20 公里内有多少个」。
 *
 * 关键手法：
 *  每个点位先算出到圆心的真实球面距离（haversine），
 *  再和同一帧的波前半径比较 —— 谁亮谁不亮完全由数据决定，
 *  所以这个镜头不只是好看，它是一条真实的数据结论。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AMAP_CENTER} from '../amap-config';
import {DISTRICTS} from '../data/boundaries';
import {poiByKey} from '../data/poi';
import {boundsOfAreas, createPlane, haversineKm} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const CAT = poiByKey('咖啡馆');
const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 104});
const K = stageK(PLANE);
const ORIGIN = PLANE.project(AMAP_CENTER);
const RING_KM = [5, 10, 15, 20, 25, 30];
const KM2U = (km: number) => km / PLANE.kmPerUnit;

const PTS = CAT.points
  .map((p) => ({
    ...p,
    xy: PLANE.project([p.lng, p.lat]),
    km: haversineKm(AMAP_CENTER, [p.lng, p.lat]),
  }))
  .sort((a, b) => a.km - b.km);

/** 真实统计：5/10/20 公里内各有几个点 */
const COUNT = (r: number) => PTS.filter((p) => p.km <= r).length;
const STATS = [
  {r: 5, n: COUNT(5)},
  {r: 10, n: COUNT(10)},
  {r: 20, n: COUNT(20)},
];

const WAVE_A = 30;
const WAVE_B = 250;

export const S05RadiusScan: React.FC = () => {
  const frame = useCurrentFrame();

  const waveKm = interpolate(frame, [WAVE_A, WAVE_B], [0, 32], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pulse = 1 + Math.sin(frame / 6) * 0.12;

  return (
    <Backdrop gridColor="rgba(255,255,255,0.035)" gridId="s05">
      <MapStage plane={PLANE}>
        {/* 起点脉冲 */}
        <g transform={`translate(${ORIGIN[0]} ${ORIGIN[1]})`}>
          <circle r={(52 / K) * pulse} fill={C.coral} fillOpacity={0.12} />
          <circle r={9 / K} fill={C.coral} />
        </g>

        {/* 等距圈：波前扫到才画出来 */}
        {RING_KM.map((km, i) => {
          const p = interpolate(frame, [WAVE_A + i * 22, WAVE_A + i * 22 + 34], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (p <= 0) return null;
          return (
            <g key={km} opacity={p}>
              <circle
                cx={ORIGIN[0]}
                cy={ORIGIN[1]}
                r={KM2U(km)}
                fill="none"
                stroke={km <= waveKm ? C.coral : C.ink}
                strokeOpacity={km <= waveKm ? 0.6 : 0.2}
                strokeWidth={(km <= waveKm ? 2.6 : 1.4) / K}
                strokeDasharray={km <= waveKm ? undefined : `${8 / K} ${10 / K}`}
              />
              <text
                x={ORIGIN[0]}
                y={ORIGIN[1] - KM2U(km) - 8 / K}
                fill={km <= waveKm ? C.coral : C.faint}
                fontSize={20 / K}
                fontFamily={MONO}
                textAnchor="middle"
              >
                {km} km
              </text>
            </g>
          );
        })}

        {/* 点位：被波前扫过即点亮 */}
        {PTS.map((p, i) => {
          const on = waveKm >= p.km;
          const t = on
            ? interpolate(frame, [WAVE_A + (p.km / 32) * (WAVE_B - WAVE_A), WAVE_A + (p.km / 32) * (WAVE_B - WAVE_A) + 16], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            : 0;
          const base = interpolate(p.km, [0, 32], [0.28, 0.1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <g key={`${p.name}-${i}`} transform={`translate(${p.xy[0]} ${p.xy[1]})`}>
              {on ? (
                <>
                  <circle r={((t < 1 ? 6 + 30 * t : 6) / K)} fill="none" stroke={CAT.color} strokeOpacity={(1 - t) * 0.8} strokeWidth={2 / K} />
                  <circle r={7 / K} fill="#FFFFFF" />
                  <circle r={13 / K} fill="none" stroke={CAT.color} strokeOpacity={0.9} strokeWidth={2.4 / K} />
                </>
              ) : (
                <circle r={4 / K} fill={CAT.color} fillOpacity={base} />
              )}
            </g>
          );
        })}
      </MapStage>

      <LowerThird n={5} title="半径扫描" sub={`以天府广场为圆心 · ${CAT.label}点位按真实距离点亮`} color={C.coral} />

      <div style={{position: 'absolute', right: PAD, top: PAD + 30, textAlign: 'right'}}>
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2}}>扫描半径</div>
        <div style={{fontFamily: MONO, fontSize: 76, fontWeight: 700, color: C.coral, letterSpacing: -2}}>
          {waveKm.toFixed(1)}
          <span style={{fontSize: 28, color: C.sub}}> km</span>
        </div>
        <div style={{marginTop: 26, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-end'}}>
          {STATS.map((s) => {
            const shown = waveKm >= s.r;
            return (
              <div
                key={s.r}
                style={{
                  opacity: shown ? 1 : 0.18,
                  background: shown ? 'rgba(255,122,92,0.14)' : C.panel,
                  border: `1px solid ${shown ? 'rgba(255,122,92,0.4)' : C.line}`,
                  borderRadius: 10,
                  padding: '8px 16px',
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 12,
                }}
              >
                <span style={{fontSize: 18, color: C.sub}}>{s.r} km 内</span>
                <span style={{fontFamily: MONO, fontSize: 30, fontWeight: 600, color: C.ink}}>{s.n}</span>
                <span style={{fontSize: 17, color: C.faint}}>个</span>
              </div>
            );
          })}
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S05_DURATION = DUR_8S;
