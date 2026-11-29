/**
 * S36 · 世界地图 · 疆域聚焦高亮
 *
 * 效果：镜头推近到某个国家，该国版图从其主陆中心向外扩散着被主色填满，
 *       边界亮起、首都落点、底部数据卡弹入；随后镜头拉远，沿弧线飞向下一个国家再推近。
 *       走过的高亮降为余晖留在图上，8 站下来画面会攒出一条「已走过」的轨迹。
 *
 * 关键手法（三段式飞行 + 疆域扩散填充）：
 * 1. **相机是三段式飞行，不是平移加变焦**。从 A 国到 B 国走
 *    「聚焦 A → 拉远到刚好同时看见 A 和 B → 推近 B」。拉远到多少由 `midScale()`
 *    按两国的实际平面距离算，所以相邻国家（中国→印度）只轻轻拉远，
 *    隔大洋的（巴西→美国）会拉得很开 —— 拉远幅度本身就是节奏变化，不会每段都一样。
 * 2. **三样东西让它不像匀速推拉**：飞行路径带 9% 的侧向弯曲（左右交替，走弧线不走直线）；
 *    途中叠 ±0.9° 的机身滚转、停靠归零；推近时故意过冲 5%，再在 16 帧里用 easeOut 收回
 *    —— 镜头「落位」的重量感全在这最后一下。
 * 3. **疆域填充是从主陆中心向外扩散的**。一个 `radialGradient(userSpaceOnUse)` 挂在
 *    主陆中心，遮罩里只有一个白色圆在长大，填充、边界、外发光**共用这一个遮罩**，
 *    所以三者边缘严格同步推进，不会出现「填充从中心扩散、描边却沿路径从另一个点画起」的错位。
 * 4. **离开时是渐褪成余晖，不是切走**。每站的高亮强度 `curFade` 在起飞前 6 帧开始
 *    从 1 降到 0，颜色在满色和 0.24 之间连续过渡 —— 所以镜头起飞的那几帧里，
 *    上一站正在变暗、下一站正在变亮，两件事同时发生。
 * 5. **背景的 195 个国界做了视口裁剪**。每帧只有十几个国家落在画面里，
 *    其余的直接跳过（path 字符串是模块级预生成的，每帧只做包围盒相交判断）。
 * 6. 绘制顺序：栅格底图 → 背景国界 → 走过的国家（余晖）→ 当前国家（发光 + 填充）。
 *    栅格随缩放淡出，矢量随缩放变清楚，两者在过渡区半透明叠加，不会有突兀的切换点。
 * 7. 面数据来自 `data/worldCountries.ts`（由 `tmp/gen-world-countries.mjs` 从 Natural Earth
 *    生成），坐标系 WGS-84。高德海外栅格不加密，两者可直接叠合：中国境内差约 500 m，
 *    而国家级视图的像素尺度约 2.6 km/px，等于 0.2px，看不出来。
 */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {BASE_COUNTRIES, FOCUS_COUNTRIES} from '../data/worldCountries';
import {WORLD, WORLD_FIT, basemapImageProps} from '../basemap';
import {boundsOf, clamp, easeInOut, easeOut, fmt, lerp, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, Kicker, Panel, SourceNote} from '../ui';
import {C, FONT, H, MONO, PAD, W} from '../theme';

const PLANE = WORLD.plane;
const PROJ = PLANE.project;

/* ---------------- 时间轴 ---------------- */

const N = FOCUS_COUNTRIES.length;
/** 开场留在全球全景的时长 */
const OPEN = 50;
/** 每站节拍：推近/飞行 + 停驻 */
const SEG = 82;
/** 其中停在该国展示的时长 */
const HOLD = 40;
/** 结尾拉回全球 + 落版 */
const TAIL = 90;
/** 开场第几帧开始第一次推近 */
const OPEN_FLY = 14;
/** 落位过冲收回的时长 */
const SETTLE = 16;

const arrive = (i: number) => OPEN + i * SEG;
const depart = (i: number) => arrive(i) + HOLD;

export const S36_DURATION = depart(N - 1) + TAIL;

/* ---------------- 取景 ---------------- */

/** 内容区：底部 200px 让给仪表条 */
const BOTTOM_BAR = 200;
const CONTENT_CY = PAD + (H - BOTTOM_BAR - PAD) / 2; // 496
const FOCUS_W = W - PAD * 2;
const FOCUS_H = H - BOTTOM_BAR - PAD;

type Cam = {cx: number; cy: number; s: number; w: number; h: number};

const FOCUS = FOCUS_COUNTRIES.map((c, i) => {
  const b = boundsOf(c.rings);
  const p1 = PROJ([b.minLng, b.maxLat]);
  const p2 = PROJ([b.maxLng, b.minLat]);
  const cb = c.camBounds;
  const q1 = PROJ([cb.minLng, cb.maxLat]);
  const q2 = PROJ([cb.maxLng, cb.minLat]);
  const w = Math.abs(q2[0] - q1[0]);
  const h = Math.abs(q2[1] - q1[1]);
  return {
    meta: c,
    idx: i,
    d: ringsToPath(c.rings, PROJ, 2),
    cx: (q1[0] + q2[0]) / 2,
    cy: (q1[1] + q2[1]) / 2,
    w,
    h,
    s: Math.min(FOCUS_W / (w * 0.94), FOCUS_H / (h * 0.94)),
    /** 高亮扩散：以主陆中心为圆心，够罩住整个取景框 */
    radius: (Math.hypot(w, h) / 2) * 1.15,
    label: PROJ(c.label),
    cap: c.capital ? PROJ(c.capital.at) : null,
  };
});

const CAM: Cam[] = FOCUS.map((f) => ({cx: f.cx, cy: f.cy, s: f.s, w: f.w, h: f.h}));

/** 全球全景机位 */
const OPEN_CAM: Cam = {cx: PLANE.plane / 2, cy: PLANE.plane / 2, s: WORLD_FIT, w: 1000, h: 1000};

/* ---------------- 背景国界（预投影 + 预生成 path） ---------------- */

const BASE_SHAPES = BASE_COUNTRIES.map((c) => {
  const b = boundsOf(c.rings);
  const p1 = PROJ([b.minLng, b.maxLat]);
  const p2 = PROJ([b.maxLng, b.minLat]);
  return {d: ringsToPath(c.rings, PROJ, 2), x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1]};
});

/* ---------------- 相机插值 ---------------- */

/** 拉远到「A、B 同时在画面里」的程度 —— 距离越远拉得越开 */
const midScale = (a: Cam, b: Cam) => {
  const spanX = Math.abs(b.cx - a.cx) + Math.max(a.w, b.w) * 0.55;
  const spanY = Math.abs(b.cy - a.cy) + Math.max(a.h, b.h) * 0.55;
  const s = Math.min((W - 120) / (spanX * 0.94), (H - 200) / (spanY * 0.94));
  return clamp(s, WORLD_FIT * 0.82, Math.min(a.s, b.s) * 0.9);
};

const flyCam = (a: Cam, b: Cam, t: number, i: number): {cx: number; cy: number; s: number; rot: number} => {
  const sMid = midScale(a, b);
  /* 前 42% 拉远，后 58% 推近；推近目标故意过冲 5%，落位后收回 */
  const s =
    t < 0.42
      ? lerp(a.s, sMid, easeInOut(t / 0.42))
      : lerp(sMid, b.s * 1.05, easeOut((t - 0.42) / 0.58));
  const e = easeInOut(t);
  /* 侧向弯曲：让镜头走弧线。左右交替，避免每段的运动方向雷同 */
  const bend = (i % 2 === 0 ? 1 : -1) * 0.09;
  const arc = Math.sin(Math.PI * t) * bend;
  const ddx = b.cx - a.cx;
  const ddy = b.cy - a.cy;
  return {
    cx: a.cx + ddx * e - ddy * arc,
    cy: a.cy + ddy * e + ddx * arc,
    s,
    rot: Math.sin(Math.PI * t) * (i % 2 === 0 ? 0.9 : -0.9),
  };
};

const camAt = (frame: number) => {
  const last = CAM[N - 1];
  /* 收尾：拉回全球 */
  if (frame >= depart(N - 1)) {
    const t = clamp((frame - depart(N - 1)) / (TAIL - 24));
    return {
      cx: lerp(last.cx, PLANE.plane / 2, easeInOut(t)),
      cy: lerp(last.cy, PLANE.plane / 2, easeInOut(t)),
      s: lerp(last.s, WORLD_FIT, easeInOut(t)),
      rot: 0,
    };
  }
  for (let i = 0; i < N; i++) {
    if (frame < arrive(i)) {
      const from = i === 0 ? OPEN_CAM : CAM[i - 1];
      const t0 = i === 0 ? OPEN_FLY : depart(i - 1);
      const t = clamp((frame - t0) / (arrive(i) - t0));
      /* 开场第一帧还没起飞 → 静止全球 */
      return frame < t0 && i === 0
        ? {cx: from.cx, cy: from.cy, s: from.s, rot: 0}
        : flyCam(from, CAM[i], t, i);
    }
    if (frame < depart(i)) {
      /* 落位：把过冲的 5% 收回来 */
      const t = clamp((frame - arrive(i)) / SETTLE);
      return {cx: CAM[i].cx, cy: CAM[i].cy, s: CAM[i].s * (1 + 0.05 * (1 - easeOut(t))), rot: 0};
    }
  }
  return {cx: last.cx, cy: last.cy, s: last.s, rot: 0};
};

/** 当前停在（或正飞向）第几站；-1 = 还在全球开场 */
const currentIndex = (frame: number) => {
  if (frame < arrive(0)) return -1;
  for (let i = 0; i < N; i++) {
    if (frame < arrive(i)) return i - 1;
    if (frame < depart(i)) return i;
  }
  return N - 1;
};

/** 飞行强度 0..1：起降为 0、中途最大。用来驱动速度线和暗角 */
const flyIntensity = (frame: number) => {
  if (frame >= depart(N - 1)) {
    return Math.sin(Math.PI * clamp((frame - depart(N - 1)) / (TAIL - 24))) * 0.85;
  }
  for (let i = 0; i < N; i++) {
    if (frame < arrive(i)) {
      const t0 = i === 0 ? OPEN_FLY : depart(i - 1);
      return Math.sin(Math.PI * clamp((frame - t0) / (arrive(i) - t0)));
    }
  }
  return 0;
};

/* ---------------- 速度线 ---------------- */

const LINES = Array.from({length: 30}, (_, i) => (i / 30) * Math.PI * 2 + 0.11);

const SpeedLines: React.FC<{t: number}> = ({t}) => {
  if (t < 0.03) return null;
  const len = 90 + t * 300;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: t * 0.5}}>
      {LINES.map((a, i) => {
        /* 起点半径留 420px：线不要穿过画面中心的国界主体，那里正是观众在看的地方 */
        const r0 = 420 + (i % 4) * 78;
        const x1 = W / 2 + Math.cos(a) * r0;
        const y1 = H / 2 + Math.sin(a) * r0;
        const x2 = W / 2 + Math.cos(a) * (r0 + len);
        const y2 = H / 2 + Math.sin(a) * (r0 + len);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeLinecap="round"
            opacity={0.34 + (i % 3) * 0.16}
          />
        );
      })}
    </svg>
  );
};

/* ---------------- 镜头 ---------------- */

export const S36CountryFocus: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const cam = camAt(frame);
  const k = stageK(PLANE, 940, cam.s);
  /** 屏幕像素 → 平面单位（描边宽度用） */
  const px = (n: number) => n / k;
  const fly = flyIntensity(frame);
  const cur = currentIndex(frame);

  /* 栅格底图随放大淡出：log(放大倍数) 插值，1.5 倍以内不动，8 倍以上压到 0.15 */
  const zoomT = clamp(Math.log(Math.max(1, cam.s / WORLD_FIT) / 1.5) / Math.log(8 / 1.5));
  const raster = 1 - 0.85 * zoomT;

  /* 视口裁剪：只画画面内的背景国（195 国里通常只有十几个在框内） */
  const halfW = W / 2 / k;
  const halfH = H / 2 / k;
  const vx1 = cam.cx - halfW;
  const vx2 = cam.cx + halfW;
  const vy1 = cam.cy - halfH;
  const vy2 = cam.cy + halfH;

  /* 每站的填充进度：落位后 3 帧起，24 帧填满。
     不能太慢 —— 扩散中途国家是「一块不规则亮斑」，越快越像「疆域被点亮」。 */
  const fill = (i: number) => clamp((frame - (arrive(i) + 3)) / 24);

  const active = cur >= 0 ? FOCUS[cur] : null;
  const h = active ? fill(cur) : 0;
  /** 这一站「还亮着」的程度：落位满亮，起飞前 6 帧起褪成余晖（0.9 → 0.24）。
   *  起点不能太早 —— 填充 24 帧才刚完成，立刻开始褪会看不清楚满色状态。 */
  const curFade = cur >= 0 ? 1 - clamp((frame - (depart(cur) - 6)) / 26) : 0;

  /* 数据卡：落位后弹入，起飞前淡出 */
  const cardA =
    cur < 0
      ? 0
      : Math.min(
          clamp((frame - (arrive(cur) + 2)) / 12),
          1 - clamp((frame - (depart(cur) - 10)) / 10)
        );
  const numT = cur < 0 ? 0 : clamp((frame - (arrive(cur) + 6)) / 26);

  const titleA = clamp(frame / 14) * (1 - clamp((frame - 20) / 26));
  const doneCount = cur < 0 ? 0 : Math.min(cur + (h > 0.55 ? 1 : 0), N);
  const tailA = clamp((frame - (depart(N - 1) + 30)) / 26);

  return (
    <Backdrop vignette={0.42 + fly * 0.2}>
      <MapStage
        plane={PLANE}
        scale={cam.s}
        dx={0}
        dy={CONTENT_CY - H / 2}
        rotate={cam.rot}
      >
        {/* 相机位移放这里，好让 MapStage 的 rotate 恒绕画面中心（见文件头坑 1） */}
        <g transform={`translate(${PLANE.plane / 2 - cam.cx} ${PLANE.plane / 2 - cam.cy})`}>
          <defs>
            <radialGradient
              id="s36-wipe"
              gradientUnits="userSpaceOnUse"
              cx={active ? active.cx : 0}
              cy={active ? active.cy : 0}
              r={active ? active.radius : 1}
            >
              <stop offset={Math.max(0, h - 0.16)} stopColor="#fff" stopOpacity={1} />
              <stop offset={Math.min(1.6, h)} stopColor="#fff" stopOpacity={0} />
            </radialGradient>
            <mask id="s36-mask" maskUnits="userSpaceOnUse" x={-600} y={-600} width={2200} height={2200}>
              <rect x={-600} y={-600} width={2200} height={2200} fill="url(#s36-wipe)" />
            </mask>
          </defs>

          {/* 高德 z2 世界栅格：放大后必糊，随缩放淡出 */}
          <image href={WORLD.img} {...basemapImageProps} opacity={raster} />

          {/* 全部分国矢量：填充 + 分国线，越聚焦越清楚 */}
          {BASE_SHAPES.map((c, i) =>
            c.x2 < vx1 || c.x1 > vx2 || c.y2 < vy1 || c.y1 > vy2 ? null : (
              <path
                key={i}
                d={c.d}
                fill={C.ink}
                fillOpacity={0.05 + zoomT * 0.1}
                /* 描边特意用偏蓝的亮色而不是和填充同色 —— 同色的话整块陆地是一坨灰，
                   分国线完全看不出来；另外必须给 round join，50m 简化后的短线段
                   在放大时会甩出尖刺（冰岛那圈毛刺就是这么来的）。 */
                stroke={C.accent}
                strokeOpacity={0.16 + zoomT * 0.32}
                strokeWidth={px(0.9)}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )
          )}

          {/* 走过的站：留余晖 */}
          {FOCUS.map((f, i) => {
            if (i >= cur || cur < 0) return null;
            return (
              <g key={`p${i}`}>
                <path d={f.d} fill={f.meta.tint} fillOpacity={0.24} />
                <path d={f.d} fill="none" stroke={f.meta.line} strokeOpacity={0.42} strokeWidth={px(1)} />
              </g>
            );
          })}

          {/* 当前站：疆域实色填充（从主陆中心扩散）+ 边界亮起 */}
          {active ? (
            <g>
              {/* 外发光：三层递减描边，比 feGaussianBlur 便宜且不随缩放失控。
                  所有层共用同一个扩散遮罩 —— 边缘一起向外推，不会出现
                  「填充从中心扩散、描边却沿路径从另一个点画起」的错位。 */}
              <path
                d={active.d}
                fill="none"
                stroke={active.meta.tint}
                strokeOpacity={0.1 * curFade}
                strokeWidth={px(22)}
                mask="url(#s36-mask)"
              />
              <path
                d={active.d}
                fill="none"
                stroke={active.meta.tint}
                strokeOpacity={0.22 * curFade}
                strokeWidth={px(9)}
                mask="url(#s36-mask)"
              />
              <path
                d={active.d}
                fill={active.meta.tint}
                fillOpacity={0.24 + 0.66 * curFade}
                mask="url(#s36-mask)"
              />
              <path
                d={active.d}
                fill="none"
                stroke={active.meta.line}
                strokeOpacity={0.45 + 0.55 * curFade}
                strokeWidth={px(2.4)}
                mask="url(#s36-mask)"
              />
              {/* 这里原本还有一个「扩散前沿亮环」，已删除 ——
                  国家不是圆的，取景框对角线半径远大于任何一个方向的实距，
                  按半径画的圆总有一段跑到国界外面（中国那圈就飘在蒙古和渤海上），
                  观感是一圈孤零零的弧线挂在海上。扩散感由填充的柔化边缘 + 外发光负责。 */}
              {/* 首都：落位后出现，随这一站褪成余晖一起淡出 */}
              {active.cap && h > 0.45 ? (
                <g opacity={clamp((h - 0.45) / 0.25) * curFade}>
                  <circle cx={active.cap[0]} cy={active.cap[1]} r={px(5)} fill={C.ink} />
                  <circle
                    cx={active.cap[0]}
                    cy={active.cap[1]}
                    r={px(11)}
                    fill="none"
                    stroke={C.ink}
                    strokeOpacity={0.5}
                    strokeWidth={px(1.5)}
                  />
                  <text
                    x={active.cap[0] + px(16)}
                    y={active.cap[1] + px(5)}
                    fontFamily={FONT}
                    fontSize={px(15)}
                    fill={C.ink}
                    stroke={C.bgDeep}
                    strokeWidth={px(3.5)}
                    paintOrder="stroke"
                  >
                    {active.meta.capital?.name}
                  </text>
                </g>
              ) : null}
            </g>
          ) : null}
        </g>
      </MapStage>

      <SpeedLines t={fly} />

      {/* 飞行时额外的暗角，强化速度感 */}
      {fly > 0.03 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(105% 80% at 50% 50%, rgba(0,0,0,0) 42%, rgba(0,0,0,${0.34 * fly}) 100%)`,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* 开场标题 */}
      {titleA > 0.01 ? (
        <div style={{position: 'absolute', left: PAD, top: PAD - 30, opacity: titleA}}>
          <Kicker color={C.accent}>Country by Country</Kicker>
          <div style={{fontSize: 62, fontWeight: 600, color: C.ink, marginTop: 12, letterSpacing: 2}}>
            世界疆域 · 逐国聚焦
          </div>
          <div style={{fontSize: 22, color: C.sub, marginTop: 10}}>
            8 个国家 · 真实国界与统计口径
          </div>
        </div>
      ) : null}

      {/* 右上：进度 */}
      {cur >= 0 ? (
        <div style={{position: 'absolute', right: PAD, top: PAD - 34, textAlign: 'right'}}>
          <Kicker color={C.faint}>Focused</Kicker>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 8, justifyContent: 'flex-end'}}>
            <span style={{fontFamily: MONO, fontSize: 64, fontWeight: 700, color: C.ink, letterSpacing: -2}}>
              {doneCount}
            </span>
            <span style={{fontFamily: MONO, fontSize: 26, color: C.faint}}>/ {N}</span>
          </div>
          <div style={{display: 'flex', gap: 7, justifyContent: 'flex-end', marginTop: 12}}>
            {FOCUS.map((f, i) => (
              <div
                key={f.meta.key}
                style={{
                  width: 26,
                  height: 5,
                  borderRadius: 3,
                  background: i < cur ? f.meta.tint : i === cur ? f.meta.tint : C.line,
                  opacity: i < cur ? 0.7 : i === cur ? 0.35 + h * 0.65 : 1,
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* 底部数据卡 */}
      {cur >= 0 && active ? (
        <Panel
          style={{
            position: 'absolute',
            left: PAD,
            right: PAD,
            bottom: PAD - 46,
            display: 'flex',
            alignItems: 'center',
            gap: 30,
            padding: '18px 30px',
            opacity: cardA,
            transform: `translateY(${(1 - easeOut(cardA)) * 20}px)`,
          }}
        >
          <div style={{minWidth: 268}}>
            <Kicker color={active.meta.tint}>{active.meta.continent}</Kicker>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 4}}>
              <span style={{fontSize: 44, fontWeight: 600, color: C.ink, letterSpacing: 1}}>
                {active.meta.name}
              </span>
              <span style={{fontFamily: MONO, fontSize: 17, color: C.faint}}>
                {active.meta.en.toUpperCase()}
              </span>
            </div>
          </div>
          <div style={{width: 1, height: 76, background: C.line}} />
          <Stat label="国土面积" value={fmt(active.meta.areaKm2 * easeOut(numT))} unit="km²" color={active.meta.tint} />
          <div style={{width: 1, height: 76, background: C.line}} />
          <Stat label="人口" value={fmt(active.meta.pop * easeOut(numT))} unit="人" />
          <div style={{width: 1, height: 76, background: C.line}} />
          <Stat label="GDP" value={fmt((active.meta.gdpMd / 1000) * easeOut(numT))} unit="十亿美元" />
          <div style={{width: 1, height: 76, background: C.line}} />
          <div style={{minWidth: 172}}>
            <div style={{fontSize: 16, color: C.faint}}>首都</div>
            <div style={{fontSize: 30, fontWeight: 600, color: C.ink, marginTop: 2, whiteSpace: 'nowrap'}}>
              {active.meta.capital?.name ?? '—'}
            </div>
          </div>
        </Panel>
      ) : null}

      {/* 收尾落版：装在 Panel 里，压在画面下半部的空洋面上 */}
      {tailA > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            /* 放到 0.72 高度：再往上会压住南美洲的余晖，再往下就贴到画面边了 */
            top: H * 0.72,
            display: 'flex',
            justifyContent: 'center',
            opacity: tailA,
            transform: `translateY(${(1 - easeOut(tailA)) * 18}px)`,
          }}
        >
          <Panel style={{textAlign: 'center', padding: '26px 48px'}}>
            <div style={{fontSize: 42, fontWeight: 600, color: C.ink, letterSpacing: 3}}>
              {N} 站 · 累计国土 {fmt(FOCUS.reduce((s, f) => s + f.meta.areaKm2, 0) / 10000)} 万 km²
            </div>
            <div style={{fontSize: 19, color: C.sub, marginTop: 12}}>
              国界 Natural Earth · 统计值 POP_EST / GDP_MD · 面积按本边界球面计算
            </div>
          </Panel>
        </div>
      ) : null}

      <SourceNote text="底图 高德 AMap · 国界与统计 Natural Earth" />
    </Backdrop>
  );
};

const Stat: React.FC<{label: string; value: string; unit: string; color?: string}> = ({
  label,
  value,
  unit,
  color = C.ink,
}) => (
  <div>
    <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>{label}</div>
    <div style={{display: 'flex', alignItems: 'baseline', gap: 7, marginTop: 2}}>
      <span style={{fontFamily: MONO, fontSize: 33, fontWeight: 700, color, letterSpacing: -1}}>
        {value}
      </span>
      <span style={{fontSize: 16, color: C.sub, whiteSpace: 'nowrap'}}>{unit}</span>
    </div>
  </div>
);

export default S36CountryFocus;
