import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

// ── 视频契约 ── 根入口.tsx 直接引用此对象注册 Composition
export const 视频配置 = {
  id: "Vox解释视频",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 300,
} as const;

// ── 设计常量 ── 改色/排版只改这里
const COLORS = {
  bg: "#F4EFE6",
  ink: "#1A1E2A",
  muted: "#6B7280",
  accent: "#E4572E",
  cardBg: "#FFFFFF",
  line: "rgba(26,30,42,0.12)",
} as const;

const LAYOUT = {
  padding: 64,
  radius: 20,
  shadow: "0 18px 40px rgba(26,30,42,0.10)",
} as const;

// ── 时序常量 ── 改时间只改这里
const TIMING = {
  titleIn: 0,
  titleOut: 270,
  cardStagger: 18,
  cardInDuration: 22,
} as const;

type Card = { title: string; text: string };

const CARDS: Card[] = [
  { title: "01 · 观察", text: "从一个真实场景切入，不做抽象概括。" },
  { title: "02 · 结构", text: "把复杂信息拆成 3 个可比较的维度。" },
  { title: "03 · 结论", text: "用一句可复述的话收束，留给观众。" },
];

export default function Vox解释视频() {
  const frame = useCurrentFrame();

  const titleY = interpolate(frame, [TIMING.titleIn, TIMING.titleIn + 20], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleOpacity = interpolate(frame, [TIMING.titleIn, TIMING.titleIn + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: COLORS.bg, padding: LAYOUT.padding, fontFamily: "Inter, sans-serif" }}>
      {/* 标题 */}
      <div style={{ opacity: titleOpacity, transform: `translateY(${titleY}px)` }}>
        <div style={{ fontSize: 16, letterSpacing: 4, color: COLORS.muted }}>VOX · EXPLAINER</div>
        <div style={{ fontSize: 56, fontWeight: 800, color: COLORS.ink, lineHeight: 1.05, marginTop: 12 }}>
          一个观点，<span style={{ color: COLORS.accent }}>三步</span>讲清楚
        </div>
        <div style={{ width: 80, height: 4, background: COLORS.accent, marginTop: 18, borderRadius: 2 }} />
      </div>

      {/* 卡片 */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 22, marginTop: 44 }}>
        {CARDS.map((c, i) => {
          const start = 36 + i * TIMING.cardStagger;
          const progress = interpolate(frame, [start, start + TIMING.cardInDuration], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const y = interpolate(progress, [0, 1], [28, 0]);
          const opacity = progress;
          // 撕纸款仅第3张演示：加重撕边锯齿+纤维阴影
          const isTear = i === 2;
          return (
            <div
              key={i}
              style={{
                background: COLORS.cardBg,
                borderRadius: isTear ? 2 : LAYOUT.radius,
                padding: 28,
                boxShadow: isTear ? "0 14px 32px rgba(26,30,42,0.22), 0 6px 14px rgba(0,0,0,0.12), inset 0 -6px 18px rgba(0,0,0,0.04)" : LAYOUT.shadow,
                border: `1px solid ${COLORS.line}`,
                opacity,
                transform: `translateY(${y}px) rotate(${isTear ? -1.2 : 0}deg)`,
                clipPath: isTear ? "polygon(0 0,100% 0,100% 88%,98% 92%,95% 98%,92% 91%,88% 100%,84% 96%,80% 100%,76% 94%,72% 100%,0 100%)" : undefined,
                position: "relative" as const,
                filter: isTear ? "drop-shadow(0 8px 12px rgba(0,0,0,0.14))" : undefined,
              }}
            >
              {isTear && <div style={{ position: "absolute", bottom: -2, left: 0, right: 0, height: 10, background: "repeating-linear-gradient(90deg, rgba(26,30,42,0.06) 0 2px, transparent 2px 6px)", opacity: 0.6, clipPath: "polygon(0 40%,8% 0,16% 50%,24% 0,32% 60%,40% 0,48% 40%,56% 0,64% 50%,72% 0,80% 60%,88% 0,96% 40%,100% 0,100% 100%,0 100%)" }} />}
              {isTear && <div style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%) rotate(-7deg)", width: 72, height: 20, background: "rgba(255,255,255,0.82)", border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 3px 10px rgba(0,0,0,0.16)", backdropFilter: "blur(1px)" }} />}
              {isTear && <div style={{ position: "absolute", top: 12, right: 14, width: 12, height: 12, borderRadius: 999, background: "#D85B45", border: "2px solid #fff", boxShadow: "0 2px 8px rgba(0,0,0,0.28)" }} />}
              <div style={{ fontSize: 13, letterSpacing: 2, color: COLORS.accent, fontWeight: 700 }}>{c.title}</div>
              <div style={{ fontSize: 18, color: COLORS.ink, lineHeight: 1.5, marginTop: 12 }}>{c.text}</div>
            </div>
          );
        })}
      </div>

      <div style={{ position: "absolute", left: LAYOUT.padding, right: LAYOUT.padding, bottom: 32, display: "flex", justifyContent: "space-between", fontSize: 12, color: COLORS.muted, letterSpacing: 1 }}>
        <span>public/素材/Vox解释系统/ · 用 staticFile 引用素材</span>
        <span>{视频配置.width}×{视频配置.height} · {视频配置.fps}fps</span>
      </div>
    </AbsoluteFill>
  );
}
