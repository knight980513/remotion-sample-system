/**
 * S29 · 昼夜循环
 *
 * 效果：同一张底图，从清晨 06:00 走到夜里 22:00。天色一路走过
 *       靛蓝 → 晨金 → 正午 → 夕照 → 深蓝 → 夜，太阳划一道弧落到地平线下，
 *       月亮升起，城市 POI 的灯光和通勤路线依次亮起。
 *
 * 关键手法：
 *  1) 「调色」不靠调一堆散落的参数，而是把整条时间线写成 6 个关键帧，
 *     每帧带 (颜色, 不透明度, 饱和, 亮度, 泛黄) 五个量，中间线性插值。
 *     想改片子的情绪，只改这 6 行就够。
 *  2) 上色分两步：底图先吃一层 CSS filter（去饱和 / 压暗 / 加黄），
 *     再叠一层 mix-blend-mode: multiply 的色片。multiply 的好处是
 *     白色色片等于不动、彩色色片只会「染色」不会「糊白」，
 *     过渡到夜景时非常自然。
 *  3) 夜灯用两条 path：一条模糊的外发光 + 一条锐利的核心点，
 *     比 300 个带 filter 的 circle 便宜得多。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {basemapImageProps, CITYMAP} from '../basemap';
import {WEATHER} from '../data/weather';
import {poiByKey} from '../data/poi';
import {pickLeg, TRIPS} from '../data/routes';
import {lineToPath} from '../geo';
import {MapStage} from '../stage';
import {Backdrop, HudChips, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, PAD, W} from '../theme';

const PLANE = CITYMAP.plane;
const BASE = 1300;
const K = BASE / PLANE.plane;

type Tone = {at: number; col: [number, number, number]; a: number; sat: number; bri: number; sep: number};

/** 6 个调色关键帧，改这 6 行就能换整片的情绪 */
const TONES: Tone[] = [
  {at: 0.0, col: [72, 60, 124], a: 0.44, sat: 0.72, bri: 0.7, sep: 0.28},
  {at: 0.14, col: [255, 196, 152], a: 0.15, sat: 0.96, bri: 0.96, sep: 0.12},
  {at: 0.34, col: [255, 255, 255], a: 0.0, sat: 1.02, bri: 1.06, sep: 0.0},
  {at: 0.62, col: [255, 168, 88], a: 0.17, sat: 1.06, bri: 1.0, sep: 0.09},
  {at: 0.78, col: [86, 92, 186], a: 0.35, sat: 0.84, bri: 0.82, sep: 0.08},
  {at: 1.0, col: [5, 9, 26], a: 0.68, sat: 0.52, bri: 0.56, sep: 0.0},
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const sampleTone = (t: number): Tone => {
  let i = 0;
  while (i < TONES.length - 2 && t > TONES[i + 1].at) i++;
  const a = TONES[i];
  const b = TONES[i + 1];
  const u = (t - a.at) / (b.at - a.at || 1);
  const e = u * u * (3 - 2 * u); // smoothstep，避免关键帧处折线感
  return {
    at: t,
    col: [
      Math.round(lerp(a.col[0], b.col[0], e)),
      Math.round(lerp(a.col[1], b.col[1], e)),
      Math.round(lerp(a.col[2], b.col[2], e)),
    ],
    a: lerp(a.a, b.a, e),
    sat: lerp(a.sat, b.sat, e),
    bri: lerp(a.bri, b.bri, e),
    sep: lerp(a.sep, b.sep, e),
  };
};

/** 夜灯采样：商场 + 地铁站 */
const LIGHT_PTS = [...poiByKey('购物中心').points, ...poiByKey('地铁站').points].map((p) =>
  PLANE.project([p.lng, p.lat])
);
const dotPath = (r: number) =>
  LIGHT_PTS.map(
    (p) => `M${(p[0] - r).toFixed(1)} ${p[1].toFixed(1)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`
  ).join('');
const GLOW_PATH = dotPath(7 / K);
const CORE_PATH = dotPath(2.2 / K);

const ROUTE_PATHS = TRIPS.map((t) => lineToPath(pickLeg(t, 'driving').points, PLANE.project));
const TODAY = WEATHER.casts[0];

export const S29DayNightCycle: React.FC = () => {
  const frame = useCurrentFrame();

  const t = interpolate(frame, [10, 452], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const tone = sampleTone(t);
  const hour = 6 + t * 16;

  const lights = interpolate(t, [0.66, 0.82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 太阳：0 → 0.8 走完一道弧
  const sunT = Math.min(1, t / 0.8);
  const sunVis = interpolate(t, [0.76, 0.86], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const sunX = 180 + sunT * 1560;
  const sunY = 790 - Math.sin(Math.PI * sunT) * 560;

  // 月亮：0.8 → 1
  const moonT = interpolate(t, [0.8, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const moonX = 240 + moonT * 1440;
  const moonY = 780 - Math.sin(Math.PI * moonT) * 240;

  const hh = Math.floor(hour);
  const mm = Math.floor((hour - hh) * 60);

  return (
    <Backdrop bg="#03060C" grid={false} vignette={0.34}>
      <MapStage
        plane={PLANE}
        base={BASE}
        filter={`saturate(${tone.sat}) brightness(${tone.bri}) sepia(${tone.sep})`}
      >
        <image {...basemapImageProps} href={CITYMAP.img} />

        {/* 夜间通勤路线发光 */}
        {lights > 0.02
          ? ROUTE_PATHS.map((d, i) => (
              <g key={i} opacity={lights}>
                <path d={d} fill="none" stroke={C.amber} strokeOpacity={0.3} strokeWidth={13 / K} strokeLinecap="round" />
                <path d={d} fill="none" stroke={C.amber} strokeOpacity={0.85} strokeWidth={2.6 / K} strokeLinecap="round" />
              </g>
            ))
          : null}

        {/* 夜灯 */}
        {lights > 0.02 ? (
          <g opacity={lights}>
            <path d={GLOW_PATH} fill={C.amber} fillOpacity={0.5} style={{filter: `blur(${9 / K}px)`}} />
            <path d={CORE_PATH} fill="#FFF3D8" />
          </g>
        ) : null}
      </MapStage>

      {/* 色片 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `rgb(${tone.col[0]},${tone.col[1]},${tone.col[2]})`,
          opacity: tone.a,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />

      {/* 天光 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(120% 68% at ${(sunX / W) * 100}% ${(sunY / H) * 100}%, rgba(255,226,180,${
            0.34 * sunVis
          }) 0%, rgba(255,190,120,0) 62%)`,
          pointerEvents: 'none',
        }}
      />

      {/* 太阳 / 月亮 */}
      <div
        style={{
          position: 'absolute',
          left: sunX - 46,
          top: sunY - 46,
          width: 92,
          height: 92,
          borderRadius: '50%',
          background: 'radial-gradient(circle, #FFF6DF 0%, #FFD98A 42%, rgba(255,200,120,0) 72%)',
          boxShadow: '0 0 90px 34px rgba(255,206,130,0.34)',
          opacity: sunVis,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: moonX - 34,
          top: moonY - 34,
          width: 68,
          height: 68,
          borderRadius: '50%',
          background: 'radial-gradient(circle at 36% 34%, #F4F8FF 0%, #C9D6EA 62%, #94A6C4 100%)',
          boxShadow: '0 0 70px 24px rgba(180,205,245,0.22)',
          opacity: moonT,
        }}
      />

      <LowerThird n={29} title="昼夜循环" sub="6 个调色关键帧 · 06:00 → 22:00" color={C.amber} />

      {/* 时钟 */}
      <div style={{position: 'absolute', right: PAD, top: 196, textAlign: 'right'}}>
        <div style={{fontFamily: MONO, fontSize: 20, color: C.faint, letterSpacing: 3, marginBottom: 6}}>
          LOCAL TIME
        </div>
        <div style={{fontFamily: MONO, fontSize: 76, fontWeight: 700, color: C.ink, letterSpacing: -2}}>
          {String(hh).padStart(2, '0')}:{String(mm).padStart(2, '0')}
        </div>
        <div style={{fontSize: 22, color: C.sub, marginTop: 8}}>
          {TODAY.dayweather} · {TODAY.daytemp}° / {TODAY.nighttemp}°
        </div>
      </div>

      {/* 时间刻度条 */}
      <div
        style={{
          position: 'absolute',
          left: PAD,
          right: PAD,
          bottom: PAD + 22,
          opacity: 0.9,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8}}>
          {[6, 10, 14, 18, 22].map((h) => (
            <span key={h} style={{fontFamily: MONO, fontSize: 16, color: C.faint}}>
              {String(h).padStart(2, '0')}:00
            </span>
          ))}
        </div>
        <div style={{height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2, position: 'relative'}}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${t * 100}%`,
              borderRadius: 2,
              background: `linear-gradient(90deg, #4A3C7C 0%, #FFC498 16%, #FFFFFF 34%, #FFA858 62%, #565CBA 78%, #05091A 100%)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: `calc(${t * 100}% - 7px)`,
              top: -7,
              width: 14,
              height: 18,
              borderRadius: 4,
              background: C.ink,
            }}
          />
        </div>
      </div>

      <HudChips
        start={40}
        items={[
          {label: '当前亮度', value: `${Math.round(tone.bri * 100)}%`, color: C.amber},
          {label: '夜灯', value: `${LIGHT_PTS.length} 点`, color: C.amber},
          {label: '天气源', value: 'weather API', color: C.sub},
        ]}
        style={{bottom: PAD + 96}}
      />

      <SourceNote text="底图 · 静态地图 API ｜ 天气 · 天气查询 API ｜ 点位 · 关键字搜索 API" />
    </Backdrop>
  );
};

export const S29_DURATION = DUR_8S;
