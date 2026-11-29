import { AbsoluteFill, useCurrentFrame, useVideoConfig, Img, interpolate, spring, Sequence, staticFile, Easing } from "remotion";
import { Video } from "@remotion/media";
import { interpolate as interp } from "remotion";
// === 配置（内联） ===
export const 世界宽度 = 2400;
export const 世界高度 = 7000;
export const 巡航缩放 = 0.72;
export const 路径 = [
  { x: 1200, y: 300 },
  { x: 1200, y: 800 },
  { x: 1000, y: 1250 },
  { x: 1000, y: 1750 },
  { x: 1250, y: 2200 },
  { x: 1250, y: 2800 },
  { x: 1050, y: 3300 },
  { x: 1050, y: 3900 },
  { x: 1250, y: 4450 },
  { x: 1250, y: 5100 },
  { x: 1000, y: 5700 },
  { x: 1000, y: 6400 },
];

export const 主题 = {
  paper: { bg: "#F4F1EA", ink: "#20252A", muted: "#8C918F", accent: "#D85B45", line: "#20252A", lineBg: "#D7D2C8", cardBg: "#F8F5EE" },
  magazine: { bg: "#FFFBF0", ink: "#1A1E2A", muted: "#7A7F85", accent: "#E94E3C", line: "#1A1E2A", lineBg: "#FFE8D6", cardBg: "#FFFFFF" },
  tech: { bg: "#0A0F14", ink: "#E6E8EA", muted: "#7A8A9A", accent: "#00D4FF", line: "#00D4FF", lineBg: "rgba(0,212,255,0.14)", cardBg: "#111820" },
};

export function 获取主题(progress: number) {
  if (progress < 0.35) return 主题.paper;
  if (progress < 0.68) return 主题.magazine;
  return 主题.tech;
}

// === 引擎（内联） ===


// ========== 相机数学（极低频，稳定） ==========
function ease(t: number) {
  return t * t * (3 - 2 * t);
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function 获取路径点(progress: number) {
  const p = Math.max(0, Math.min(0.99999, progress)) * (路径.length - 1);
  const i = Math.floor(p);
  const t = p - i;
  const p0 = 路径[Math.max(0, i - 1)];
  const p1 = 路径[i];
  const p2 = 路径[Math.min(路径.length - 1, i + 1)];
  const p3 = 路径[Math.min(路径.length - 1, i + 2)];
  const tt = t * t;
  const ttt = tt * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * tt + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * ttt),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * tt + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * ttt),
  };
}

function 获取项目(id: string, 图文项目: any[]) {
  return 图文项目.find((item) => item.id === id);
}

function 获取聚焦位置(item: any, screenWidth: number, screenHeight: number) {
  const padding = 0.78;
  const zoomX = (screenWidth * padding) / item.width;
  const zoomY = (screenHeight * padding) / item.height;
  return {
    x: item.x + item.width / 2,
    y: item.y + item.height / 2,
    zoom: Math.min(1.35, Math.max(0.85, Math.min(zoomX, zoomY))),
  };
}

// 巡航时间线与图文项目由主文件传入，避免循环依赖
export function 获取相机(
  frame: number,
  screenWidth: number,
  screenHeight: number,
  图文项目: any[],
  巡航时间线: any[]
) {
  let segment: any = 巡航时间线[巡航时间线.length - 1];
  for (const s of 巡航时间线) {
    const end = s.type === "travel" ? s.end : s.start + s.focusDuration + s.holdDuration + s.returnDuration;
    if (frame >= s.start && frame <= end) {
      segment = s;
      break;
    }
  }
  if (segment.type === "travel") {
    const t = ease(interpolate(frame, [segment.start, segment.end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
    const progress = lerp(segment.from, segment.to, t);
    const point = 获取路径点(progress);
    return { x: point.x, y: point.y, progress, zoom: 巡航缩放, mode: "travel" as const, segment };
  }
  const item = 获取项目(segment.target, 图文项目);
  if (!item) {
    const p = 获取路径点(segment.focusProgress);
    return { x: p.x, y: p.y, progress: segment.focusProgress, zoom: 巡航缩放, mode: "travel" as const, segment };
  }
  const pathPoint = 获取路径点(segment.focusProgress);
  const focus = 获取聚焦位置(item, screenWidth, screenHeight);
  const focusStart = segment.start;
  const focusEnd = focusStart + segment.focusDuration;
  const holdEnd = focusEnd + segment.holdDuration;
  const returnEnd = holdEnd + segment.returnDuration;
  if (frame < focusEnd) {
    const t = ease(interpolate(frame, [focusStart, focusEnd], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
    return { progress: segment.focusProgress, x: lerp(pathPoint.x, focus.x, t), y: pathPoint.y, zoom: lerp(巡航缩放, focus.zoom, t), mode: "focus-in" as const, segment };
  }
  if (frame < holdEnd) {
    return { progress: segment.focusProgress, x: focus.x, y: pathPoint.y, zoom: focus.zoom, mode: "hold" as const, segment };
  }
  const t = ease(interpolate(frame, [holdEnd, returnEnd], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return { progress: segment.focusProgress, x: lerp(focus.x, pathPoint.x, t), y: pathPoint.y, zoom: lerp(focus.zoom, 巡航缩放, t), mode: "focus-out" as const, segment };
}

// ========== 故事线（SVG，稳定） ==========
function HandDrawnFilter() {
  return (
    <svg width={0} height={0} style={{ position: "absolute" }}>
      <filter id="handDrawn">
        <feTurbulence baseFrequency="0.012" numOctaves={2} seed={7} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale={1.6} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

export function 故事线({ progress, 聚焦节点 }: { progress: number; 聚焦节点: any[] }) {
  let d = "";
  const STEPS = 240;
  for (let s = 0; s <= STEPS; s++) {
    const pt = 获取路径点(s / STEPS);
    d += s === 0 ? `M ${pt.x} ${pt.y}` : ` L ${pt.x} ${pt.y}`;
  }
  const theme = 获取主题(progress);
  function 获取节点位置(node: any) {
    return 获取路径点(node.focusProgress);
  }
  return (
    <>
      <HandDrawnFilter />
      <svg width={世界宽度} height={世界高度} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
        <path d={d} fill="none" stroke={theme.lineBg} strokeWidth={22} opacity={0.22} style={{ filter: "url(#handDrawn)" }} />
        <path d={d} fill="none" stroke={theme.line} strokeWidth={5.2} strokeLinecap="round" strokeDasharray="3 26" style={{ filter: "url(#handDrawn)" }} />
        <path d={d} fill="none" stroke={theme.bg === 主题.tech.bg ? "rgba(255,255,255,0.55)" : "#FFFFFF"} strokeWidth={1.6} strokeDasharray="1 28" opacity={0.65} />
        {聚焦节点.map((node: any, index: number) => {
          const pos = 获取节点位置(node);
          const t = 获取主题(node.focusProgress);
          const item = (图文项目 as any[]).find((it: any) => it.id === node.target);
          const materialCenterX = item ? item.x + item.width / 2 : pos.x;
          const labelOnRight = materialCenterX < pos.x;
          const labelX = labelOnRight ? pos.x + 30 : pos.x - 38;
          const anchor = labelOnRight ? "start" : "end";
          return (
            <g key={node.target}>
              <circle cx={pos.x} cy={pos.y} r={19} fill={t.bg} stroke={t.ink} strokeWidth={3.5} />
              <circle cx={pos.x} cy={pos.y} r={6.5} fill={t.accent} />
              <text x={labelX} y={pos.y + 7} fontSize={16} fontWeight={800} fill={t.muted} letterSpacing={3} textAnchor={anchor as any}>
                0{index + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </>
  );
}


const 封面图片 = staticFile("素材/上下滑动巡航/封面图片.jpg");

// ========== 图文项目（高频修改，保留在主文件） ==========
export const 图文项目: any[] = [
  { id: "photo", type: "image" as const, x: 350, y: 799, width: 600, height: 390, src: 封面图片, title: "THE FIRST CLUE", subtitle: "2026 / 01", theme: "paper" as const },
  { id: "data", type: "card" as const, variant: "stat" as const, theme: "paper" as const, x: 1400, y: 1674, width: 620, height: 420, title: "73%", text: "一项值得关注的数据变化", label: "KEY DATA",
    layers: [
      { title: "73%", text: "一项值得关注的数据变化", label: "KEY DATA" },
      { title: "58%", text: "参访指标同步上升", label: "SECONDARY" },
      { title: "91%", text: "关键路径完成度", label: "COMPLETION" },
    ]
  },
  { id: "quote", type: "card" as const, variant: "quote" as const, theme: "magazine" as const, x: 1280, y: 3353, width: 620, height: 340, title: "\"洞察\"", text: "我们需要重新理解信息的关联与信息的重量", label: "QUOTE" },
  { id: "video", type: "video" as const, x: 1400, y: 3824, width: 700, height: 440, src: staticFile("素材/上下滑动巡航/视频样例.mp4"), poster: 封面图片, title: "FIELD RECORDING", subtitle: "00:34", theme: "magazine" as const },
  { id: "feature", type: "card" as const, variant: "dark" as const, theme: "tech" as const, x: 300, y: 4552, width: 640, height: 400, title: "4.2x", text: "效率提升来自结构化呈现", label: "FEATURE" },
  { id: "data2", type: "card" as const, variant: "timeline" as const, theme: "tech" as const, x: 1380, y: 5035, width: 700, height: 420, title: "01 — 07", text: "把一个分散事件放入整体结构", label: "TIMELINE" },
  { id: "photo3", type: "image" as const, x: 340, y: 5584, width: 640, height: 400, src: 封面图片, title: "HORIZON", subtitle: "ARCHIVE / 03", theme: "tech" as const,
    layers: [
      staticFile("素材/上下滑动巡航/第一张图片.svg"),
      staticFile("素材/上下滑动巡航/第二张图片.svg"),
      staticFile("素材/上下滑动巡航/第三张图片.svg"),
    ]
  },
];
export const 聚焦节点 = [
  { target: "photo", focusProgress: 0.13, focusDuration: 14, holdDuration: 150, returnDuration: 8 },
  { target: "data", focusProgress: 0.30, focusDuration: 14, holdDuration: 150, returnDuration: 8 },
  { target: "quote", focusProgress: 0.58, focusDuration: 14, holdDuration: 140, returnDuration: 8 },
  { target: "video", focusProgress: 0.66, focusDuration: 18, holdDuration: 2266, returnDuration: 8 },
  { target: "feature", focusProgress: 0.77, focusDuration: 14, holdDuration: 140, returnDuration: 8 },
  { target: "data2", focusProgress: 0.84, focusDuration: 18, holdDuration: 160, returnDuration: 8 },
  { target: "photo3", focusProgress: 0.92, focusDuration: 14, holdDuration: 180, returnDuration: 8 },
];
const TRAVEL_DURATION = 22;
export const 巡航时间线: any[] = [];
let cursor = 0;
let previousProgress = 0;
for (const node of 聚焦节点) {
  const travelDistance = node.focusProgress - previousProgress;
  const travelFrames = Math.round(Math.max(8, (TRAVEL_DURATION * travelDistance) / 0.17));
  const travelStart = Math.round(cursor);
  const travelEnd = Math.round(cursor + travelFrames);
  巡航时间线.push({ type: "travel", start: travelStart, end: travelEnd, from: previousProgress, to: node.focusProgress });
  cursor = travelEnd;
  巡航时间线.push({ type: "focus", start: cursor, focusProgress: node.focusProgress, target: node.target, focusDuration: node.focusDuration, holdDuration: node.holdDuration, returnDuration: node.returnDuration });
  cursor += node.focusDuration + node.holdDuration + node.returnDuration;
  previousProgress = node.focusProgress;
}
巡航时间线.push({ type: "travel", start: Math.round(cursor), end: Math.round(cursor + 20), from: previousProgress, to: 1 });
export const 总帧数 = Math.round(巡航时间线[巡航时间线.length - 1].end);

// ========== 单层卡片 ==========
export function 单层卡片({ item, frame, camera, localStart, holdEnd, holdCompleted }: { item: any; frame: number; camera: any; localStart: number; holdEnd: number; holdCompleted: boolean }) {
  const themeKey = item.theme as keyof typeof 主题;
  const theme = 主题[themeKey] || 主题.paper;
  const localHold = camera.mode === "hold" && camera.segment?.target === item.id;
  const morphSpring = localHold ? spring({ frame: Math.max(0, frame - localStart), fps: 60, config: { damping: 18, stiffness: 120 } }) : (holdCompleted ? 1 : 0);
  if (item.type === "image") {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative", background: "#FFF", borderRadius: 12, overflow: "hidden", border: `1px solid ${theme.ink}`, boxShadow: theme.bg === 主题.tech.bg ? "0 0 0 1px rgba(0,212,255,0.15), 18px 22px 0 rgba(0,0,0,0.25)" : "18px 22px 0 rgba(32,37,42,.08)" }}>
        <div style={{ width: "100%", height: "100%", overflow: "hidden", transform: `scale(${localHold ? interpolate(morphSpring, [0, 1], [1.08, 1]) : 1})`, transformOrigin: "center" }}>
          <Img src={item.src} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </div>
        <div style={{ position: "absolute", left: 16, top: 16, padding: "6px 10px", background: theme.bg, border: `1px solid ${theme.ink}`, color: theme.ink, fontSize: 11, fontWeight: 800, letterSpacing: 2, transform: `translateY(${localHold ? interpolate(morphSpring, [0, 1], [-14, 0]) : 0}px)`, opacity: localHold ? morphSpring : 1 }}>{item.title}</div>
        <div style={{ position: "absolute", right: 16, bottom: 14, fontSize: 11, fontWeight: 700, letterSpacing: 2, color: theme.bg === 主题.tech.bg ? "#E6E8EA" : "#F4F1EA", textShadow: theme.bg === 主题.tech.bg ? "none" : "0 1px 6px rgba(0,0,0,0.7)", opacity: localHold ? interpolate(morphSpring, [0, 1], [0, 1]) : 1 }}>{item.subtitle}</div>
      </div>
    );
  }
  if (item.type === "video") {
    if (!localHold && !holdCompleted) {
      return (
        <div style={{ width: "100%", height: "100%", boxSizing: "border-box", position: "relative", overflow: "hidden", borderRadius: 12, border: `1px solid ${theme.ink}`, background: theme.bg === 主题.tech.bg ? "#0A0E13" : "#F8F5EE", boxShadow: theme.bg === 主题.tech.bg ? "0 0 18px rgba(0,212,255,0.22), 18px 22px 0 rgba(0,0,0,0.28)" : "18px 22px 0 rgba(32,37,42,.08)" }}>
          <div style={{ position: "absolute", left: 16, top: 16, padding: "6px 10px", background: theme.bg, border: `1px solid ${theme.ink}`, color: theme.ink, fontSize: 11, fontWeight: 800, letterSpacing: 2, opacity: 0 }}>{item.title}</div>
        </div>
      );
    }
    const entry = interpolate(frame, [localStart, localStart + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const easedEntry = spring({ frame: Math.max(0, frame - localStart), fps: 30, config: { damping: 18, stiffness: 120 } });
    return (
      <div style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden", borderRadius: 12, border: `1px solid ${theme.ink}`, background: "#000", boxShadow: theme.bg === 主题.tech.bg ? "0 0 18px rgba(0,212,255,0.22), 18px 22px 0 rgba(0,0,0,0.28)" : "18px 22px 0 rgba(32,37,42,.08)" }}>
        <Sequence from={localStart} durationInFrames={Math.max(1, holdEnd - localStart)} layout="none">
          <Video src={item.src} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${interpolate(easedEntry, [0, 1], [1.04, 1])})`, opacity: easedEntry }} />
        </Sequence>
        <div style={{ position: "absolute", left: 16, top: 16, padding: "6px 10px", background: theme.bg, color: theme.ink, fontSize: 11, fontWeight: 800, letterSpacing: 2, opacity: entry, transform: `translateY(${interpolate(entry, [0, 1], [8, 0])}px)` }}>{item.title}</div>
        <div style={{ position: "absolute", right: 16, bottom: 16, padding: "5px 9px", background: theme.bg === 主题.tech.bg ? "rgba(0,212,255,0.18)" : "rgba(0,0,0,.62)", color: theme.bg === 主题.tech.bg ? "#00D4FF" : "#FFF", fontSize: 11, letterSpacing: 2, border: theme.bg === 主题.tech.bg ? "1px solid rgba(0,212,255,0.4)" : "none", opacity: entry }}>{item.subtitle}</div>
      </div>
    );
  }
  if (item.variant === "stat") {
    return (
      <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: 40, position: "relative", background: theme.cardBg, border: `1px solid ${theme.ink}`, borderRadius: 12, boxShadow: "18px 22px 0 rgba(32,37,42,.08)", overflow: "hidden" }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 3, color: theme.accent, transform: `translateY(${localHold ? interpolate(morphSpring, [0, 1], [-10, 0]) : 0}px)`, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>{item.label}</div>
        <div style={{ marginTop: 18, fontSize: 96, lineHeight: 0.9, fontWeight: 900, letterSpacing: -5, color: theme.ink, transform: `translateY(${localHold ? interpolate(morphSpring, [0, 1], [18, 0]) : 0}px)`, filter: `blur(${localHold ? interpolate(morphSpring, [0, 1], [10, 0]) : (holdCompleted ? 0 : 10)}px)`, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>{item.title}</div>
        <div style={{ width: 72, height: 4, background: theme.accent, marginTop: 24, transformOrigin: "left", transform: `scaleX(${localHold ? morphSpring : (holdCompleted ? 1 : 0)})`, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }} />
        <div style={{ marginTop: 18, fontSize: 22, lineHeight: 1.45, maxWidth: 480, color: theme.ink, opacity: holdCompleted ? 1 : (localHold ? interpolate(morphSpring, [0.3, 1], [0, 1]) : 0) }}>{item.text}</div>
        <div style={{ position: "absolute", right: 28, bottom: 22, display: "flex", gap: 5, alignItems: "flex-end", height: 28, opacity: holdCompleted ? 1 : (localHold ? 1 : 0) }}>
          {[0.3, 0.55, 0.85, 0.62].map((h, k) => (
            <div key={k} style={{ width: 7, height: 28, background: k === 2 ? theme.accent : "rgba(32,37,42,0.14)", borderRadius: 999, transformOrigin: "bottom", transform: `scaleY(${localHold ? interpolate(morphSpring, [0, 1], [0.15, h]) : (holdCompleted ? h : 0.15)})` }} />
          ))}
        </div>
      </div>
    );
  }
  if (item.variant === "quote") {
    return (
      <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: 36, position: "relative", background: theme.ink, border: `1px solid ${theme.ink}`, borderRadius: 12, boxShadow: "18px 22px 0 rgba(32,37,42,.08)", color: "#fff", overflow: "hidden" }}>
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 3, color: theme.accent, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>{item.label}</div>
        <div style={{ marginTop: 18, fontSize: 42, lineHeight: 1.0, fontWeight: 900, color: "#fff", opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0), transform: `translateY(${localHold ? interpolate(morphSpring, [0, 1], [12, 0]) : 0}px)` }}>{item.title}</div>
        <div style={{ marginTop: 14, fontSize: 20, lineHeight: 1.5, color: "rgba(255,255,255,0.88)", fontStyle: "italic", opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>{item.text}</div>
        <div style={{ position: "absolute", right: 32, bottom: 20, fontSize: 64, color: "rgba(255,255,255,0.12)", fontWeight: 900, transform: `scale(${localHold ? interpolate(morphSpring, [0, 1], [0.8, 1]) : 1})`, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>"</div>
      </div>
    );
  }
  if (item.variant === "dark") {
    return (
      <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: 36, position: "relative", background: "#1A1E22", border: `1px solid ${theme.ink}`, borderRadius: 12, boxShadow: "18px 22px 0 rgba(32,37,42,.08)", color: "#fff", overflow: "hidden" }}>
        <div style={{ position: "absolute", right: -40, top: -40, width: 180, height: 180, background: `radial-gradient(circle, ${theme.accent}2A, transparent 70%)`, opacity: holdCompleted ? 0.9 : (localHold ? 0.9 : 0.45), transform: `scale(${1 + Math.sin(frame * 0.08) * 0.08})` }} />
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 3, color: "#E9C46A", opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>{item.label}</div>
        <div style={{ marginTop: 20, fontSize: 72, lineHeight: 1, fontWeight: 900, color: "#fff", transform: `scale(${localHold ? interpolate(morphSpring, [0, 1], [0.92, 1]) : 1})`, transformOrigin: "left", opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>{item.title}</div>
        <div style={{ width: 56, height: 3, background: "#E9C46A", marginTop: 18, transformOrigin: "left", transform: `scaleX(${localHold ? morphSpring : (holdCompleted ? 1 : 0)})`, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }} />
        <div style={{ marginTop: 14, fontSize: 19, lineHeight: 1.5, color: "rgba(255,255,255,0.86)", opacity: holdCompleted ? 1 : (localHold ? interpolate(morphSpring, [0.4, 1], [0, 1]) : 0) }}>{item.text}</div>
        <div style={{ position: "absolute", right: 24, top: 24, width: 42, height: 42, borderRadius: 8, background: theme.accent, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 900, transform: `rotate(${localHold ? interpolate(morphSpring, [0, 1], [-14, 0]) : 0}deg) scale(${localHold ? interpolate(morphSpring, [0, 1], [0.8, 1]) : 1})`, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>✦</div>
      </div>
    );
  }
  if (item.variant === "timeline") {
    return (
      <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: 40, position: "relative", background: theme.cardBg, border: `1px solid ${theme.ink}`, borderRadius: 12, boxShadow: "18px 22px 0 rgba(32,37,42,.08)", overflow: "hidden" }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 3, color: theme.accent, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>{item.label}</div>
        <div style={{ marginTop: 18, fontSize: 64, lineHeight: 0.9, fontWeight: 900, letterSpacing: -3, color: theme.ink, fontFamily: "monospace", transform: `translateY(${localHold ? interpolate(morphSpring, [0, 1], [10, 0]) : 0}px)`, opacity: holdCompleted ? 1 : (localHold ? morphSpring : 0) }}>{item.title}</div>
        <div style={{ marginTop: 16, display: "flex", gap: 8, opacity: holdCompleted ? 1 : (localHold ? 1 : 0) }}>
          {[theme.ink, theme.accent, "#D7D2C8"].map((c, k) => (
            <div key={k} style={{ flex: 1, height: 6, background: c, borderRadius: 999, transformOrigin: "left", transform: `scaleX(${localHold ? interpolate(morphSpring, [k * 0.2, 1 + k * 0.2], [0, 1]) : (holdCompleted ? 1 : 0)})` }} />
          ))}
        </div>
        <div style={{ marginTop: 16, fontSize: 21, lineHeight: 1.45, color: theme.ink, opacity: holdCompleted ? 1 : (localHold ? interpolate(morphSpring, [0.5, 1], [0, 1]) : 0) }}>{item.text}</div>
      </div>
    );
  }
  return null;
}

// ========== 叠放图片/卡片（轮播，低频） ==========
export function 叠放图片({ item, frame, isHold, holdStart, holdEnd, holdCompleted }: { item: any; frame: number; isHold: boolean; holdStart: number; holdEnd: number; holdCompleted: boolean }) {
  const layers: string[] = item.layers ?? [];
  const theme = 主题[item.theme as keyof typeof 主题] || 主题.paper;
  const outerStyle = { width: "100%", height: "100%", position: "relative" as const, background: "#FFF", borderRadius: 12, overflow: "hidden" as const, border: `1px solid ${theme.ink}`, boxShadow: "18px 22px 0 rgba(32,37,42,.08)" };
  const innerAbsolute = { position: "absolute" as const, inset: 0, width: "100%", height: "100%", overflow: "hidden" as const };
  if (layers.length === 0) return <div style={outerStyle} />;
  const lastSrc = layers[layers.length - 1];
  if (holdCompleted) {
    return (
      <div style={outerStyle}>
        <div style={innerAbsolute}>
          <Img src={lastSrc} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <div style={{ position: "absolute", left: 16, top: 16, padding: "6px 10px", background: "rgba(244,241,234,0.95)", border: `1px solid #20252A`, fontSize: 11, fontWeight: 800, letterSpacing: 2 }}>{item.title}</div>
        <div style={{ position: "absolute", right: 16, bottom: 14, fontSize: 11, fontWeight: 700, letterSpacing: 2, color: "#F4F1EA", textShadow: "0 1px 6px rgba(0,0,0,0.7)" }}>{item.subtitle}</div>
      </div>
    );
  }
  if (!isHold) {
    return (
      <div style={outerStyle}>
        <div style={innerAbsolute}>
          <Img src={lastSrc} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      </div>
    );
  }
  const n = layers.length;
  const t = interpolate(frame, [holdStart, holdEnd], [0, n], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const idx = Math.min(n - 1, Math.floor(t + 1e-6));
  const frac = t - idx;
  const SWITCH = 0.68;
  // 外层裁剪容器保证所有滑动不超出原素材区域
  return (
    <div style={outerStyle}>
      {layers.map((src, i) => {
        if (i < idx) return <div key={i} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }} />;
        if (i === idx) {
          if (frac < SWITCH) {
            const holdP = frac / SWITCH;
            const kb = interpolate(holdP, [0, 1], [1.015, 1]);
            const titleOp = interpolate(holdP, [0, 0.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const titleY = interpolate(holdP, [0, 0.3], [10, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={i} style={{ ...innerAbsolute, zIndex: 2 }}>
                <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kb})` }} />
                <div style={{ position: "absolute", left: 16, top: 16, padding: "6px 10px", background: "rgba(244,241,234,0.95)", border: `1px solid #20252A`, fontSize: 11, fontWeight: 800, letterSpacing: 2, transform: `translateY(${titleY}px)`, opacity: titleOp }}>{item.title}</div>
                <div style={{ position: "absolute", right: 16, bottom: 14, fontSize: 11, fontWeight: 700, letterSpacing: 2, color: "#F4F1EA", textShadow: "0 1px 6px rgba(0,0,0,0.7)", opacity: titleOp }}>{item.subtitle}</div>
              </div>
            );
          }
          const p = interpolate(frac, [SWITCH, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const eased = Easing.bezier(0.32, 0, 0.2, 1)(p);
          if (idx === n - 1) {
            return (
              <div key={i} style={{ ...innerAbsolute, zIndex: 2 }}>
                <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            );
          }
          // 滑出：向左滑出，不超出外层裁剪
          return (
            <div key={i} style={{ ...innerAbsolute, zIndex: 2, transform: `translateX(${-eased * 100}%)` }}>
              <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          );
        }
        if (i === idx + 1) {
          if (frac < SWITCH) return <div key={i} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }} />;
          const p = interpolate(frac, [SWITCH, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const eased = Easing.bezier(0.32, 0, 0.2, 1)(p);
          // 滑入：从右侧滑入，严格裁剪在外层内
          return (
            <div key={i} style={{ ...innerAbsolute, zIndex: 1, transform: `translateX(${(1 - eased) * 100}%)` }}>
              <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          );
        }
        return <div key={i} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }} />;
      })}
    </div>
  );
}
export function 叠放卡片({ item, frame, isHold, holdStart, holdEnd, holdCompleted }: { item: any; frame: number; isHold: boolean; holdStart: number; holdEnd: number; holdCompleted: boolean }) {
  const layers: any[] = item.layers ?? [];
  const lastLay = layers[layers.length - 1];
  const cardStyle = { width: "100%", height: "100%", boxSizing: "border-box" as const, padding: 40, background: "transparent", border: `1px solid #20252A`, borderRadius: 12, boxShadow: "18px 22px 0 rgba(32,37,42,.08)", overflow: "hidden" as const };
  if (layers.length === 0) return <div style={cardStyle} />;
  if (holdCompleted) {
    return (
      <div style={{ ...cardStyle, position: "absolute", inset: 0, zIndex: 30 }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 3, color: "#D85B45" }}>{lastLay.label}</div>
        <div style={{ marginTop: 18, fontSize: 84, fontWeight: 900, color: "#20252A" }}>{lastLay.title}</div>
        <div style={{ width: 64, height: 4, background: "#D85B45", marginTop: 18 }} />
        <div style={{ marginTop: 16, fontSize: 20, color: "#20252A" }}>{lastLay.text}</div>
      </div>
    );
  }
  if (!isHold) {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative" }}>
        <div style={{ ...cardStyle, position: "absolute", inset: 0, opacity: 0 }} />
      </div>
    );
  }
  const n = layers.length;
  const t = interpolate(frame, [holdStart, holdEnd], [0, n], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const idx = Math.min(n - 1, Math.floor(t + 1e-6));
  const frac = t - idx;
  const SWITCH = 0.72;
  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      {layers.map((lay, i) => {
        if (i < idx) return <div key={i} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }} />;
        if (i === idx) {
          if (frac < SWITCH) {
            const holdP = frac / SWITCH;
            const count = parseInt(lay.title) || 0;
            const easedHold = Easing.bezier(0.22, 1, 0.36, 1)(Math.min(1, holdP * 1.4));
            const displayed = isNaN(count) ? lay.title : `${Math.round(count * easedHold)}%`;
            const barScale = interpolate(holdP, [0.18, 0.85], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const textOp = interpolate(holdP, [0.32, 0.88], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const textY = interpolate(textOp, [0, 1], [8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const labelOp = interpolate(easedHold, [0, 0.25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const labelY = interpolate(easedHold, [0, 0.25], [-8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const numY = interpolate(easedHold, [0, 0.3], [14, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={i} style={{ ...cardStyle, position: "absolute", inset: 0, zIndex: 30 }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 3, color: "#D85B45", transform: `translateY(${labelY}px)`, opacity: labelOp }}>{lay.label}</div>
                <div style={{ marginTop: 18, fontSize: 84, fontWeight: 900, color: "#20252A", transform: `translateY(${numY}px)`, opacity: easedHold }}>{displayed}</div>
                <div style={{ width: 64, height: 4, background: "#D85B45", marginTop: 18, transformOrigin: "left", transform: `scaleX(${barScale})`, opacity: easedHold }} />
                <div style={{ marginTop: 16, fontSize: 20, color: "#20252A", opacity: textOp, transform: `translateY(${textY}px)` }}>{lay.text}</div>
              </div>
            );
          }
          const p = interpolate(frac, [SWITCH, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const easedOut = Easing.bezier(0.4, 0, 0.7, 1)(p);
          if (idx === n - 1) {
            return (
              <div key={i} style={{ ...cardStyle, position: "absolute", inset: 0, zIndex: 30 }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 3, color: "#D85B45" }}>{lay.label}</div>
                <div style={{ marginTop: 18, fontSize: 84, fontWeight: 900, color: "#20252A" }}>{lay.title}</div>
                <div style={{ width: 64, height: 4, background: "#D85B45", marginTop: 18 }} />
                <div style={{ marginTop: 16, fontSize: 20, color: "#20252A" }}>{lay.text}</div>
              </div>
            );
          }
          return (
            <div key={i} style={{ ...cardStyle, position: "absolute", inset: 0, zIndex: 30, opacity: 1 - easedOut }}>
              <div style={{ transform: `translateX(${-easedOut * 60}px) scale(${1 - easedOut * 0.03})`, opacity: 1 - easedOut, filter: `blur(${easedOut * 2}px)` }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 3, color: "#D85B45", opacity: 1 - easedOut }}>{lay.label}</div>
                <div style={{ marginTop: 18, fontSize: 84, fontWeight: 900, color: "#20252A", opacity: 1 - easedOut }}>{lay.title}</div>
              </div>
            </div>
          );
        }
        if (i === idx + 1) {
          if (frac < SWITCH) return <div key={i} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }} />;
          const p = interpolate(frac, [SWITCH, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const easedIn = Easing.bezier(0.16, 1, 0.3, 1)(p);
          return (
            <div key={i} style={{ ...cardStyle, position: "absolute", inset: 0, zIndex: 29, opacity: easedIn }}>
              <div style={{ transform: `translateX(${interpolate(easedIn, [0, 1], [60, 0])}px) scale(${interpolate(easedIn, [0, 1], [0.98, 1])})`, opacity: easedIn }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 3, color: "#D85B45", opacity: easedIn }}>{lay.label}</div>
                <div style={{ marginTop: 18, fontSize: 84, fontWeight: 900, color: "#20252A", transform: `translateY(${interpolate(easedIn, [0, 1], [10, 0])}px)`, opacity: easedIn }}>{lay.title}</div>
                <div style={{ width: 64, height: 4, background: "#D85B45", marginTop: 18, transformOrigin: "left", transform: `scaleX(${easedIn})`, opacity: easedIn }} />
              </div>
            </div>
          );
        }
        return <div key={i} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }} />;
      })}
    </div>
  );
}

// ========== 卡片节点 ==========
export function 卡片节点({ item, frame, camera }: { item: any; frame: number; camera: any }) {
  const isHold = camera.mode === "hold" && camera.segment?.target === item.id;
  const itemSegment = 巡航时间线.find(s => s.type === "focus" && s.target === item.id);
  const localStart = itemSegment ? itemSegment.start + itemSegment.focusDuration : 0;
  const holdEnd = itemSegment ? localStart + itemSegment.holdDuration : 0;
  const holdCompleted = itemSegment ? frame >= holdEnd : false;
  if (item.layers) {
    const holdStart = itemSegment ? itemSegment.start + itemSegment.focusDuration : 0;
    return (
      <div style={{ position: "absolute", left: item.x, top: item.y, width: item.width, height: item.height }}>
        {item.type === "image" ? <叠放图片 item={item} frame={frame} isHold={isHold} holdStart={holdStart} holdEnd={holdStart + (itemSegment?.holdDuration || 0)} holdCompleted={holdCompleted} /> : <叠放卡片 item={item} frame={frame} isHold={isHold} holdStart={holdStart} holdEnd={holdStart + (itemSegment?.holdDuration || 0)} holdCompleted={holdCompleted} />}
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: item.x, top: item.y, width: item.width, height: item.height, boxSizing: "border-box", transform: "translateZ(0)" }}>
      <单层卡片 item={item} frame={frame} camera={camera} localStart={localStart} holdEnd={holdEnd} holdCompleted={holdCompleted} />
    </div>
  );
}

// ========== 主组件 ==========
export const 视频配置 = { id: "上下滑动巡航", fps: 30, width: 1920, height: 1080, durationInFrames: 总帧数 } as const;
export const 上下滑动巡航封面: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const camera = 获取相机(frame, width, height, 图文项目, 巡航时间线);
  const theme = 获取主题(camera.progress);
  const tx = width / 2 - camera.x * camera.zoom;
  const ty = height / 2 - camera.y * camera.zoom;
  return (
    <AbsoluteFill style={{ background: theme.bg, overflow: "hidden", transition: "none" }}>
      <div style={{ position: "absolute", inset: -400, background: `radial-gradient(800px 600px at 38% 18%, ${theme.accent}14, transparent 70%), radial-gradient(900px 700px at 82% 78%, ${theme.ink}06, transparent 72%)`, opacity: 0.9 }} />
      <div style={{ position: "absolute", inset: 0, opacity: theme.bg === "#0A0F14" ? 0.04 : 0.065, backgroundImage: "radial-gradient(circle at 1px 1px, rgba(32,37,42,0.9) 1px, transparent 0)", backgroundSize: "22px 22px" }} />
      <div style={{ position: "absolute", width: 世界宽度, height: 世界高度, left: 0, top: 0, transformOrigin: "0 0", transform: `translate3d(${tx}px, ${ty}px, 0) scale(${camera.zoom})` }}>
        <故事线 progress={camera.progress} 聚焦节点={聚焦节点} />
        {图文项目.map(item => <卡片节点 key={item.id} item={item} frame={frame} camera={camera} />)}
      </div>
    </AbsoluteFill>
  );
};
export const 上下滑动巡航时长 = 总帧数;
export const 上下滑动巡航 = 上下滑动巡航封面;
export default 上下滑动巡航封面;
