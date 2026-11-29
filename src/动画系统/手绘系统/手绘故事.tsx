import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export const 视频配置 = {
  id: "手绘故事",
  fps: 30,
  width: 1080,
  height: 1920,
  durationInFrames: 240,
} as const;

const COLORS = {
  bg: "#FFF8EC",
  ink: "#1A1E2A",
  accent: "#D96C3E",
  paperLine: "rgba(26,30,42,0.08)",
} as const;

const TIMING = {
  lineDraw: 30,
  titleIn: 18,
  bodyIn: 48,
} as const;

export default function 手绘故事() {
  const frame = useCurrentFrame();
  const lineProgress = interpolate(frame, [0, TIMING.lineDraw], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleOpacity = interpolate(frame, [TIMING.titleIn, TIMING.titleIn + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const bodyOpacity = interpolate(frame, [TIMING.bodyIn, TIMING.bodyIn + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: COLORS.bg, padding: 48 }}>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <path
          d="M 80 420 C 280 360, 760 380, 1000 420"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray="1200"
          strokeDashoffset={1200 * (1 - lineProgress)}
          style={{ filter: "url(#handdraw)" }}
        />
        <filter id="handdraw">
          <feTurbulence baseFrequency="0.015" numOctaves={2} seed={2} />
          <feDisplacementMap in="SourceGraphic" scale={1.2} />
        </filter>
      </svg>

      <div style={{ marginTop: 520, opacity: titleOpacity }}>
        <div style={{ fontSize: 18, letterSpacing: 6, color: COLORS.accent }}>HANDDRAW</div>
        <div style={{ fontSize: 56, fontWeight: 800, color: COLORS.ink, lineHeight: 1.1, marginTop: 12 }}>手绘叙事 · 一笔画开场</div>
      </div>

      <div style={{ marginTop: 28, opacity: bodyOpacity, fontSize: 22, lineHeight: 1.7, color: COLORS.ink, maxWidth: 860, borderLeft: `4px solid ${COLORS.accent}`, paddingLeft: 18 }}>
        适合人物/故事/观点类竖屏视频。线条用 <code>strokeDashoffset</code> 绘制，文案分两段淡入，后续可替换为逐字手写。
      </div>

      <div style={{ position: "absolute", left: 48, right: 48, bottom: 36, height: 1, background: COLORS.paperLine }} />
    </AbsoluteFill>
  );
}
