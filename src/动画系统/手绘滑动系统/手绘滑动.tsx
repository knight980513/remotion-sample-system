import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export const 视频配置 = {
  id: "手绘滑动",
  fps: 30,
  width: 1080,
  height: 1920,
  durationInFrames: 300,
} as const;

const COLORS = {
  bg: "#FFF8EC",
  ink: "#1A1E2A",
  accent: "#D96C3E",
  cardBg: "#FFFFFF",
} as const;

const TIMING = {
  slideDuration: 22,
  stagger: 28,
} as const;

const SLIDES = [
  { tag: "01", title: "手绘 + 滑动", text: "左进右出的纸张感" },
  { tag: "02", title: "低成本视差", text: "translateX + 轻微 rotate" },
  { tag: "03", title: "适合清单", text: "3–5 张卡片最佳" },
];

export default function 手绘滑动() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: COLORS.bg, padding: 40, gap: 18, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      {SLIDES.map((s, i) => {
        const start = 20 + i * TIMING.stagger;
        const p = interpolate(frame, [start, start + TIMING.slideDuration], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const x = interpolate(p, [0, 1], [80, 0]);
        const rotate = interpolate(p, [0, 1], [1.2, 0]);
        const opacity = p;
        return (
          <div
            key={i}
            style={{
              background: COLORS.cardBg,
              borderRadius: 18,
              padding: 28,
              border: `2px solid ${COLORS.ink}`,
              boxShadow: "6px 6px 0 rgba(26,30,42,1)",
              opacity,
              transform: `translateX(${x}px) rotate(${rotate}deg)`,
            }}
          >
            <div style={{ fontSize: 13, letterSpacing: 3, color: COLORS.accent, fontWeight: 800 }}>{s.tag}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: COLORS.ink, marginTop: 6 }}>{s.title}</div>
            <div style={{ fontSize: 18, color: COLORS.ink, opacity: 0.7, marginTop: 8 }}>{s.text}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
