/**
 * S13 · 左右双城
 *
 * 效果：画面中间一刀切开，左右两座城市用完全相同的镜头语言、相同的节奏同时呈现，
 *       底部给出对比数字。分屏的意义是「同权重对照」，不让任何一边占便宜。
 *
 * 关键手法：
 *  两块画面其实是同一个 <svg> 里的两个 <g>，各自用一套自己的投影平面
 *  （按本城边界铺满自己的半幅），所以两座城市都会被「框满」，
 *  观感上大小相当，比的是形状而不是尺寸 —— 尺寸对比交给 S14 同比例尺叠合。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CHENGDU, CITIES} from '../data/boundaries';
import {boundsOfAreas, createPlane, mainRing, ringToPath} from '../geo';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, PAD, W} from '../theme';

const SZ = CITIES.find((c) => c.name.includes('深圳')) ?? CITIES[0];
const PANELS = [
  {area: CHENGDU, color: C.accent, cx: 492, delay: 22},
  {area: SZ, color: C.amber, cx: 1428, delay: 58},
].map((p) => {
  const plane = createPlane(boundsOfAreas([p.area]), {padding: 120});
  const k = 800 / plane.plane;
  return {
    ...p,
    plane,
    k,
    d: ringToPath(mainRing(p.area), plane.project),
    innerD: p.area.rings
      .slice(1)
      .map((r) => `M${r.map((q) => plane.project(q).map((n) => n.toFixed(1)).join(' ')).join('L')}Z`)
      .join(''),
  };
});

export const S13TwinCitySplit: React.FC = () => {
  const frame = useCurrentFrame();

  const divider = interpolate(frame, [8, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.028)" gridId="s13">
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {PANELS.map((p) => {
          const g = interpolate(frame, [p.delay, p.delay + 92], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <g
              key={p.area.adcode}
              transform={`translate(${p.cx} ${540}) scale(${p.k}) translate(-500 -500)`}
            >
              <path d={p.d} fill={p.color} fillOpacity={0.07 * g + 0.05} />
              <path d={p.d} fill="none" stroke={p.color} strokeOpacity={0.18} strokeWidth={14 / p.k} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} />
              <path d={p.d} fill="none" stroke={p.color} strokeWidth={4 / p.k} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} />
              {p.innerD ? (
                <path d={p.innerD} fill="none" stroke={p.color} strokeOpacity={0.35 * g} strokeWidth={1.4 / p.k} />
              ) : null}
            </g>
          );
        })}
      </svg>

      {/* 中缝 */}
      <div
        style={{
          position: 'absolute',
          left: W / 2 - 1,
          top: PAD + 120,
          width: 2,
          height: (H - 2 * (PAD + 120)) * divider,
          background: `linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.22) 18%, rgba(255,255,255,0.22) 82%, rgba(255,255,255,0) 100%)`,
        }}
      />

      <LowerThird n={13} title="左右双城" sub="同权重对照 · 两边按各自的边界铺满半幅" color={C.accent} />

      {PANELS.map((p) => {
        const t = interpolate(frame, [p.delay + 78, p.delay + 110], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const left = p.cx < W / 2;
        return (
          <div
            key={p.area.adcode}
            style={{
              position: 'absolute',
              top: 148,
              left: left ? PAD : undefined,
              right: left ? undefined : PAD,
              textAlign: left ? 'left' : 'right',
              opacity: t,
              transform: `translateY(${(1 - t) * 18}px)`,
            }}
          >
            <div style={{fontSize: 58, fontWeight: 600, color: C.ink, letterSpacing: 3}}>
              {p.area.name}
            </div>
            <div style={{fontFamily: MONO, fontSize: 22, color: C.faint, marginTop: 10, letterSpacing: 2}}>
              {p.area.adcode} · {p.area.level === 'city' ? 'CITY' : 'AREA'}
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: 'absolute',
          bottom: PAD + 24,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: 64,
          opacity: interpolate(frame, [150, 190], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        {PANELS.map((p) => (
          <div key={p.area.adcode} style={{textAlign: 'center'}}>
            <div style={{fontSize: 19, color: C.faint, letterSpacing: 2, marginBottom: 6}}>面积</div>
            <div style={{fontFamily: MONO, fontSize: 44, fontWeight: 700, color: p.color}}>
              {p.area.areaKm2.toLocaleString('en-US')}
              <span style={{fontSize: 22, color: C.sub}}> km²</span>
            </div>
          </div>
        ))}
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S13_DURATION = DUR_8S;
