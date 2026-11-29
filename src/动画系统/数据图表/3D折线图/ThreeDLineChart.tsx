import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  spring,
  Easing,
  Audio,
  Sequence,
  staticFile,
} from "remotion";

// 音效辅助：在指定全局帧播放音效库中的文件（不动动画逻辑）
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

/**
 * ThreeDLineChart — 60fps
 * 全空间 3D 透视：地板网格 + 悬浮图表板，
 * 折线从头生长，镜头跟随 tip 推进，终章定格揭示。
 *
 * 设计重做（去蓝、精简、加强透视）：
 * - 配色：近黑底 #09090A + 象牙纸 #FFFBF0 + 墨线 #111 + 砖红强调 #C63A22，删掉所有青蓝蒙版
 * - 透视：perspective 680px + rotateX 38°→26°，近大远小更显著
 * - 删掉星点/蓝光带/蓝进度条/多余深度尺，仅保留单层地板网格 + 单张图表卡
 */

export const THREE_D_CHART_TOTAL_FRAMES = 840; // 14s @60fps

type Datum = { label: string; value: number };

const DEFAULT_DATA: Datum[] = [
  { label: "2020", value: 12 },
  { label: "2021", value: 19 },
  { label: "2022", value: 33 },
  { label: "2023", value: 67 },
  { label: "2024", value: 112 },
  { label: "2025", value: 184 },
  { label: "2026", value: 290 },
];

const CHART_W = 1580;
const CHART_H = 460;
const CHART_PAD_L = 72;
const CHART_PAD_R = 56;
const CHART_PAD_T = 56;
const CHART_PAD_B = 52;

const WORLD_DEPTH = 2400;
const WORLD_WIDTH = 2000;

export const ThreeDLineChart: React.FC<{
  data?: Datum[];
  title?: string;
  subtitle?: string;
  unit?: string;
  accent?: string;
  finaleTitle?: string;
  finaleDesc?: string;
}> = ({
  data = DEFAULT_DATA,
  title = "生成式 AI 市场规模",
  subtitle = "GLOBAL GENERATIVE AI MARKET",
  unit = "亿美元",
  accent = "#C63A22",
  finaleTitle = "五年间，规模翻了 24 倍",
  finaleDesc = "从内容工具到生产力基础设施，生成式 AI 已成为最陡峭的增长曲线",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const n = data.length;
  const maxVal = Math.max(...data.map((d) => d.value)) * 1.1;
  const minVal = 0;

  const xAt = (i: number) =>
    CHART_PAD_L + (i / (n - 1)) * (CHART_W - CHART_PAD_L - CHART_PAD_R);
  const yAt = (v: number) =>
    CHART_PAD_T + (1 - (v - minVal) / (maxVal - minVal)) * (CHART_H - CHART_PAD_T - CHART_PAD_B);

  // 直线段（非贝塞尔）——保证红点探头与路径严格重合，不会出现"线走完中轴还在路上"
  const pathD = React.useMemo(() => {
    const pts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.value) }));
    if (pts.length < 2) return "";
    return `M ${pts[0].x} ${pts[0].y} ` + pts.slice(1).map((p) => `L ${p.x} ${p.y}`).join(" ");
  }, [data]);

  // 60fps 时序：生长 56→676 帧，终章 684 帧起
  const GROW_START = 56;
  const GROW_END = 676;
  const growRaw = interpolate(frame, [GROW_START, GROW_END], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 0.05, 0.15, 1),
  });

  const tipIndexFloat = growRaw * (n - 1);
  const tipIndex = Math.floor(tipIndexFloat);
  const tipT = tipIndexFloat - tipIndex;

  const tipXWorld = interpolate(
    tipIndexFloat,
    [0, n - 1],
    [xAt(0) - CHART_W / 2, xAt(n - 1) - CHART_W / 2]
  );
  const tipVal =
    tipIndex >= n - 1
      ? data[n - 1].value
      : data[tipIndex].value + (data[tipIndex + 1].value - data[tipIndex].value) * tipT;
  const tipYWorld = -(CHART_H / 2 - yAt(tipVal) + 10);

  // 镜头：跟随 tip，透视更强
  const rawCamX = -tipXWorld * 0.82;
  const rawCamZ = interpolate(growRaw, [0, 1], [180, 10], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const settle = interpolate(frame, [664, 780], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const camX = interpolate(settle, [0, 1], [rawCamX, 0]);
  const camZ = interpolate(settle, [0, 1], [rawCamZ, 38]);
  // 加大透视：初始 38°，推进到 26°（更强的近大远小）
  const camRotX = interpolate(growRaw, [0, 1], [38, 26]);
  const camRotY = interpolate(rawCamX, [-620, 620], [-11, 11]);
  const camRotZ = interpolate(frame, [0, 840], [0, -0.5]);

  const finaleStart = 684;
  const finaleP = spring({
    frame: frame - finaleStart,
    fps,
    config: { damping: 18, stiffness: 88, mass: 0.9 },
  });
  const finaleOpacity = interpolate(frame, [finaleStart, finaleStart + 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const finaleY = interpolate(finaleP, [0, 1], [40, 0]);

  const pathLen = 2180;
  const dashOffset = (1 - growRaw) * pathLen;

  return (
    <AbsoluteFill style={{ background: "#09090A", overflow: "hidden" }}>
      {/* 底色：近黑，无蓝 */}
      <AbsoluteFill style={{ background: "#09090A" }} />
      {/* 极淡的暖灰点阵（替代之前的蓝星点），几乎不可见 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.07,
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.9) 1px, transparent 1.4px)",
          backgroundSize: "36px 36px",
        }}
      />

      {/* 3D 舞台：透视加大到 680px */}
      <div
        style={{
          width: "100%",
          height: "100%",
          perspective: "680px",
          perspectiveOrigin: "50% 38%",
          transformStyle: "preserve-3d",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            transformStyle: "preserve-3d",
            transform: `rotateX(${camRotX}deg) rotateY(${camRotY}deg) rotateZ(${camRotZ}deg) translate3d(${camX}px, 18px, ${camZ}px)`,
          }}
        >
          {/* 地板：单层暖灰网格 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "56%",
              width: WORLD_WIDTH + 1000,
              height: WORLD_DEPTH + 2600,
              marginLeft: -(WORLD_WIDTH + 1000) / 2,
              marginTop: -(WORLD_DEPTH + 2600) / 2 + 520,
              transform: "rotateX(90deg) translateZ(-48px)",
              backgroundColor: "#0F0F0F",
              border: "1px solid rgba(255,255,255,0.06)",
              backgroundImage: `
                linear-gradient(rgba(255,255,255,0.09) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255,255,255,0.09) 1px, transparent 1px)
              `,
              backgroundSize: "140px 140px",
              opacity: 0.98,
            }}
          />
          {/* 地平线：极细暖灰线，无蓝光 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 1800,
              height: 1,
              marginLeft: -900,
              transform: `translate3d(0, 88px, ${WORLD_DEPTH + 260}px) rotateX(90deg)`,
              background: "rgba(255,255,255,0.14)",
              opacity: 0.9,
            }}
          />

          {/* 图表卡：象牙纸，无蓝描边 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: CHART_W,
              height: CHART_H,
              marginLeft: -CHART_W / 2,
              marginTop: -CHART_H / 2 + 6,
              transform: "translateZ(0px)",
              background: "#FFFBF0",
              border: "1px solid rgba(17,17,17,0.12)",
              borderRadius: 16,
              boxShadow:
                "0 28px 90px rgba(0,0,0,0.55), 0 1px 0 rgba(255,255,255,0.9) inset",
              overflow: "hidden",
            }}
          >
            {/* 顶部标题 */}
            <div
              style={{
                position: "absolute",
                top: 16,
                left: 22,
                right: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background: accent,
                    display: "inline-block",
                  }}
                />
                <span
                  style={{
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 11,
                    letterSpacing: 2.6,
                    color: "rgba(17,17,17,0.56)",
                    fontWeight: 700,
                  }}
                >
                  {subtitle}
                </span>
              </div>
              <span
                style={{
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 10,
                  letterSpacing: 1.2,
                  color: "rgba(17,17,17,0.52)",
                  background: "rgba(17,17,17,0.06)",
                  padding: "4px 10px",
                  borderRadius: 999,
                  border: "1px solid rgba(17,17,17,0.08)",
                }}
              >
                {title} · {unit}
              </span>
            </div>

            <svg
              width={CHART_W}
              height={CHART_H}
              viewBox={`0 0 ${CHART_W} ${CHART_H}`}
              style={{ position: "absolute", inset: 0, overflow: "visible" }}
            >
              <defs>
                <linearGradient id="lineGrad2" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#111111" />
                  <stop offset="100%" stopColor="#C63A22" />
                </linearGradient>
                <linearGradient id="areaGrad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C63A22" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#C63A22" stopOpacity={0} />
                </linearGradient>
              </defs>

              {Array.from({ length: 5 }).map((_, i) => {
                const y = CHART_PAD_T + (i / 4) * (CHART_H - CHART_PAD_T - CHART_PAD_B);
                const val = Math.round(maxVal - (i / 4) * maxVal);
                return (
                  <g key={i}>
                    <line
                      x1={CHART_PAD_L}
                      x2={CHART_W - CHART_PAD_R}
                      y1={y}
                      y2={y}
                      stroke={i === 4 ? "rgba(17,17,17,0.12)" : "rgba(17,17,17,0.06)"}
                      strokeWidth={1}
                      strokeDasharray={i === 4 ? undefined : "6 10"}
                    />
                    <text
                      x={CHART_PAD_L - 14}
                      y={y + 4}
                      textAnchor="end"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={11}
                      fill="rgba(17,17,17,0.42)"
                      fontWeight={600}
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {data.map((d, i) => {
                const x = xAt(i);
                const active = i <= tipIndex;
                return (
                  <line
                    key={i}
                    x1={x}
                    x2={x}
                    y1={CHART_PAD_T}
                    y2={CHART_H - CHART_PAD_B}
                    stroke={active ? "rgba(17,17,17,0.08)" : "rgba(17,17,17,0.04)"}
                    strokeWidth={1}
                  />
                );
              })}

              {/* 面积 */}
              <path
                d={`${pathD} L ${xAt(n - 1)} ${CHART_H - CHART_PAD_B} L ${xAt(0)} ${CHART_H - CHART_PAD_B} Z`}
                fill="url(#areaGrad2)"
              />
              <rect
                x={xAt(0) + growRaw * (xAt(n - 1) - xAt(0))}
                y={CHART_PAD_T}
                width={CHART_W}
                height={CHART_H}
                fill="#FFFBF0"
              />

              {/* 主折线：墨→砖红 */}
              <path
                d={pathD}
                fill="none"
                stroke="url(#lineGrad2)"
                strokeWidth={4.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  strokeDasharray: pathLen,
                  strokeDashoffset: dashOffset,
                }}
              />

              {data.map((d, i) => {
                const x = xAt(i);
                const y = yAt(d.value);
                const p = growRaw * (n - 1) - i;
                const nodeP = Math.max(0, Math.min(1, p * 1.6));
                const scale = interpolate(nodeP, [0, 1], [0.4, 1]);
                const opa = interpolate(p, [0, 0.2, 1], [0, 1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const isTip = i === tipIndex && tipT < 0.92;
                const isPast = i < tipIndex || (i === tipIndex && tipT > 0.2);
                return (
                  <g key={i} opacity={opa}>
                    <circle
                      cx={x}
                      cy={y}
                      r={isTip ? 9 : 6.5}
                      fill="#FFFBF0"
                      stroke={isPast || isTip ? accent : "rgba(17,17,17,0.35)"}
                      strokeWidth={isTip ? 2.6 : 1.8}
                      style={{ transform: `scale(${scale})`, transformOrigin: `${x}px ${y}px` }}
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r={2.7}
                      fill={isPast ? accent : "rgba(17,17,17,0.9)"}
                      style={{ transform: `scale(${scale})`, transformOrigin: `${x}px ${y}px` }}
                    />
                    {isTip && (
                      <circle
                        cx={x}
                        cy={y}
                        r={14 + Math.sin(frame * 0.22) * 1.6}
                        fill="none"
                        stroke={accent}
                        strokeWidth={1.1}
                        opacity={0.28 + Math.sin(frame * 0.22) * 0.08}
                      />
                    )}
                    {(isPast || isTip) && (
                      <g opacity={interpolate(nodeP, [0, 1], [0, 1])}>
                        <rect
                          x={x - 24}
                          y={y - 28}
                          width={48}
                          height={16}
                          rx={8}
                          fill={isTip ? accent : "#111111"}
                        />
                        <text
                          x={x}
                          y={y - 17.4}
                          textAnchor="middle"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize={10}
                          fontWeight={800}
                          fill="#fff"
                        >
                          {d.value}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {data.map((d, i) => {
                const x = xAt(i);
                const active = i <= tipIndex + 0.3;
                return (
                  <text
                    key={i}
                    x={x}
                    y={CHART_H - 18}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize={11}
                    fontWeight={700}
                    fill={active ? "rgba(17,17,17,0.86)" : "rgba(17,17,17,0.22)"}
                  >
                    {d.label}
                  </text>
                );
              })}
            </svg>

            {/* 扫描线：砖红细线，无光晕 */}
            <div
              style={{
                position: "absolute",
                top: CHART_PAD_T,
                bottom: CHART_PAD_B,
                width: 1,
                left: xAt(0) + growRaw * (xAt(n - 1) - xAt(0)),
                background: accent,
                opacity: growRaw < 0.99 ? 0.9 : 0,
              }}
            />

            <div
              style={{
                position: "absolute",
                bottom: 10,
                right: 16,
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 9,
                letterSpacing: 1,
                color: "rgba(17,17,17,0.36)",
              }}
            >
              SOURCE · 公开市场估算 · 单位 {unit}
            </div>
          </div>

          {/* 跟随光点 */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 14,
              height: 14,
              marginLeft: -7,
              marginTop: -7,
              transform: `translate3d(${tipXWorld}px, ${tipYWorld}px, 0px)`,
              opacity: growRaw > 0.02 ? 1 : 0,
            }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                background: accent,
                border: "2px solid #fff",
                boxShadow: "0 2px 10px rgba(0,0,0,0.22)",
              }}
            />
          </div>
        </div>
      </div>

      {/* 暗角：中性黑，无蓝 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(1100px 700px at 50% 36%, transparent 36%, rgba(0,0,0,0.38) 78%, rgba(0,0,0,0.78) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* HUD */}
      <div
        style={{
          position: "absolute",
          top: 32,
          left: 40,
          right: 40,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 10,
              letterSpacing: 3.5,
              color: "rgba(255,255,255,0.42)",
              fontWeight: 700,
            }}
          >
            3D PERSPECTIVE · CAMERA FOLLOWS TIP
          </div>
          <div
            style={{
              marginTop: 6,
              fontFamily: "Noto Sans SC, sans-serif",
              fontSize: 11,
              letterSpacing: 1,
              color: "rgba(255,255,255,0.28)",
            }}
          >
            全空间透视 · 镜头跟随折线尽头推进
          </div>
        </div>
        <div
          style={{
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 10,
            color: "rgba(255,255,255,0.38)",
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.08)",
            padding: "7px 12px",
            borderRadius: 999,
            display: "flex",
            gap: 8,
            alignItems: "center",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              background: accent,
              display: "inline-block",
            }}
          />
          {Math.round(growRaw * 100)}% · {data[Math.min(tipIndex, n - 1)].label}
          <span style={{ opacity: 0.5 }}>{frame} / {THREE_D_CHART_TOTAL_FRAMES}</span>
        </div>
      </div>

      {/* 进度条：中性 */}
      <div
        style={{
          position: "absolute",
          bottom: 26,
          left: 40,
          right: 40,
          height: 2,
          background: "rgba(255,255,255,0.08)",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${growRaw * 100}%`,
            height: "100%",
            background: accent,
            borderRadius: 999,
          }}
        />
      </div>

      {/* 终章：无蓝蒙版，仅中性暗化 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: finaleOpacity,
          pointerEvents: "none",
          background:
            finaleOpacity > 0.02
              ? `rgba(9,9,10,${finaleOpacity * 0.72})`
              : undefined,
        }}
      >
        <div
          style={{
            textAlign: "center",
            transform: `translateY(${finaleY}px)`,
            maxWidth: 960,
            padding: "0 32px",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              padding: "6px 14px",
              borderRadius: 999,
              fontFamily: "JetBrains Mono, monospace",
              fontSize: 11,
              letterSpacing: 2,
              color: "rgba(255,255,255,0.9)",
              fontWeight: 700,
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: 999,
                background: accent,
                display: "inline-block",
              }}
            />
            图表解读 · WHAT YOU JUST SAW
          </div>
          <div
            style={{
              marginTop: 16,
              fontFamily: "Noto Serif SC, serif",
              fontSize: 58,
              fontWeight: 900,
              lineHeight: 1.08,
              color: "#fff",
              letterSpacing: -0.6,
            }}
          >
            {finaleTitle}
          </div>
          <div
            style={{
              marginTop: 14,
              fontFamily: "Noto Sans SC, sans-serif",
              fontSize: 17,
              lineHeight: 1.7,
              color: "rgba(255,255,255,0.74)",
            }}
          >
            {finaleDesc}
          </div>
          <div
            style={{
              marginTop: 18,
              display: "inline-flex",
              gap: 8,
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            {data.map((d) => (
              <span
                key={d.label}
                style={{
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.62)",
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  padding: "6px 12px",
                  borderRadius: 999,
                }}
              >
                {d.label} · {d.value}
                <span style={{ opacity: 0.45, marginLeft: 4 }}>{unit}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 折线起笔，生长开始（GROW_START=56，细长元素划线） */}
      <音效 文件="01转场/whoosh-03.wav" 帧={56} 音量={0.3} />
      {/* 折线抵达 2026 峰值、生长完成（GROW_END=676，图表完成） */}
      <音效 文件="09电子/success.wav" 帧={676} 音量={0.35} />
      {/* 终章标题"五年间，规模翻了 24 倍" spring 弹入定场（finaleStart=684） */}
      <音效 文件="02冲击/impact-02.wav" 帧={692} 音量={0.5} />
    </AbsoluteFill>
  );
};
