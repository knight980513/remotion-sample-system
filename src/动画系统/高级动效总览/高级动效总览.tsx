// 高级动效总览 —— 《一片被光雕刻的沙：芯片的一生》
// 一支真实文案驱动的演化型动效长片：不是效果演示，所有技法都服务于叙事。
// 工程纪律：
//  1) 全片一个连续世界 + 单一相机，一刀不切；相机轨道全部 easeInOut（起停零速度）→ 无抖动、无顿挫
//  2) 无逐帧动画的 blur 大图层（静态辉光/颗粒），消灭闪烁
//  3) 内容本身持续演化：沙→硅锭→晶圆 flubber 形态链、光雕电路生长、工序大括号逐条生长、
//     晶体管数字滚动、重点聚焦卡 Magic Move 随文案迁移、芯片沿曲线巡游、终章烟花
//  4) 确定性：mulberry32 / @remotion/noise，禁 Math.random；60fps；无 CSS transition/animation
import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { noise2D } from "@remotion/noise";
import { svgPathProperties } from "svg-path-properties";
import { interpolate as flubberInterpolate } from "flubber";

/* ============================== 配置与工具 ============================== */

export const 视频配置 = {
  id: "高级动效总览-动画系统-高级动效总览",
  fps: 60,
  width: 1920,
  height: 1080,
  durationInFrames: 4260,
} as const;

const C = {
  bg0: "#05070d",
  bg1: "#0b1120",
  ink: "#e8edf7",
  dim: "#93a3c0",
  faint: "#5b6b88",
  cyan: "#22d3ee",
  violet: "#a78bfa",
  amber: "#fbbf24",
  rose: "#fb7185",
  green: "#34d399",
};
const FONT_UI = '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif';
const FONT_MONO = '"JetBrains Mono", Consolas, monospace';

const INOUT = Easing.bezier(0.65, 0, 0.35, 1); // 起停零速度 → 丝滑
const SOFT = Easing.bezier(0.33, 1, 0.68, 1);

const P = (f: number, a: number, b: number, e = INOUT) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });

const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Key = { f: number; v: number; e?: (t: number) => number };
// 相机轨道：段间缓动统一 easeInOut（默认），起停都从零速度开始 → 丝滑
const track = (f: number, keys: Key[]): number => {
  if (f <= keys[0].f) return keys[0].v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (f <= b.f) {
      const p = interpolate(f, [a.f, b.f], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      return interpolate(p, [0, 1], [a.v, b.v], { easing: b.e ?? INOUT });
    }
  }
  return keys[keys.length - 1].v;
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/* ============================== 世界布局 ============================== */

const WORLD_W = 13440;
const WORLD_H = 2400;

// 各站世界坐标（站中心 x）
const ST = {
  open: 960,
  sand: 2880,
  litho: 4800,
  process: 6720,
  number: 8640,
  journey: 11100,
  finale: 12480,
};
const RAIL_X = [960, 2880, 4800, 6720, 8640, 11100, 12480];

/* ============================== 形态演化：沙 → 硅锭 → 晶圆 ============================== */

const poly = (pts: [number, number][]) => "M " + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ") + " Z";

const SAND_D = (() => {
  const r = mulberry32(5);
  const wob = Array.from({ length: 12 }, () => 0.72 + r() * 0.55);
  const pts: [number, number][] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rr = 58 * wob[i];
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return poly(pts);
})();
const INGOT_D = (() => {
  // 圆柱硅锭剪影：顶部椭圆弧 + 侧壁 + 底部椭圆弧
  const pts: [number, number][] = [];
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI - (i / 16) * Math.PI;
    pts.push([Math.cos(a) * 95, -118 + Math.sin(a) * 26]);
  }
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    pts.push([Math.cos(a) * 95, 118 + Math.sin(a) * 26]);
  }
  return poly(pts);
})();
const WAFER_D = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    pts.push([Math.cos(a) * 128, Math.sin(a) * 121]);
  }
  return poly(pts);
})();

/* ============================== 光刻电路（随光雕生长） ============================== */

const buildTraces = () => {
  const r = mulberry32(21);
  return Array.from({ length: 9 }, (_, k) => {
    const y0 = -110 + (k / 8) * 220 + (r() - 0.5) * 14;
    const segs: [number, number][] = [[-150, y0]];
    let x = -150;
    let y = y0;
    for (let s = 0; s < 5; s++) {
      x += 40 + r() * 55;
      segs.push([x, y]);
      y += (r() - 0.5) * 70;
      segs.push([x, y]);
    }
    return "M " + segs.map((p) => `${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join(" L ");
  });
};

/* ============================== 工序大括号 ============================== */

const STEPS = [
  { name: "晶圆制备", note: "硅锭切片、抛光" },
  { name: "光刻曝光", note: "紫外光投影电路图" },
  { name: "蚀刻成型", note: "等离子体雕出沟槽" },
  { name: "离子注入", note: "掺入杂质改变导电性" },
  { name: "金属布线", note: "纳米级铜线互联" },
  { name: "封装测试", note: "切割、装壳、老化" },
];

/* ============================== 旅程 ============================== */

const J_PATH = "M 10380 470 C 10520 660, 10700 540, 10850 620 C 11000 700, 11090 330, 11230 440 C 11370 550, 11480 580, 11700 590";
const J_NODES = [
  { x: 10380, y: 470, label: "美国加州 · 设计", t: 0.0 },
  { x: 10850, y: 620, label: "台湾新竹 · 制造", t: 0.34 },
  { x: 11230, y: 440, label: "马来西亚 · 封装", t: 0.63 },
  { x: 11700, y: 590, label: "你的口袋 · 点亮", t: 1.0 },
];
const J_ARRIVE = [3248, 3336, 3426, 3516];

/* ============================== 通用构件 ============================== */

const Caption: React.FC<{ text: string; f: number; at: number; x: number; y: number; size?: number; color?: string; accent?: string; w?: number; until?: number }> = ({ text, f, at, x, y, size = 34, color = C.ink, accent = C.cyan, w, until }) => {
  const p = P(f, at, at + 26) * (until ? 1 - P(f, until, until + 18) : 1);
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `translateX(-50%) translateY(${(1 - p) * 22}px)`, opacity: p, textAlign: "center" }}>
      <div style={{ fontSize: size, fontWeight: 700, color, fontFamily: FONT_UI, lineHeight: 1.5, textShadow: "0 2px 18px rgba(0,0,0,0.65)" }}>{text}</div>
      <div style={{ width: 56 * p, height: 3, borderRadius: 2, background: accent, margin: "12px auto 0", boxShadow: `0 0 12px ${accent}` }} />
    </div>
  );
};

// 站点标题（小号 mono 眉标 + 大标题）
const StationTitle: React.FC<{ kicker: string; title: string; f: number; at: number; x: number; y: number; color?: string }> = ({ kicker, title, f, at, x, y, color = C.cyan }) => {
  const p = P(f, at, at + 24);
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translateX(-50%) translateY(${(1 - p) * 16}px)`, opacity: p, textAlign: "center" }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: 17, letterSpacing: 4, color, marginBottom: 8 }}>{kicker}</div>
      <div style={{ fontSize: 44, fontWeight: 800, color: C.ink, fontFamily: FONT_UI }}>{title}</div>
    </div>
  );
};

// 重点聚焦卡：一张卡随文案在重点之间 Magic Move，标签随目标变化
const FOCUS_STOPS = [
  { s: 560, e: 660, x: 2880, y: 260, label: "11 个 9 的纯净" },
  { s: 1400, e: 1540, x: 4800, y: 815, label: "一根发丝的宽度" },
  { s: 1880, e: 2140, x: 6980, y: 560, label: "最难的工序" },
  { s: 2960, e: 3120, x: 8640, y: 760, label: "50 年 · 5900 万倍" },
];
const FocusCard: React.FC<{ f: number }> = ({ f }) => {
  const S = FOCUS_STOPS;
  if (f < S[0].s - 60 || f > S[S.length - 1].e + 80) return null;
  let x = S[0].x;
  let y = S[0].y;
  let label = S[0].label;
  let placed = false;
  if (f <= S[0].e) {
    x = S[0].x;
    y = S[0].y;
    label = S[0].label;
    placed = true;
  } else if (f >= S[S.length - 1].e) {
    x = S[S.length - 1].x;
    y = S[S.length - 1].y;
    label = S[S.length - 1].label;
    placed = true;
  } else {
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i];
      const b = S[i + 1];
      if (f > a.e && f < b.s) {
        const t = P(f, a.e, b.s);
        x = interpolate(t, [0, 1], [a.x, b.x]);
        y = interpolate(t, [0, 1], [a.y, b.y]);
        label = f < (a.e + b.s) / 2 ? a.label : b.label;
        placed = true;
        break;
      }
      if (f >= b.s && f <= b.e) {
        x = b.x;
        y = b.y;
        label = b.label;
        placed = true;
        break;
      }
    }
  }
  const born = spring({ frame: f - (S[0].s - 20), fps: 60, config: { stiffness: 120, damping: 17 } });
  const vis = P(f, S[0].s - 20, S[0].s) * (1 - P(f, S[S.length - 1].e + 20, S[S.length - 1].e + 70));
  if (!placed || vis <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${0.86 + 0.14 * born})`,
        opacity: vis,
        border: `1px solid ${C.amber}88`,
        background: "rgba(24,18,6,0.72)",
        borderRadius: 12,
        padding: "10px 20px",
        boxShadow: `0 0 26px ${C.amber}44`,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ fontFamily: FONT_UI, fontSize: 22, fontWeight: 700, color: C.amber, display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 8, height: 8, borderRadius: 8, background: C.amber, boxShadow: `0 0 10px ${C.amber}` }} />
        {label}
      </div>
    </div>
  );
};

/* ============================== 烟花（终章庆祝） ============================== */

type FWParticle = { trail: Float32Array; size: number; color: string; fk: number };
type FWShell = { bx: number; by: number; burst: number; life: number; parts: FWParticle[] };
const buildShell = (o: { seed: number; bx: number; by: number; burst: number; count: number; speed: (i: number, r: () => number) => number; dir: (i: number, n: number) => [number, number]; g: number; drag: number; wind: number; life: number; size: number; color: string }): FWShell => {
  const rnd = mulberry32(o.seed);
  const parts: FWParticle[] = [];
  for (let i = 0; i < o.count; i++) {
    const [dx, dy] = o.dir(i, o.count);
    const sp = o.speed(i, rnd);
    let x = 0;
    let y = 0;
    let vx = dx * sp;
    let vy = dy * sp;
    const trail = new Float32Array(o.life * 2);
    for (let t = 0; t < o.life; t++) {
      vx = vx * o.drag + o.wind;
      vy = vy * o.drag + o.g;
      x += vx;
      y += vy;
      trail[t * 2] = x;
      trail[t * 2 + 1] = y;
    }
    parts.push({ trail, size: o.size, color: o.color, fk: rnd() * 100 });
  }
  return { bx: o.bx, by: o.by, burst: o.burst, life: o.life, parts };
};
const uDir = (i: number, n: number): [number, number] => {
  const a = (i / n) * Math.PI * 2;
  return [Math.cos(a), Math.sin(a)];
};
const SHELLS: FWShell[] = [
  buildShell({ seed: 31, bx: 12140, by: 240, burst: 3910, count: 90, speed: () => 6.6, dir: uDir, g: 0.05, drag: 0.984, wind: -0.01, life: 150, size: 2.2, color: "#fcd34d" }),
  buildShell({ seed: 32, bx: 12520, by: 200, burst: 3970, count: 90, speed: () => 6.8, dir: uDir, g: 0.05, drag: 0.985, wind: -0.01, life: 150, size: 2.2, color: "#67e8f9" }),
  buildShell({ seed: 33, bx: 12880, by: 280, burst: 4030, count: 90, speed: () => 6.4, dir: uDir, g: 0.05, drag: 0.984, wind: -0.01, life: 150, size: 2.2, color: "#fda4af" }),
  buildShell({ seed: 34, bx: 12560, by: 330, burst: 4090, count: 120, speed: (_i, r) => 4.4 * (0.7 + 0.6 * r()), dir: uDir, g: 0.115, drag: 0.9925, wind: -0.008, life: 200, size: 2.6, color: "#fde68a" }),
];

/* ============================== 主组件 ============================== */

export const 高级动效总览: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  /* ---------- 相机（全部 easeInOut，单轨道，无切换） ---------- */
  const camX = track(f, [
    { f: 0, v: ST.open },
    { f: 240, v: ST.open },
    { f: 420, v: ST.sand },
    { f: 900, v: ST.sand },
    { f: 1060, v: ST.litho },
    { f: 1560, v: ST.litho },
    { f: 1720, v: ST.process },
    { f: 2400, v: ST.process },
    { f: 2560, v: ST.number },
    { f: 3080, v: ST.number },
    { f: 3240, v: 10380 },
    { f: 3330, v: 10850 },
    { f: 3420, v: 11230 },
    { f: 3510, v: 11700 },
    { f: 3620, v: 11800 },
    { f: 3820, v: ST.finale },
    { f: 4260, v: ST.finale },
  ]);
  const camY = track(f, [
    { f: 0, v: 540 },
    { f: 240, v: 540 },
    { f: 420, v: 520 },
    { f: 900, v: 560 },
    { f: 1060, v: 560 },
    { f: 1560, v: 560 },
    { f: 1720, v: 660 },
    { f: 2400, v: 1180 },
    { f: 2560, v: 620 },
    { f: 3080, v: 620 },
    { f: 3240, v: 470 },
    { f: 3330, v: 620 },
    { f: 3420, v: 440 },
    { f: 3510, v: 590 },
    { f: 3620, v: 540 },
    { f: 3820, v: 540 },
    { f: 4260, v: 500 },
  ]);
  const camZ = track(f, [
    { f: 0, v: 1.85 },
    { f: 240, v: 1.0 },
    { f: 420, v: 1.0 },
    { f: 900, v: 1.08 },
    { f: 1060, v: 1.0 },
    { f: 1560, v: 1.06 },
    { f: 1720, v: 1.1 },
    { f: 2400, v: 1.14 },
    { f: 2560, v: 1.04 },
    { f: 3080, v: 1.12 },
    { f: 3240, v: 1.04 },
    { f: 3620, v: 1.04 },
    { f: 3820, v: 1.0 },
    { f: 4260, v: 0.96 },
  ]);
  // 烟花震屏（小振幅，噪声平滑）
  let amp = 0;
  for (const s of SHELLS) {
    const d = f - s.burst;
    if (d >= 0 && d < 12) amp = Math.max(amp, (1 - d / 12) * 3.2);
  }
  const shX = noise2D("sx", f * 0.9, 0) * amp;
  const shY = noise2D("sy", 0, f * 0.9) * amp;
  // 精确的相机变换：screen = (world - cam)·z，单层 transform，无嵌套抖动
  const camStyle: React.CSSProperties = {
    transform: `translate(${960 - camX * camZ + shX}px, ${540 - camY * camZ + shY}px) scale(${camZ})`,
    transformOrigin: "0 0",
  };

  /* ---------- S0 开场元素 ---------- */
  const chipGlow = 0.5 + 0.5 * (0.5 + 0.5 * noise2D("chip", f * 0.05, 0));

  /* ---------- S1 沙之演化 ---------- */
  const m1 = useMemo(() => flubberInterpolate(SAND_D, INGOT_D, { maxSegmentLength: 2 }), []);
  const m2 = useMemo(() => flubberInterpolate(INGOT_D, WAFER_D, { maxSegmentLength: 2 }), []);
  const morphT = P(f, 680, 880) * 2;
  const morphD = morphT < 1 ? m1(clamp01(morphT)) : m2(clamp01(morphT - 1));
  const morphFill = interpolateColors(clamp01(morphT / 2), [0, 0.5, 1], ["#c2a26b", "#9aa7bd", "#67e8f9"]);
  const purityN = Math.round(P(f, 560, 660) * 9);

  /* ---------- S2 光刻 ---------- */
  const traces = useMemo(buildTraces, []);
  const traceLen = useMemo(() => traces.map((d) => new svgPathProperties(d).getTotalLength()), [traces]);
  const beamP = P(f, 1130, 1320);
  const wiresN = Math.round(P(f, 1400, 1540) * 30000);
  const wiresLines = Math.min(56, Math.round(wiresN / 540));

  /* ---------- S3 工序大括号 ---------- */
  const stepCount = STEPS.filter((_, i) => f >= 1810 + i * 78).length;
  const stepProg = P(f, 1810, 1810 + 5 * 78 + 60);
  const hiP = P(f, 1930, 1990);
  const hiScale = 1 + 0.12 * Math.sin(clamp01(hiP) * Math.PI);
  const layersN = STEPS.filter((_, i) => f >= 1980 + i * 42).length;

  /* ---------- S4 数字 ---------- */
  const c1 = Math.round(interpolate(P(f, 2600, 2700), [0, 1], [0, 2250]));
  const c2raw = interpolate(P(f, 2810, 3000), [0, 1], [2250, 134000000000]);
  const c2 = Math.round(c2raw);
  const useC2 = f >= 2790;
  const digits = useC2 ? String(c2).length : String(c1).length;
  const numSize = interpolate(digits, [4, 12], [104, 46]);
  const ringP = P(f, 2990, 3040);

  /* ---------- S5 旅程 ---------- */
  const jsp = useMemo(() => new svgPathProperties(J_PATH), []);
  const jLen = useMemo(() => jsp.getTotalLength(), [jsp]);
  const nodeFracs = useMemo(() => {
    // 在路径上采样，找最接近各节点的长度分数
    return J_NODES.map((n) => {
      let best = 0;
      let bd = Infinity;
      for (let s = 0; s <= 200; s++) {
        const pt = jsp.getPointAtLength((jLen * s) / 200);
        const d = (pt.x - n.x) ** 2 + (pt.y - n.y) ** 2;
        if (d < bd) {
          bd = d;
          best = s / 200;
        }
      }
      return best;
    });
  }, [jsp, jLen]);
  const jP = track(f, [
    { f: 3240, v: 0 },
    { f: 3330, v: nodeFracs[1] || 0.34 },
    { f: 3420, v: nodeFracs[2] || 0.63 },
    { f: 3510, v: nodeFracs[3] * 0.9 || 0.85 },
    { f: 3600, v: 1 },
  ]);
  const jpt = jsp.getPointAtLength(jLen * jP);
  const jpt2 = jsp.getPointAtLength(Math.min(jLen, jLen * jP + 1.5));
  const jAng = (Math.atan2(jpt2.y - jpt.y, jpt2.x - jpt.x) * 180) / Math.PI;

  /* ---------- S6 烟花 + 星空 ---------- */
  const stars = useMemo(() => {
    const r = mulberry32(9);
    return Array.from({ length: 70 }, () => ({ x: 11800 + r() * 1640, y: r() * 700, s: 0.6 + r() * 1.5, tw: r() * 100 }));
  }, []);

  return (
    <AbsoluteFill style={{ background: C.bg0, overflow: "hidden", fontFamily: FONT_UI }}>
      <AbsoluteFill style={camStyle}>
        <div style={{ width: WORLD_W, height: WORLD_H, position: "relative" }}>
          {/* ===== 静态站点氛围光（无逐帧动画） ===== */}
          <div style={{ position: "absolute", left: ST.sand - 900, top: -200, width: 1800, height: 1500, background: "radial-gradient(ellipse, rgba(194,162,107,0.10), transparent 65%)" }} />
          <div style={{ position: "absolute", left: ST.litho - 900, top: -200, width: 1800, height: 1500, background: "radial-gradient(ellipse, rgba(34,211,238,0.10), transparent 65%)" }} />
          <div style={{ position: "absolute", left: ST.process - 900, top: 100, width: 1800, height: 2000, background: "radial-gradient(ellipse, rgba(167,139,250,0.09), transparent 65%)" }} />
          <div style={{ position: "absolute", left: ST.number - 900, top: -200, width: 1800, height: 1500, background: "radial-gradient(ellipse, rgba(52,211,153,0.08), transparent 65%)" }} />
          <div style={{ position: "absolute", left: ST.journey - 1100, top: -200, width: 2200, height: 1600, background: "radial-gradient(ellipse, rgba(34,211,238,0.07), transparent 65%)" }} />
          {/* S6 星空 */}
          {stars.map((st, i) => (
            <div key={i} style={{ position: "absolute", left: st.x, top: st.y, width: st.s * 2, height: st.s * 2, borderRadius: 12, background: "#dbe7ff", opacity: 0.22 + 0.3 * (0.5 + 0.5 * noise2D("tw", st.tw, f * 0.04)) }} />
          ))}

          {/* ============================== S0 开场 ============================== */}
          <div style={{ position: "absolute", left: ST.open, top: 250, transform: "translateX(-50%)", textAlign: "center" }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 17, letterSpacing: 6, color: C.cyan, opacity: P(f, 150, 190) }}>A CHIP'S LIFE · 60 FPS</div>
            <div style={{ fontSize: 84, fontWeight: 800, color: C.ink, marginTop: 14, opacity: P(f, 170, 230), transform: `translateY(${(1 - P(f, 170, 230)) * 20}px)` }}>一片被光雕刻的沙</div>
            <div style={{ fontSize: 30, color: C.dim, marginTop: 12, opacity: P(f, 200, 250) }}>—— 芯片的一生</div>
          </div>
          <div style={{ position: "absolute", left: ST.open, top: 560, transform: "translateX(-50%)" }}>
            <div style={{ width: 300, height: 300, borderRadius: 28, background: "linear-gradient(135deg, #101b33, #0a1226)", border: "1px solid rgba(103,232,249,0.4)", boxShadow: `0 0 ${60 * chipGlow + 30}px rgba(103,232,249,0.25)`, position: "relative", overflow: "hidden" }}>
              {/* 裸片网格 */}
              {Array.from({ length: 5 }).map((_, r) =>
                Array.from({ length: 5 }).map((_, c) => (
                  <div key={`${r}-${c}`} style={{ position: "absolute", left: 22 + c * 52, top: 22 + r * 52, width: 44, height: 44, borderRadius: 6, border: "1px solid rgba(103,232,249,0.35)", background: `rgba(103,232,249,${0.05 + 0.05 * ((r + c) % 3)})`, opacity: P(f, 40 + (r * 5 + c) * 4, 60 + (r * 5 + c) * 4) }} />
                ))
              )}
            </div>
          </div>
          <Caption text="你口袋里，装着一台 30 年前的超级计算机。" f={f} at={40} x={ST.open} y={930} until={120} />
          <Caption text="它的心脏，比指甲盖还小。" f={f} at={130} x={ST.open} y={930} size={30} color={C.dim} accent={C.violet} />

          {/* ============================== S1 从沙到硅 ============================== */}
          <StationTitle kicker="CHAPTER 01 · FROM SAND" title="从沙到硅" f={f} at={450} x={ST.sand} y={120} color={C.amber} />
          <Caption text="一切，始于最普通的沙子。" f={f} at={470} x={ST.sand} y={950} accent={C.amber} until={860} />
          {/* 纯度数字：9 一位位长出来 */}
          <div style={{ position: "absolute", left: ST.sand, top: 300, transform: "translateX(-50%)", textAlign: "center" }}>
            <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: 62, color: C.ink, letterSpacing: 2, opacity: P(f, 550, 580) }}>
              99.<span>{Array.from({ length: purityN }).map((_, i) => (
                <span key={i} style={{ display: "inline-block", transform: `scale(${1 + 0.5 * Math.max(0, 1 - (f - (560 + (i * 100) / 9)) * 0.25)})`, color: C.amber }}>9</span>
              ))}</span>%
            </div>
            <div style={{ fontSize: 20, color: C.dim, marginTop: 6, opacity: P(f, 650, 680) }}>石英砂提纯 · 11 个 9</div>
          </div>
          {/* 形态演化主体：沙 → 硅锭 → 晶圆 */}
          <div style={{ position: "absolute", left: ST.sand, top: 610, transform: "translate(-50%,-50%)" }}>
            <svg width={520} height={420} viewBox="-260 -210 520 420">
              <path d={morphD} fill={morphFill} opacity={0.92} style={{ filter: `drop-shadow(0 0 30px ${morphFill}55)` }} />
              {morphT >= 1.6 ? (
                <g opacity={(morphT - 1.6) / 0.4}>
                  <circle r={70} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={1.5} />
                  <circle r={40} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={1.5} />
                </g>
              ) : null}
            </svg>
            <div style={{ position: "absolute", left: "50%", bottom: -34, transform: "translateX(-50%)", whiteSpace: "nowrap", fontFamily: FONT_MONO, fontSize: 20, color: C.dim, opacity: P(f, 690, 710) * (morphT < 1.5 ? 1 : 0) }}>
              1400°C · 熔铸成硅锭
            </div>
            <div style={{ position: "absolute", left: "50%", bottom: -34, transform: "translateX(-50%)", whiteSpace: "nowrap", fontFamily: FONT_MONO, fontSize: 20, color: C.dim, opacity: (morphT >= 1.5 ? 1 : 0) * P(f, 800, 820) }}>
              0.7 mm · 切成晶圆
            </div>
          </div>
          <Caption text="提纯，熔铸，切片——沙子第一次有了秩序。" f={f} at={880} x={ST.sand} y={1000} size={30} color={C.dim} accent={C.amber} />

          {/* ============================== S2 光刻 ============================== */}
          <StationTitle kicker="CHAPTER 02 · LITHOGRAPHY" title="用光雕刻电路" f={f} at={1080} x={ST.litho} y={110} />
          <Caption text="紫外光穿过掩膜，把电路图投进硅片。光扫过哪里，电路就在哪里生长。" f={f} at={1090} x={ST.litho} y={215} accent={C.cyan} />
          {/* 晶圆 + 光雕 */}
          <div style={{ position: "absolute", left: ST.litho - 40, top: 590, transform: "translate(-50%,-50%)" }}>
            <svg width={640} height={640} viewBox="-320 -320 640 640">
              <circle r={256} fill="#0d1526" stroke="rgba(103,232,249,0.35)" strokeWidth={2} />
              <circle r={256} fill="none" stroke="rgba(103,232,249,0.12)" strokeWidth={14} />
              <circle r={190} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={1.5} />
              <circle r={120} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={1.5} />
              <rect x={-4} y={256} width={8} height={14} fill="#0d1526" stroke="rgba(103,232,249,0.35)" />
              {/* 裸片网格 */}
              {Array.from({ length: 4 }).map((_, r) =>
                Array.from({ length: 4 }).map((_, c) => (
                  <rect key={`${r}-${c}`} x={-144 + c * 74} y={-144 + r * 74} width={66} height={66} rx={6} fill="rgba(103,232,249,0.05)" stroke="rgba(103,232,249,0.22)" />
                ))
              )}
              {/* 电路走线：随光雕进度逐条生长 */}
              {traces.map((d, i) => {
                const lp = clamp01((beamP - i * 0.05) / 0.6);
                if (lp <= 0) return null;
                return <path key={i} d={d} fill="none" stroke={i % 3 === 0 ? C.amber : "#67e8f9"} strokeWidth={2.4} strokeLinecap="round" strokeDasharray={traceLen[i]} strokeDashoffset={traceLen[i] * (1 - lp)} opacity={0.9} transform="translate(30 0)" />;
              })}
            </svg>
            {/* 扫过的紫外光束（跟随生长进度，一次性） */}
            {beamP > 0 && beamP < 1 ? (
              <div style={{ position: "absolute", left: interpolate(beamP, [0, 1], [90, 550]), top: -300, width: 60, height: 600, background: `linear-gradient(90deg, transparent, rgba(167,243,249,0.75), transparent)`, filter: "blur(6px)", opacity: 0.85 }} />
            ) : null}
          </div>
          <Caption text="5 纳米有多小？" f={f} at={1340} x={ST.litho + 470} y={240} size={40} color={C.ink} accent={C.rose} />
          {/* 发丝宽度对比 */}
          <div style={{ position: "absolute", left: ST.litho, top: 850, transform: "translateX(-50%)" }}>
            <div style={{ width: 820, height: 90, borderRadius: 45, border: "1px dashed rgba(251,113,133,0.55)", position: "relative", overflow: "hidden", background: "rgba(251,113,133,0.05)" }}>
              {Array.from({ length: 56 }).map((_, i) => (
                <div key={i} style={{ position: "absolute", left: 18 + i * 14, top: 12, bottom: 12, width: 2.4, borderRadius: 2, background: `linear-gradient(180deg, ${C.rose}, ${C.violet})`, opacity: i < wiresLines ? 0.85 : 0 }} />
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontFamily: FONT_MONO, fontSize: 18, color: C.dim }}>
              <span>一根头发丝的宽度 ≈ 80,000 nm</span>
              <span style={{ color: C.rose, fontWeight: 700 }}>{wiresN.toLocaleString("en-US")} 根导线</span>
            </div>
          </div>
          <Caption text="把头发丝的宽度，并排塞进 3 万根导线。" f={f} at={1560} x={ST.litho} y={1010} size={30} color={C.dim} accent={C.rose} />

          {/* ============================== S3 工序大括号（生长 + 镜头跟随 + 重点） ============================== */}
          <StationTitle kicker="CHAPTER 03 · A THOUSAND STEPS" title="上千道工序，层层叠加" f={f} at={1740} x={ST.process} y={140} color={C.violet} />
          {/* 大括号：随条目增加而展开 */}
          <div style={{ position: "absolute", left: ST.process - 700, top: 340, transformOrigin: "0 50%", transform: `scaleX(${0.12 + 0.88 * stepProg})`, opacity: P(f, 1780, 1820) }}>
            <div style={{ fontFamily: FONT_UI, fontSize: 240 + stepCount * 90, fontWeight: 200, color: C.violet, lineHeight: 0.9, textShadow: `0 0 40px ${C.violet}55` }}>{"{"}</div>
          </div>
          {/* 条目逐条生长 */}
          {STEPS.map((s, i) => {
            const at = 1810 + i * 78;
            const born = spring({ frame: f - at, fps, config: { stiffness: 130, damping: 16 } });
            const isHi = i === 1;
            if (born <= 0) return null;
            return (
              <div key={s.name} style={{ position: "absolute", left: ST.process - 330, top: 400 + i * 148, opacity: P(f, at, at + 14), transform: `translateX(${(1 - born) * 60}px) scale(${isHi ? hiScale : 1})`, transformOrigin: "0 50%" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 20, color: isHi ? C.amber : C.faint, width: 44 }}>{String(i + 1).padStart(2, "0")}</div>
                  <div style={{ fontSize: 34, fontWeight: 700, color: isHi ? C.amber : C.ink, fontFamily: FONT_UI, textShadow: isHi ? `0 0 24px ${C.amber}66` : undefined }}>{s.name}</div>
                  <div style={{ fontSize: 20, color: C.dim, fontFamily: FONT_UI }}>{s.note}</div>
                </div>
                <div style={{ width: 560 * P(f, at + 8, at + 40), height: 2, background: isHi ? `${C.amber}88` : "rgba(255,255,255,0.10)", marginTop: 10, borderRadius: 2 }} />
              </div>
            );
          })}
          {/* 重点注解（随聚焦卡） */}
          <div style={{ position: "absolute", left: ST.process - 330, top: 612, width: 460, opacity: P(f, 1960, 2000) * (1 - P(f, 2200, 2260)) }}>
            <div style={{ fontSize: 26, color: C.amber, fontFamily: FONT_UI, fontWeight: 700 }}>最难的一步——</div>
            <div style={{ fontSize: 20, color: C.dim, fontFamily: FONT_UI, marginTop: 6, width: 320, lineHeight: 1.7 }}>一台光刻机，十万枚零件，误差不超过几个硅原子。</div>
          </div>
          {/* 层叠生长演示：几十层电路 */}
          <div style={{ position: "absolute", left: ST.process + 460, top: 1020 }}>
            {Array.from({ length: 6 }).map((_, i) => {
              const on = layersN > i;
              return (
                <div key={i} style={{ position: "absolute", left: -i * 12, bottom: i * 30, width: 250, height: 34, borderRadius: 8, background: [`${C.cyan}44`, `${C.violet}44`, `${C.amber}44`, `${C.rose}44`, `${C.green}44`, "#94a3b844"][i], border: "1px solid rgba(255,255,255,0.28)", opacity: on ? 1 : 0, transform: on ? "translateY(0)" : "translateY(26px)", boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }} />
              );
            })}
            <div style={{ position: "absolute", left: 0, bottom: 220, fontFamily: FONT_MONO, fontSize: 18, color: C.dim, opacity: P(f, 2240, 2280) }}>几十层电路，叠成一座纳米城市</div>
          </div>

          {/* ============================== S4 数字演化 ============================== */}
          <StationTitle kicker="CHAPTER 04 · EXPONENTIAL" title="半个世纪的指数狂奔" f={f} at={2580} x={ST.number} y={160} color={C.green} />
          <div style={{ position: "absolute", left: ST.number, top: 400, transform: "translateX(-50%)", textAlign: "center" }}>
            <div style={{ fontFamily: FONT_UI, fontSize: 26, color: C.dim, marginBottom: 18 }}>
              <span style={{ opacity: useC2 ? 0 : P(f, 2590, 2620) }}>1971 · Intel 4004</span>
              <span style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", opacity: P(f, 2790, 2830) }}>今天的旗舰芯片</span>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontWeight: 800, color: useC2 ? C.green : C.cyan, fontSize: numSize, letterSpacing: 1, textShadow: `0 0 40px ${useC2 ? C.green : C.cyan}44`, whiteSpace: "nowrap" }}>
              {(useC2 ? c2 : c1).toLocaleString("en-US")}
              <span style={{ fontSize: numSize * 0.4, color: C.dim, fontFamily: FONT_UI, marginLeft: 14 }}>个晶体管</span>
            </div>
            {/* 数字定格时的强调环（一次性扩散） */}
            {ringP > 0 && ringP < 1 ? (
              <div style={{ position: "absolute", left: "50%", top: "45%", width: 900 * ringP, height: 200 * ringP, marginLeft: -450 * ringP, marginTop: -100 * ringP, border: `2px solid ${C.green}88`, borderRadius: 999, opacity: 1 - ringP }} />
            ) : null}
            <div style={{ marginTop: 40, fontSize: 44, fontWeight: 800, color: C.amber, fontFamily: FONT_UI, opacity: P(f, 3040, 3080), transform: `scale(${0.9 + 0.1 * P(f, 3040, 3090)})` }}>
              50 年 · 缩小 5900 万倍
            </div>
          </div>
          <Caption text="你的手机，比阿波罗登月的计算机强十万倍。" f={f} at={3130} x={ST.number} y={860} size={30} color={C.dim} accent={C.green} />

          {/* ============================== S5 环球旅程（芯片巡游 + 镜头跟随） ============================== */}
          <StationTitle kicker="CHAPTER 05 · THE JOURNEY" title="一颗芯片的环球旅程" f={f} at={3200} x={ST.journey} y={130} />
          <svg width={1800} height={900} style={{ position: "absolute", left: ST.journey - 900, top: 140 }} viewBox={`${ST.journey - 900} 90 1800 900`}>
            <path d={J_PATH} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={3} strokeDasharray="10 10" />
            <path d={J_PATH} fill="none" stroke="url(#jg)" strokeWidth={5} strokeLinecap="round" strokeDasharray={jLen} strokeDashoffset={jLen * (1 - jP)} />
            <defs>
              <linearGradient id="jg" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={C.cyan} />
                <stop offset="100%" stopColor={C.green} />
              </linearGradient>
            </defs>
            {J_NODES.map((n, i) => {
              const arrived = jP >= nodeFracs[i] - 0.001 && f > 3240;
              const ring = arrived ? spring({ frame: f - J_ARRIVE[i], fps, config: { stiffness: 180, damping: 14 } }) : 0;
              return (
                <g key={i}>
                  <circle cx={n.x} cy={n.y} r={10} fill={arrived ? C.green : "rgba(255,255,255,0.25)"} />
                  {arrived ? <circle cx={n.x} cy={n.y} r={10 + ring * 22} fill="none" stroke={C.green} strokeWidth={2} opacity={Math.max(0, 1 - ring)} /> : null}
                </g>
              );
            })}
          </svg>
          {/* 巡游的芯片本体（随路径转向） */}
          {f >= 3240 ? (
            <div style={{ position: "absolute", left: jpt.x, top: jpt.y, transform: `translate(-50%,-50%) rotate(${jAng * 0.25}deg)` }}>
              <div style={{ width: 64, height: 64, borderRadius: 12, background: "linear-gradient(135deg,#13203c,#0a1226)", border: "1px solid rgba(103,232,249,0.6)", boxShadow: `0 0 26px ${C.cyan}55, 0 14px 30px rgba(0,0,0,0.5)`, position: "relative" }}>
                <div style={{ position: "absolute", left: 14, top: 14, right: 14, bottom: 14, borderRadius: 6, background: "rgba(103,232,249,0.14)" }} />
              </div>
              {[0, 1, 2].map((k) => (
                <div key={k} style={{ position: "absolute", bottom: -7, left: 12 + k * 16, width: 8, height: 7, background: "#fcd34d", borderRadius: 2 }} />
              ))}
            </div>
          ) : null}
          {/* 节点标签（到达即弹出） */}
          {J_NODES.map((n, i) => {
            const at = J_ARRIVE[i] + 8;
            const op = P(f, at, at + 14);
            if (op <= 0) return null;
            return (
              <div key={i} style={{ position: "absolute", left: n.x, top: n.y + (i % 2 === 0 ? -86 : 66), transform: "translateX(-50%)", opacity: op, whiteSpace: "nowrap", fontFamily: FONT_UI, fontSize: 21, fontWeight: 700, color: C.ink, background: "rgba(8,12,24,0.72)", border: "1px solid rgba(255,255,255,0.14)", borderRadius: 10, padding: "8px 16px" }}>
                {n.label}
              </div>
            );
          })}

          {/* ============================== S6 终章烟花 ============================== */}
          <div style={{ position: "absolute", left: ST.finale, top: 470, transform: "translateX(-50%)", textAlign: "center", width: 900 }}>
            <div style={{ fontSize: 46, fontWeight: 800, color: C.ink, fontFamily: FONT_UI, opacity: P(f, 3840, 3880), textShadow: "0 4px 30px rgba(0,0,0,0.7)" }}>下一次点亮屏幕，想一想——</div>
            <div style={{ fontSize: 62, fontWeight: 800, color: C.amber, fontFamily: FONT_UI, marginTop: 14, opacity: P(f, 3900, 3950), textShadow: `0 0 50px ${C.amber}55` }}>这片被光雕刻的沙。</div>
          </div>
          {/* 烟花：辉光层 + 锐利层 */}
          <svg width={WORLD_W} height={WORLD_H} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
            <defs>
              <filter id="fwG" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation={6} />
              </filter>
            </defs>
            <g style={{ mixBlendMode: "plus-lighter" }} filter="url(#fwG)">
              {SHELLS.map((sh, si) => {
                const e = Math.floor(f - sh.burst);
                const lp = (f - (sh.burst - 40)) / 40;
                if (lp >= 0 && lp < 1) {
                  const rx = sh.bx - 130 + (sh.bx - (sh.bx - 130)) * lp;
                  const ry = 1000 + (sh.by - 1000) * Math.pow(lp, 1.6);
                  return (
                    <g key={si}>
                      {[0, 3, 6, 9].map((k) => {
                        const l2 = Math.max(0, lp - k * 0.025);
                        const tx = sh.bx - 130 + 130 * l2;
                        const ty = 1000 + (sh.by - 1000) * Math.pow(l2, 1.6);
                        return <circle key={k} cx={tx} cy={ty} r={3 - k * 0.5} fill="#fde68a" opacity={0.8 - k * 0.16} />;
                      })}
                      <circle cx={rx} cy={ry} r={3.4} fill="#fff" />
                    </g>
                  );
                }
                if (e < 0 || e >= sh.life) return null;
                return (
                  <g key={si}>
                    {sh.parts.map((pt, pi) => {
                      const a0 = Math.max(0, e - 12);
                      const seg: string[] = [];
                      for (let t = a0; t <= e; t += 2) seg.push(`${(sh.bx + pt.trail[t * 2]).toFixed(1)},${(sh.by + pt.trail[t * 2 + 1]).toFixed(1)}`);
                      const lifeR = 1 - e / sh.life;
                      const flick = e > sh.life * 0.55 ? 0.55 + 0.45 * (0.5 + 0.5 * noise2D("fk", pt.fk, e * 0.35)) : 1;
                      return <polyline key={pi} points={seg.join(" ")} fill="none" stroke={pt.color} strokeWidth={pt.size} strokeLinecap="round" opacity={Math.max(0, lifeR * flick)} />;
                    })}
                  </g>
                );
              })}
            </g>
            <g>
              {SHELLS.map((sh, si) => {
                const e = Math.floor(f - sh.burst);
                if (e < 0 || e >= sh.life) return null;
                return (
                  <g key={si}>
                    {sh.parts.map((pt, pi) => {
                      const lifeR = 1 - e / sh.life;
                      const flick = e > sh.life * 0.55 ? 0.6 + 0.4 * (0.5 + 0.5 * noise2D("fk", pt.fk, e * 0.35)) : 1;
                      return <circle key={pi} cx={sh.bx + pt.trail[e * 2]} cy={sh.by + pt.trail[e * 2 + 1]} r={pt.size * 0.7} fill={e < 5 ? "#ffffff" : pt.color} opacity={Math.max(0, (0.35 + 0.65 * lifeR) * flick)} />;
                    })}
                  </g>
                );
              })}
            </g>
          </svg>
          {/* 爆炸环境光（柔和径向，无全屏白闪） */}
          {SHELLS.map((sh, si) => {
            const e = f - sh.burst;
            if (e < 0 || e > 30) return null;
            const k = 1 - e / 30;
            return <div key={si} style={{ position: "absolute", left: sh.bx, top: sh.by, width: 700, height: 700, marginLeft: -350, marginTop: -350, borderRadius: "50%", background: `radial-gradient(circle, ${sh.parts[0].color}${Math.round(70 * k).toString(16).padStart(2, "0")} 0%, transparent 60%)` }} />;
          })}
          {/* 地平线微光 */}
          <div style={{ position: "absolute", left: ST.finale - 900, top: 980, width: 1800, height: 2, background: `linear-gradient(90deg, transparent, ${C.amber}66, transparent)`, opacity: P(f, 3860, 3960) }} />

          {/* ===== 重点聚焦卡（随文案在重点之间迁移） ===== */}
          <FocusCard f={f} />

          {/* 站点序号水印 */}
          {RAIL_X.map((x, i) => (
            <div key={i} style={{ position: "absolute", left: x, top: 2050, transform: "translateX(-50%)", fontFamily: FONT_MONO, fontSize: 15, color: "rgba(255,255,255,0.14)", letterSpacing: 3 }}>{`0${i + 1} / 07`}</div>
          ))}
        </div>
      </AbsoluteFill>

      {/* ===== 屏上层：底部进度轨（单向推进指示） ===== */}
      <div style={{ position: "absolute", left: 160, right: 160, bottom: 30 }}>
        <div style={{ position: "relative", height: 2, background: "rgba(255,255,255,0.12)" }}>
          {RAIL_X.map((x) => (
            <div key={x} style={{ position: "absolute", left: `${(x / WORLD_W) * 100}%`, top: -3, width: 8, height: 8, marginLeft: -4, borderRadius: 8, background: camX >= x - 40 ? C.cyan : "rgba(255,255,255,0.25)", boxShadow: camX >= x - 40 ? `0 0 10px ${C.cyan}` : "none" }} />
          ))}
          <div style={{ position: "absolute", left: `${(camX / WORLD_W) * 100}%`, top: -5, width: 12, height: 12, marginLeft: -6, borderRadius: 12, background: "#fff", boxShadow: `0 0 14px ${C.cyan}` }} />
        </div>
      </div>

      {/* 静态颗粒 + 暗角 + 全片起合黑场 */}
      <svg width={1920} height={1080} style={{ position: "absolute", opacity: 0.045, pointerEvents: "none" }}>
        <filter id="grainF2">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={7} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={1920} height={1080} filter="url(#grainF2)" />
      </svg>
      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,0.4) 100%)" }} />
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(1 - P(f, 0, 18, SOFT), P(f, 4230, 4260, SOFT)) }} />
    </AbsoluteFill>
  );
};

export default 高级动效总览;
