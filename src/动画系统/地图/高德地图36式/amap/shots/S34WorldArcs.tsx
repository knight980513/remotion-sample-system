/**
 * S34 · 世界地图 · 跨洲飞行弧线
 *
 * 效果：以成都为起点，10 条飞往全球主要城市的航线依次「生长」出来——
 *       每条弧线从成都窜到目的地，头部带一颗彗星一样的光点，
 *       到站时目的地打一圈脉冲、浮出地名；弧线长成后转为流动的虚线，
 *       像航线图上那种一直在跑的流光。右上角的里程表随弧线一起爬升。
 *
 * 关键手法：
 *  1. **弧线是示意，里程是真实**。弧线用平面二次贝塞尔（往极地方向鼓），
 *     不是测地线 —— 因为墨卡托下高纬测地线会冲出画面：成都—纽约的
 *     真测地线最高要爬到 75°N，而满幅世界图只显示到 ±66°。用测地线会看到
 *     弧线从画面顶上飞出去再飞回来，是坏画面。里程仍用真实大圆距离 haversine，
 *     飞行时间按 880 km/h 巡航速度折算，这两个数字是准的。
 *  2. **跨日界线的弧线要拆成两段**。成都→洛杉矶这条要往东飞过 180°，
 *     在平面上直接连会把弧线拉去绕地球另一圈。做法是先把终点的平面 x
 *     展开（±1000）让弦变短，采样成折线后再按 x∈[0,1000] 裁一次，
 *     并把裁掉的部分 +1000 平移回来 —— 于是弧线正确地「从右边缘飞出、
 *     从左边缘飞回来」。拼成一条 path 时按 x 起点排序，这样 pathLength
 *     归一化后的生长方向仍然是「从成都出发」。
 *  3. 生长用 pathLength={1} + strokeDasharray={`${g} 1`}；同一套 dash 机制
 *     再加一层短划线做流光（dashoffset 递推），不需要两条几何。
 *  4. 起终点都算好，一行不改镜头 —— 世界图横向平移余量只有几十像素，
 *     镜头一动就会露图边（见 basemap.ts 的机位规则）。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {WORLD, WORLD_FIT, basemapImageProps} from '../basemap';
import {HOME, WORLD_CITIES} from '../data/world';
import {clamp, easeOut, fmt, haversineKm} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, Kicker, LowerThird, Panel, SourceNote} from '../ui';
import {C, DUR_8S, FONT, MONO, PAD} from '../theme';

const PLANE = WORLD.plane;
const BASE = 940;

const REGION_COLOR: Record<string, string> = {
  亚洲: C.accent,
  欧洲: C.violet,
  非洲: C.amber,
  北美洲: C.teal,
  南美洲: C.pink,
  大洋洲: C.green,
};

/** 目的地：挑开、别挤在一起（伦敦/开罗/迪拜在图上只差 150–190px，够了） */
const DESTS = ['东京', '新加坡', '迪拜', '伦敦', '开罗', '约翰内斯堡', '悉尼', '纽约', '洛杉矶', '圣保罗'];

/* ── 折线工具 ────────────────────────────────────────────── */

type Pt = [number, number];

/** 二次贝塞尔采样（弧线几何） */
const quadArc = (a: Pt, b: Pt): Pt[] => {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  /* 让弧线朝极地方向鼓（墨卡托上飞行弧的惯例：往高纬绕） */
  const poleward = my <= 500 ? -1 : 1; // y<500 是北半球，往上鼓
  if (ny * poleward < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bulge = 0.17 * len;
  const c: Pt = [mx + nx * bulge, my + ny * bulge];
  const out: Pt[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
};

/** 折线按 x∈[xa,xb] 裁剪（每段单独输出，跨界的段插值出边界点） */
const clipX = (pts: Pt[], xa = 0, xb = 1000): Pt[][] => {
  const inside = (x: number) => x >= xa && x <= xb;
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i === 0) {
      if (inside(p[0])) cur.push(p);
      continue;
    }
    const a = pts[i - 1];
    const aIn = inside(a[0]);
    const bIn = inside(p[0]);
    if (aIn && bIn) {
      cur.push(p);
    } else if (aIn !== bIn) {
      const edge = bIn ? (a[0] > xb ? xb : xa) : (p[0] > xb ? xb : xa);
      const t = (edge - a[0]) / (p[0] - a[0]);
      const q: Pt = [edge, a[1] + (p[1] - a[1]) * t];
      if (aIn) {
        cur.push(q);
        if (cur.length > 1) out.push(cur);
        cur = [];
      } else {
        cur = [q, p];
      }
    } else if (cur.length > 1) {
      out.push(cur);
      cur = [];
    } else {
      cur = [];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
};

/** 把展开坐标 x 折算回画面内的那一份（跨越 ±180° 时的平移） */
const foldX = (x: number) => (x > 1000 ? x - 1000 : x < 0 ? x + 1000 : x);

/** 沿折线按弧长取 0..1 处的点 */
const along = (pts: Pt[], f: number): Pt => {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let target = clamp(f) * total;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (target <= seg || i === pts.length - 1) {
      const t = seg > 0 ? target / seg : 0;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
    target -= seg;
  }
  return pts[pts.length - 1];
};

/* ── 航线表（模块级算一次） ───────────────────────────────── */

const HUB = PLANE.project([HOME.lng, HOME.lat]);

type Route = {
  name: string;
  country: string;
  color: string;
  /** 真实大圆距离（km） */
  dist: number;
  /** 巡航 880 km/h 折算的飞行小时 */
  hours: number;
  /** 展开坐标下的采样点（生长、取头都用它） */
  raw: Pt[];
  /** 画到画面里的 path（可能含两段子路径） */
  d: string;
  end: Pt;
};

const ROUTES: Route[] = DESTS.map((name) => {
  const c = WORLD_CITIES.find((x) => x.name === name);
  if (!c) throw new Error(`S34: 城市数据里没有「${name}」`);
  const end = PLANE.project([c.lng, c.lat]);
  /* 展开终点 x：让弦不跨半张图（跨日界线的航线因此变短、方向正确） */
  let ex = end[0];
  if (ex - HUB[0] > 500) ex -= 1000;
  else if (HUB[0] - ex > 500) ex += 1000;
  const raw = quadArc(HUB, [ex, end[1]]);

  const pieces = [-1000, 0, 1000]
    .flatMap((s) => clipX(raw.map(([x, y]) => [x + s, y] as Pt)))
    .map((pts) => ({x0: pts[0][0], pts}))
    .sort((a, b) => a.x0 - b.x0)
    .map(
      (p) =>
        `M${p.pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`
    )
    .join('');

  const dist = haversineKm([c.lng, c.lat], [HOME.lng, HOME.lat]);
  return {
    name: c.name,
    country: c.country,
    color: REGION_COLOR[c.region] ?? C.accent,
    dist,
    hours: dist / 880,
    raw,
    d: pieces,
    end,
  };
});

const GROW = 34;
const START = 30;
const STAGGER = 30;
const N = ROUTES.length;
const LAST_DEPART = START + (N - 1) * STAGGER;
const TOTAL_KM = ROUTES.reduce((s, r) => s + r.dist, 0);
const LONGEST = ROUTES.reduce((a, b) => (b.dist > a.dist ? b : a));

/** 相机：世界整幅在手，只做 5% 的缓慢推近 */
const CAM_A = WORLD_FIT * 1.036;
const CAM_B = WORLD_FIT;
/** 基准弧线粗细（屏幕像素） */
const W_ARC = 2.6;

/** 仪表条里的一个小统计 */
const Stat: React.FC<{label: string; value: string; color?: string}> = ({label, value, color = C.ink}) => (
  <div>
    <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>{label}</div>
    <div style={{fontFamily: MONO, fontSize: 27, fontWeight: 600, color, marginTop: 2, whiteSpace: 'nowrap'}}>{value}</div>
  </div>
);

/** 叠在地图/飞线上的 HUD 文字要带深色投影，否则和弧线糊在一起读不出来 */
const HUD_SHADOW: React.CSSProperties = {
  textShadow: '0 1px 9px rgba(6,11,20,0.95), 0 0 3px rgba(6,11,20,0.9)',
};

export const S34WorldArcs: React.FC = () => {
  const frame = useCurrentFrame();
  const push = interpolate(frame, [32, DUR_8S], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scale = CAM_A + (CAM_B - CAM_A) * easeOut(push);
  const k = stageK(PLANE, BASE, scale);
  const px = (v: number) => v / k;
  /* 相机纬度中心取 8°（略偏南）：南半球目的地（悉尼/约翰内斯堡 −34°/−26°）
     要留在底部仪表条（top≈930）以上，取偏北的中心会把它们压进仪表条 */
  const cp = PLANE.project([0, 8 - 2 * easeOut(push)]);
  const dx = -k * (cp[0] - PLANE.plane / 2);
  const dy = -k * (cp[1] - PLANE.plane / 2);

  /* 每条航线的生长进度 */
  const grow = ROUTES.map((_, i) =>
    interpolate(frame, [START + i * STAGGER, START + i * STAGGER + GROW], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const idx = Math.min(N - 1, Math.max(0, Math.floor((frame - START) / STAGGER)));
  const cur = ROUTES[idx];

  /* 里程表：完成的整条算满，正在长的那条按生长比例计入 */
  let cumKm = 0;
  for (let i = 0; i < N; i++) cumKm += ROUTES[i].dist * (i < idx ? 1 : i === idx ? easeOut(grow[i]) : 0);
  const doneCount = grow.filter((g) => g >= 1).length;

  return (
    <Backdrop grid={false} bg={C.bgDeep} vignette={0.44}>
      <MapStage plane={PLANE} base={BASE} scale={scale} dx={dx} dy={dy}>
        <defs>
          {/* 底图提亮：深色底图上加「压暗层」会直接黑掉，要对比只能提亮 */}
          <filter id="s34-map" x="0" y="0" width="100%" height="100%">
            <feComponentTransfer>
              <feFuncR type="linear" slope={1.4} intercept={0.02} />
              <feFuncG type="linear" slope={1.5} intercept={0.03} />
              <feFuncB type="linear" slope={1.66} intercept={0.04} />
            </feComponentTransfer>
          </filter>
        </defs>

        <image href={WORLD.img} {...basemapImageProps} filter="url(#s34-map)" />

        {/* 弧线：先画已经长成的那部分（底层），再画正在长的（顶层），层次才对 */}
        {ROUTES.map((r, i) => {
          const g = grow[i];
          if (g <= 0) return null;
          return (
            <path
              key={`arc${i}`}
              d={r.d}
              fill="none"
              stroke={r.color}
              strokeOpacity={0.46}
              strokeWidth={px(W_ARC)}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${g} 1`}
            />
          );
        })}
        {/* 流光层：只有已经长成的航线才有，短划线沿弧长跑 */}
        {ROUTES.map((r, i) => {
          const g = grow[i];
          if (g < 1) return null;
          const off = -(((frame - START - i * STAGGER) / 150) % 1);
          return (
            <path
              key={`flow${i}`}
              d={r.d}
              fill="none"
              stroke={C.ink}
              strokeOpacity={0.6}
              strokeWidth={px(1.7)}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="0.007 0.02"
              strokeDashoffset={off}
            />
          );
        })}
        {/* 彗星头 + 到站脉冲 */}
        {ROUTES.map((r, i) => {
          const g = grow[i];
          if (g <= 0) return null;
          const h = along(r.raw, easeOut(g));
          const hx = foldX(h[0]);
          const arrive = interpolate(frame, [START + i * STAGGER + GROW, START + i * STAGGER + GROW + 30], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const headOn = g < 1;
          return (
            <g key={`head${i}`}>
              {headOn ? (
                <>
                  <circle cx={hx} cy={h[1]} r={px(13)} fill={r.color} opacity={0.22} />
                  <circle cx={hx} cy={h[1]} r={px(4.6)} fill={C.ink} />
                </>
              ) : null}
              {arrive > 0 && arrive < 1 ? (
                <circle
                  cx={foldX(r.end[0])}
                  cy={r.end[1]}
                  r={px(4 + 26 * easeOut(arrive))}
                  fill="none"
                  stroke={r.color}
                  strokeOpacity={0.75 * (1 - arrive)}
                  strokeWidth={px(2)}
                />
              ) : null}
            </g>
          );
        })}
        {/* 目的地标签：到站后常亮，标签统一放在点下 */}
        {ROUTES.map((r, i) => {
          const g = grow[i];
          if (g < 1) return null;
          const p = interpolate(frame, [START + i * STAGGER + GROW + 4, START + i * STAGGER + GROW + 20], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (p <= 0) return null;
          const ex = foldX(r.end[0]);
          return (
            <g key={`lab${i}`} opacity={easeOut(p)}>
              <circle cx={ex} cy={r.end[1]} r={px(3.4)} fill={r.color} />
              <circle cx={ex} cy={r.end[1]} r={px(8.4)} fill={r.color} opacity={0.16} />
              <text
                x={ex}
                y={r.end[1] + px(21)}
                textAnchor="middle"
                fontFamily={FONT}
                fontSize={px(19)}
                fontWeight={600}
                fill={C.ink}
                stroke={C.bgDeep}
                strokeWidth={px(4)}
                paintOrder="stroke"
              >
                {r.name}
              </text>
            </g>
          );
        })}

        {/* 起点：成都 */}
        <g>
          <circle cx={HUB[0]} cy={HUB[1]} r={px(22)} fill={C.accent} opacity={0.12} />
          <circle cx={HUB[0]} cy={HUB[1]} r={px(11)} fill="none" stroke={C.accent} strokeOpacity={0.5} strokeWidth={px(1.4)} />
          <circle cx={HUB[0]} cy={HUB[1]} r={px(4.2)} fill={C.accent} />
          <line x1={HUB[0] - px(17)} y1={HUB[1]} x2={HUB[0] - px(7)} y2={HUB[1]} stroke={C.accent} strokeOpacity={0.6} strokeWidth={px(1.4)} />
          <line x1={HUB[0] + px(7)} y1={HUB[1]} x2={HUB[0] + px(17)} y2={HUB[1]} stroke={C.accent} strokeOpacity={0.6} strokeWidth={px(1.4)} />
          <text
            x={HUB[0] - px(26)}
            y={HUB[1] + px(7)}
            textAnchor="end"
            fontFamily={FONT}
            fontSize={px(23)}
            fontWeight={700}
            fill={C.ink}
            stroke={C.bgDeep}
            strokeWidth={px(4.5)}
            paintOrder="stroke"
          >
            成都
          </text>
          <text
            x={HUB[0] - px(26)}
            y={HUB[1] + px(27)}
            textAnchor="end"
            fontFamily={MONO}
            fontSize={px(15)}
            fill={C.accent}
            stroke={C.bgDeep}
            strokeWidth={px(4)}
            paintOrder="stroke"
          >
            HUB · 起点
          </text>
        </g>
      </MapStage>

      <LowerThird
        n={34}
        title="世界地图 · 跨洲飞行弧线"
        sub="弧线为示意（平面二次贝塞尔）· 里程与飞行时间用真实大圆距离折算"
        color={C.violet}
      />

      {/* 右上：累计里程表。里程数字会压到飞线，所以文字一律带深色投影 */}
      <div style={{position: 'absolute', right: PAD, top: PAD + 6, textAlign: 'right'}}>
        <Kicker color={C.faint} style={HUD_SHADOW}>Cumulative Distance</Kicker>
        <div
          style={{
            fontFamily: MONO,
            fontSize: 84,
            fontWeight: 700,
            color: C.ink,
            letterSpacing: -3,
            lineHeight: 1.14,
          }}
        >
          {fmt(cumKm)}
          <span style={{fontSize: 30, color: C.faint}}> km</span>
        </div>
        <div style={{...HUD_SHADOW, fontFamily: MONO, fontSize: 19, color: C.faint, marginTop: 2}}>
          {doneCount} / {N} 条航线已到站 · 全程 {fmt(TOTAL_KM)} km
        </div>
      </div>

      {/* 底部仪表条：世界图镜头统一放底部居中（压南大洋，不压任何城市），
          右竖排面板会正好盖住东亚这个起点 */}
      <div style={{position: 'absolute', left: '50%', bottom: 126, transform: 'translateX(-50%)'}}>
        <Panel style={{display: 'flex', alignItems: 'center', gap: 26, padding: '16px 30px'}}>
          <div style={{minWidth: 252, flexShrink: 0}}>
            <Kicker color={cur.color}>Now Departing</Kicker>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 4, whiteSpace: 'nowrap'}}>
              <span style={{fontSize: 40, fontWeight: 600, color: C.ink, letterSpacing: 1}}>{cur.name}</span>
              <span style={{fontSize: 18, color: C.sub}}>{cur.country}</span>
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{flexShrink: 0}}>
            <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>成都 →</div>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2, whiteSpace: 'nowrap'}}>
              <span style={{fontFamily: MONO, fontSize: 36, fontWeight: 700, color: cur.color, letterSpacing: -1}}>
                {fmt(cur.dist)}
              </span>
              <span style={{fontSize: 18, color: C.sub}}>km</span>
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{flexShrink: 0}}>
            <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>巡航耗时</div>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2, whiteSpace: 'nowrap'}}>
              <span style={{fontFamily: MONO, fontSize: 30, fontWeight: 600, color: C.ink}}>≈ {cur.hours.toFixed(1)}</span>
              <span style={{fontSize: 18, color: C.sub}}>h</span>
            </div>
            <div style={{fontSize: 14, color: C.faint, marginTop: 2, whiteSpace: 'nowrap'}}>按 880 km/h 折算</div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{width: 170, flexShrink: 0}}>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8, whiteSpace: 'nowrap'}}>
              <span style={{fontSize: 16, color: C.faint}}>本次航程</span>
              <span style={{fontFamily: MONO, fontSize: 15, color: C.faint}}>{Math.round(grow[idx] * 100)}%</span>
            </div>
            <div style={{height: 6, background: C.lineSoft, borderRadius: 3, overflow: 'hidden'}}>
              <div style={{width: `${grow[idx] * 100}%`, height: '100%', background: cur.color, borderRadius: 3}} />
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <Stat label="已到站" value={`${doneCount} / ${N}`} />
          <Stat label="最远航线" value={LONGEST.name} color={LONGEST.color} />
          <Stat label="最远里程" value={`${fmt(LONGEST.dist)} km`} />
        </Panel>
      </div>

      <SourceNote text="城市坐标 · Natural Earth｜成都为高德 GCJ-02 原点｜距离 · haversine 大圆距离｜底图 · 高德开放平台 AMap z2（GS(2018)1709号）" />
    </Backdrop>
  );
};

export const S34_DURATION = DUR_8S;
