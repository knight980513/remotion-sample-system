/**
 * S31 · 地图生长 · 镜头跟拍
 * 天府广场 → 成华大道一段 → 二仙桥地铁站
 *
 * 效果：深色走廊底图上，一条荧光蓝路线从天府广场一笔生长到二仙桥地铁站；
 *       镜头一路跟着生长的笔头平移（笔头前方留出预瞄空间），中途缓缓推近，
 *       最后拉回把整条线收进画面。起点 / 途经点 / 终点三处在地图上点亮，
 *       底部一条行程条同步显示走到了哪一段。
 *
 * 关键手法：
 *  1. 底图对齐。高德静态地图 zoom=12 时覆盖 16.8 km，图幅公式见 basemap.ts。
 *     底图用 tmp/bake-dark-map.mjs 烘焙过的深色版。
 *     ⚠️ 深色化不能靠「压亮度」：高德 normal 风格本身陆地 248 / 道路 226 只差 22 级，
 *     线性压暗只是等比缩小，brightness=0.4 之后变成 92 / 85 只差 7 级，
 *     深色画面里等于没有地图（sd 从 34.2 掉到 11.5）。正确做法是**反相 + 幂曲线拉伸**：
 *     陆地→最暗、道路→中亮、标注→最亮，实测 sd 37.0 / 梯度 9.28 反超原始图。
 *     也不要用 CSS invert+hue-rotate：反相后的值域会被 hue 矩阵压爆，整张图变纯黑。
 *  2. 镜头跟拍 = 让「聚焦点」每帧对准画面上的固定锚位，再由它反解 dx/dy：
 *       dx = sx - W/2 - k·(focusX - 500)
 *     其中 k 是该帧的缩放系数。先算 k 再算 dx/dy，顺序不能反，
 *     否则推近过程中画面会漂。
 *  3. 镜头比笔头「晚 9 帧、多看 5.5% 长度」——晚帧消抖，预瞄让前方路段先进画。
 *  4. 窗口必须夹住在地图内：半窗口超过地图半径就会露黑边，
 *     所以每帧都把聚焦点 clamp 回 [half, 1000-half]。
 *  5. 霓虹线是 5 层描边叠出来的（30/17/9.5/5.6/2.1 px 逐层变亮变细），
 *     不用 SVG 模糊滤镜 —— 滤镜在长路径上很慢，且滤镜区域容易把辉光裁掉。
 *  6. pathLength / strokeDasharray / strokeDashoffset 必须写在每个 <path> 自身上。
 *     pathLength 只对图形元素生效，写在 <g> 上会被忽略，此时 dasharray="1 1"
 *     会被当成「1 个用户单位」而不是「整条线」，结果是线永远实线、
 *     生长动画完全不生效（这个坑真踩过一次：里程显示 0.00 但整条路线已画满）。
 *
 * 数据说明（诚实性）：里程 11.56 km / 耗时 47.7 分钟 / 分段数都来自高德路径规划 API
 * 的真实返回（驾车，带途经点，含实时路况）；「已驶过」按路线真实球面弧长换算，
 * 不是按直线比例估出来的。
 */
import React from 'react';
import {interpolate, staticFile, useCurrentFrame} from 'remotion';
import {packAt} from '../basemap';
import type {LngLat} from '../data/boundaries';
import {ANCHORS, CORRIDOR, ROUTE, ROUTE_META} from '../data/erxianqiao';
import {clamp, cumLengths, easeInOut, easeOut, haversineKm, lerp, lineToPath, pointAt} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, MapLabel, SourceNote} from '../ui';
import {C, H, MONO, PAD, W} from '../theme';

/* ---------------- 常量 ---------------- */

const BASE = 940;
const MAP = packAt(CORRIDOR.center, CORRIDOR.zoom, staticFile(CORRIDOR.img));
const PLANE = MAP.plane;
/** 底图覆盖宽度（km）—— 窗口换算与 clamp 都靠它 */
const SPAN_KM = MAP.widthKm;

/** 荧光蓝（题目指定的路线色） */
const NEON = {
  glow: '#00A2FF',
  mid: '#2EE6FF',
  core: '#F0FEFF',
};

const IN_B = 30; // 开场淡入结束帧
const GROW_A = 36; // 开始生长
const GROW_B = 456; // 生长结束
const CAM_LAG = 9; // 镜头滞后帧数（消抖）
const LEAD = 0.055; // 镜头预瞄：多看的路线长度比例
const ZOOM_A = 20;
const ZOOM_B = 300; // 推近到此帧结束
const PULL_A = 468;
const PULL_B = 574; // 拉回全景

/** 窗口宽度（km）三档：开场全景 / 跟拍近景 / 收尾 */
const WIN_OPEN = 13.2;
const WIN_FOLLOW = 9.6;
const WIN_END = 11.8;

/** 窗口宽度 → 缩放系数 */
const scaleForWin = (winKm: number) => (SPAN_KM * W) / (BASE * winKm);

/* ---------------- 几何预计算（只在模块加载时算一次） ---------------- */

const PTS: [number, number][] = ROUTE.points.map(PLANE.project);
const D = lineToPath(ROUTE.points, PLANE.project, 2);
const CUM = cumLengths(PTS);
const TOTAL_KM = ROUTE.distance / 1000;
const MINUTES = ROUTE.duration / 60;

/** 真实球面累计里程，并按 API 报出的总里程做归一（保证最后一位正好落在总里程上） */
const REAL_CUM = (() => {
  const a = [0];
  for (let i = 1; i < ROUTE.points.length; i++) {
    a.push(a[i - 1] + haversineKm(ROUTE.points[i - 1], ROUTE.points[i]));
  }
  const k = a[a.length - 1] > 1e-9 ? TOTAL_KM / a[a.length - 1] : 0;
  return a.map((v) => v * k);
})();

/** 按路线弧长比例取真实里程（km） */
const kmAt = (frac: number) => {
  const target = clamp(frac) * CUM.total;
  let i = 1;
  while (i < CUM.cum.length - 1 && CUM.cum[i] < target) i++;
  const seg = CUM.cum[i] - CUM.cum[i - 1] || 1e-9;
  const t = (target - CUM.cum[i - 1]) / seg;
  return REAL_CUM[i - 1] + (REAL_CUM[i] - REAL_CUM[i - 1]) * t;
};

/** 某个经纬度在路线上的弧长比例（找最近路线点） */
const fracOf = (p: LngLat) => {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < ROUTE.points.length; i++) {
    const d = haversineKm(ROUTE.points[i], p);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return CUM.total > 1e-9 ? CUM.cum[best] / CUM.total : 0;
};

const ANCH = ANCHORS.map((a) => ({
  ...a,
  at: fracOf(a.lnglat),
  pt: PLANE.project(a.lnglat),
  /** 标签相对锚点的像素偏移（避开线条与彼此） */
  off: a.key === 'start' ? [0, 46] : a.key === 'via' ? [-8, -48] : [10, -48],
}));

const COLOR_OF: Record<string, string> = {start: C.amber, via: C.amber, end: C.coral};

export const S31RouteGrowthFollow: React.FC = () => {
  const frame = useCurrentFrame();

  /* ---------- 1. 时间线 ---------- */
  const grow = easeInOut(clamp((frame - GROW_A) / (GROW_B - GROW_A)));
  const camGrow = easeInOut(clamp((frame - GROW_A - CAM_LAG) / (GROW_B - GROW_A)));
  const push = easeInOut(clamp((frame - ZOOM_A) / (ZOOM_B - ZOOM_A)));
  const pull = easeInOut(clamp((frame - PULL_A) / (PULL_B - PULL_A)));
  const appear = clamp(frame / IN_B);

  /* ---------- 2. 相机：先把窗口换算成 k，再反解 dx/dy ---------- */
  const winKm = lerp(lerp(WIN_OPEN, WIN_FOLLOW, push), WIN_END, pull);
  const scale = scaleForWin(winKm);
  const k = stageK(PLANE, BASE, scale);

  // 聚焦点：跟着笔头（带预瞄），收尾时平滑过渡到走廊中心
  const followT = camGrow >= 1 ? 1 : clamp(camGrow + LEAD, 0, 1);
  const headP = pointAt(PTS, followT);
  const midP = PLANE.project(CORRIDOR.center);
  const fxRaw = lerp(headP[0], midP[0], pull);
  const fyRaw = lerp(headP[1], midP[1], pull);

  // 窗口夹在地图内：半窗口超过地图半径时长宽都会露黑边
  const halfW = W / 2 / k;
  const halfH = H / 2 / k;
  const INSET = 3; // 像素级安全边，避免抗锯齿露缝
  const fit = (v: number, half: number) =>
    half * 2 + INSET * 2 >= PLANE.plane
      ? PLANE.plane / 2
      : clamp(v, half + INSET, PLANE.plane - half - INSET);
  const fx = fit(fxRaw, halfW);
  const fy = fit(fyRaw, halfH);

  // 笔头在画面上的锚位：跟拍时偏左下，给「前方」留空间；收尾回到正中
  const sx = lerp(0.44, 0.5, pull) * W;
  const sy = lerp(0.575, 0.5, pull) * H;
  const dx = sx - W / 2 - k * (fx - PLANE.plane / 2);
  const dy = sy - H / 2 - k * (fy - PLANE.plane / 2);

  /** 平面坐标 → 屏幕像素（DOM 标签用） */
  const toScreen = (p: [number, number]): [number, number] => [
    W / 2 + dx + k * (p[0] - PLANE.plane / 2),
    H / 2 + dy + k * (p[1] - PLANE.plane / 2),
  ];

  /* ---------- 3. 笔头与放大倍率 ---------- */
  const head = pointAt(PTS, grow);
  const drawing = grow > 0.0005 && grow < 0.9995;
  const headFade = interpolate(frame, [GROW_B, GROW_B + 36], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const kmNow = kmAt(grow);

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s31" vignette={0.58}>
      <MapStage plane={PLANE} base={BASE} scale={scale * lerp(1.03, 1, appear)} dx={dx} dy={dy} opacity={appear}>
        {/* 底图（烘焙好的深色版：陆地暗、道路亮，见 tmp/bake-dark-map.mjs） */}
        <image href={MAP.img} x={0} y={0} width={1000} height={1000} preserveAspectRatio="none" />
        {/* 轻微冷色罩，统一色调、也给霓虹线让出对比 */}
        <rect x={0} y={0} width={1000} height={1000} fill="rgba(10,17,30,0.16)" />

        {/* 规划线底稿：让观众提前看到「还要往哪走」（虚线、压得很暗） */}
        <path
          d={D}
          fill="none"
          stroke={NEON.mid}
          strokeOpacity={0.2}
          strokeWidth={3.2 / k}
          strokeLinecap="round"
          strokeDasharray="0.008 0.006"
          pathLength={1}
        />

        {/* 霓虹路线：5 层描边叠出辉光。
            注意 pathLength / dasharray / dashoffset 必须写在每个 <path> 上 ——
            pathLength 只对图形元素生效，写在 <g> 上是无效属性，
            那样 dasharray 会被当成用户单位（1 个平面单位），整条线永远是实线。 */}
        {[
          {color: NEON.glow, opacity: 0.1, w: 30},
          {color: NEON.glow, opacity: 0.18, w: 17},
          {color: NEON.mid, opacity: 0.42, w: 9.5},
          {color: NEON.mid, opacity: 1, w: 5.6},
          {color: NEON.core, opacity: 0.92, w: 2.1},
        ].map((l) => (
          <path
            key={l.w}
            d={D}
            fill="none"
            stroke={l.color}
            strokeOpacity={l.opacity}
            strokeWidth={l.w / k}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - grow}
          />
        ))}

        {/* 锚点：底盘 + 圆环脉冲 */}
        {ANCH.map((a) => {
          const reached = grow >= a.at - 1e-6;
          const t = clamp((frame - (GROW_A + a.at * (GROW_B - GROW_A))) / 62);
          const col = COLOR_OF[a.key] ?? C.accent;
          const pulseOn = t > 0 && t < 1;
          return (
            <g key={a.key} transform={`translate(${a.pt[0]} ${a.pt[1]})`}>
              {pulseOn ? (
                <circle r={(14 + easeOut(t) * 62) / k} fill="none" stroke={col} strokeWidth={3 / k} opacity={(1 - t) * 0.85} />
              ) : null}
              <circle r={15 / k} fill="#0A111E" fillOpacity={0.75} />
              <circle r={15 / k} fill="none" stroke="#FFFFFF" strokeOpacity={reached ? 0.95 : 0.4} strokeWidth={2.6 / k} />
              <circle r={reached ? 8.5 / k : 5 / k} fill={reached ? col : '#FFFFFF'} fillOpacity={reached ? 1 : 0.55} />
            </g>
          );
        })}

        {/* 笔头：径向辉光 + 白芯 */}
        {drawing ? (
          <g transform={`translate(${head[0]} ${head[1]})`} opacity={headFade}>
            <defs>
              <radialGradient id="s31head">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
                <stop offset="30%" stopColor={NEON.mid} stopOpacity={0.65} />
                <stop offset="100%" stopColor={NEON.glow} stopOpacity={0} />
              </radialGradient>
            </defs>
            <circle r={54 / k} fill="url(#s31head)" />
            <circle r={7.5 / k} fill="#FFFFFF" />
          </g>
        ) : null}
      </MapStage>

      {/* ---------- 锚点文字标签（DOM 叠加，随地图平移） ---------- */}
      {ANCH.map((a) => {
        const [px, py] = toScreen(a.pt);
        const reached = grow >= a.at - 1e-6;
        const t = clamp((frame - (GROW_A + a.at * (GROW_B - GROW_A)) - 6) / 26);
        // 靠近画面边缘就淡出，避免半个字被切
        const edge = clamp(Math.min(px - 40, W - px - 40, py - 40, H - py - 40) / 90);
        const op = (a.key === 'start' ? appear * 0.95 : easeOut(t)) * edge;
        return (
          <MapLabel
            key={a.key}
            x={px + a.off[0]}
            y={py + a.off[1]}
            text={a.name}
            sub={reached ? a.sub : '—'}
            color={a.key === 'end' ? C.coral : C.ink}
            size={a.key === 'start' ? 26 : 29}
            opacity={op}
          />
        );
      })}

      {/* ---------- HUD ---------- */}
      <LowerThird
        n={31}
        title="地图生长 · 镜头跟拍"
        sub="天府广场 → 成华大道一段 → 二仙桥地铁站 · 路径规划 API（驾车 · 带途经点）"
        color={NEON.mid}
      />

      {/* 右上角读数 */}
      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD - 24,
          textAlign: 'right',
          opacity: appear,
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: NEON.mid}}>ROUTE / 驾车</div>
        <div style={{fontFamily: MONO, fontSize: 62, fontWeight: 700, color: C.ink, letterSpacing: -2, marginTop: 6}}>
          {kmNow.toFixed(2)}
          <span style={{fontSize: 24, color: C.sub}}> / {TOTAL_KM.toFixed(2)} km</span>
        </div>
        <div style={{fontSize: 19, color: C.sub, marginTop: 12, letterSpacing: 1}}>
          全程耗时 {MINUTES.toFixed(0)} 分钟 · 带 1 个途经点 · {ROUTE_META.steps} 段路
        </div>
        <div style={{fontSize: 17, color: C.faint, marginTop: 6, letterSpacing: 1}}>
          途经成华大道一段 · 终点 二仙桥地铁站
        </div>
      </div>

      {/* 底部行程条 */}
      <div style={{position: 'absolute', left: W / 2 - 400, bottom: PAD - 24, width: 800, opacity: appear}}>
        <div style={{position: 'relative', height: 18, marginBottom: 8}}>
          {ANCH.map((a) => (
            <div
              key={a.key}
              style={{
                position: 'absolute',
                left: `${a.at * 100}%`,
                transform: a.key === 'start' ? 'none' : a.key === 'end' ? 'translateX(-100%)' : 'translateX(-50%)',
                fontSize: 15,
                letterSpacing: 1,
                color: grow >= a.at - 1e-6 ? C.ink : C.faint,
                whiteSpace: 'nowrap',
              }}
            >
              {a.name}
            </div>
          ))}
        </div>
        <div style={{position: 'relative', height: 6, background: 'rgba(255,255,255,0.13)', borderRadius: 3}}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${grow * 100}%`,
              background: `linear-gradient(90deg, ${NEON.glow}, ${NEON.core})`,
              borderRadius: 3,
              boxShadow: `0 0 14px ${NEON.mid}`,
            }}
          />
          {ANCH.map((a) => (
            <div
              key={a.key}
              style={{
                position: 'absolute',
                left: `${a.at * 100}%`,
                top: -4,
                width: 2,
                height: 14,
                background: grow >= a.at - 1e-6 ? NEON.core : 'rgba(255,255,255,0.35)',
              }}
            />
          ))}
        </div>
      </div>

      <SourceNote text="路线与坐标 · 高德路径规划 API ｜ 底图 · 高德静态地图 API" />
    </Backdrop>
  );
};

export const S31_DURATION = 600;
