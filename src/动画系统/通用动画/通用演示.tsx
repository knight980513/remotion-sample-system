import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export const 视频配置 = {
  id: "通用动画",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 180,
} as const;

const COLORS = {
  bg: "#0B0E14",
  ink: "#E6E8EA",
  accent: "#7C5CFF",
} as const;

export default function 通用演示() {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 20], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const opacity = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity, transform: `scale(${scale})`, textAlign: "center" }}>
        <div style={{ fontSize: 16, letterSpacing: 6, color: COLORS.accent }}>COMMON REMOTION</div>
        <div style={{ fontSize: 64, fontWeight: 900, color: COLORS.ink, marginTop: 12 }}>通用动效占位</div>
        <div style={{ fontSize: 18, color: COLORS.ink, opacity: 0.6, marginTop: 10 }}>后续把你分散的单文件 demo 逐个移入此目录，单文件单 SPEC</div>
      </div>
    </AbsoluteFill>
  );
}
