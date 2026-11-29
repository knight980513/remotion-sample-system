/**
 * S30 · 昼夜滑杆
 *
 * 效果：一根竖直滑杆从画面左侧推过去，左边是白天的底图，右边是夜里的灯光版，
 *       推到底之后滑杆还会来回轻摆两下 —— 告诉观众「这个是可以拖的」。
 *       这是唯一一个「交互感」镜头，适合放在口播里说「我们把时间拉一下」。
 *
 * 关键手法：
 *  1) 两版画面其实是同一张底图 + 两套处理：左边正常，右边压暗去饱和后再叠灯光。
 *     所以滑动时地面像素是严格对齐的，不会有「两张图对不上」的廉价感。
 *  2) 滑块用 easeOutBack 收尾（过冲一点点再回位），最后接一段正弦轻摆，
 *     静止的滑杆看起来是「活的」。
 *  3) 中缝处叠一条侧向渐变阴影，模拟「右边那张图压在左边上面」的纸感。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {basemapImageProps, CITYMAP} from '../basemap';
import {poiByKey} from '../data/poi';
import {pickLeg, TRIPS} from '../data/routes';
import {lineToPath} from '../geo';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, W} from '../theme';

const PLANE = CITYMAP.plane;
const BASE = 1300;
const K = BASE / PLANE.plane;
const G = `translate(${W / 2} ${H / 2}) scale(${K}) translate(${-PLANE.plane / 2} ${-PLANE.plane / 2})`;

const LIGHT_PTS = [...poiByKey('购物中心').points, ...poiByKey('地铁站').points].map((p) =>
  PLANE.project([p.lng, p.lat])
);
const dotPath = (r: number) =>
  LIGHT_PTS.map(
    (p) => `M${(p[0] - r).toFixed(1)} ${p[1].toFixed(1)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`
  ).join('');
const GLOW = dotPath(7 / K);
const CORE = dotPath(2.1 / K);

const ROUTES = TRIPS.map((t) => lineToPath(pickLeg(t, 'driving').points, PLANE.project));

export const S30CompareSlider: React.FC = () => {
  const frame = useCurrentFrame();

  /** 主行程 + 末尾轻摆 */
  const travel = interpolate(frame, [34, 268], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const e = 1 + 2.2 * (travel - 1) ** 3 + 1.9 * (travel - 1) ** 2; // 轻微过冲
  const swing = frame > 280 ? Math.sin((frame - 280) * 0.045) * 30 * Math.exp(-(frame - 280) / 260) : 0;
  const hx = 300 + e * 1320 + swing;

  const nightIn = interpolate(frame, [20, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const labelIn = interpolate(frame, [90, 150], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop bg="#04070D" grid={false} vignette={0.3}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          <clipPath id="s30-day">
            <rect x={0} y={0} width={Math.max(0, hx)} height={H} />
          </clipPath>
          <clipPath id="s30-night">
            <rect x={hx} y={0} width={Math.max(0, W - hx)} height={H} />
          </clipPath>
          <linearGradient id="s30-shadow" x1="0" x2="1">
            <stop offset="0%" stopColor="rgba(0,0,0,0.66)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </linearGradient>
        </defs>

        {/* 白天 */}
        <g clipPath="url(#s30-day)">
          <g transform={G}>
            <image {...basemapImageProps} href={CITYMAP.img} />
          </g>
          <rect x={0} y={0} width={W} height={H} fill="rgba(255,222,176,0.07)" />
        </g>

        {/* 夜晚 */}
        <g clipPath="url(#s30-night)" opacity={nightIn}>
          <g transform={G}>
            <image
              {...basemapImageProps}
              href={CITYMAP.img}
              style={{filter: 'brightness(0.46) saturate(0.5) hue-rotate(-8deg)'}}
            />
            {ROUTES.map((d, i) => (
              <g key={i}>
                <path d={d} fill="none" stroke={C.amber} strokeOpacity={0.28} strokeWidth={13 / K} strokeLinecap="round" />
                <path d={d} fill="none" stroke={C.amber} strokeOpacity={0.82} strokeWidth={2.6 / K} strokeLinecap="round" />
              </g>
            ))}
            <path d={GLOW} fill={C.amber} fillOpacity={0.48} style={{filter: `blur(${9 / K}px)`}} />
            <path d={CORE} fill="#FFF3D8" />
          </g>
          <rect x={0} y={0} width={W} height={H} fill="rgba(6,10,26,0.52)" />
        </g>

        {/* 中缝侧影 */}
        <rect x={hx} y={0} width={120} height={H} fill="url(#s30-shadow)" opacity={0.85} />
        <line x1={hx} y1={0} x2={hx} y2={H} stroke="#FFFFFF" strokeWidth={2.4} />

        {/* 顶部刻度 */}
        <g>
          {Array.from({length: 33}, (_, i) => {
            const x = 42 + (i * (W - 84)) / 32;
            const big = i % 4 === 0;
            return (
              <line
                key={i}
                x1={x}
                y1={10}
                x2={x}
                y2={10 + (big ? 18 : 9)}
                stroke="rgba(255,255,255,0.34)"
                strokeWidth={big ? 1.6 : 1}
              />
            );
          })}
        </g>
      </svg>

      {/* 滑杆手柄 */}
      <div
        style={{
          position: 'absolute',
          left: hx - 34,
          top: H / 2 - 34,
          width: 68,
          height: 68,
          borderRadius: '50%',
          background: 'rgba(10,17,30,0.9)',
          border: '2px solid #FFFFFF',
          boxShadow: '0 10px 36px rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          backdropFilter: 'blur(8px)',
        }}
      >
        <span style={{fontSize: 20, color: '#FFFFFF', lineHeight: 1}}>◀</span>
        <span style={{fontSize: 20, color: '#FFFFFF', lineHeight: 1}}>▶</span>
      </div>

      <LowerThird n={30} title="昼夜滑杆" sub="同一底图两套处理 · 拖动对比" color={C.amber} />

      {/* 两侧标签 */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 176,
          opacity: labelIn,
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 4, color: 'rgba(241,245,251,0.7)'}}>DAY</div>
        <div style={{fontSize: 30, fontWeight: 600, color: C.ink, marginTop: 6}}>白天 · 06:00–18:00</div>
      </div>
      <div
        style={{
          position: 'absolute',
          right: 92,
          top: 176,
          textAlign: 'right',
          opacity: labelIn,
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 19, letterSpacing: 4, color: C.amber}}>NIGHT</div>
        <div style={{fontSize: 30, fontWeight: 600, color: C.ink, marginTop: 6}}>夜晚 · 18:00–06:00</div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 96,
          textAlign: 'center',
          opacity: interpolate(frame, [300, 360], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
          fontFamily: MONO,
          fontSize: 19,
          color: C.sub,
          letterSpacing: 2,
        }}
      >
        拖动滑杆 · 同一条路，两种时间
      </div>

      <div
        style={{
          position: 'absolute',
          left: 92,
          bottom: 156,
          fontFamily: MONO,
          fontSize: 18,
          color: C.faint,
          opacity: labelIn,
        }}
      >
        揭示 {Math.round(((hx - 300) / 1320) * 100)}%
      </div>

      <SourceNote text="底图 · 静态地图 API ｜ 灯光点位 · 关键字搜索 API" />
    </Backdrop>
  );
};

export const S30_DURATION = DUR_8S;
