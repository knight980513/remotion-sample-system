/**
 * S22 · 对折翻转
 *
 * 效果：整幅地图沿中轴「对折」成一条竖线（左右两半同时向中缝压扁），
 *       在压到最扁的一瞬间换面，再展开 —— 正面是「成都市域整体轮廓」，
 *       背面是「20 个区县分色拼图」。同一个形状，两种读法。
 *
 * 关键手法：
 *  1) 左右两半各自被一个固定不动的 clipPath 裁住，折的动作只作用在里面的
 *     <g transform> 上 —— 所以「纸」在折，但裁切边始终钉死在中缝，
 *     观感才像一张真的纸被压扁，而不是整块画面在缩放。
 *  2) 折的数学就是绕中轴做 scaleX：translate(轴) → scale(sx,1) → translate(-轴)。
 *     sx 归零时所有点都落到轴线上，天然得到「一条线」。
 *  3) 在 sx 最小的几帧叠一层暗色渐变当「纸侧面的厚度」，再把页面轻微压扁
 *     （scaleY 0.94），视觉上就完成了一次翻面。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, createPlane, ringsToPath} from '../geo';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, SERIES, W} from '../theme';

const PAGE = {x: 300, y: 214, w: 1320, h: 664};
const SPINE = PAGE.x + PAGE.w / 2; // 中轴 x = 960
const CY = PAGE.y + PAGE.h / 2;

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 70});
const BASE = 620;
const K = BASE / PLANE.plane;

/** 与 MapStage 内部一致的地图变换（这里要自己控制裁切，所以手写） */
const G = `translate(${W / 2} ${CY}) scale(${K}) translate(${-PLANE.plane / 2} ${-PLANE.plane / 2})`;

const DISTRICT_PATHS = DISTRICTS.map((d, i) => ({
  adcode: d.adcode,
  name: d.name,
  d: ringsToPath(d.rings, PLANE.project),
  color: SERIES[i % SERIES.length],
  xy: PLANE.project(d.center),
  delay: 246 + i * 7,
}));

const OUTLINE = ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project);

const toScreen = (p: [number, number]): [number, number] => [
  W / 2 + K * (p[0] - PLANE.plane / 2),
  CY + K * (p[1] - PLANE.plane / 2),
];

const FACE_A = (
  <g>
    <path d={OUTLINE} fill={C.accent} fillOpacity={0.1} />
    <path
      d={OUTLINE}
      fill="none"
      stroke={C.ink}
      strokeOpacity={0.14}
      strokeWidth={16 / K}
      strokeLinejoin="round"
    />
    <path d={OUTLINE} fill="none" stroke={C.accent} strokeWidth={3.2 / K} strokeLinejoin="round" />
  </g>
);

const FACE_B = (
  <g>
    {DISTRICT_PATHS.map((p) => (
      <path
        key={p.adcode}
        d={p.d}
        fill={p.color}
        fillOpacity={0.3}
        stroke="#FFFFFF"
        strokeOpacity={0.34}
        strokeWidth={1.3 / K}
        strokeLinejoin="round"
      />
    ))}
  </g>
);

export const S22FoldFlip: React.FC = () => {
  const frame = useCurrentFrame();

  const foldIn = interpolate(frame, [56, 132], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const foldOut = interpolate(frame, [164, 236], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ei = 1 - (1 - foldIn) ** 3;
  const eo = 1 - (1 - foldOut) ** 3;
  const sx = Math.max(0.0001, frame < 150 ? ei : eo);

  /** 压到一半以下才换面，肉眼看不出内容突变 */
  const face: 'A' | 'B' = sx < 0.5 ? 'B' : frame < 150 ? 'A' : 'B';

  const edgeThick = Math.pow(1 - sx, 0.55); // 侧厚度权重
  const squash = 1 - 0.06 * edgeThick;

  const namesBase = interpolate(frame, [238, 300], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const Half: React.FC<{side: 'L' | 'R'}> = ({side}) => {
    const clipId = `s22-${side}`;
    return (
      <>
        <clipPath id={clipId}>
          <rect x={side === 'L' ? PAGE.x : SPINE} y={PAGE.y} width={PAGE.w / 2} height={PAGE.h} />
        </clipPath>
        <g clipPath={`url(#${clipId})`}>
          <g
            transform={`translate(${SPINE} ${CY}) scale(${sx} ${squash}) translate(${-SPINE} ${-CY})`}
          >
            <g transform={G}>{face === 'A' ? FACE_A : FACE_B}</g>
          </g>
        </g>
      </>
    );
  };

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s22">
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="s22-thick" x1="0" x2="1">
            <stop offset="0%" stopColor="rgba(0,0,0,0)" />
            <stop offset="50%" stopColor="rgba(0,0,0,0.72)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </linearGradient>
        </defs>

        {/* 纸框 */}
        <rect
          x={PAGE.x}
          y={PAGE.y}
          width={PAGE.w}
          height={PAGE.h}
          rx={6}
          fill="#0B1422"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth={1.5}
        />
        {[
          [PAGE.x, PAGE.y],
          [PAGE.x + PAGE.w, PAGE.y],
          [PAGE.x, PAGE.y + PAGE.h],
          [PAGE.x + PAGE.w, PAGE.y + PAGE.h],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3.5} fill={C.accent} opacity={0.5} />
        ))}

        <Half side="L" />
        <Half side="R" />

        {/* 侧厚度：压扁时露出的暗面 */}
        <rect
          x={SPINE - 46 * edgeThick}
          y={PAGE.y + 6}
          width={92 * edgeThick}
          height={PAGE.h - 12}
          fill="url(#s22-thick)"
          opacity={edgeThick}
        />

        {/* 中缝：折到最扁时的一道亮边 */}
        <rect
          x={SPINE - 1.5}
          y={PAGE.y + 8}
          width={3}
          height={PAGE.h - 16}
          fill={C.accent}
          opacity={0.18 + 0.82 * edgeThick}
          style={{filter: `blur(${0.5 + 5 * edgeThick}px)`}}
        />

        {/* 背面：区县名逐个浮出 */}
        {namesBase > 0
          ? DISTRICT_PATHS.map((p) => {
              const [x, y] = toScreen(p.xy);
              const local =
                frame < p.delay ? 0 : Math.min(1, (frame - p.delay) / 26);
              return (
                <text
                  key={p.adcode}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  fontSize={21}
                  fontWeight={600}
                  fill={C.ink}
                  opacity={local * 0.92}
                  stroke="rgba(3,8,16,0.85)"
                  strokeWidth={4}
                  style={{paintOrder: 'stroke'}}
                >
                  {p.name}
                </text>
              );
            })
          : null}
      </svg>

      <LowerThird
        n={22}
        title="对折翻转"
        sub="同一形状两种读法 · 整体轮廓 ⇄ 区县拼图"
        color={face === 'A' ? C.accent : C.teal}
      />

      <div
        style={{
          position: 'absolute',
          left: PAGE.x + 30,
          top: PAGE.y + 22,
          fontSize: 22,
          color: face === 'A' ? C.accent : C.teal,
          fontWeight: 500,
        }}
      >
        {face === 'A' ? '正面 · 成都市域' : '背面 · 20 个区县'}
      </div>
      <div
        style={{
          position: 'absolute',
          right: W - (PAGE.x + PAGE.w) + 30,
          top: PAGE.y + 22,
          fontFamily: MONO,
          fontSize: 20,
          letterSpacing: 3,
          color: face === 'A' ? C.accent : C.teal,
        }}
      >
        PAGE {face === 'A' ? '1 / 2' : '2 / 2'}
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: PAGE.y + PAGE.h + 38,
          display: 'flex',
          justifyContent: 'center',
          gap: 56,
          opacity: interpolate(frame, [300, 350], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        {[
          {
            k: '市域面积',
            v: `${DISTRICTS.reduce((s, d) => s + d.areaKm2, 0).toLocaleString('en-US')} km²`,
          },
          {k: '区县数量', v: `${DISTRICTS.length} 个`},
          {k: '当前面', v: face === 'A' ? '整体轮廓' : '区县拼图'},
        ].map((r) => (
          <div key={r.k} style={{textAlign: 'center'}}>
            <div style={{fontSize: 18, color: C.faint, letterSpacing: 2, marginBottom: 6}}>{r.k}</div>
            <div style={{fontFamily: MONO, fontSize: 34, fontWeight: 700, color: C.ink}}>{r.v}</div>
          </div>
        ))}
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S22_DURATION = DUR_8S;
