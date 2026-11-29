import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, staticFile, interpolate, useCurrentFrame } from "remotion";

// 音效辅助
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

// 知识类全屏占位快剪 15s 900f 2K 60fps
// 全屏 + 多样分屏：FULL / 左右并列 / 羽化并列 / 推入并列 / 三栏 / 上下
export const INTRO_KNOWLEDGE_FRAMES = 900;

const Placeholder: React.FC<{ label: string; sub?: string; from: string; to: string; dark?: boolean }> = ({ label, sub, from, to, dark }) => (
  <AbsoluteFill style={{ background: `linear-gradient(135deg, ${from}, ${to})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
    <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 16, letterSpacing: 3, color: dark ? "rgba(255,255,255,0.62)" : "rgba(20,20,30,0.42)", fontWeight: 700 }}>PLACEHOLDER</div>
    <div style={{ marginTop: 8, fontFamily: "Noto Sans SC, sans-serif", fontSize: 36, fontWeight: 900, color: dark ? "#FFFFFF" : "#0B1020", textAlign: "center", lineHeight: 1 }}>{label}</div>
    {sub && <div style={{ marginTop: 8, fontFamily: "JetBrains Mono, monospace", fontSize: 13, color: dark ? "rgba(255,255,255,0.62)" : "rgba(20,20,30,0.52)" }}>{sub}</div>}
    <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(45deg, transparent 0 18px, rgba(255,255,255,0.04) 18px 19px)`, pointerEvents: "none" }} />
  </AbsoluteFill>
);

export const IntroMontageKnowledge: React.FC = () => {
  const frame = useCurrentFrame();
  const cut = Math.floor(interpolate(frame, [160, 700], [0, 8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const hit = frame >= 160 && frame < 700 && frame % 68 < 4 ? 1 : 0;
  const titleIn = interpolate(frame, [700, 740], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });

  return (
    <AbsoluteFill style={{ background: "#070A14", overflow: "hidden" }}>
      {/* 8 切全屏 */}
      {cut === 0 && (
        <AbsoluteFill>
          <Placeholder label="全屏占位 · 深空折线" sub="FULL BLEED 2560×1440" from="#0F1B3A" to="#1A2A5A" dark />
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 1800, height: 520, marginLeft: -900, marginTop: -260, background: "rgba(0,0,0,0.22)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={1600} height={320} viewBox="0 0 1600 320" style={{ display: "block" }}>
              <path d="M 40 260 L 280 230 L 420 210 L 620 150 L 880 110 L 1120 60 L 1520 24" fill="none" stroke="#4A7DFF" strokeWidth={8} strokeLinecap="round" />
              <path d="M 40 260 L 280 230 L 420 210 L 620 150 L 880 110 L 1120 60 L 1520 24" fill="none" stroke="#8AB0FF" strokeWidth={2} />
            </svg>
          </div>
          <div style={{ position: "absolute", left: 48, bottom: 48, background: "rgba(0,0,0,0.52)", padding: "10px 14px", borderRadius: 10, fontFamily: "JetBrains Mono, monospace", fontSize: 12, color: "#FFFFFF" }}>CUT 1 · FULL · 推镜 Ken Burns</div>
        </AbsoluteFill>
      )}

      {cut === 1 && (
        <AbsoluteFill style={{ display: "flex" }}>
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            <Placeholder label="左 · 档案扫描" sub="LEFT 50%" from="#E8E0D0" to="#D8CFC0" />
            <div style={{ position: "absolute", inset: 0, borderRight: "2px solid #4A7DFF", boxShadow: "4px 0 16px rgba(74,125,255,0.32)" }} />
          </div>
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            <Placeholder label="右 · 数据卡" sub="RIGHT 50%" from="#0F1B3A" to="#0A1228" dark />
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 420, height: 260, marginLeft: -210, marginTop: -130, background: "linear-gradient(180deg, #1A2A5A, #0F1B3A)", borderRadius: 16, border: "1px solid rgba(74,125,255,0.32)", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
              <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 48, fontWeight: 900, color: "#FFD21A" }}>24×</div>
              <div style={{ fontFamily: "Noto Sans SC, sans-serif", fontSize: 14, color: "rgba(255,255,255,0.72)" }}>五年增长</div>
            </div>
          </div>
          <div style={{ position: "absolute", left: "50%", top: 24, transform: "translateX(-50%)", background: "#4A7DFF", color: "#FFFFFF", fontFamily: "JetBrains Mono, monospace", fontSize: 11, padding: "6px 12px", borderRadius: 999 }}>CUT 2 · SPLIT 50/50 并列</div>
        </AbsoluteFill>
      )}

      {cut === 2 && (
        <AbsoluteFill>
          <Placeholder label="全屏占位 · 地图透视" sub="FULL · 地图+网格 占满" from="#0A0F1E" to="#122040" dark />
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 1100, height: 640, marginLeft: -550, marginTop: -320, border: "1.5px solid rgba(120,150,210,0.32)", borderRadius: 18, overflow: "hidden", background: "rgba(74,125,255,0.08)" }}>
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 18, height: 18, marginLeft: -9, marginTop: -9, background: "#4A7DFF", borderRadius: 999, boxShadow: "0 0 18px #4A7DFF" }} />
            <div style={{ position: "absolute", left: "50%", top: "50%", width: 120, height: 120, marginLeft: -60, marginTop: -60, border: "1px solid rgba(74,125,255,0.32)", borderRadius: 999 }} />
          </div>
          <div style={{ position: "absolute", left: 48, bottom: 48, background: "rgba(0,0,0,0.52)", padding: "10px 14px", borderRadius: 10, fontFamily: "JetBrains Mono, monospace", fontSize: 12, color: "#FFFFFF" }}>CUT 3 · FULL · 地图全屏推入</div>
        </AbsoluteFill>
      )}

      {cut === 3 && (
        <AbsoluteFill style={{ display: "flex" }}>
          {/* 羽化并列：参考你给的 VinFast 图，左深右浅中间羽化 */}
          <div style={{ flex: 1, position: "relative" }}>
            <Placeholder label="左 · 深底折线" sub="DARK 55%" from="#070A14" to="#0F1B3A" dark />
            <svg width={1280} height={400} viewBox="0 0 1280 400" style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -560, marginTop: -100, display: "block" }}>
              <path d="M 0 320 L 220 280 L 380 240 L 560 180 L 760 120 L 980 60 L 1200 18" fill="none" stroke="#B536FF" strokeWidth={7} />
            </svg>
            <div style={{ position: "absolute", left: 32, bottom: 32, background: "rgba(0,0,0,0.42)", padding: "8px 12px", borderRadius: 10, color: "#FFFFFF", fontFamily: "JetBrains Mono, monospace", fontSize: 12 }}>2023.08.16 · VinFast 股价 — 37 美元</div>
          </div>
          <div style={{ flex: 0.82, position: "relative", background: "#F5F0E8" }}>
            <Placeholder label="右 · 浅底文档" sub="LIGHT 45% · 黄色高亮" from="#F5F0E8" to="#E8E0D0" />
            <div style={{ position: "absolute", left: 32, top: "42%", right: 32, fontFamily: "Noto Serif SC, serif", fontSize: 16, lineHeight: 1.6, color: "#1A1A1A" }}>
              the cost of servicing this debt exceeding <span style={{ background: "#FFD21A", padding: "2px 6px" }}>$3.2 million per day</span> across...
              <div style={{ marginTop: 12, fontSize: 12, color: "rgba(0,0,0,0.52)", fontFamily: "JetBrains Mono, monospace" }}>DOCUMENT SCAN · 高亮条</div>
            </div>
          </div>
          {/* 羽化遮罩 */}
          <div
            style={{
              position: "absolute",
              left: "48%",
              top: 0,
              bottom: 0,
              width: 220,
              marginLeft: -110,
              background: `linear-gradient(90deg, transparent 0%, rgba(7,10,20,0.92) 42%, rgba(245,240,232,0.92) 58%, transparent 100%)`,
              filter: "blur(18px)",
              pointerEvents: "none",
            }}
          />
          <div style={{ position: "absolute", left: "50%", top: 24, transform: "translateX(-50%)", background: "#0B1020", color: "#F5F0E8", fontFamily: "JetBrains Mono, monospace", fontSize: 11, padding: "6px 12px", borderRadius: 999, border: "1px solid rgba(255,255,255,0.12)" }}>CUT 4 · FEATHERED SPLIT 羽化并列（参考图）</div>
        </AbsoluteFill>
      )}

      {cut === 4 && (
        <AbsoluteFill style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1.6, position: "relative" }}>
            <Placeholder label="上 · 全宽大图" sub="TOP 62% · 占满" from="#0F162E" to="#1A2440" dark />
            <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", textAlign: "center" }}>
              <div style={{ fontFamily: "Noto Serif SC, serif", fontSize: 96, fontWeight: 900, color: "#FFFFFF", lineHeight: 1 }}>五年翻 24 倍</div>
              <div style={{ marginTop: 10, display: "inline-block", background: "#FFD21A", color: "#0B1020", padding: "8px 16px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontWeight: 800 }}>58% CAGR</div>
            </div>
          </div>
          <div style={{ flex: 0.7, display: "flex" }}>
            <div style={{ flex: 1, position: "relative" }}><Placeholder label="下左 · 数据" sub="BOTTOM LEFT" from="#1A1F3A" to="#0F1428" dark /></div>
            <div style={{ flex: 1, position: "relative" }}><Placeholder label="下右 · 实验室" sub="BOTTOM RIGHT" from="#0A1F1A" to="#143328" dark /></div>
          </div>
          <div style={{ position: "absolute", right: 24, top: 24, background: "rgba(255,255,255,0.92)", color: "#0B1020", fontFamily: "JetBrains Mono, monospace", fontSize: 11, padding: "6px 12px", borderRadius: 999 }}>CUT 5 · 上下L型 + 底部双并列</div>
        </AbsoluteFill>
      )}

      {cut === 5 && (
        <AbsoluteFill style={{ display: "flex" }}>
          <div style={{ flex: 1, position: "relative", transform: `translateX(${interpolate(frame % 68, [0, 68], [40, 0])}px)` }}>
            <Placeholder label="推入 · 左图先满屏" sub="PUSH FROM RIGHT" from="#0A1228" to="#162A5A" dark />
          </div>
          <div style={{ width: `${interpolate(frame % 68, [0, 20], [0, 38], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}%`, position: "relative", overflow: "hidden", borderLeft: "2px solid #FFFFFF" }}>
            <Placeholder label="右 · 新图推入 38%" sub="REVEAL" from="#F5F0E8" to="#E8E0D0" />
          </div>
          <div style={{ position: "absolute", left: "50%", top: 24, transform: "translateX(-50%)", background: "#FFFFFF", color: "#0B1020", fontFamily: "JetBrains Mono, monospace", fontSize: 11, padding: "6px 12px", borderRadius: 999 }}>CUT 6 · 推入并列 Push 62/38</div>
        </AbsoluteFill>
      )}

      {cut === 6 && (
        <AbsoluteFill style={{ display: "flex", gap: 12, padding: 12, background: "#070A14" }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ flex: 1, position: "relative", borderRadius: 14, overflow: "hidden", transform: `translateY(${i * 12}px)` }}>
              <Placeholder label={`三栏 · ${i + 1}/3`} sub="TRIPTYCH" from={i === 1 ? "#1A2A5A" : "#0F1B3A"} to={i === 1 ? "#2A3A7A" : "#0A1228"} dark />
              <div style={{ position: "absolute", left: 16, bottom: 16, background: "rgba(0,0,0,0.52)", padding: "6px 10px", borderRadius: 8, color: "#FFFFFF", fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>COL {i + 1}</div>
            </div>
          ))}
          <div style={{ position: "absolute", left: "50%", top: 24, transform: "translateX(-50%)", background: "#4A7DFF", color: "#FFFFFF", fontFamily: "JetBrains Mono, monospace", fontSize: 11, padding: "6px 12px", borderRadius: 999 }}>CUT 7 · 三栏并列 Triptych</div>
        </AbsoluteFill>
      )}

      {cut === 7 && (
        <AbsoluteFill>
          <Placeholder label="全屏占位 · 结尾全景" sub="FULL · 叠加数据卡" from="#0B1020" to="#141A32" dark />
          <div style={{ position: "absolute", left: 32, top: 32, right: 32, bottom: 32, border: "1px solid rgba(255,255,255,0.12)", borderRadius: 18, pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: 48, bottom: 48, background: "linear-gradient(180deg, rgba(26,36,90,0.96), rgba(14,20,48,0.96))", border: "1px solid rgba(120,150,210,0.22)", borderRadius: 16, padding: "18px 22px", display: "flex", gap: 18, alignItems: "center" }}>
            <div style={{ width: 64, height: 64, borderRadius: 999, background: "#FFD21A", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "JetBrains Mono, monospace", fontWeight: 900, fontSize: 22, color: "#0B1020" }}>290</div>
            <div>
              <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 13, color: "rgba(220,225,245,0.72)" }}>2026 · 亿美元</div>
              <div style={{ fontFamily: "Noto Sans SC, sans-serif", fontSize: 16, fontWeight: 800, color: "#FFFFFF" }}>较 2020 年 12 亿 · 24×</div>
            </div>
          </div>
          <div style={{ position: "absolute", right: 48, top: 48, background: "rgba(255,255,255,0.08)", padding: "8px 14px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11, color: "#FFFFFF" }}>CUT 8 · FULL + 浮动卡 Overlay</div>
        </AbsoluteFill>
      )}

      {/* 白闪 */}
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: hit * 0.1, pointerEvents: "none" }} />

      {/* 钩子 */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "44%",
          width: 1400,
          marginLeft: -700,
          textAlign: "center",
          opacity: interpolate(frame, [0, 28, 130, 160], [0, 1, 1, 0]),
          transform: `translateY(${interpolate(frame, [0, 160], [18, 0])}px)`,
        }}
      >
        <div style={{ fontFamily: "Noto Serif SC, serif", fontSize: 68, fontWeight: 900, color: "#F5F0E8" }}>五年，发生了什么？</div>
        <div style={{ marginTop: 8, fontFamily: "JetBrains Mono, monospace", fontSize: 13, letterSpacing: 2, color: "rgba(200,210,230,0.72)" }}>WHAT HAPPENED IN 5 YEARS?</div>
      </div>

      {/* 定版 */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 1600,
          marginLeft: -800,
          marginTop: -160,
          textAlign: "center",
          opacity: titleIn,
          transform: `translateY(${interpolate(titleIn, [0, 1], [20, 0])}px)`,
        }}
      >
        <div style={{ display: "inline-flex", padding: "8px 18px", borderRadius: 999, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(140,150,190,0.18)", fontFamily: "JetBrains Mono, monospace", fontSize: 13, letterSpacing: 1.6, color: "rgba(220,225,245,0.72)" }}>
          KNOWLEDGE MONTAGE · 全屏多样布局
        </div>
        <div style={{ marginTop: 16, fontFamily: "Noto Serif SC, serif", fontSize: 84, fontWeight: 900, color: "#F5F0E8", lineHeight: 1 }}>生成式 AI 的五年狂飙</div>
        <div style={{ marginTop: 14, fontFamily: "Noto Sans SC, sans-serif", fontSize: 18, color: "rgba(200,210,230,0.72)" }}>8 种全屏分屏 · 占位图可一键替换实拍</div>
      </div>

      {/* 音效层 */}
      {/* 快剪段开始：第 1 切硬切入（160 帧起每 67.5 帧一切） */}
      <音效 文件="01转场/whoosh-01.wav" 帧={160} 音量={0.35} />
      {/* 第一次节拍白闪（每 68 帧节奏点，只配首次） */}
      <音效 文件="02冲击/impact-01.wav" 帧={204} 音量={0.5} />
      {/* CUT 6 推入并列：右图从 0 推开至 38% 的推动瞬间（544 帧起真实推入动作） */}
      <音效 文件="01转场/whoosh-04.wav" 帧={544} 音量={0.3} />
      {/* 快剪结束，定版大标题砸落 */}
      <音效 文件="02冲击/impact-02.wav" 帧={700} 音量={0.6} />
    </AbsoluteFill>
  );
};
