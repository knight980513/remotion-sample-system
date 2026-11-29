/**
 * S16 · 城市名浮现
 *
 * 效果：两个巨大的字从市域轮廓下方缓缓升起，被轮廓「裁」成城市的形状，
 *       随后英译与经纬度补上，最后一道光带横扫过字面。
 *
 * 关键手法：
 *  文字不是浮在地图上，而是被 clipPath 裁进城市轮廓里 ——
 *  这一步让「名字」和「地方」在视觉上变成同一个东西，
 *  比单纯把地名排在画面上更有说服力。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AMAP_CENTER} from '../amap-config';
import {CHENGDU} from '../data/boundaries';
import {boundsOfAreas, createPlane, mainRing, ringToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const PLANE = createPlane(boundsOfAreas([CHENGDU]), {padding: 96});
const K = stageK(PLANE);
const D = ringToPath(mainRing(CHENGDU), PLANE.project);
const MID = PLANE.plane / 2;

export const S16CityNameRise: React.FC = () => {
  const frame = useCurrentFrame();

  const shapeIn = interpolate(frame, [0, 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const riseRaw = interpolate(frame, [34, 150], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rise = 1 - (1 - riseRaw) ** 3;
  const offsetY = (1 - rise) * 300;

  const sweep = interpolate(frame, [210, 320], [-1.2, 1.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subIn = interpolate(frame, [176, 226], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s16" vignette={0.62}>
      <MapStage plane={PLANE}>
        <defs>
          <clipPath id="s16clip">
            <path d={D} />
          </clipPath>
          <linearGradient id="s16sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* 底：轮廓的淡填充 */}
        <path d={D} fill={C.accent} fillOpacity={0.07 * shapeIn} />

        {/* 被轮廓裁切的大字 */}
        <g clipPath="url(#s16clip)">
          <text
            x={MID}
            y={MID + 112 + offsetY}
            fill={C.ink}
            fontSize={330}
            fontWeight={700}
            letterSpacing={26}
            textAnchor="middle"
            fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif"
          >
            成都
          </text>
          {/* 横扫光带 */}
          <rect
            x={MID + sweep * 900 - 130}
            y={0}
            width={260}
            height={PLANE.plane}
            fill="url(#s16sweep)"
            opacity={sweep > -1.15 && sweep < 1.15 ? 0.9 : 0}
          />
        </g>

        {/* 轮廓线压在字上，保证形状清晰 */}
        <path d={D} fill="none" stroke={C.ink} strokeOpacity={0.34} strokeWidth={2 / K} strokeLinejoin="round" />
        <path d={D} fill="none" stroke={C.accent} strokeOpacity={0.6 * shapeIn} strokeWidth={5 / K} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - shapeIn} />
      </MapStage>

      <LowerThird n={16} title="城市名浮现" sub="地名与行政边界同构 · 行政区划查询 API" color={C.ink} />

      <div
        style={{
          position: 'absolute',
          left: PAD,
          bottom: PAD + 64,
          opacity: subIn,
          transform: `translateY(${(1 - subIn) * 18}px)`,
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 54, fontWeight: 700, letterSpacing: 20, color: C.ink}}>
          CHENGDU
        </div>
        <div style={{fontSize: 24, color: C.sub, marginTop: 12, letterSpacing: 2}}>
          四川省 · 省会 &nbsp;|&nbsp; {AMAP_CENTER[0].toFixed(2)}°E · {AMAP_CENTER[1].toFixed(2)}°N
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S16_DURATION = DUR_8S;
