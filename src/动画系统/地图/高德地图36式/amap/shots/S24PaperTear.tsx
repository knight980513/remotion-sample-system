/**
 * S24 · 撕纸揭示
 *
 * 效果：一张灰掉的「原始底图」盖在上面，一张带区县填色的「数据图层」藏在下面。
 *       一条毛边撕口从右往左推进，把灰底图撕开，露出下面的彩色数据层，
 *       撕口边上还会崩出几片纸屑。
 *
 * 关键手法：
 *  1) 「撕」= 用一条带锯齿的封闭路径做 clipPath，只裁下面那层。
 *     锯齿不用随机数，而是三个不同频率正弦叠加（周期分别约 90 / 27 / 570 px），
 *     既有大起伏又有小毛刺，而且完全确定 —— 任何一帧拿来渲染结果都一样。
 *  2) 撕口本身要「像纸」得靠三样东西：一条近白的高光边（纸纤维断口）、
 *     一层向右淡出的黑色渐变（厚度投影）、以及一点点模糊。
 *  3) 锯齿形状固定不变，只让整条路径按 X 平移 —— 这样撕口是「整体在走」，
 *     而不是每一帧重新长出一个新形状（后者会像蠕动，很假）。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CITYMAP, basemapImageProps} from '../basemap';
import {DISTRICTS} from '../data/boundaries';
import {ringsToPath} from '../geo';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, PAD, SERIES, W} from '../theme';

const PLANE = CITYMAP.plane;
const BASE = 1160;
const K = BASE / PLANE.plane;
const G = `translate(${W / 2} ${H / 2}) scale(${K}) translate(${-PLANE.plane / 2} ${-PLANE.plane / 2})`;

const DISTRICT_PATHS = DISTRICTS.map((d, i) => ({
  adcode: d.adcode,
  d: ringsToPath(d.rings, PLANE.project),
  color: SERIES[i % SERIES.length],
}));
const CITY_OUTLINE = ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project);

/** 三个频率叠加的毛边 */
const jag = (y: number) =>
  Math.sin(y * 0.07) * 11 + Math.sin(y * 0.232 + 1.7) * 5 + Math.sin(y * 0.011 + 0.4) * 15;

/** 撕口区域：锯齿线右侧的全部面积（形状固定，靠平移推进） */
const TEAR = (() => {
  const parts: string[] = ['M-1200 -60', 'L0 -60'];
  for (let y = 0; y <= H; y += 14) parts.push(`L${jag(y).toFixed(1)} ${y}`);
  parts.push(`L${W + 600} ${H}`, `L${W + 600} -60`, 'Z');
  return parts.join('');
})();

/** 纸屑：固定参数，出现时间错开 */
const SCRAPS = Array.from({length: 18}, (_, i) => ({
  y: 70 + ((i * 137) % 940),
  spawn: 74 + i * 19,
  size: 8 + (i % 4) * 7,
  spin: ((i % 5) - 2) * 9,
  up: 20 + (i % 3) * 22,
}));

export const S24PaperTear: React.FC = () => {
  const frame = useCurrentFrame();

  const p = interpolate(frame, [40, 330], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dx = -(W + 700) + p * (W + 900); // → 撕口停在 x≈200

  const edgeGlow = interpolate(frame, [30, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const done = interpolate(frame, [344, 390], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop bg="#0A0D13" grid={false} vignette={0.46}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          <clipPath id="s24-tear">
            <path d={TEAR} transform={`translate(${dx} 0)`} />
          </clipPath>
          <linearGradient id="s24-thick" x1="0" x2="1">
            <stop offset="0%" stopColor="rgba(0,0,0,0.78)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </linearGradient>
          <filter id="s24-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <filter id="s24-deckle" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>

        {/* ── 下层：数据图层（被撕口裁切） ── */}
        <g clipPath="url(#s24-tear)">
          <g transform={G}>
            <image {...basemapImageProps} href={CITYMAP.img} opacity={0.96} />
            {DISTRICT_PATHS.map((d) => (
              <path key={d.adcode} d={d.d} fill={d.color} fillOpacity={0.34} />
            ))}
            {DISTRICT_PATHS.map((d) => (
              <path
                key={`s-${d.adcode}`}
                d={d.d}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={0.5}
                strokeWidth={1.6 / K}
                strokeLinejoin="round"
              />
            ))}
            <path
              d={CITY_OUTLINE}
              fill="none"
              stroke={C.ink}
              strokeWidth={4.5 / K}
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* ── 撕口附近的厚度投影 ── */}
        <rect
          x={dx + 6}
          y={0}
          width={150 * edgeGlow}
          height={H}
          fill="url(#s24-thick)"
          opacity={edgeGlow * 0.9}
        />

        {/* ── 纸纤维断口：高光毛边 ── */}
        <path
          d={TEAR}
          transform={`translate(${dx} 0)`}
          fill="none"
          stroke="rgba(255,255,255,0.92)"
          strokeWidth={3.4}
          opacity={edgeGlow}
          filter="url(#s24-deckle)"
        />
        <path
          d={TEAR}
          transform={`translate(${dx} 0)`}
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth={9}
          opacity={edgeGlow * 0.6}
          filter="url(#s24-soft)"
        />

        {/* ── 纸屑 ── */}
        {SCRAPS.map((s, i) => {
          const age = frame - s.spawn;
          if (age < 0 || age > 48) return null;
          const u = age / 48;
          const x = dx + 8 + u * 210;
          const y = s.y - u * s.up;
          return (
            <polygon
              key={i}
              points={`0,0 ${s.size},${-s.size * 0.5} ${s.size * 1.4},${s.size * 0.5} ${s.size * 0.4},${s.size}`}
              transform={`translate(${x} ${y}) rotate(${u * s.spin * 6})`}
              fill="rgba(245,247,250,0.85)"
              opacity={(1 - u) * 0.9}
            />
          );
        })}

        {/* ── 上层：灰化底图（盖子） ── */}
        <g transform={G} style={{filter: 'saturate(0.05) brightness(0.52) contrast(0.9)'}}>
          <image {...basemapImageProps} href={CITYMAP.img} />
        </g>
        <rect x={0} y={0} width={W} height={H} fill="rgba(8,12,20,0.42)" pointerEvents="none" />
      </svg>

      <LowerThird n={24} title="撕纸揭示" sub="灰底图 ⇄ 数据图层 · 毛边撕口推进" color={C.amber} />

      {/* 两侧说明 */}
      <div
        style={{
          position: 'absolute',
          left: 200,
          top: 168,
          opacity: 1 - done * 0.25,
          color: 'rgba(241,245,251,0.55)',
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 3}}>BEFORE</div>
        <div style={{fontSize: 30, fontWeight: 600, marginTop: 6}}>原始底图</div>
      </div>
      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: 168,
          textAlign: 'right',
          opacity: done,
          transform: `translateY(${(1 - done) * 12}px)`,
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 3, color: C.amber}}>AFTER</div>
        <div style={{fontSize: 30, fontWeight: 600, color: C.ink, marginTop: 6}}>区县数据图层</div>
      </div>

      {/* 进度刻度 */}
      <div
        style={{
          position: 'absolute',
          left: W / 2 - 340,
          top: 120,
          width: 680,
          opacity: edgeGlow * (1 - done * 0.6),
        }}
      >
        <div style={{height: 2, background: 'rgba(255,255,255,0.14)', position: 'relative'}}>
          <div style={{position: 'absolute', left: 0, top: 0, height: 2, width: `${p * 100}%`, background: C.amber}} />
          {Array.from({length: 10}, (_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${i * 10}%`,
                top: -5,
                width: 1,
                height: 12,
                background: 'rgba(255,255,255,0.28)',
              }}
            />
          ))}
        </div>
        <div
          style={{
            fontFamily: MONO,
            fontSize: 17,
            color: C.faint,
            marginTop: 10,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>已揭示</span>
          <span style={{color: C.amber}}>{Math.round(p * 100)}%</span>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: PAD + 56,
          textAlign: 'center',
          opacity: done,
          fontSize: 24,
          color: C.sub,
        }}
      >
        同一张底图 · 加一层数据，读法完全不同
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S24_DURATION = DUR_8S;
