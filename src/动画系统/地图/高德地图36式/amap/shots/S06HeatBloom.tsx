/**
 * S06 · 热力扩散
 *
 * 效果：把商业与交通点位叠成一张热力图 —— 几百个柔光圆斑互相叠加，
 *       亮的区域就是密集区；随后热力做一次呼吸，并给出密度图例。
 *
 * 关键手法：
 *  只定义一个 radialGradient（默认 objectBoundingBox 单位），
 *  所有圆各自缩放自己的包围盒来复用同一个渐变，不用为每个点建 defs；
 *  叠色用 mix-blend-mode: screen，重叠处自然变亮，就是热力的观感。
 *  最后用市域轮廓做 clipPath，让热力只在城市里发光，边界感明确。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CHENGDU, DISTRICTS} from '../data/boundaries';
import {POI_CATEGORIES} from '../data/poi';
import {boundsOfAreas, createPlane, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

/** 商业 + 交通，四类合起来才是「城市活跃度」 */
const KEYS = ['购物中心', '咖啡馆', '银行', '地铁站'];
const USED = POI_CATEGORIES.filter((c) => KEYS.includes(c.key));
const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 74});
const K = stageK(PLANE);
const KM2U = (km: number) => km / PLANE.kmPerUnit;
const CLIP_D = ringsToPath(CHENGDU.rings, PLANE.project);
const OUTLINE_D = ringsToPath(CHENGDU.rings, PLANE.project);

const DOTS = USED.flatMap((c) => c.points.map((p) => ({xy: PLANE.project([p.lng, p.lat]), color: c.color})));

export const S06HeatBloom: React.FC = () => {
  const frame = useCurrentFrame();

  const rise = interpolate(frame, [20, 210], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const breathe = 1 + Math.sin((frame - 210) / 26) * 0.07;
  const settle = interpolate(frame, [210, 250], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const legend = interpolate(frame, [240, 300], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const r = KM2U(7.5) * (0.85 + 0.15 * settle) * (settle > 0.99 ? breathe : 1);

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s06">
      <MapStage plane={PLANE}>
        <defs>
          <radialGradient id="s06hot">
            <stop offset="0%" stopColor="#FFE3B8" stopOpacity="0.72" />
            <stop offset="38%" stopColor="#FFB454" stopOpacity="0.34" />
            <stop offset="72%" stopColor="#FF7A5C" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FF7A5C" stopOpacity="0" />
          </radialGradient>
          <clipPath id="s06clip">
            <path d={CLIP_D} />
          </clipPath>
        </defs>

        <g clipPath="url(#s06clip)">
          {/* 底衬：一层很淡的冷色，让暖热力有对比 */}
          <path d={CLIP_D} fill={C.accent} fillOpacity={0.05} />

          <g style={{mixBlendMode: 'screen'}}>
            {DOTS.map((d, i) => {
              const t = interpolate(frame, [20 + (i % 60) * 2.4, 70 + (i % 60) * 2.4], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              if (t <= 0) return null;
              return (
                <circle
                  key={i}
                  cx={d.xy[0]}
                  cy={d.xy[1]}
                  r={r * (0.55 + 0.45 * t)}
                  fill="url(#s06hot)"
                  opacity={t}
                />
              );
            })}
          </g>
        </g>

        {/* 市域轮廓压在最上层，给热力一个明确的边界 */}
        <path d={OUTLINE_D} fill="none" stroke={C.ink} strokeOpacity={0.55} strokeWidth={3 / K} strokeLinejoin="round" />
      </MapStage>

      <LowerThird
        n={6}
        title="热力扩散"
        sub={`${DOTS.length} 个商业与交通点位叠加 · 关键字搜索 API（多分类）`}
        color={C.amber}
      />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          bottom: PAD + 70,
          opacity: legend,
          background: 'rgba(10,17,30,0.7)',
          border: `1px solid ${C.line}`,
          borderRadius: 12,
          padding: '16px 20px',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div style={{fontSize: 18, color: C.faint, letterSpacing: 2, marginBottom: 10}}>点位密度</div>
        <div
          style={{
            width: 300,
            height: 14,
            borderRadius: 7,
            background: 'linear-gradient(90deg, rgba(78,168,255,0.12), #FFB454, #FFE3B8)',
          }}
        />
        <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 16, color: C.sub}}>
          <span>稀疏</span>
          <span>密集</span>
        </div>
        <div style={{fontFamily: MONO, fontSize: 15, color: C.faint, marginTop: 12}}>
          {USED.map((c) => c.key).join(' / ')}
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S06_DURATION = DUR_8S;
