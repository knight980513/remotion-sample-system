import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame } from "remotion";
export const 视频配置 = { id: "瀑布", fps: 30, width: 1920, height: 1080, durationInFrames: 900 } as const;
type Card = { id: number; col: number; variant: "stat" | "quote" | "image" | "timeline"; h: number; rot: number; color: string };
const CARDS: Card[] = [
  { id: 0, col: 0, variant: "stat", h: 220, rot: -1.2, color: "#D96C3E" }, { id: 1, col: 1, variant: "image", h: 300, rot: 1.4, color: "#00A6A6" }, { id: 2, col: 2, variant: "quote", h: 260, rot: -0.8, color: "#7C5CFF" },
  { id: 3, col: 0, variant: "timeline", h: 240, rot: 0.9, color: "#E9C46A" }, { id: 4, col: 1, variant: "stat", h: 200, rot: -1.6, color: "#D85B45" }, { id: 5, col: 2, variant: "image", h: 280, rot: 1.1, color: "#3A86FF" },
  { id: 6, col: 0, variant: "quote", h: 260, rot: -0.6, color: "#8338EC" }, { id: 7, col: 1, variant: "timeline", h: 300, rot:  -1, color: "#06D6A0" }, { id: 8, col: 2, variant: "stat", h: 220, rot: 1.6, color: "#FF006E" },
  { id: 9, col: 0, variant: "image", h: 300, rot: -1, color: "#1A6B54" }, { id: 10, col: 1, variant: "quote", h: 240, rot: 0.7, color: "#8A5A44" }, { id: 11, col: 2, variant: "timeline", h: 260, rot: -1.3, color: "#5C7CFA" },
];
function CardView({ c, frame, start }: { c: Card; frame: number; start: number }) {
  const isThrough = c.id < 5; // 前5张顶部直坠贯穿底部，不停留
  const s = spring({ frame: Math.max(0, frame - start), fps: 30, config: { damping: 16, stiffness: 110 } });
  let y: number, opacity: number;
  if (isThrough) {
    // 慢速直坠：-640 → 1400 全程 280帧 缓动
    y = interpolate(frame, [start, start + 280], [-640, 1400], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.32, 0, 0.67, 1) });
    opacity = interpolate(frame, [start, start + 20, start + 240, start + 280], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  } else {
    y = interpolate(s, [0, 1], [-640, 0]);
    opacity = s;
  }
  const rot = interpolate(s, [0, 1], [c.rot * 2 + 4, c.rot]);
  const scale = 0.96 + s * 0.04;
  return (
    <div style={{ transform: `translateY(${y}px) rotate(${rot}deg) scale(${scale})`, opacity }}>
      <div style={{ height: c.h, borderRadius: c.variant === "image" ? 14 : c.variant === "quote" ? 4 : 16, background: c.variant === "image" ? "#0B0E14" : c.variant === "quote" ? "#1A1E22" : "#F8F5EE", border: `1px solid ${c.variant === "quote" ? "#2A2F36" : "#20252A"}`, padding: c.variant === "image" ? 0 : 18, boxSizing: "border-box", overflow: "hidden", boxShadow: "0 12px 28px rgba(0,0,0,0.22)", display: "flex", flexDirection: "column", justifyContent: c.variant === "quote" ? "center" : "flex-start" }}>
        {c.variant === "stat" && (<><div style={{ fontSize: 10, letterSpacing: 2, color: c.color, fontWeight: 800 }}>STAT</div><div style={{ fontSize: 42, fontWeight: 900, color: "#20252A", marginTop: 8 }}>73%</div><div style={{ height: 6, background: c.color, borderRadius: 999, marginTop: 10, width: "68%" }} /><div style={{ marginTop: 10, display: "flex", gap: 6 }}>{[0.6, 0.9, 0.45].map((w, k) => <div key={k} style={{ flex: w, height: 8, background: "rgba(32,37,42,0.08)", borderRadius: 999 }} />)}</div></>)}
        {c.variant === "quote" && (<><div style={{ fontSize: 22, fontWeight: 900, color: "#fff", lineHeight: 1.2 }}>"结构化呈现"</div><div style={{ fontSize: 12, color: "rgba(255,255,255,0.62)", marginTop: 8, fontStyle: "italic" }}>—— 重新理解信息重量</div></>)}
        {c.variant === "image" && (<div style={{ width: "100%", height: "100%", background: `linear-gradient(135deg, ${c.color}18, #0B0E14)`, display: "flex", alignItems: "center", justifyContent: "center", color: "#E6E8EA", fontSize: 12, letterSpacing: 2 }}>IMAGE · PHOTO</div>)}
        {c.variant === "timeline" && (<><div style={{ fontSize: 10, letterSpacing: 2, color: c.color, fontWeight: 800 }}>TIMELINE</div><div style={{ fontSize: 18, fontWeight: 800, color: "#20252A", marginTop: 8 }}>01 — 07 事件链</div><div style={{ display: "flex", gap: 6, marginTop: 12 }}>{[1, 1, 1].map((_, k) => <div key={k} style={{ flex: 1, height: 4, background: k === 1 ? c.color : "rgba(32,37,42,0.1)", borderRadius: 999 }} />)}</div></>)}
      </div>
    </div>
  );
}
export default function 瀑布() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0B0E14", padding: "36px 40px", boxSizing: "border-box" }}>
      <div style={{ fontSize: 12, letterSpacing: 6, color: "#7C5CFF", textAlign: "center" }}>WATERFALL · 顶部滑落 · 四形态多样</div>
      <div style={{ display: "flex", gap: 16, marginTop: 16, height: 980, overflow: "hidden" }}>
        {[0, 1, 2].map(col => (
          <div key={col} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
            {CARDS.filter(c => c.col === col).map(c => {
              const start = c.id * 26 + col * 12; // 顶部错落坠落
              return <CardView key={c.id} c={c} frame={frame} start={start} />;
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}
