/**
 * S28 · 图层剖切
 *
 * 效果：画面被四条斜线切成 4 条平行四边形，每条里放一个「图层」：
 *       ① 纯底图 ② 底图 + 区县边界 ③ 底图 + 地铁站点 ④ 底图 + 通勤路线。
 *       四条依次滑入拼合，最后整块轻轻「炸开」一下，说明这是四层叠出来的。
 *
 * 关键手法：
 *  1) 每一条都是同一套地图变换 + 不同的 clipPath。因为变换完全一致，
 *     四条拼回去就是一张严丝合缝的地图 —— 这是「剖切」看起来成立的全部秘密。
 *  2) 滑入只动 clipPath 的 x，不动内容。所以是「切片从右边推进来」，
 *     内容自始至终没有位移，拼合瞬间不会出现错位。
 *  3) 斜线角度固定 96px 水平偏移（约 8°），四条共用同一组斜线，
 *     所以条与条之间天然共享边界，不会留缝。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {basemapImageProps, CITYMAP} from '../basemap';
import {DISTRICTS} from '../data/boundaries';
import {poiByKey} from '../data/poi';
import {pickLeg, ROUTE_ORIGIN, TRIPS, parseLngLat} from '../data/routes';
import {lineToPath, ringsToPath} from '../geo';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, SERIES, W} from '../theme';

const PLANE = CITYMAP.plane;
const BASE = 1420;
const K = BASE / PLANE.plane;
const G = `translate(${W / 2} ${H / 2}) scale(${K}) translate(${-PLANE.plane / 2} ${-PLANE.plane / 2})`;

const SLANT = 96;
const N = 4;

const DIST_PATHS = DISTRICTS.map((d) => ringsToPath(d.rings, PLANE.project));
const CITY_OUTLINE = ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project);
const METRO = poiByKey('地铁站');
const METRO_PTS = METRO.points.map((p) => PLANE.project([p.lng, p.lat]));

const ROUTE_PATHS = TRIPS.map((t, i) => ({
  d: lineToPath(pickLeg(t, 'driving').points, PLANE.project),
  color: SERIES[i % SERIES.length],
  name: i === 0 ? '市中心' : i === 1 ? '双流机场' : '春熙路',
}));
const ORIGIN_P = PLANE.project(parseLngLat(ROUTE_ORIGIN.lnglat));

const bandPoly = (i: number, off: number) => {
  const x0 = (i * W) / N;
  const x1 = ((i + 1) * W) / N;
  return [
    `${x0 - SLANT + off},-40`,
    `${x1 - SLANT + off},-40`,
    `${x1 + SLANT + off},${H + 40}`,
    `${x0 + SLANT + off},${H + 40}`,
  ].join(' ');
};

const LABELS = ['底图 BASEMAP', '区县边界 DISTRICTS', '地铁站点 METRO', '通勤路线 ROUTES'];

export const S28LayerStackSplit: React.FC = () => {
  const frame = useCurrentFrame();

  const enter = (i: number) =>
    interpolate(frame, [12 + i * 18, 84 + i * 18], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

  /** 收口后轻微炸开，说明这是四层 */
  const boom = interpolate(frame, [330, 372, 424], [0, 1, 0.22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const settle = interpolate(frame, [84, 150], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop bg="#05080E" grid={false} vignette={0.5}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          {Array.from({length: N}, (_, i) => (
            <clipPath key={i} id={`s28-b${i}`}>
              <polygon points={bandPoly(i, (1 - enter(i)) * 1500)} />
            </clipPath>
          ))}
        </defs>

        {Array.from({length: N}, (_, i) => (
          <g key={i} clipPath={`url(#s28-b${i})`}>
            <g transform={`translate(0 ${(i - (N - 1) / 2) * boom * 12})`}>
              <g transform={G}>
                <image {...basemapImageProps} href={CITYMAP.img} opacity={0.92} />

                {i >= 1 ? (
                  <>
                    {DIST_PATHS.map((d, j) => (
                      <path
                        key={j}
                        d={d}
                        fill="none"
                        stroke={C.accent}
                        strokeOpacity={0.7}
                        strokeWidth={1.5 / K}
                      />
                    ))}
                    <path d={CITY_OUTLINE} fill="none" stroke={C.ink} strokeWidth={3.6 / K} />
                  </>
                ) : null}

                {i === 2
                  ? METRO_PTS.map((p, j) => (
                      <circle
                        key={j}
                        cx={p[0]}
                        cy={p[1]}
                        r={(2.6 + 2.4 * settle * ((j % 3) === 0 ? 1 : 0)) / K}
                        fill={METRO.color}
                        fillOpacity={0.9}
                      />
                    ))
                  : null}

                {i === 3
                  ? ROUTE_PATHS.map((r, j) => (
                      <g key={j}>
                        <path
                          d={r.d}
                          fill="none"
                          stroke={r.color}
                          strokeOpacity={0.35}
                          strokeWidth={10 / K}
                          strokeLinecap="round"
                        />
                        <path
                          d={r.d}
                          fill="none"
                          stroke={r.color}
                          strokeWidth={3.4 / K}
                          strokeLinecap="round"
                        />
                      </g>
                    ))
                  : null}

                {i === 3 ? <circle cx={ORIGIN_P[0]} cy={ORIGIN_P[1]} r={7 / K} fill="#FFFFFF" /> : null}
              </g>
            </g>
          </g>
        ))}

        {/* 分隔斜线 */}
        {Array.from({length: N + 1}, (_, i) => {
          const x = (i * W) / N;
          return (
            <line
              key={i}
              x1={x - SLANT}
              y1={-40}
              x2={x + SLANT}
              y2={H + 40}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth={1.6}
              opacity={settle}
            />
          );
        })}
      </svg>

      <LowerThird n={28} title="图层剖切" sub="同一套变换 · 四种 clipPath · 四层叠出全貌" color={C.teal} />

      {/* 条带标签 */}
      {LABELS.map((t, i) => {
        const e = enter(i);
        const cx = (i * W) / N + W / (2 * N);
        return (
          <div
            key={t}
            style={{
              position: 'absolute',
              left: cx - 170,
              top: 902,
              width: 340,
              textAlign: 'center',
              opacity: e,
              transform: `translateY(${(1 - e) * 18}px)`,
            }}
          >
            <div
              style={{
                display: 'inline-block',
                padding: '10px 20px',
                borderRadius: 999,
                background: 'rgba(6,11,20,0.86)',
                border: `1px solid ${SERIES[i % SERIES.length]}`,
                fontFamily: MONO,
                fontSize: 19,
                letterSpacing: 1.5,
                color: SERIES[i % SERIES.length],
              }}
            >
              {t}
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 176,
          textAlign: 'center',
          fontFamily: MONO,
          fontSize: 19,
          letterSpacing: 4,
          color: C.faint,
          opacity: settle,
        }}
      >
        一层 → 四层 · 信息的叠加顺序
      </div>

      <SourceNote text="底图 · 静态地图 API ｜ 边界 · 行政区划查询 ｜ 站点 · 关键字搜索 ｜ 路线 · 路径规划" />
    </Backdrop>
  );
};

export const S28_DURATION = DUR_8S;
