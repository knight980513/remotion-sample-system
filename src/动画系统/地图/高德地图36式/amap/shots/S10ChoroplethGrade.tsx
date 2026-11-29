/**
 * S10 · 区县分级填色（面量图）
 *
 * 效果：20 个区县按面积从大到小依次染色，颜色分 5 档；
 *       右侧图例逐档点亮，最大的三个区县直接标出数值。
 *
 * 关键手法：
 *  分档不用「固定阈值」而用「按名次分位」（20 个区县 / 5 档 = 每档 4 个），
 *  这样不论换哪个城市，色阶分布都稳定，不会出现某档空着的情况。
 *  每个区的填充用 clipPath 限定在自己的轮廓里，所以不会串色。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, createPlane, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD, RAMP_BLUE} from '../theme';

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 92});
const K = stageK(PLANE);
const PER_BUCKET = Math.ceil(DISTRICTS.length / RAMP_BLUE.length);

/** 按名次分位：第 1 名所在档最深 */
const RANKED = [...DISTRICTS].sort((a, b) => b.areaKm2 - a.areaKm2);
const ITEMS = DISTRICTS.map((d) => {
  const rank = RANKED.findIndex((x) => x.adcode === d.adcode);
  const bucket = Math.min(RAMP_BLUE.length - 1, Math.floor(rank / PER_BUCKET));
  return {
    d,
    rank,
    bucket,
    color: RAMP_BLUE[bucket],
    path: ringsToPath(d.rings, PLANE.project),
    c: PLANE.project(d.center),
    delay: 24 + rank * 6,
  };
});

const TOP = RANKED.slice(0, 3);
const LAST_DELAY = 24 + RANKED.length * 6;

export const S10ChoroplethGrade: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s10">
      <MapStage plane={PLANE}>
        {/* 底色：整体先铺一层最暗的档，避免未染色的区县是空洞 */}
        <path d={ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project)} fill="#0E1A2B" />

        {ITEMS.map((it) => {
          const p = interpolate(frame, [it.delay, it.delay + 34], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (p <= 0) return null;
          return (
            <g key={it.d.adcode}>
              <path d={it.path} fill={it.color} opacity={0.2 + 0.8 * p} />
              <path d={it.path} fill="none" stroke="#0A111E" strokeOpacity={0.85} strokeWidth={2.4 / K} />
              <path d={it.path} fill="none" stroke={it.color} strokeOpacity={p * 0.9} strokeWidth={1.6 / K} />
            </g>
          );
        })}

        {/* 最大三个区县标数值 */}
        {TOP.map((d, i) => {
          const it = ITEMS.find((x) => x.d.adcode === d.adcode)!;
          const p = interpolate(frame, [it.delay + 26, it.delay + 52], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <g key={d.adcode} opacity={p}>
              <text x={it.c[0]} y={it.c[1] - 6 / K} fill="#FFFFFF" fontSize={27 / K} fontWeight={600} textAnchor="middle" fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif">
                {d.name}
              </text>
              <text x={it.c[0]} y={it.c[1] + 26 / K} fill="rgba(255,255,255,0.82)" fontSize={22 / K} textAnchor="middle" fontFamily={MONO}>
                {d.areaKm2.toLocaleString('en-US')} km²
              </text>
            </g>
          );
        })}
      </MapStage>

      <LowerThird n={10} title="区县分级填色" sub="按面积分位染色 · 行政区划查询 API" color={RAMP_BLUE[3]} />

      {/* 图例 */}
      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 10,
          opacity: interpolate(frame, [LAST_DELAY, LAST_DELAY + 34], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div style={{fontSize: 19, color: C.faint, letterSpacing: 2, marginBottom: 14}}>面积分位</div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end'}}>
          {[...RAMP_BLUE].reverse().map((color, i) => {
            const idx = RAMP_BLUE.length - 1 - i;
            const lo = idx * PER_BUCKET + 1;
            const hi = Math.min(DISTRICTS.length, (idx + 1) * PER_BUCKET);
            const t = interpolate(frame, [LAST_DELAY + 8 + (RAMP_BLUE.length - 1 - idx) * 10, LAST_DELAY + 34 + (RAMP_BLUE.length - 1 - idx) * 10], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return (
              <div key={color} style={{display: 'flex', alignItems: 'center', gap: 12, opacity: 0.25 + 0.75 * t}}>
                <span style={{fontSize: 18, color: C.sub}}>
                  第 {lo}–{hi} 名
                </span>
                <span style={{width: 74, height: 22, borderRadius: 5, background: color, display: 'block'}} />
              </div>
            );
          })}
        </div>
        <div style={{fontSize: 17, color: C.faint, marginTop: 14, textAlign: 'right'}}>深色 = 面积更大</div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S10_DURATION = DUR_8S;
