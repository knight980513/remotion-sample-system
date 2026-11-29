import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Video } from "@remotion/media";

/**
 * AI剪辑解构 — 外卖骑手 broll（高级流转版）
 *
 * 三原则：
 * 1. 只在必要时运动：无全场浮动，镜头全片只推/拉两次，其余静止；
 *    数据条/数字只做一次性生长/计数，落位后保持静止。
 * 2. 去卡片化：数据与场景裸放在纸面上，只有实拍 clip 套相框。
 * 3. 数据连续演化：m-number（大数字）与 m-viz（演化条）两个元素跨全片存在，
 *    数值与图形随帧连续变化，而非每段分离弹出。
 * 配色：暖纸 + 软墨 + 琥珀/鼠尾草/陶土，低对比，无纯黑纯红。
 */

export const 视频配置 = {
  id: "AI剪辑解构",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 2460,
} as const;

/* ---------- 配色 ---------- */
const PAPER = "#f6f2e9";
const INK = "#4a453c";
const MUTED = "#8d8677";
const AMBER = "#bd8a4e";
const SAGE = "#7d9b76";
const RUST = "#b4624d";
const HAIR = "#d8d1c0";
const FONT = '"Microsoft YaHei", "PingFang SC", sans-serif';

type Point = { x: number; y: number };
type CameraKey = { frame: number; x: number; y: number; zoom: number };
type ItemType = "clip" | "art" | "datanum" | "dataviz" | "note";
type Item = {
  id: string;
  type: ItemType;
  x: number;
  y: number;
  width?: number;
  height?: number;
  src?: string;
  startFrom?: number;
  grayscale?: boolean;
  caption?: string;
  art?: string;
  rotation?: number;
  enter?: number;
  leave?: number;
  moveTo?: Point;
  curve?: { p0: Point; p1: Point; p2: Point; p3: Point; start: number; end: number };
  z?: number;
};
type ScriptLine = {
  start: number;
  end: number;
  text: string;
  focus: Point;
  items: Item[];
};

/* ---------- 工具 ---------- */
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoother = (t: number) => {
  t = clamp01(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const frameProgress = (frame: number, start: number, end: number) => {
  if (frame <= start) return 0;
  if (frame >= end) return 1;
  return smoother((frame - start) / (end - start));
};
const cubicBezier = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
};
const arcPosition = (from: Point, to: Point, t: number, bend = 120): Point => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const control: Point = { x: (from.x + to.x) / 2 + nx * bend, y: (from.y + to.y) / 2 + ny * bend };
  const u = 1 - t;
  return { x: u * u * from.x + 2 * u * t * control.x + t * t * to.x, y: u * u * from.y + 2 * u * t * control.y + t * t * to.y };
};
const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/* ---------- m-number：跨全片连续大数字 ---------- */
const numberState = (frame: number): { big: string; unit: string } => {
  if (frame < 150) return { big: "", unit: "" };
  if (frame < 330) {
    const v = 745 * frameProgress(frame, 150, 260);
    return { big: fmt(v), unit: "万 · 美团一年有单骑手" };
  }
  if (frame < 480) {
    const v = 400 * frameProgress(frame, 330, 410);
    return { big: fmt(v), unit: "万 · 饿了么注册骑手" };
  }
  if (frame < 620) return { big: "1 / 140", unit: "每140人，就有1个送外卖" };
  if (frame < 800) {
    if (frame < 710) return { big: "< 30", unit: "岁 · 平均年龄" };
    return { big: "1 / 4", unit: "大专以上学历" };
  }
  if (frame < 1010) {
    const v = 150 * frameProgress(frame, 800, 900);
    return { big: fmt(v), unit: "公里 · 一天" };
  }
  if (frame < 1180) {
    const v = 28 * frameProgress(frame, 1010, 1090);
    return { big: fmt(v), unit: "分钟 · 每一单" };
  }
  if (frame < 1360) {
    const v = 4 * frameProgress(frame, 1180, 1260);
    return { big: `${Math.round(v)}万+`, unit: "每分钟同时在路上" };
  }
  if (frame < 1520) {
    const v = 12000 + 6000 * frameProgress(frame, 1360, 1480);
    return { big: `¥${fmt(v)}`, unit: "月入 · 跑得勤到单王" };
  }
  if (frame < 1700) return { big: "2.5", unit: "天 · 平均1起伤亡" };
  if (frame < 1810) return { big: "1", unit: "名骑手 · 在路上伤亡" };
  if (frame < 2010) return { big: "2025", unit: "三平台宣布缴社保" };
  return { big: "", unit: "" };
};

/* ---------- m-viz：跨全片演化条（一次性生长，落位静止） ---------- */
const VizArt: React.FC<{ frame: number }> = ({ frame }) => {
  const W = 760;
  const H = 230;
  // L2-L3：双比例条（745 琥珀 / 400 鼠尾草）
  if (frame < 480) {
    const w1 = (30 + 610 * frameProgress(frame, 150, 230)) ;
    const w2 = 610 * (400 / 745) * frameProgress(frame, 330, 410);
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <rect x="60" y="60" width="640" height="26" rx="13" fill="#e9e2d2" />
        <rect x="60" y="60" width={Math.min(640, w1)} height="26" rx="13" fill={AMBER} />
        <rect x="60" y="110" width="640" height="26" rx="13" fill="#e9e2d2" />
        <rect x="60" y="110" width={Math.min(640, w2)} height="26" rx="13" fill={SAGE} />
        <text x="60" y="180" fontSize="24" fill={MUTED} fontFamily={FONT}>美团 745万</text>
        <text x="60" y="212" fontSize="24" fill={MUTED} fontFamily={FONT}>饿了么 400万</text>
      </svg>
    );
  }
  // L4：140 点阵，1 点点亮
  if (frame < 620) {
    const dots: React.ReactNode[] = [];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 20; c++) {
        const first = r === 0 && c === 0;
        dots.push(<circle key={`${r}-${c}`} cx={70 + c * 33} cy={30 + r * 28} r={first ? 11 : 7} fill={first ? AMBER : HAIR} />);
      }
    }
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {dots}
      </svg>
    );
  }
  // L5：4 点，1 点点亮
  if (frame < 800) {
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <circle cx={140 + i * 160} cy={110} r={34} fill={i === 0 ? SAGE : "none"} stroke={i === 0 ? SAGE : HAIR} strokeWidth="6" />
          </g>
        ))}
      </svg>
    );
  }
  // L6：时钟弧 10→22，一次扫过后静止
  if (frame < 1010) {
    const p = frameProgress(frame, 800, 900);
    const a0 = -Math.PI / 2;
    const a1 = a0 + p * Math.PI * 1.5;
    const R2 = 80;
    const ex = 380 + Math.cos(a1) * R2;
    const ey = 110 + Math.sin(a1) * R2;
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <circle cx="380" cy="110" r={R2} fill="none" stroke={HAIR} strokeWidth="10" />
        <path d={`M 380 30 A ${R2} ${R2} 0 ${p > 0.66 ? 1 : 0} 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`} fill="none" stroke={AMBER} strokeWidth="10" strokeLinecap="round" />
        <circle cx="380" cy="110" r="10" fill={INK} />
        <text x="380" y="222" textAnchor="middle" fontSize="26" fill={MUTED} fontFamily={FONT}>10:00 — 22:00</text>
      </svg>
    );
  }
  // L7：路线虚线 + 光点走一次后停在终点
  if (frame < 1180) {
    const p = frameProgress(frame, 1010, 1120);
    const dx = 60 + p * 640;
    const dy = 110 + Math.sin(p * Math.PI * 2) * 34;
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <path d="M60 150 C 220 150, 220 70, 380 70 S 540 150, 700 150" fill="none" stroke={HAIR} strokeWidth="6" strokeDasharray="16 12" />
        <circle cx="60" cy="150" r="12" fill={SAGE} />
        <circle cx="700" cy="150" r="12" fill={AMBER} />
        <circle cx={dx} cy={dy} r="13" fill={AMBER} stroke={PAPER} strokeWidth="5" />
      </svg>
    );
  }
  // L8：放射刻度（静态）+ 中央点
  if (frame < 1360) {
    const ticks: React.ReactNode[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const x1 = 380 + Math.cos(a) * 52;
      const y1 = 110 + Math.sin(a) * 52;
      const x2 = 380 + Math.cos(a) * (i % 2 === 0 ? 86 : 70);
      const y2 = 110 + Math.sin(a) * (i % 2 === 0 ? 86 : 70);
      ticks.push(<line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 6 === 0 ? AMBER : HAIR} strokeWidth={i % 6 === 0 ? 7 : 4} strokeLinecap="round" />);
    }
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {ticks}
        <circle cx="380" cy="110" r="20" fill={AMBER} />
      </svg>
    );
  }
  // L9：工资条 12k→18k 一次生长
  if (frame < 1520) {
    const p = frameProgress(frame, 1360, 1480);
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <rect x="60" y="88" width="640" height="30" rx="15" fill="#e9e2d2" />
        <rect x="60" y="88" width={640 * (0.55 + 0.45 * p)} height="30" rx="15" fill={AMBER} />
        <line x1={60 + 640 * 0.55} y1="70" x2={60 + 640 * 0.55} y2="136" stroke={INK} strokeWidth="4" />
        <text x={60 + 640 * 0.55} y="166" textAnchor="middle" fontSize="24" fill={MUTED} fontFamily={FONT}>一万二</text>
        <text x="700" y="166" textAnchor="middle" fontSize="24" fill={MUTED} fontFamily={FONT}>单王一万八</text>
      </svg>
    );
  }
  // L10-L11：陶土刻度标记（静态）
  if (frame < 1810) {
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <rect x="60" y="100" width="640" height="14" rx="7" fill={HAIR} />
        <rect x="330" y="76" width="100" height="62" rx="10" fill={RUST} opacity={0.85} />
        <text x="380" y="118" textAnchor="middle" fontSize="30" fontWeight="700" fill={PAPER} fontFamily={FONT}>2.5天</text>
      </svg>
    );
  }
  // L12-L13：盾牌一次勾勒后静止
  const dp = frameProgress(frame, 1810, 1900);
  const dash = 520;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <path
        d="M380 22 L448 46 V104 C448 148 416 176 380 188 C344 176 312 148 312 104 V46 Z"
        fill="none"
        stroke={SAGE}
        strokeWidth="10"
        strokeLinejoin="round"
        strokeDasharray={dash}
        strokeDashoffset={dash * (1 - dp)}
      />
      {dp >= 1 ? <path d="M354 104 L374 126 L410 82" fill="none" stroke={SAGE} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" /> : null}
    </svg>
  );
};

/* ---------- 裸放场景（无框，外卖主题内联 SVG） ---------- */
const ArtScene: React.FC<{ art: string; w: number; h: number }> = ({ art, w, h }) => {
  if (art === "rider") {
    return (
      <svg width={w} height={h} viewBox="0 0 400 300">
        <rect width="400" height="300" rx="18" fill="#f1e4c6" />
        <rect y="190" width="400" height="110" fill="#a89e8c" />
        {[60, 150, 250, 340].map((x, i) => (
          <g key={i}>
            <rect x={x} y={70 - (i % 2) * 18} width={44} height={120} fill="#c2b8a4" />
            {[0, 1, 2, 3].map((r) => (
              <rect key={r} x={x + 6} y={80 - (i % 2) * 18 + r * 26} width={32} height={14} fill="#fdf3d8" opacity={0.9} />
            ))}
          </g>
        ))}
        <circle cx="330" cy="52" r="26" fill={AMBER} opacity={0.8} />
        <g>
          <rect x="120" y="218" width="110" height="10" rx="5" fill={INK} />
          <circle cx="138" cy="252" r="20" fill={INK} />
          <circle cx="138" cy="252" r="8" fill="#c9c2b2" />
          <circle cx="216" cy="252" r="20" fill={INK} />
          <circle cx="216" cy="252" r="8" fill="#c9c2b2" />
          <rect x="168" y="196" width="14" height="30" fill={INK} />
          <circle cx="175" cy="182" r="13" fill={INK} />
          <path d="M162 178 a13 13 0 0 1 26 0 l0 -6 a13 9 0 0 0 -26 0 z" fill={AMBER} />
          <rect x="196" y="150" width="52" height="52" rx="8" fill={AMBER} />
          <rect x="196" y="150" width="52" height="14" rx="7" fill={INK} opacity={0.7} />
          <text x="222" y="188" textAnchor="middle" fontSize="20" fontWeight="900" fill={PAPER} fontFamily={FONT}>团</text>
        </g>
      </svg>
    );
  }
  // thanks：暖心裸卡
  return (
    <svg width={w} height={h} viewBox="0 0 400 300">
      <rect width="400" height="300" rx="18" fill={AMBER} opacity={0.9} />
      <rect x="30" y="30" width="340" height="180" rx="14" fill={PAPER} />
      <circle cx="80" cy="80" r="22" fill={AMBER} opacity={0.7} />
      <rect x="116" y="62" width="180" height="16" rx="8" fill="#e3dcc9" />
      <rect x="116" y="90" width="130" height="16" rx="8" fill="#e3dcc9" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${70 + i * 52} 150 l12 24 26 4 -19 18 5 26 -24 -13 -24 13 5 -26 -19 -18 26 -4 z`} fill={INK} opacity={0.8} />
      ))}
      <text x="200" y="262" textAnchor="middle" fontSize="32" fontWeight="900" fill={PAPER} fontFamily={FONT}>别急着给差评</text>
    </svg>
  );
};

/* ---------- 台词（外卖文案，2460f） ---------- */
const NIGHT = "city_street_night_1_pexels_540p.mp4";
const CROWD = "market_street_crowd_1_pexels_540p.mp4";
const DAY = "city_street_day_1_pexels_540p.mp4";

/* m-number / m-viz 跨段常驻：enter 固定首现帧、leave 固定末帧，避免每段重闪 */
const NUM = { enter: 150, leave: 2030 };
const VIZ = { enter: 150, leave: 2030 };

const SCRIPT: ScriptLine[] = [
  {
    start: 0,
    end: 150,
    text: "你有没有算过，你点的每一份外卖，背后是什么？",
    focus: { x: 960, y: 520 },
    items: [
      {
        id: "rider",
        type: "art",
        art: "rider",
        x: 960,
        y: 470,
        width: 620,
        height: 465,
        enter: 8,
        z: 10,
        curve: { p0: { x: 960, y: 1000 }, p1: { x: 700, y: 620 }, p2: { x: 1200, y: 420 }, p3: { x: 960, y: 470 }, start: 8, end: 60 },
      },
    ],
  },
  {
    start: 150,
    end: 330,
    text: "是一千多万人。美团一年有单的骑手745万，",
    focus: { x: 960, y: 540 },
    items: [
      { id: "rider", type: "art", art: "rider", x: 330, y: 500, width: 400, height: 300, enter: 8, z: 8, moveTo: { x: 300, y: 480 } },
      { id: "m-number", type: "datanum", x: 1080, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10 },
      { id: "m-viz", type: "dataviz", x: 1080, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9 },
    ],
  },
  {
    start: 330,
    end: 480,
    text: "饿了么注册骑手超过400万，加起来，",
    focus: { x: 960, y: 540 },
    items: [
      { id: "rider", type: "art", art: "rider", x: 300, y: 480, width: 360, height: 270, enter: 8, z: 7, moveTo: { x: 280, y: 460 } },
      { id: "m-number", type: "datanum", x: 1050, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10 },
      { id: "m-viz", type: "dataviz", x: 1050, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9 },
    ],
  },
  {
    start: 480,
    end: 620,
    text: "相当于每140个中国人里，就有1个在送外卖。",
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 760, y: 320, enter: NUM.enter, leave: NUM.leave, z: 10, moveTo: { x: 700, y: 320 } },
      { id: "m-viz", type: "dataviz", x: 760, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9, moveTo: { x: 700, y: 700 } },
      {
        id: "clip-crowd",
        type: "clip",
        src: CROWD,
        startFrom: 120,
        x: 1420,
        y: 520,
        width: 440,
        height: 340,
        caption: "每140人，就有1个",
        rotation: -1.5,
        enter: 490,
        z: 8,
      },
    ],
  },
  {
    start: 620,
    end: 800,
    text: "他们平均年龄不到30岁，每4个人里就有1个大专以上学历。",
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 960, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10, moveTo: { x: 960, y: 300 } },
      { id: "m-viz", type: "dataviz", x: 960, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9, moveTo: { x: 960, y: 700 } },
    ],
  },
  {
    start: 800,
    end: 1010,
    text: "每天早上10点上线，晚上10点下线，一天跑150公里，",
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 1180, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10, moveTo: { x: 1180, y: 300 } },
      { id: "m-viz", type: "dataviz", x: 1180, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9, moveTo: { x: 1180, y: 700 } },
      {
        id: "clip-night",
        type: "clip",
        src: NIGHT,
        startFrom: 20,
        x: 420,
        y: 520,
        width: 460,
        height: 350,
        caption: "10:00 — 22:00",
        rotation: -1.5,
        enter: 810,
        z: 8,
      },
    ],
  },
  {
    start: 1010,
    end: 1180,
    text: "送40到60单，每一单只有28分钟——",
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 1180, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10 },
      { id: "m-viz", type: "dataviz", x: 1180, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9 },
      { id: "clip-night", type: "clip", src: NIGHT, startFrom: 150, x: 420, y: 520, width: 460, height: 350, caption: "夜路兼程", rotation: -1.5, enter: 810, z: 8 },
    ],
  },
  {
    start: 1180,
    end: 1360,
    text: "全国平均下来，每一分钟，都有4万多份外卖同时在路上。",
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 960, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10, moveTo: { x: 960, y: 300 } },
      { id: "m-viz", type: "dataviz", x: 960, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9, moveTo: { x: 960, y: 700 } },
    ],
  },
  {
    start: 1360,
    end: 1520,
    text: '跑得勤的，一个月能拿一万二，"单王"能冲到一万八。',
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 960, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10 },
      { id: "m-viz", type: "dataviz", x: 960, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9 },
    ],
  },
  {
    start: 1520,
    end: 1700,
    text: "代价是：上海交警统计过，最高峰时平均每2.5天，",
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 1150, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10, moveTo: { x: 1150, y: 300 } },
      { id: "m-viz", type: "dataviz", x: 1150, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9, moveTo: { x: 1150, y: 700 } },
      {
        id: "clip-night2",
        type: "clip",
        src: NIGHT,
        startFrom: 300,
        grayscale: true,
        x: 420,
        y: 520,
        width: 460,
        height: 350,
        caption: "深夜的路",
        rotation: -1.5,
        enter: 1530,
        z: 8,
      },
    ],
  },
  {
    start: 1700,
    end: 1810,
    text: "就有1名骑手在路上伤亡。",
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 1150, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10 },
      { id: "m-viz", type: "dataviz", x: 1150, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9 },
      { id: "clip-night2", type: "clip", src: NIGHT, startFrom: 300, grayscale: true, x: 420, y: 520, width: 460, height: 350, caption: "深夜的路", rotation: -1.5, enter: 1530, z: 8 },
    ],
  },
  {
    start: 1810,
    end: 2010,
    text: "好消息是，2025年，京东、美团、饿了么相继宣布给骑手缴社保，",
    focus: { x: 960, y: 540 },
    items: [
      { id: "m-number", type: "datanum", x: 700, y: 300, enter: NUM.enter, leave: NUM.leave, z: 10, moveTo: { x: 700, y: 300 } },
      { id: "m-viz", type: "dataviz", x: 700, y: 700, enter: VIZ.enter, leave: VIZ.leave, z: 9, moveTo: { x: 700, y: 700 } },
      {
        id: "clip-day",
        type: "clip",
        src: DAY,
        startFrom: 40,
        x: 1400,
        y: 520,
        width: 460,
        height: 350,
        caption: "天亮了",
        rotation: 1.5,
        enter: 1820,
        z: 8,
      },
    ],
  },
  {
    start: 2010,
    end: 2130,
    text: '"困在系统里的人"，第一次被系统接住了。',
    focus: { x: 960, y: 540 },
    items: [
      {
        id: "note-catch",
        type: "note",
        x: 960,
        y: 480,
        width: 1100,
        caption: "“困在系统里的人”，第一次被系统接住了。",
        enter: 2015,
        z: 10,
      },
    ],
  },
  {
    start: 2130,
    end: 2310,
    text: "所以下次外卖超时，别急着给差评——",
    focus: { x: 960, y: 540 },
    items: [
      { id: "rider2", type: "art", art: "rider", x: 620, y: 500, width: 500, height: 375, enter: 2125, z: 9 },
      { id: "art-thanks", type: "art", art: "thanks", x: 1280, y: 500, width: 480, height: 360, enter: 2155, z: 10 },
    ],
  },
  {
    start: 2310,
    end: 2460,
    text: "那迟到的几分钟，可能是一个人今天最拼的几分钟。",
    focus: { x: 960, y: 540 },
    items: [
      { id: "rider2", type: "art", art: "rider", x: 480, y: 500, width: 420, height: 315, enter: 2125, z: 8, moveTo: { x: 440, y: 490 } },
      { id: "clip-night3", type: "clip", src: NIGHT, startFrom: 420, x: 920, y: 490, width: 400, height: 300, caption: "最拼的几分钟", rotation: 1, enter: 2315, z: 9 },
      { id: "clip-day2", type: "clip", src: DAY, startFrom: 200, x: 1340, y: 520, width: 400, height: 300, caption: "天总会亮", rotation: 2, enter: 2340, z: 9 },
    ],
  },
];

/* 镜头：全片只动两次 —— 开头缓推（钩子）、结尾拉回（收束），其余静止 */
const CAMERA: CameraKey[] = [
  { frame: 0, x: 960, y: 540, zoom: 1 },
  { frame: 150, x: 960, y: 535, zoom: 1.04 },
  { frame: 2130, x: 960, y: 535, zoom: 1.04 },
  { frame: 2460, x: 960, y: 540, zoom: 1 },
];

const getCamera = (frame: number): CameraKey => {
  if (frame <= CAMERA[0].frame) return CAMERA[0];
  if (frame >= CAMERA[CAMERA.length - 1].frame) return CAMERA[CAMERA.length - 1];
  let a = CAMERA[0];
  let b = CAMERA[1];
  for (let i = 0; i < CAMERA.length - 1; i++) {
    if (frame >= CAMERA[i].frame && frame <= CAMERA[i + 1].frame) {
      a = CAMERA[i];
      b = CAMERA[i + 1];
      break;
    }
  }
  const raw = (frame - a.frame) / (b.frame - a.frame);
  const t = smoother(raw);
  const bend = 120;
  const p0 = { x: a.x, y: a.y };
  const p3 = { x: b.x, y: b.y };
  const dx = p3.x - p0.x;
  const dy = p3.y - p0.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const p1 = { x: lerp(p0.x, p3.x, 0.33) + nx * bend, y: lerp(p0.y, p3.y, 0.33) + ny * bend };
  const p2 = { x: lerp(p0.x, p3.x, 0.66) + nx * bend, y: lerp(p0.y, p3.y, 0.66) + ny * bend };
  const point = cubicBezier(p0, p1, p2, p3, t);
  return { frame, x: point.x, y: point.y, zoom: lerp(a.zoom, b.zoom, t) };
};

const getCurrentLine = (frame: number) => {
  for (let i = 0; i < SCRIPT.length; i++) {
    if (frame >= SCRIPT[i].start && frame < SCRIPT[i].end) return SCRIPT[i];
  }
  return SCRIPT[SCRIPT.length - 1];
};

const itemVisibility = (frame: number, item: Item, line: ScriptLine) => {
  const enter = item.enter ?? line.start;
  const leave = item.leave ?? line.end;
  const fadeIn = frameProgress(frame, enter, enter + 14);
  const fadeOut = leave < line.end ? 1 - frameProgress(frame, leave - 14, leave) : 1;
  return fadeIn * fadeOut;
};

const collectItems = (frame: number): Item[] => {
  const index = SCRIPT.findIndex((line) => frame >= line.start && frame < line.end);
  const currentIndex = index === -1 ? SCRIPT.length - 1 : index;
  const previous = SCRIPT[Math.max(0, currentIndex - 1)];
  const current = SCRIPT[currentIndex];
  const result: Item[] = [];
  if (previous) {
    for (const item of previous.items) result.push({ ...item, leave: item.leave ?? current.start + 20 });
  }
  for (const item of current.items) result.push(item);
  const map = new Map<string, Item>();
  for (const item of result) map.set(item.id, item);
  return Array.from(map.values()).sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
};

/* ---------- 渲染 ---------- */
const RenderItem = ({ item, frame }: { item: Item; frame: number }) => {
  const line = getCurrentLine(frame);
  const visibility = itemVisibility(frame, item, line);
  if (visibility <= 0) return null;
  const enter = item.enter ?? line.start;
  const enterT = frameProgress(frame, enter, enter + 18);
  const appearScale = lerp(0.97, 1, enterT);
  let x = item.x;
  let y = item.y;
  if (item.curve) {
    const c = item.curve;
    const t = frameProgress(frame, c.start, c.end);
    const p = cubicBezier(c.p0, c.p1, c.p2, c.p3, t);
    x = p.x;
    y = p.y;
  } else if (item.moveTo) {
    const t = frameProgress(frame, enter, enter + 40);
    const p = arcPosition({ x: item.x, y: item.y }, item.moveTo, t, 90);
    x = p.x;
    y = p.y;
  }
  /* 注意：无全场浮动，落位即静止 */
  const common: React.CSSProperties = {
    position: "absolute",
    left: x,
    top: y,
    transform: `translate(-50%, -50%) scale(${appearScale}) rotate(${item.rotation ?? 0}deg)`,
    opacity: visibility * 1,
    transformOrigin: "center center",
    willChange: "transform, opacity",
    zIndex: item.z ?? 1,
  };

  // 唯一套框的类型：实拍 clip
  if (item.type === "clip") {
    const w = item.width ?? 400;
    const h = item.height ?? 300;
    if (w <= 0 || h <= 0) return null;
    return (
      <div
        style={{
          ...common,
          width: w,
          background: "#ffffff",
          padding: 14,
          paddingBottom: item.caption ? 48 : 14,
          boxSizing: "border-box",
          boxShadow: "0 14px 34px rgba(90,80,60,.14)",
        }}
      >
        <Video
          src={staticFile(item.src ?? "")}
          muted
          loop
          trimBefore={item.startFrom ?? 0}
          style={{ width: "100%", height: h, objectFit: "cover", display: "block", filter: item.grayscale ? "grayscale(1)" : "none", background: "#e9e2d2" }}
        />
        {item.caption ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 10,
              textAlign: "center",
              fontFamily: FONT,
              fontSize: 20,
              fontWeight: 600,
              color: MUTED,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            {item.caption}
          </div>
        ) : null}
      </div>
    );
  }
  // 裸放场景
  if (item.type === "art") {
    return (
      <div style={{ ...common, transform: `translate(-50%, -50%) scale(${appearScale})` }}>
        <ArtScene art={item.art ?? "rider"} w={item.width ?? 400} h={item.height ?? 300} />
      </div>
    );
  }
  // 连续大数字（裸放，无框）
  if (item.type === "datanum") {
    const st = numberState(frame);
    if (!st.big) return null;
    return (
      <div style={{ ...common, textAlign: "center", width: 900 }}>
        <div style={{ fontFamily: FONT, fontSize: 148, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.02em", color: INK, whiteSpace: "nowrap" }}>
          {st.big}
        </div>
        {st.unit ? (
          <div style={{ marginTop: 14, fontFamily: FONT, fontSize: 28, color: MUTED, letterSpacing: "0.06em" }}>{st.unit}</div>
        ) : null}
      </div>
    );
  }
  // 连续演化条（裸放，无框）
  if (item.type === "dataviz") {
    return (
      <div style={{ ...common }}>
        <VizArt frame={frame} />
      </div>
    );
  }
  // 散文案（裸放小字，只用一次）
  return (
    <div
      style={{
        ...common,
        width: item.width ?? 800,
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 44,
        fontWeight: 700,
        lineHeight: 1.5,
        color: INK,
      }}
    >
      {item.caption}
    </div>
  );
};

const Dialogue = ({ frame }: { frame: number }) => {
  const { fps } = useVideoConfig();
  const line = getCurrentLine(frame);
  const p = spring({ frame: Math.max(0, frame - line.start), fps, config: { damping: 22, stiffness: 120, mass: 0.7 } });
  const y = interpolate(p, [0, 1], [14, 0]);
  const opacity = interpolate(p, [0, 0.3, 1], [0, 1, 1]);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: 40,
        transform: `translateX(-50%) translateY(${y}px)`,
        opacity,
        zIndex: 1000,
        maxWidth: "84%",
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 30,
        fontWeight: 600,
        lineHeight: 1.45,
        color: INK,
        background: "rgba(250,248,243,.94)",
        padding: "10px 26px",
        borderRadius: 6,
      }}
    >
      {line.text}
    </div>
  );
};

const AISlice: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const camera = getCamera(frame);
  const items = collectItems(frame);
  const worldScale = camera.zoom;
  const worldX = width / 2 - camera.x * worldScale;
  const worldY = height / 2 - camera.y * worldScale;

  return (
    <AbsoluteFill style={{ background: PAPER, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          width: 1920,
          height: 1080,
          left: worldX,
          top: worldY,
          transform: `scale(${worldScale})`,
          transformOrigin: "0 0",
          overflow: "visible",
        }}
      >
        {items.map((item) => (
          <RenderItem key={item.id} item={item} frame={frame} />
        ))}
      </div>
      <Dialogue frame={frame} />

      <音效 文件="01转场/whoosh-02.wav" 帧={150} 音量={0.25} />
      <音效 文件="01转场/whoosh-02.wav" 帧={800} 音量={0.25} />
      <音效 文件="01转场/whoosh-02.wav" 帧={1180} 音量={0.25} />
      <音效 文件="01转场/whoosh-02.wav" 帧={1810} 音量={0.25} />
      <音效 文件="01转场/whoosh-02.wav" 帧={2130} 音量={0.25} />
    </AbsoluteFill>
  );
};

export default AISlice;

// 兼容旧引用
export const DYNAMIC_COLLAGE_CONFIG = {
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 2460,
};
