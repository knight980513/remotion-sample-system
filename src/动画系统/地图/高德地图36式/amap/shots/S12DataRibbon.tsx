/**
 * S12 · 数据条带
 *
 * 效果：右侧一排横向数据条依次生长，每长出一根，地图上对应的区县同步亮起 ——
 *       把「数字」和「地方」在时间上绑在一起，观众不需要来回找对应关系。
 *
 * 关键手法：
 *  地图用 MapStage 的 dx 参数整体左移，给右侧让出排版位；
 *  条与地图共用同一个 delay，所以「第几根条 → 哪个区县」永远同步。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, createPlane, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD, SERIES} from '../theme';

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 96});
const K = stageK(PLANE, 700);

/** 去掉几个过小的中心城区，否则条会被压成一条线 */
const RANKED = [...DISTRICTS].sort((a, b) => b.areaKm2 - a.areaKm2).slice(0, 8);
const MAX = RANKED[0].areaKm2;
const BAR_MAX_W = 560;

const ITEMS = RANKED.map((d, i) => ({
  d,
  color: SERIES[i % SERIES.length],
  path: ringsToPath(d.rings, PLANE.project),
  c: PLANE.project(d.center),
  delay: 30 + i * 26,
}));
export const S12DataRibbon: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s12">
      <MapStage plane={PLANE} base={700} dx={-330}>
        <path
          d={ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project)}
          fill="#0E1A2B"
          stroke={C.ink}
          strokeOpacity={0.12}
          strokeWidth={1.4 / K}
        />
        {ITEMS.map((it) => {
          const p = interpolate(frame, [it.delay, it.delay + 30], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (p <= 0) return null;
          const pulse = interpolate(frame, [it.delay + 30, it.delay + 74], [0.35, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <g key={it.d.adcode}>
              <path d={it.path} fill={it.color} fillOpacity={0.22 + 0.4 * p} />
              <path d={it.path} fill="none" stroke={it.color} strokeWidth={3.4 / K} strokeLinejoin="round" />
              {pulse > 0.01 ? (
                <g transform={`translate(${it.c[0]} ${it.c[1]})`}>
                  <circle r={20 / K} fill="#FFFFFF" fillOpacity={pulse * 0.5} />
                </g>
              ) : null}
            </g>
          );
        })}
      </MapStage>

      <LowerThird n={12} title="数据条带" sub="地图与数据条同步生长 · 行政区划查询 API" color={SERIES[0]} />

      <div style={{position: 'absolute', right: PAD - 40, top: 236, width: 760}}>
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 3, marginBottom: 26, textAlign: 'right'}}>
          面积（km²）· 前 8 名
        </div>
        {ITEMS.map((it) => {
          const p = interpolate(frame, [it.delay, it.delay + 34], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const e = 1 - (1 - p) ** 3;
          const w = (it.d.areaKm2 / MAX) * BAR_MAX_W * e;
          return (
            <div key={it.d.adcode} style={{marginBottom: 22, opacity: Math.max(0.2, p)}}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 8,
                  paddingRight: 4,
                }}
              >
                <span style={{fontSize: 24, color: C.ink, fontWeight: 500}}>{it.d.name}</span>
                <span style={{fontFamily: MONO, fontSize: 26, fontWeight: 600, color: it.color}}>
                  {Math.round(it.d.areaKm2 * e).toLocaleString('en-US')}
                </span>
              </div>
              <div style={{height: 14, background: 'rgba(255,255,255,0.05)', borderRadius: 7, overflow: 'hidden'}}>
                <div style={{width: w, height: '100%', background: it.color, borderRadius: 7}} />
              </div>
            </div>
          );
        })}
        <div style={{fontSize: 18, color: C.faint, textAlign: 'right', marginTop: 8}}>
          条长按面积线性映射 · 最大值为满格
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S12_DURATION = DUR_8S;
