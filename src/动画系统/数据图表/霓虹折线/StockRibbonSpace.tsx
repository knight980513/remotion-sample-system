import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, Audio, Sequence, staticFile } from "remotion";

// 音效辅助：在指定全局帧播放音效库中的文件（不动动画逻辑）
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

// 仅保留霓虹折线 + 3D 透视 + 必要数据标签（无坐标轴、无柱/饼）
export const STOCK_RIBBON_SPACE_FRAMES = 840;

type Pt = { label: string; value: number };
const DATA: Pt[] = [
  { label: "2020", value: 12 },
  { label: "2021", value: 19 },
  { label: "2022", value: 33 },
  { label: "2023", value: 67 },
  { label: "2024", value: 112 },
  { label: "2025", value: 184 },
  { label: "2026", value: 290 },
];

const W = 1500;
const H = 380;
const PAD_T = 30;
const PAD_B = 36;

export const StockRibbonSpace: React.FC<{
  data?: Pt[];
  title?: string;
  finaleTitle?: string;
  finaleDesc?: string;
}> = ({
  data = DATA,
  title = "生成式 AI 市场规模",
  finaleTitle = "五年间，规模翻了 24 倍",
  finaleDesc = "无轴俯视 · 霓虹折线悬于空间，关键点位悬浮数据卡",
}) => {
  const frame = useCurrentFrame();
  const n = data.length;
  const maxV = Math.max(...data.map((d) => d.value)) * 1.08;

  const xAt = (i: number) => (i / (n - 1)) * W;
  const yAt = (v: number) => {
    const norm = Math.max(0, v / maxV);
    const shaped = Math.pow(norm, 0.58);
    return PAD_T + (1 - shaped) * (H - PAD_T - PAD_B);
  };

  const basePts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.value), v: d.value, label: d.label }));

  const jagPts: { x: number; y: number }[] = [];
  const jitter = (seed: number) => Math.sin(seed * 12.9898) * 43758.5453 % 1;
  for (let i = 0; i < basePts.length - 1; i++) {
    const a = basePts[i];
    const b = basePts[i + 1];
    const steps = 14;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const x = a.x + (b.x - a.x) * t;
      const yBase = a.y + (b.y - a.y) * t;
      const amp = 9 * Math.sin(Math.PI * t) + 3;
      const j = (jitter(i * 100 + s) - 0.5) * amp;
      jagPts.push({ x, y: yBase + j });
    }
  }
  jagPts.push({ x: basePts[basePts.length - 1].x, y: basePts[basePts.length - 1].y });

  const lineD = `M ${jagPts[0].x} ${jagPts[0].y} ` + jagPts.slice(1).map((p) => `L ${p.x} ${p.y}`).join(" ");

  const grow = interpolate(frame, [0, 520], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 0.08, 0.12, 1),
  });
  const len = 2800;
  const off = (1 - grow) * len;
  const finOpacity = interpolate(frame, [560, 590], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 关键点位：2020 / 2023 / 2026 简洁数据卡
  const keyIdx = [0, 3, 5];

  return (
    <AbsoluteFill style={{ background: "#070816", overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(1100px 600px at 50% 45%, #1A1240 0%, #0B0B1E 42%, #050510 78%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(700px 420px at 78% 42%, rgba(181,54,255,0.20) 0%, transparent 62%)`, opacity: interpolate(grow, [0.6, 1], [0, 1]) }} />

      {/* 地板网格：纯背景透视 */}
      <div style={{ position: "absolute", inset: 0, perspective: "1100px", perspectiveOrigin: "50% 34%" }}>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "52%",
            width: 2600,
            height: 1800,
            marginLeft: -1300,
            marginTop: -900,
            background: "#0F0F2A",
            border: "1px solid rgba(140,110,255,0.14)",
            backgroundImage: `linear-gradient(rgba(140,110,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(140,110,255,0.18) 1px, transparent 1px)`,
            backgroundSize: "84px 84px",
            transform: "rotateX(78deg)",
            boxShadow: "0 0 120px rgba(110,60,255,0.18) inset",
          }}
        />
      </div>

      {/* 折线主体：前景层 + 自身 3D 透视（非全场 rotateX，避免被地板压没） */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "40%",
          width: W,
          height: H + 140,
          marginLeft: -W / 2,
          marginTop: -H / 2 - 10,
          perspective: "900px",
          perspectiveOrigin: "50% 50%",
          zIndex: 5,
        }}
      >
        <div
          style={{
            width: W,
            height: H,
            transform: "rotateX(28deg)",
            transformOrigin: "50% 50%",
            transformStyle: "preserve-3d",
            filter: "drop-shadow(0 18px 24px rgba(90,40,180,0.28))",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: -38,
              display: "flex",
              gap: 8,
              alignItems: "center",
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 11,
              letterSpacing: 1.2,
              color: "rgba(220,210,255,0.72)",
              fontWeight: 700,
              transform: "translateZ(22px)",
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: 999, background: "#B536FF", boxShadow: "0 0 10px #B536FF" }} />
            {title} · NEON JAGGED · 3D TOP VIEW
          </div>

          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible", display: "block" }}>
            <defs>
              <filter id="neon-glow2" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
                <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 1 0 0  0 0 1 0 0  0 0 0 0.85 0" />
              </filter>
            </defs>
            <path d={lineD} fill="none" stroke="#B536FF" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={off} opacity={0.22} style={{ filter: "url(#neon-glow2)" } as any} />
            <path d={lineD} fill="none" stroke="#B536FF" strokeWidth={6.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={off} />
            <path d={lineD} fill="none" stroke="#E9B6FF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={off} opacity={0.95} />
          </svg>

          {/* 年份 */}
          {basePts.map((pt) => (
            <div
              key={pt.label}
              style={{
                position: "absolute",
                left: pt.x,
                top: H - 2,
                transform: "translateX(-50%) translateZ(12px)",
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 16,
                fontWeight: 800,
                color: "rgba(220,212,255,0.92)",
                background: "rgba(20,18,48,0.88)",
                padding: "4px 10px",
                borderRadius: 999,
                border: "1px solid rgba(140,110,255,0.22)",
              }}
            >
              {pt.label}
            </div>
          ))}

          {/* 数据卡：仅 3 个关键点，悬浮 3D - 加大 2 倍防模糊 */}
          {keyIdx.map((idx) => {
            const pt = basePts[idx];
            const prog = grow * (n - 1) - idx;
            const a = prog < -0.2 ? 0 : prog > 0.2 ? 1 : interpolate(prog, [-0.2, 0.2], [0, 1]);
            if (a <= 0.01) return null;
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  left: pt.x,
                  top: pt.y - 88,
                  transform: `translateX(-50%) translateZ(32px) rotateX(-8deg) scale(${0.96 + a * 0.04})`,
                  opacity: a,
                  background: "linear-gradient(180deg, rgba(34,24,78,0.98), rgba(20,16,52,0.98))",
                  border: "1px solid rgba(140,110,255,0.32)",
                  borderRadius: 14,
                  padding: "14px 20px",
                  boxShadow: "0 12px 32px rgba(0,0,0,0.5), 0 0 18px rgba(181,54,255,0.28)",
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 14, color: "rgba(220,212,255,0.82)", letterSpacing: 1, fontWeight: 700 }}>{pt.label}</div>
                <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 32, fontWeight: 900, color: "#FFD21A", textShadow: "0 0 14px rgba(255,210,26,0.45)", lineHeight: 1, marginTop: 2 }}>{pt.v}<span style={{ fontSize: 18, color: "rgba(255,255,255,0.96)", marginLeft: 4, fontWeight: 800 }}>亿</span></div>
              </div>
            );
          })}

          {/* 尽头大标注：折线正下方居中、2倍字号、3D 悬浮，防 720p 模糊 */}
          <div
            style={{
              position: "absolute",
              left: W / 2,
              top: H + 22,
              width: 1120,
              marginLeft: -560,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 16,
              opacity: finOpacity,
              transform: `translateZ(40px) translateY(${interpolate(finOpacity, [0, 1], [18, 0])}px) rotateX(-8deg)`,
              transformOrigin: "50% 50%",
            }}
          >
            <span style={{ width: 48, height: 2.5, background: "rgba(220,210,255,0.98)", display: "inline-block", boxShadow: "0 0 10px rgba(220,210,255,0.7)", flexShrink: 0 }} />
            <div style={{ fontFamily: "JetBrains Mono, sans-serif", lineHeight: 1.15, background: "rgba(14,12,36,0.92)", border: "1px solid rgba(140,110,255,0.28)", borderRadius: 16, padding: "16px 24px", textAlign: "center", boxShadow: "0 14px 36px rgba(0,0,0,0.48)" }}>
              <div style={{ fontSize: 16, color: "rgba(220,212,255,0.98)", fontWeight: 800, letterSpacing: 0.8 }}>2026 年 · 市值终点</div>
              <div style={{ fontSize: 54, fontWeight: 900, color: "#FFD21A", textShadow: "0 0 22px rgba(255,210,26,0.62)", letterSpacing: -1.2, marginTop: 4 }}>
                290<span style={{ fontSize: 24, color: "rgba(255,255,255,0.98)", marginLeft: 10, fontWeight: 800 }}>亿美元</span>
              </div>
              <div style={{ fontSize: 15, color: "rgba(220,212,255,0.84)", marginTop: 6, fontWeight: 600 }}>较 2020 年 12 亿 — 翻 24 倍 · 年复合增长率约 58%</div>
            </div>
          </div>
        </div>
      </div>

      {/* 顶部大字：3D 透视（全场透视） */}
      <div style={{ position: "absolute", left: "50%", top: 22, width: 1100, marginLeft: -550, perspective: "900px", perspectiveOrigin: "50% 50%", zIndex: 6 }}>
        <div style={{ transform: "rotateX(18deg)", transformOrigin: "50% 0%", transformStyle: "preserve-3d", textAlign: "center" }}>
          <div style={{ display: "inline-flex", gap: 8, alignItems: "center", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(140,110,255,0.18)", padding: "7px 16px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 12, letterSpacing: 1.4, color: "rgba(220,210,255,0.72)", fontWeight: 700, transform: "translateZ(18px)" }}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: "#B536FF", boxShadow: "0 0 8px #B536FF" }} /> NEON JAGGED · 3D TOP VIEW
          </div>
          <div style={{ marginTop: 12, fontFamily: "Noto Serif SC, serif", fontSize: 58, fontWeight: 900, color: "#F5F0FF", lineHeight: 1.06, textShadow: "0 0 22px rgba(181,54,255,0.28)", transform: "translateZ(32px)" }}>{finaleTitle}</div>
          <div style={{ marginTop: 10, fontFamily: "Noto Sans SC, sans-serif", fontSize: 16, color: "rgba(220,210,255,0.70)", transform: "translateZ(14px)" }}>{finaleDesc}</div>
        </div>
      </div>

      <div style={{ position: "absolute", left: "50%", bottom: 28, transform: "translateX(-50%)", display: "flex", gap: 10, alignItems: "center", opacity: finOpacity }}>
        <span style={{ width: 28, height: 2, background: "#FFFFFF", display: "inline-block" }} />
        <span style={{ fontFamily: "Noto Sans SC, sans-serif", fontSize: 22, fontWeight: 900, color: "#FFFFFF", textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>一路狂飙到了 290 亿美元！</span>
        <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "rgba(220,210,255,0.72)", fontWeight: 600 }}>surging all the way to 290B USD!</span>
      </div>

      {/* 霓虹折线起笔划线生长（grow 起点=0） */}
      <音效 文件="01转场/whoosh-03.wav" 帧={0} 音量={0.3} />
      {/* "2023"关键数据卡浮现高亮（中间节奏点，beep 提示） */}
      <音效 文件="09电子/beep-01.wav" 帧={132} 音量={0.25} />
      {/* 折线抵达 2026 终点、生长完成（grow 终点=520） */}
      <音效 文件="09电子/success.wav" 帧={520} 音量={0.35} />
      {/* 尽头"290亿美元"大标注与底部横幅点亮（finOpacity 起点=560，霓虹高光） */}
      <音效 文件="11魔法/sparkle.wav" 帧={560} 音量={0.3} />
    </AbsoluteFill>
  );
};
