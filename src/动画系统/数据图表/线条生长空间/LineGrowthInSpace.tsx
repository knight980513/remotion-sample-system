import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, Audio, Sequence, staticFile } from "remotion";

// 音效辅助：在指定全局帧播放音效库中的文件（不动动画逻辑）
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

// 全新重写：无卡片、米黄、斜视、3D 文字同空间
// 不复用旧文件逻辑

export const LINE_GROWTH_IN_SPACE_FRAMES = 840; // 14s @60fps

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

const W = 1680;
const H = 620;
const PAD_T = 48;
const PAD_B = 56;

const ACCENT = "#8B1A0A";
const BEIGE_BG = "#F7F1DF";
const BEIGE_FLOOR = "#EDE6D6";
const INK = "#000000";

export const LineGrowthInSpace: React.FC<{
  data?: Pt[];
  title?: string;
  unit?: string;
  finaleTitle?: string;
  finaleDesc?: string;
}> = ({
  data = DATA,
  title = "生成式 AI 市场规模",
  unit = "亿美元",
  finaleTitle = "五年间，规模翻了 24 倍",
  finaleDesc = "这条线没有卡片承载，它直接在米黄色的空间里生长",
}) => {
  const frame = useCurrentFrame();
  const n = data.length;
  const maxV = Math.max(...data.map((d) => d.value)) * 1.08;

  const xAt = (i: number) => (i / (n - 1)) * W;
  // 非线性映射：抬高低值，避免早期贴底呈直线（幂 0.58 放大早期斜率）
  const yAt = (v: number) => {
    const norm = Math.max(0, v / maxV);
    const shaped = Math.pow(norm, 0.58);
    return PAD_T + (1 - shaped) * (H - PAD_T - PAD_B);
  };

  const pts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.value), v: d.value, label: d.label }));
  const dPath = `M ${pts[0].x} ${pts[0].y} ` + pts.slice(1).map((p) => `L ${p.x} ${p.y}`).join(" ");

  const grow = interpolate(frame, [10, 560], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 0.06, 0.14, 1),
  });

  const tipF = grow * (n - 1);
  const tipIdx = Math.floor(tipF);
  const tipT = tipF - tipIdx;
  const tipX = interpolate(tipF, [0, n - 1], [xAt(0), xAt(n - 1)]);
  const tipV = tipIdx >= n - 1 ? data[n - 1].value : data[tipIdx].value + (data[tipIdx + 1].value - data[tipIdx].value) * tipT;
  const tipY = yAt(tipV);

  const tipXWorld = tipX - W / 2;
  const tipYWorld = tipY - H / 2;

  // 两段式镜头：先正面拉远展示全貌，再推向尽头聚焦
  const rawCamX = -tipXWorld * 0.92;
  const rawCamZ = interpolate(grow, [0, 1], [240, 40], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const focusPhase = interpolate(frame, [520, 740], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.33, 0, 0.67, 1) });
  // 正面拉远阶段：Z=-260 拉远露全貌；聚焦阶段：跟随 tip 推近
  const camX = interpolate(focusPhase, [0, 1], [0, rawCamX]);
  const camZ = interpolate(focusPhase, [0, 1], [-260, rawCamZ - 70]);
  const camRotX = interpolate(focusPhase, [0, 1], [18, 26]);
  const camRotY = interpolate(focusPhase, [0, 1], [6, interpolate(rawCamX, [-760, 760], [16, -14])]);
  const camRotZ = interpolate(focusPhase, [0, 1], [0, -1.1]);

  const finaleStart = 660;
  const p = spring({ frame: frame - finaleStart, fps: 60, config: { damping: 18, stiffness: 92 } });
  const finOpacity = interpolate(frame, [finaleStart, finaleStart + 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const finY = interpolate(p, [0, 1], [24, 0]);

  const len = 1860;
  const off = (1 - grow) * len;
  const LINE_Y = -240;

  return (
    <AbsoluteFill style={{ background: BEIGE_BG, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(1300px 720px at 50% 0%, #FFFDf2 0%, ${BEIGE_BG} 58%, ${BEIGE_FLOOR} 100%)` }} />

      <div
        style={{
          width: "100%",
          height: "100%",
          perspective: "880px",
          perspectiveOrigin: "50% 42%",
          transformStyle: "preserve-3d",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            transformStyle: "preserve-3d",
            transform: `rotateX(${camRotX}deg) rotateY(${camRotY}deg) rotateZ(${camRotZ}deg) translate3d(${camX}px, 14px, ${camZ}px)`,
          }}
        >
          {/* 地板：加粗、与折线区分 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "68%",
              width: 3600,
              height: 3000,
              marginLeft: -1800,
              marginTop: -1500,
              transform: "rotateX(90deg) translateZ(-96px)",
              backgroundColor: "#E8DCC2",
              border: "1px solid rgba(90,60,30,0.14)",
              backgroundImage:
                "linear-gradient(rgba(139,110,70,0.22) 1.6px, transparent 1.6px), linear-gradient(90deg, rgba(139,110,70,0.22) 1.6px, transparent 1.6px)",
              backgroundSize: "130px 130px",
              boxShadow: "0 0 120px rgba(60,40,20,0.09) inset",
            }}
          />
          {/* 侧墙微光：增加包围感 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 3600,
              height: 600,
              marginLeft: -1800,
              transform: "rotateY(90deg) translateZ(1800px) translateY(80px)",
              background: "linear-gradient(180deg, rgba(60,40,20,0.04), transparent)",
              opacity: 0.6,
            }}
          />

          {/* 折线：无卡片，直接悬浮，Z 前移 90，投影与立柱强化凌空感 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: W,
              height: H,
              marginLeft: -W / 2,
              marginTop: -H / 2,
              transform: `translate3d(0, ${LINE_Y}px, 90px)`,
              transformStyle: "preserve-3d",
              filter: "drop-shadow(0 28px 22px rgba(40,30,20,0.16)) drop-shadow(0 6px 10px rgba(40,30,20,0.12))",
            }}
          >
            {/* 标题：从第一帧即存在 */}
            <div
              style={{
                position: "absolute",
                left: 0,
                top: -42,
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 13,
                letterSpacing: 1.6,
                color: "rgba(20,15,10,0.78)",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: 999, background: ACCENT, display: "inline-block" }} />
              {title} · {unit}
              <span style={{ opacity: 0.45, fontWeight: 500, letterSpacing: 1 }}>GLOBAL GENERATIVE AI MARKET</span>
            </div>
            {/* 极简轴线：仅保留底轴和一根中线，删虚线/多余竖线 */}
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
              {[0, 0.5, 1].map((t) => {
                const y = PAD_T + t * (H - PAD_T - PAD_B);
                const vLabel = Math.round(maxV * (1 - t));
                const isBottom = t === 1;
                return (
                  <g key={t}>
                    <line x1={0} x2={W} y1={y} y2={y} stroke={isBottom ? "rgba(20,15,10,0.32)" : "rgba(20,15,10,0.14)"} strokeWidth={isBottom ? 1.6 : 1} />
                    <text x={-14} y={y + 5} textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize={14} fill="rgba(20,15,10,0.72)" fontWeight={700}>
                      {vLabel}
                    </text>
                  </g>
                );
              })}
            </svg>

            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <path d={dPath} fill="none" stroke={INK} strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: len, strokeDashoffset: off }} />
              <path d={dPath} fill="none" stroke={ACCENT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: len, strokeDashoffset: off }} />
              {pts.map((pt, i) => {
                const prog = grow * (n - 1) - i;
                if (prog < -0.18) return null;
                const appear = prog > 0.12 ? 1 : interpolate(prog, [-0.18, 0.12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
                const isTip = i === tipIdx && tipT < 0.88 && grow < 0.997;
                return (
                  <g key={i} opacity={appear}>
                    <circle cx={pt.x} cy={pt.y} r={isTip ? 8.5 : 5.6} fill="#FFFDf2" stroke={isTip ? ACCENT : INK} strokeWidth={isTip ? 2.5 : 1.7} />
                    <circle cx={pt.x} cy={pt.y} r={2.3} fill={isTip ? ACCENT : INK} />
                  </g>
                );
              })}
            </svg>

            {pts.map((pt, i) => {
              const prog = grow * (n - 1) - i;
              if (prog < 0.2) return null;
              const isTip = i === tipIdx;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: pt.x,
                    top: pt.y - 38,
                    transform: "translate(-50%, -100%)",
                    background: isTip ? ACCENT : INK,
                    color: "#fff",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 14,
                    fontWeight: 800,
                    padding: "5px 10px",
                    borderRadius: 999,
                    opacity: interpolate(prog, [0.2, 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                  }}
                >
                  {pt.v}
                </div>
              );
            })}

            {pts.map((pt) => (
              <div
                key={pt.label}
                style={{
                  position: "absolute",
                  left: pt.x,
                  top: H - 14,
                  transform: "translateX(-50%)",
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 14,
                  fontWeight: 700,
                  color: "rgba(40,30,20,0.72)",
                }}
              >
                {pt.label}
              </div>
            ))}

            <div
              style={{
                position: "absolute",
                left: tipX,
                top: tipY,
                width: 14,
                height: 14,
                marginLeft: -7,
                marginTop: -7,
                borderRadius: 999,
                background: ACCENT,
                border: "2px solid #FFFDf2",
                boxShadow: "0 2px 10px rgba(0,0,0,0.28)",
                opacity: grow > 0.01 && grow < 0.998 ? 1 : 0,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: tipX,
                top: tipY,
                width: 1,
                height: 78,
                background: ACCENT,
                opacity: grow > 0.01 && grow < 0.998 ? 0.38 : 0,
              }}
            />
            {/* 尽头 3D 纯文字：加大加长，从远处飞来 */}
            <div
              style={{
                position: "absolute",
                left: tipX + 24,
                top: tipY - 78,
                transform: `translateY(-50%) translateZ(${interpolate(finOpacity, [0, 1], [-320, 0])}px) scale(${interpolate(finOpacity, [0, 1], [0.78, 1])})`,
                fontFamily: "Noto Serif SC, serif",
                fontSize: 34,
                fontWeight: 900,
                color: INK,
                whiteSpace: "nowrap",
                letterSpacing: -0.3,
                opacity: finOpacity,
                filter: `blur(${interpolate(finOpacity, [0, 1], [6, 0])}px)`,
              }}
            >
              终点 {pts[pts.length - 1].label} · {pts[pts.length - 1].v} 亿美元 · 累计增长 24 倍 · 年复合约 58%
            </div>
          </div>

          {/* 3D 文字：24 倍标题首帧即存在，仅尽头标签为终章 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              transform: `translate3d(0, ${LINE_Y - 220}px, 80px)`,
              transformStyle: "preserve-3d",
              opacity: 1,
            }}
          >
            <div
              style={{
                transform: `translate(-50%, -50%)`,
                textAlign: "center",
                width: 860,
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  gap: 8,
                  alignItems: "center",
                  background: "rgba(40,30,20,0.06)",
                  border: "1px solid rgba(40,30,20,0.1)",
                  padding: "8px 16px",
                  borderRadius: 999,
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 12,
                  letterSpacing: 2,
                  color: "rgba(40,30,20,0.8)",
                  fontWeight: 700,
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: 999, background: ACCENT, display: "inline-block" }} /> 空间中的解读 · IN-SPACE
              </div>
              <div style={{ marginTop: 16, fontFamily: "Noto Serif SC, serif", fontSize: 64, fontWeight: 900, color: INK, lineHeight: 1.06, padding: "0 12px" }}>{finaleTitle}</div>
              <div style={{ marginTop: 14, fontFamily: "Noto Sans SC, sans-serif", fontSize: 18, color: "rgba(40,30,20,0.7)", lineHeight: 1.65, padding: "0 16px" }}>{finaleDesc}</div>
            </div>
          </div>

          {pts.map((pt, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 1,
                height: 140,
                marginLeft: pt.x - W / 2,
                transform: `translate3d(0, ${LINE_Y + 70}px, 0)`,
                background: i <= tipIdx ? "rgba(60,40,20,0.14)" : "rgba(60,40,20,0.04)",
                boxShadow: i <= tipIdx ? "0 0 8px rgba(60,40,20,0.08)" : "none",
              }}
            />
          ))}
        </div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(900px 560px at 50% 40%, transparent 62%, rgba(60,40,20,0.06) 100%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", top: 28, left: 32, fontFamily: "JetBrains Mono, monospace", fontSize: 10, letterSpacing: 2.4, color: "rgba(40,30,20,0.42)" }}>
        3D IN-SPACE · 米黄 · 斜视跟随
      </div>

      {/* 折线起笔，生长开始（grow 起点=10，细长元素划线） */}
      <音效 文件="01转场/whoosh-03.wav" 帧={10} 音量={0.3} />
      {/* 折线生长完成抵达 2026 终点（grow 终点=560，tip 光点隐去） */}
      <音效 文件="09电子/success.wav" 帧={560} 音量={0.35} />
      {/* 尽头数据文字"终点 2026 · 290亿美元…"从远处 3D 飞入（finaleStart=660） */}
      <音效 文件="01转场/whoosh-01.wav" 帧={660} 音量={0.3} />
    </AbsoluteFill>
  );
};
