/**
 * S21 · 像素点阵（皮肤三）
 *
 * 效果：整座城市被切成 88×88 的方格网，落在市域内的格子从左到右逐列点亮，
 *       颜色按「离天府广场多远」分 6 档，中心亮、边缘暗 —— 得到一张
 *       既有轮廓精度、又有数据密度感的点阵地图。
 *
 * 关键手法（为什么不做「图片像素化」）：
 *   真正的图片马赛克要读像素，而 Remotion 里的图片是静态资源，取不到 canvas 像素。
 *   所以这里换了条更干净的路：拿行政区划边界本身当「蒙版」，
 *   布一张规则网格，用射线法判断每个格子中心是否落在市域内。
 *   → 轮廓 100% 精确，不依赖任何底图，换任何城市都能直接跑。
 *
 * 性能要点：
 *   几千个格子只在模块加载时算一次，并按色档合并成 6 条 <path> 字符串，
 *   所以每帧只渲染 6 个 path + 1 个 clipPath，60fps 毫无压力。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, clamp, createPlane, pointInRing} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, HudChips, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, PAD, W} from '../theme';

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 0});
const BASE = 820;
const K = stageK(PLANE, BASE);

const GRID = 88;
const CELL = PLANE.plane / GRID;
const DOT = CELL * 0.58;

const CENTER = PLANE.project([104.065861, 30.657401]);

/** 6 档色阶：第 0 档最亮（近中心），第 5 档最暗（远郊） */
const RAMP = ['#DCEBFF', '#8ECBFF', '#4EA8FF', '#2A7BB8', '#215683', '#16324C'];

/** 环先用平面坐标表示，射线法直接在平面里做，省掉逐点反投影 */
type PxRing = {pts: [number, number][]; box: [number, number, number, number]};
const P_RINGS: PxRing[] = DISTRICTS.flatMap((d) =>
  d.rings.map((r) => {
    const pts = r.map(PLANE.project);
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const [x, y] of pts) {
      if (x < x1) x1 = x;
      if (x > x2) x2 = x;
      if (y < y1) y1 = y;
      if (y > y2) y2 = y;
    }
    return {pts, box: [x1, y1, x2, y2]};
  })
);

const insideCity = (x: number, y: number): boolean => {
  for (const r of P_RINGS) {
    const [x1, y1, x2, y2] = r.box;
    if (x < x1 || x > x2 || y < y1 || y > y2) continue;
    if (pointInRing([x, y], r.pts)) return true;
  }
  return false;
};

/** 逐格采样 → 按色档合并成 path */
const buckets: string[][] = RAMP.map(() => []);
let hit = 0;
let maxDist = 0;
const ptsOut: {x: number; y: number; d: number}[] = [];
for (let gy = 0; gy < GRID; gy++) {
  for (let gx = 0; gx < GRID; gx++) {
    const px = (gx + 0.5) * CELL;
    const py = (gy + 0.5) * CELL;
    if (!insideCity(px, py)) continue;
    const d = Math.hypot(px - CENTER[0], py - CENTER[1]);
    ptsOut.push({x: px, y: py, d});
    if (d > maxDist) maxDist = d;
  }
}
for (const p of ptsOut) {
  const t = clamp(p.d / (maxDist || 1), 0, 1);
  const idx = clamp(5 - Math.floor(t * 6 * 0.999), 0, 5);
  buckets[idx].push(
    `M${p.x.toFixed(1)} ${p.y.toFixed(1)}h${DOT.toFixed(1)}v${DOT.toFixed(1)}h${(-DOT).toFixed(1)}z`
  );
}
const BUCKET_PATHS = buckets.map((b) => b.join(''));
hit = ptsOut.length;

/** 采样点落在屏幕上的位置（本镜头不旋转、不缩放，公式最简） */
const toScreen = (p: [number, number]): [number, number] => [
  W / 2 + K * (p[0] - PLANE.plane / 2),
  H / 2 + K * (p[1] - PLANE.plane / 2),
];
const CS = toScreen(CENTER);

export const S21SkinPixelGrid: React.FC = () => {
  const frame = useCurrentFrame();

  const sweep = interpolate(frame, [16, 210], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const e = 1 - (1 - sweep) ** 2;

  const labelIn = interpolate(frame, [214, 258], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  /** 中心基准环：每 90 帧（1.5 秒）向外扩一圈 */
  const pulseT = ((frame - 250) % 90) / 90;
  const pulseOn = frame >= 250;

  return (
    <Backdrop bg="#05080E" grid={false} vignette={0.62}>
      <MapStage plane={PLANE} base={BASE}>
        {/* 底色：全城暗点，先把轮廓交代出来 */}
        <path d={BUCKET_PATHS.join('')} fill="rgba(120,170,230,0.09)" />

        {/* 亮色：按色档分层的点，被 clipPath 从左往右刷出来 */}
        <defs>
          <clipPath id="s21-sweep">
            <rect x={-60} y={-60} width={PLANE.plane * e + 60} height={PLANE.plane + 120} />
          </clipPath>
        </defs>
        <g clipPath="url(#s21-sweep)">
          {BUCKET_PATHS.map((d, i) =>
            d ? <path key={i} d={d} fill={RAMP[i]} fillOpacity={0.92 - i * 0.03} /> : null
          )}
        </g>

        {/* 中心基准环 + 光点 */}
        <g transform={`translate(${CENTER[0]} ${CENTER[1]})`} opacity={0.25 + 0.7 * labelIn}>
          {pulseOn ? (
            <circle
              r={(30 + pulseT * 120) / K}
              fill="none"
              stroke={C.amber}
              strokeOpacity={(1 - pulseT) * 0.6}
              strokeWidth={2 / K}
            />
          ) : null}
          <circle r={30 / K} fill="none" stroke={C.amber} strokeWidth={2 / K} />
          <circle r={8 / K} fill={C.amber} />
        </g>
      </MapStage>

      {/* 扫描线：跟着刷色进度走，强化「逐列点亮」的动作感 */}
      {e > 0 && e < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: -60 + (PLANE.plane * e) * K,
            top: 0,
            width: 2,
            height: H,
            background:
              'linear-gradient(180deg, rgba(78,168,255,0) 0%, rgba(78,168,255,0.9) 35%, rgba(220,235,255,1) 50%, rgba(78,168,255,0.9) 65%, rgba(78,168,255,0) 100%)',
            boxShadow: '0 0 26px rgba(78,168,255,0.85)',
          }}
        />
      ) : null}

      <LowerThird n={21} title="像素点阵" sub="88×88 网格 · 边界内采样 · 距中心 6 档色阶" color={C.accent} />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: 236,
          textAlign: 'right',
          opacity: labelIn,
          transform: `translateY(${(1 - labelIn) * 14}px)`,
        }}
      >
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 3, marginBottom: 16}}>
          PIXEL GRID · 采样统计
        </div>
        <div style={{display: 'flex', gap: 10, justifyContent: 'flex-end', flexDirection: 'column'}}>
          {[
            {k: '网格', v: `${GRID} × ${GRID}`},
            {k: '命中格子', v: hit.toLocaleString('en-US')},
            {k: '格子边长', v: `${(CELL * PLANE.kmPerUnit).toFixed(2)} km`},
          ].map((r) => (
            <div
              key={r.k}
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'baseline',
                gap: 14,
              }}
            >
              <span style={{fontSize: 18, color: C.faint}}>{r.k}</span>
              <span style={{fontFamily: MONO, fontSize: 28, fontWeight: 600, color: C.ink}}>{r.v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 色阶图例 */}
      <div
        style={{
          position: 'absolute',
          right: PAD,
          bottom: PAD + 96,
          opacity: labelIn,
          textAlign: 'right',
        }}
      >
        <div style={{fontSize: 17, color: C.faint, letterSpacing: 2, marginBottom: 10}}>
          距天府广场 0 → {Math.round(maxDist * PLANE.kmPerUnit)} km
        </div>
        <div style={{display: 'flex', gap: 6, justifyContent: 'flex-end'}}>
          {[...RAMP].reverse().map((c) => (
            <div key={c} style={{width: 46, height: 14, background: c, borderRadius: 3}} />
          ))}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: CS[0] + 22,
          top: CS[1] + 4,
          opacity: labelIn,
          fontSize: 24,
          fontWeight: 600,
          color: C.amber,
          textShadow: '0 0 8px rgba(0,0,0,0.9)',
          whiteSpace: 'nowrap',
        }}
      >
        天府广场
      </div>

      <HudChips
        start={300}
        items={[
          {label: '图层', value: '矢量边界', color: C.accent},
          {label: '底图', value: '无（纯矢量）', color: C.sub},
        ]}
      />

      <SourceNote text="边界数据 · 行政区划查询 API · 采样由 Remotion 本地计算" />
    </Backdrop>
  );
};

export const S21_DURATION = DUR_8S;
