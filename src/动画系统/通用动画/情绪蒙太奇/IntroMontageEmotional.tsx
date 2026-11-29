import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, staticFile, interpolate, useCurrentFrame } from "remotion";

// 音效辅助
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

// 情绪类全屏占位快剪 15s 900f 2K 60fps — 多样全屏分屏
export const INTRO_EMOTIONAL_FRAMES = 900;

const Placeholder: React.FC<{ label: string; sub?: string; from: string; to: string }> = ({ label, sub, from, to }) => (
  <AbsoluteFill style={{ background: `linear-gradient(135deg, ${from}, ${to})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
    <div style={{ fontFamily: "JetBrains Mono, monospace", fontSize: 14, letterSpacing: 2, color: "rgba(255,255,255,0.62)", fontWeight: 700 }}>PLACEHOLDER</div>
    <div style={{ marginTop: 10, fontFamily: "Noto Sans SC, sans-serif", fontSize: 42, fontWeight: 900, color: "#FFFFFF", textAlign: "center" }}>{label}</div>
    {sub && <div style={{ marginTop: 8, fontFamily: "JetBrains Mono, monospace", fontSize: 12, color: "rgba(255,255,255,0.62)" }}>{sub}</div>}
  </AbsoluteFill>
);

export const IntroMontageEmotional: React.FC = () => {
  const frame = useCurrentFrame();
  const cut = Math.floor(interpolate(frame, [150, 700], [0, 10], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const hit = frame >= 150 && frame < 700 && frame % 36 < 3 ? 1 : 0;
  const titleIn = interpolate(frame, [700, 740], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });

  return (
    <AbsoluteFill style={{ background: "#0F0814", overflow: "hidden" }}>
      {/* 10 切全屏 */}
      {cut === 0 && (
        <AbsoluteFill>
          <Placeholder label="全屏人脸特写" sub="FULL · 慢放 0.7x" from="#2A1438" to="#6A1A3A" />
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 180, height: 180, marginLeft: -90, marginTop: -90, borderRadius: 999, border: "3px solid rgba(255,255,255,0.9)", boxShadow: "0 0 28px rgba(255,77,138,0.42)" }} />
          <div style={{ position: "absolute", left: 40, bottom: 40, background: "rgba(0,0,0,0.42)", padding: "8px 12px", borderRadius: 999, color: "#FFFFFF", fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 1 · FULL FACE</div>
        </AbsoluteFill>
      )}

      {cut === 1 && (
        <AbsoluteFill style={{ display: "flex" }}>
          <div style={{ flex: 1, position: "relative" }}><Placeholder label="左 · 街头快放" sub="LEFT 58%" from="#1A0F1E" to="#2A1438" /></div>
          <div style={{ flex: 0.72, position: "relative", borderLeft: "2px solid #FFFFFF" }}><Placeholder label="右 · 夜景车流" sub="RIGHT 42% · 2.8x" from="#0F1428" to="#1A2A4A" /></div>
          <div style={{ position: "absolute", left: "50%", top: 24, transform: "translateX(-50%)", background: "#FF4D8A", color: "#FFFFFF", padding: "6px 12px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 2 · 左右并列 58/42</div>
        </AbsoluteFill>
      )}

      {cut === 2 && (
        <AbsoluteFill>
          <Placeholder label="全屏占位 · 气泡弹入" sub="FULL · 白底气泡" from="#F5F0E8" to="#FFFFFF" />
          <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -220, marginTop: -48, background: "#FFFFFF", color: "#1A0A14", fontFamily: "Noto Sans SC, sans-serif", fontSize: 44, fontWeight: 900, padding: "16px 24px", borderRadius: 18, boxShadow: "0 12px 28px rgba(0,0,0,0.22)", transform: "rotate(-4deg)" }}>
            真的假的？！
            <div style={{ position: "absolute", left: 28, bottom: -10, width: 18, height: 18, background: "#FFFFFF", transform: "rotate(45deg)" }} />
          </div>
          <div style={{ position: "absolute", right: 32, top: 24, background: "#1A0A14", color: "#FFFFFF", padding: "6px 12px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 3 · FULL + 气泡 Overlay</div>
        </AbsoluteFill>
      )}

      {cut === 3 && (
        <AbsoluteFill style={{ display: "flex" }}>
          <div style={{ flex: 1, position: "relative" }}>
            <Placeholder label="左 · 深底狂飙" sub="DARK" from="#070A14" to="#0F1B3A" />
            <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", textAlign: "center" }}>
              <div style={{ fontFamily: "Noto Sans SC, sans-serif", fontSize: 96, fontWeight: 900, color: "#FFFFFF" }}>狂飙</div>
              <div style={{ display: "inline-block", background: "#FFD21A", color: "#1A0A14", padding: "6px 14px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontWeight: 800 }}>SURGING</div>
            </div>
          </div>
          <div style={{ flex: 1, position: "relative", background: "#F5F0E8" }}>
            <Placeholder label="右 · 浅底文档高亮" sub="LIGHT · $3.2M/day" from="#F5F0E8" to="#E8E0D0" />
            <div style={{ position: "absolute", left: 24, top: "38%", right: 24, fontFamily: "Noto Serif SC, serif", fontSize: 15, lineHeight: 1.6 }}>exceeding <span style={{ background: "#FFD21A", padding: "2px 6px" }}>$3.2 million per day</span></div>
          </div>
          <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 200, marginLeft: -100, background: `linear-gradient(90deg, transparent, rgba(7,10,20,0.88) 40%, rgba(245,240,232,0.88) 60%, transparent)`, filter: "blur(16px)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: "50%", top: 24, transform: "translateX(-50%)", background: "#0B1020", color: "#FFFFFF", padding: "6px 12px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 4 · 羽化并列（同参考图）</div>
        </AbsoluteFill>
      )}

      {cut === 4 && (
        <AbsoluteFill style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1.4, position: "relative" }}><Placeholder label="上 · 城市夜景全宽" sub="TOP 64% · 速度斜坡" from="#0F1428" to="#1E1438" /></div>
          <div style={{ flex: 0.6, display: "flex", gap: 12, padding: 12, background: "#0F0814" }}>
            <div style={{ flex: 1, position: "relative", borderRadius: 12, overflow: "hidden" }}><Placeholder label="下左 · 人群" sub="BOTTOM LEFT" from="#2A1438" to="#4A1A3A" /></div>
            <div style={{ flex: 1, position: "relative", borderRadius: 12, overflow: "hidden" }}><Placeholder label="下右 · 波形" sub="BOTTOM RIGHT" from="#0A1F1A" to="#143328" /></div>
          </div>
          <div style={{ position: "absolute", right: 24, top: 24, background: "#FFFFFF", color: "#0B1020", padding: "6px 12px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 5 · 上下L + 双底</div>
        </AbsoluteFill>
      )}

      {cut === 5 && (
        <AbsoluteFill>
          <Placeholder label="全屏手写便签" sub="FULL · 手写抖动" from="#FFFFFF" to="#F5F0E8" />
          <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -260, marginTop: -56, background: "#FFFFFF", padding: "18px 24px", borderRadius: 4, boxShadow: "0 12px 28px rgba(0,0,0,0.22)", fontFamily: "Noto Sans SC, sans-serif", fontSize: 32, fontWeight: 700, color: "#1A0A14", transform: "rotate(-5deg)" }}>手写：这也太离谱了！</div>
          <div style={{ position: "absolute", left: 40, bottom: 40, background: "rgba(0,0,0,0.72)", color: "#FFFFFF", padding: "6px 12px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 6 · FULL 手写</div>
        </AbsoluteFill>
      )}

      {cut === 6 && (
        <AbsoluteFill style={{ display: "flex", gap: 12, padding: 12, background: "#0F0814" }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ flex: 1, position: "relative", borderRadius: 14, overflow: "hidden" }}>
              <Placeholder label={`三栏 ${i + 1}/3 · 故障`} sub="TRIPTYCH + Glitch" from={i === 1 ? "#FF4D8A" : "#1A0F2E"} to={i === 1 ? "#FF8A6A" : "#0F0814"} />
              {i === 1 && <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(0deg, transparent 0 2px, rgba(255,77,138,0.18) 2px 3px)` }} />}
            </div>
          ))}
          <div style={{ position: "absolute", left: "50%", top: 24, transform: "translateX(-50%)", background: "#FF4D8A", color: "#FFFFFF", padding: "6px 12px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 7 · 三栏并列</div>
        </AbsoluteFill>
      )}

      {cut === 7 && (
        <AbsoluteFill style={{ display: "flex" }}>
          <div style={{ width: "62%", position: "relative" }}><Placeholder label="推入 · 左图先满屏" sub="LEFT 62% · 先占满" from="#0A1228" to="#1A2A5A" /></div>
          <div style={{ flex: 1, position: "relative", borderLeft: "2px solid #FFFFFF", transform: `translateX(${interpolate(frame % 36, [0, 36], [40, 0])}px)` }}><Placeholder label="右 · 新图推入 38%" sub="RIGHT PUSH" from="#F5F0E8" to="#E8E0D0" /></div>
          <div style={{ position: "absolute", left: "50%", top: 24, transform: "translateX(-50%)", background: "#FFFFFF", color: "#0B1020", padding: "6px 12px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 8 · 推入并列 62/38</div>
        </AbsoluteFill>
      )}

      {cut === 8 && (
        <AbsoluteFill>
          <Placeholder label="全屏占位 · 人群合影" sub="FULL · 5头像并排" from="#1A0F2E" to="#0F0814" />
          <div style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -220, marginTop: -40, display: "flex", gap: 10 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} style={{ width: 84, height: 84, borderRadius: 999, background: `rgba(255,77,138,${0.52 + i * 0.08})`, border: "3px solid #FFFFFF" }} />
            ))}
          </div>
          <div style={{ position: "absolute", left: 40, bottom: 40, background: "rgba(0,0,0,0.42)", padding: "8px 12px", borderRadius: 999, color: "#FFFFFF", fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 9 · FULL 人群</div>
        </AbsoluteFill>
      )}

      {cut === 9 && (
        <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "#FFD21A" }}>
          <div style={{ background: "#1A0A14", color: "#FFD21A", fontFamily: "Noto Sans SC, sans-serif", fontSize: 48, fontWeight: 900, padding: "18px 28px", borderRadius: 14 }}>本期揭秘 → 290 亿美元怎么来的</div>
          <div style={{ position: "absolute", left: 40, bottom: 40, background: "#1A0A14", color: "#FFFFFF", padding: "6px 12px", borderRadius: 999, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>CUT 10 · FULL 黄底定格</div>
        </AbsoluteFill>
      )}

      <AbsoluteFill style={{ background: "#FFFFFF", opacity: hit * 0.12, pointerEvents: "none" }} />

      <div style={{ position: "absolute", left: "50%", top: "44%", width: 1400, marginLeft: -700, textAlign: "center", opacity: interpolate(frame, [0, 24, 120, 150], [0, 1, 1, 0]) }}>
        <div style={{ fontFamily: "Noto Sans SC, sans-serif", fontSize: 68, fontWeight: 900, color: "#FFFFFF", textShadow: "0 0 24px rgba(255,77,138,0.42)" }}>你敢信吗？</div>
      </div>

      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 1600,
          marginLeft: -800,
          marginTop: -150,
          textAlign: "center",
          opacity: titleIn,
          transform: `translateY(${interpolate(titleIn, [0, 1], [20, 0])}px)`,
        }}
      >
        <div style={{ display: "inline-flex", padding: "8px 18px", borderRadius: 999, background: "rgba(255,77,138,0.14)", border: "1px solid rgba(255,77,138,0.28)", fontFamily: "JetBrains Mono, monospace", fontSize: 13, letterSpacing: 1.6, color: "rgba(255,210,230,0.82)" }}>
          EMOTIONAL MONTAGE · 全屏多样布局
        </div>
        <div style={{ marginTop: 14, fontFamily: "Noto Sans SC, sans-serif", fontSize: 78, fontWeight: 900, color: "#FFFFFF", lineHeight: 1 }}>一路狂飙到了 290 亿！</div>
        <div style={{ marginTop: 12, fontFamily: "JetBrains Mono, monospace", fontSize: 15, color: "rgba(255,210,230,0.72)" }}>10 种全屏分屏 · 占位图可一键替换实拍</div>
      </div>

      {/* 音效层 */}
      {/* 快剪段开始：第 1 切硬切入（150 帧起每 55 帧一切） */}
      <音效 文件="01转场/whoosh-01.wav" 帧={150} 音量={0.35} />
      {/* 第一次节拍白闪（每 36 帧节奏点，只配首次） */}
      <音效 文件="02冲击/impact-01.wav" 帧={180} 音量={0.5} />
      {/* CUT 3 白底气泡 overlay 弹入（"真的假的？！"） */}
      <音效 文件="03弹跳/pop-01.wav" 帧={260} 音量={0.35} />
      {/* CUT 8 推入并列：右图滑动推入（540 帧起 40px→0 推入动作） */}
      <音效 文件="01转场/whoosh-04.wav" 帧={540} 音量={0.3} />
      {/* 快剪结束，定版大标题砸落 */}
      <音效 文件="02冲击/impact-02.wav" 帧={700} 音量={0.6} />
    </AbsoluteFill>
  );
};
