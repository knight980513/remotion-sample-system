import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, Audio, Sequence, staticFile } from "remotion";

// 音效辅助组件：在指定全局帧播放音效库音效（不参与画面布局）
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

// 四角框选演示：4张SVG占位图位于四角，依次用 圆形×4 + 方形×4 高亮
// 框内清晰、框外灰暗，边框重设计为霓虹青黄
export const FOUR_CORNER_FRAMES = 640;

type Item = { title: string; sub: string; accent: string; bgFrom: string; bgTo: string };

const ITEMS: Item[] = [
  { title: "企业所得税\n最长免50年", sub: "TAX · 50 YEARS", accent: "#00E5FF", bgFrom: "#0F2A4A", bgTo: "#123A6A" },
  { title: "黄金签证\n持有人", sub: "VISA · GOLDEN", accent: "#FFB800", bgFrom: "#2A1F0A", bgTo: "#4A320A" },
  { title: "区内使用\n外币结算", sub: "USD · JPY · EUR", accent: "#FFE600", bgFrom: "#0A2A4A", bgTo: "#0E4A7A" },
  { title: "独立法庭", sub: "COURT · 普通法体系", accent: "#7AFF8A", bgFrom: "#0A2A1E", bgTo: "#143322" },
];

// 简易占位SVG
const PlaceholderSVG: React.FC<{ idx: number; accent: string }> = ({ idx, accent }) => {
  return (
    <svg viewBox="0 0 320 200" style={{ width: "100%", height: "100%", display: "block" }}>
      <rect x={12} y={12} width={296} height={176} rx={16} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.08)" />
      {idx === 0 && (
        <g>
          <rect x={44} y={48} width={64} height={48} rx={6} fill="#0E4A7A" stroke={accent} strokeWidth={2} />
          <rect x={68} y={110} width={88} height={14} rx={4} fill="#00E5FF" opacity={0.9} />
          <rect x={68} y={132} width={64} height={14} rx={4} fill="#FFE600" opacity={0.9} />
          <path d="M 200 120 L 260 40" stroke={accent} strokeWidth={10} strokeLinecap="round" />
          <circle cx={272} cy={36} r={18} fill="none" stroke={accent} strokeWidth={3} />
          <text x={272} y={42} textAnchor="middle" fontSize={14} fontWeight={900} fill={accent}>$</text>
        </g>
      )}
      {idx === 1 && (
        <g>
          <rect x={120} y={36} width={80} height={104} rx={8} fill="#C79A2B" stroke="#FFE8A0" strokeWidth={2} />
          <text x={160} y={66} textAnchor="middle" fontSize={14} fontWeight={900} fill="#1A0A00">VISA</text>
          <circle cx={160} cy={96} r={18} fill="#0B1428" />
          <circle cx={160} cy={90} r={8} fill="#C79A2B" />
          <path d="M 146 108 Q 160 118 174 108" stroke="#C79A2B" strokeWidth={2} fill="none" />
          <circle cx={72} cy={72} r={22} fill="none" stroke={accent} strokeWidth={2} strokeDasharray="4 4" />
          <text x={72} y={76} textAnchor="middle" fontSize={10} fill={accent}>TAX</text>
        </g>
      )}
      {idx === 2 && (
        <g>
          <rect x={64} y={28} width={192} height={112} rx={14} fill="#0E4A7A" stroke={accent} strokeWidth={2} />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={96 + (i % 3) * 56} cy={68 + Math.floor(i / 3) * 44} r={18} fill={i === 2 ? "#FFE600" : "#0B1428"} stroke={accent} strokeWidth={1.5} />
          ))}
          <text x={152} y={74} textAnchor="middle" fontSize={11} fontWeight={900} fill={idx === 2 ? "#0B1428" : "#FFFFFF"}>USD</text>
          <text x={96} y={72} textAnchor="middle" fontSize={10} fontWeight={900} fill="#FFFFFF">$</text>
        </g>
      )}
      {idx === 3 && (
        <g>
          <rect x={96} y={44} width={128} height={72} rx={6} fill="#E8E0D0" stroke="#1A1F3A" strokeWidth={2} />
          <rect x={124} y={28} width={72} height={16} rx={2} fill="#1A1F3A" />
          <rect x={136} y={14} width={8} height={18} fill="#C00" />
          <rect x={100} y={120} width={24} height={18} rx={2} fill="#7A4A2A" />
          <rect x={196} y={120} width={24} height={18} rx={2} fill="#7A4A2A" />
          <circle cx={72} cy={140} r={10} fill="none" stroke={accent} strokeWidth={2} />
        </g>
      )}
      <text x={160} y={188} textAnchor="middle" fontSize={10} fontFamily="JetBrains Mono, monospace" fill="rgba(255,255,255,0.42)" letterSpacing={1}>SVG PLACEHOLDER {idx + 1}</text>
    </svg>
  );
};

export const FourCornerHighlight: React.FC = () => {
  const frame = useCurrentFrame();

  const phaseDur = 72;
  const totalPhases = 8;
  const phase = Math.floor(frame / phaseDur);
  const clampedPhase = Math.min(phase, totalPhases - 1);
  const activeIdx = clampedPhase % 4;
  const isCircle = clampedPhase < 4;
  const local = frame - clampedPhase * phaseDur;
  const enter = interpolate(local, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const exit = interpolate(local, [58, 72], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const progress = enter * exit;
  const draw = interpolate(local, [0, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.22, 1, 0.36, 1) });
  const bottomText = ITEMS[activeIdx].title;

  return (
    <AbsoluteFill style={{ background: "#0B0F1E", overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(1200px 700px at 50% 42%, #1A2440 0%, #0F1428 52%, #070A14 82%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 32px", background: "rgba(0,0,0,0.22)", borderBottom: "1px solid rgba(255,255,255,0.08)", backdropFilter: "blur(8px)" }}>
        <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 12, letterSpacing: 1.6, color: "rgba(220,225,245,0.62)" }}>FOCUS FRAME · 框内清晰 / 框外灰暗</div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "rgba(220,225,245,0.62)" }}>
          <span style={{ width: 8, height: 8, borderRadius: 999, background: isCircle ? "#00E5FF" : "#FFE600", boxShadow: `0 0 10px ${isCircle ? "#00E5FF" : "#FFE600"}` }} />
          {isCircle ? "CIRCLE ×4" : "RECTANGLE ×4"} · {clampedPhase + 1}/8
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 1920,
          height: 860,
          marginLeft: -960,
          marginTop: -380,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: "1fr 1fr",
          gap: 28,
          padding: 16,
        }}
      >
        {ITEMS.map((item, idx) => {
          const isActive = idx === activeIdx;
          return (
            <div
              key={idx}
              style={{
                position: "relative",
                borderRadius: 18,
                overflow: "hidden",
                background: `linear-gradient(180deg, ${item.bgFrom}, ${item.bgTo})`,
                border: "1px solid rgba(255,255,255,0.08)",
                boxShadow: isActive ? `0 18px 40px rgba(0,0,0,0.42), 0 0 0 1px rgba(255,255,255,0.06) inset` : "0 8px 22px rgba(0,0,0,0.28)",
                opacity: isActive ? 1 : 0.62,
                filter: isActive ? "none" : "grayscale(0.18) brightness(0.82)",
                transform: isActive ? `scale(${0.98 + progress * 0.02})` : "scale(1)",
              }}
            >
              <div style={{ position: "absolute", inset: 0, padding: 12, opacity: isActive ? 1 : 0.72 }}>
                <PlaceholderSVG idx={idx} accent={item.accent} />
              </div>
              <div style={{ position: "absolute", left: 18, right: 18, bottom: 14, background: isActive ? "rgba(255,255,255,0.96)" : "rgba(255,255,255,0.88)", borderRadius: 12, padding: "10px 12px", border: isActive ? `1px solid ${item.accent}` : "1px solid rgba(0,0,0,0.06)", boxShadow: isActive ? `0 0 16px ${item.accent}22` : "none" }}>
                <div style={{ fontFamily: "Noto Sans SC, sans-serif", fontSize: 18, fontWeight: 900, color: "#0B1020", lineHeight: 1.15, whiteSpace: "pre-line" }}>{item.title}</div>
                <div style={{ marginTop: 4, fontFamily: "JetBrains Mono, monospace", fontSize: 10, letterSpacing: 0.6, color: "rgba(0,0,0,0.52)" }}>{item.sub}</div>
              </div>
              {!isActive && <AbsoluteFill style={{ background: "rgba(8,10,24,0.48)", pointerEvents: "none" }} />}
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{ background: "rgba(8,10,24,0.52)", pointerEvents: "none", zIndex: 2 }} />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 1920,
          height: 860,
          marginLeft: -960,
          marginTop: -380,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: "1fr 1fr",
          gap: 28,
          padding: 16,
          zIndex: 3,
          pointerEvents: "none",
        }}
      >
        {ITEMS.map((item, idx) => {
          if (idx !== activeIdx) return <div key={idx} />;
          return (
            <div
              key={idx}
              style={{
                position: "relative",
                borderRadius: isCircle ? 999 : 18,
                overflow: "hidden",
                background: `linear-gradient(180deg, ${item.bgFrom}, ${item.bgTo})`,
                border: `3px solid ${isCircle ? "#00E5FF" : "#FFE600"}`,
                boxShadow: `0 0 0 6px ${isCircle ? "rgba(0,229,255,0.18)" : "rgba(255,230,0,0.22)"}, 0 18px 40px rgba(0,0,0,0.42), 0 0 24px ${isCircle ? "#00E5FF" : "#FFE600"}`,
                opacity: progress,
                transform: `scale(${0.94 + progress * 0.06})`,
              }}
            >
              <div style={{ position: "absolute", inset: 0, padding: 12 }}>
                <PlaceholderSVG idx={idx} accent={item.accent} />
              </div>
              <div style={{ position: "absolute", left: 18, right: 18, bottom: 14, background: "#FFFFFF", borderRadius: 12, padding: "10px 12px", border: `1px solid ${item.accent}`, boxShadow: `0 0 16px ${item.accent}22` }}>
                <div style={{ fontFamily: "Noto Sans SC, sans-serif", fontSize: 18, fontWeight: 900, color: "#0B1020", lineHeight: 1.15, whiteSpace: "pre-line" }}>{item.title}</div>
                <div style={{ marginTop: 4, fontFamily: "JetBrains Mono, monospace", fontSize: 10, letterSpacing: 0.6, color: "rgba(0,0,0,0.52)" }}>{item.sub}</div>
              </div>
              <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
                {isCircle ? (
                  <ellipse cx="50%" cy="50%" rx="46%" ry="46%" fill="none" stroke={isCircle ? "#00E5FF" : "#FFE600"} strokeWidth={4} strokeLinecap="round" strokeDasharray={1200} strokeDashoffset={interpolate(draw, [0, 1], [1200, 0])} opacity={0.95} />
                ) : (
                  <rect x={6} y={6} width="calc(100% - 12px)" height="calc(100% - 12px)" rx={22} ry={22} fill="none" stroke="#FFE600" strokeWidth={4} strokeLinecap="round" strokeDasharray={2400} strokeDashoffset={interpolate(draw, [0, 1], [2400, 0])} style={{ width: "100%", height: "100%" } as any} />
                )}
              </svg>
              <div style={{ position: "absolute", right: 14, top: 14, background: isCircle ? "#00E5FF" : "#FFE600", color: "#0B1020", fontFamily: "JetBrains Mono, monospace", fontSize: 11, fontWeight: 900, padding: "4px 8px", borderRadius: 999, boxShadow: "0 4px 12px rgba(0,0,0,0.22)" }}>
                {isCircle ? "○ CIRCLE" : "▢ RECT"}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: "50%", bottom: 34, transform: "translateX(-50%)", zIndex: 4, textAlign: "center", width: 1100 }}>
        <div style={{ display: "inline-block", background: "#FFFFFF", border: `2px solid ${isCircle ? "#00E5FF" : "#FFE600"}`, borderRadius: 14, padding: "12px 22px", boxShadow: `0 12px 32px rgba(0,0,0,0.32), 0 0 18px ${isCircle ? "rgba(0,229,255,0.22)" : "rgba(255,230,0,0.22)"}`, transform: `translateY(${interpolate(progress, [0, 1], [8, 0])}px)`, opacity: progress }}>
          <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, letterSpacing: 1.4, color: "rgba(0,0,0,0.52)", fontWeight: 700 }}>
            {isCircle ? "CIRCLE FOCUS" : "RECTANGLE FOCUS"} · {activeIdx + 1}/4
          </div>
          <div style={{ marginTop: 4, fontFamily: "Noto Sans SC, sans-serif", fontSize: 32, fontWeight: 900, color: "#0B1020", lineHeight: 1, whiteSpace: "pre-line" }}>{bottomText}</div>
        </div>
      </div>
      {/* 音效：第一张卡片被圆形霓虹框选描边划出（相位1起点） */}
      <音效 文件="01转场/whoosh-03.wav" 帧={0} 音量={0.3} />
      {/* 音效：圆形×4结束，切换为方形×4框选模式（帧288 相位5起点） */}
      <音效 文件="04点击/click-05.wav" 帧={288} 音量={0.3} />
    </AbsoluteFill>
  );
};
