import React from "react";
import { AbsoluteFill, Audio, Sequence, Img, staticFile, spring, useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";

/** 音效辅助：在指定全局帧播放音效库中的一个音效（不参与布局，不影响画面） */
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

export const 视频配置 = {
  id: "堆叠式信息展示",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 450,
} as const;

const colors = {
  bg: "#080808",
  cardBg: "#fdfbf3",
  highlight: "#f5f1e8",
  highlightBorder: "#e8dcc3",
  dim: "#57534e",
  focusText: "#1c1917",
};

const DEMO_IMG = staticFile("framework-base.png");

const finalLines = [
  { text: "On March 12, 2024, the Audit Committee concluded that previously issued financial statements should no longer be relied upon.", highlight: false },
  { text: "Management identified material weaknesses in internal controls over revenue recognition and expense accruals.", highlight: false },
  { text: "The review was triggered by a whistleblower report alleging improper channel stuffing in Q4 2023.", highlight: false },
  { text: "External auditors flagged unreconciled receivables of $12.4 million dating back to Q2 2023.", highlight: false },
  { text: "Revenue for FY2023 was overstated by $33.9 million — approximately 2.8% of reported revenue.", highlight: true },
  { text: "Selling and distribution costs were overstated by $6.1 million, masking true operating leverage and margin trends.", highlight: false },
  { text: "Net loss was understated by $1.8 million, while operating cash flow was overstated by $2.4 million.", highlight: false },
  { text: "Inventory write-downs of $4.2 million were deferred to inflate gross margins.", highlight: false },
  { text: "Related-party transactions of $8.7 million were inadequately disclosed in the footnotes.", highlight: false },
  { text: "The Board suspended the CFO and appointed an independent interim finance chief effective immediately.", highlight: false },
  { text: "A Special Committee of independent directors will oversee the forensic review and remediation.", highlight: false },
  { text: "Trading remains halted pending exchange review of the forthcoming restatement.", highlight: false },
  { text: "The Company will cooperate fully with regulators and remediate deficiencies within two quarters.", highlight: false },
  { text: "A restated annual report will be filed within 30 days; FY2024 guidance is withdrawn pending review.", highlight: false },
  { text: "The Company reaffirms commitment to transparency and strengthening disclosure controls.", highlight: false },
  { text: "Investors are advised to exercise caution and await the restated filing before decisions.", highlight: false },
];

// 3:4 竖版卡片，标准：宽 = 画面宽 1/2 = 50%，高 = 50%*4/3 = 66.67%
const CARD_W = "50%";
const CARD_H = "66.67%";

// 依次错落堆叠在画面正中间 - 同时有左右和上下错落
const STACK_POS = [
  { left: "48.2%", top: "48.5%" }, // 第1张：偏左上
  { left: "50%", top: "50%" },     // 第2张：正中央
  { left: "51.8%", top: "51.5%" }, // 第3张：偏右下
];

// 扇面目标 - 50%宽适配，横向 25%~75% 展开
const FAN_POS = [
  { left: "25%", top: "50%", rotate: -18 },
  { left: "50%", top: "47%", rotate: 0 },
  { left: "75%", top: "50%", rotate: 18 },
];

interface ImageCardProps {
  src: string;
  index: number;
  enterFrame: number;
  fanFrame: number;
  fps: number;
}

const ImageCard: React.FC<ImageCardProps> = ({ src, index, enterFrame, fanFrame, fps }) => {
  const frame = useCurrentFrame();

  // 入场弹簧：从不可见到堆叠位置
  const enterP = spring({ frame: frame - enterFrame, fps, config: { damping: 18, stiffness: 90, mass: 0.9 } });
  // 扇形弹簧：从堆叠位置到扇面位置
  const fanP = spring({ frame: frame - fanFrame, fps, config: { damping: 16, stiffness: 85, mass: 0.9 } });

  const stack = STACK_POS[index];
  const fan = FAN_POS[index];

  // 阶段1：还未入场 -> 不渲染
  if (frame < enterFrame) return null;

  // 阶段2：已入场但未到扇形时间 -> 在堆叠位置，随 enterP 缩放淡入
  if (frame < fanFrame) {
    return (
      <div
        style={{
          position: "absolute",
          left: stack.left,
          top: stack.top,
          width: CARD_W,
          height: CARD_H,
          transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * enterP})`,
          opacity: enterP,
          boxShadow: "0 12px 36px rgba(0,0,0,0.52)",
          borderRadius: 12,
          overflow: "hidden",
          backgroundColor: "#111",
        }}
      >
        <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    );
  }

  // 阶段3：扇形展开 -> 从堆叠位置原地插值到扇面位置，始终可见不消失
  const curLeft = (1 - fanP) * parseFloat(stack.left) + fanP * parseFloat(fan.left);
  const curTop = (1 - fanP) * parseFloat(stack.top) + fanP * parseFloat(fan.top);
  const curRot = fanP * fan.rotate;

  return (
    <div
      style={{
        position: "absolute",
        left: curLeft + "%",
        top: curTop + "%",
        width: CARD_W,
        height: CARD_H,
        transform: `translate(-50%, -50%) rotate(${curRot}deg)`,
        opacity: 1,
        boxShadow: "0 12px 36px rgba(0,0,0,0.52)",
        borderRadius: 12,
        overflow: "hidden",
        backgroundColor: "#111",
      }}
    >
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </div>
  );
};

const FanOutStack: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 三张图片依次入场错落堆叠在中间
  const enterFrames = [6, 22, 38];
  // 堆叠完成后统一扇开（所有卡片堆叠完毕后再扇）
  const fanFrame = 75;

  // 第四张卡片：底部入场，75%宽 × 78%高 贴底无空隙 — Bloomberg式文字聚焦
  const startFinalCard = 270;
  const cardP = spring({ frame: Math.max(0, frame - startFinalCard), fps, config: { damping: 18, stiffness: 90 } });
  // 文字逐行淡入（卡片出现后）— 16行，完成后才聚焦
  const lineStagger = 6;
  const lastLineEnd = startFinalCard + 10 + (finalLines.length - 1) * 6 + 14;
  const highlightStart = lastLineEnd + 12;
  const highlightP = spring({ frame: Math.max(0, frame - highlightStart), fps, config: { damping: 16, stiffness: 90 } });
  const highlightEased = Easing.bezier(0.22, 1, 0.36, 1)(highlightP);
  const otherBlur = interpolate(highlightEased, [0, 1], [0, 4]);
  const focusScale = interpolate(highlightEased, [0, 1], [1, 1.05]);
  const focusRotX = interpolate(highlightEased, [0, 1], [0, 2.2]);
  const focusRotY = interpolate(highlightEased, [0, 1], [0, -1.8]);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg, overflow: "hidden" }}>
      <ImageCard src={DEMO_IMG} index={0} enterFrame={enterFrames[0]} fanFrame={fanFrame} fps={fps} />
      <ImageCard src={DEMO_IMG} index={1} enterFrame={enterFrames[1]} fanFrame={fanFrame} fps={fps} />
      <ImageCard src={DEMO_IMG} index={2} enterFrame={enterFrames[2]} fanFrame={fanFrame} fps={fps} />

      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: 0,
          width: "75%",
          height: "83.33%",
          transform: `translateX(-50%) translateY(${(1 - cardP) * 900}px)`,
          opacity: cardP,
          backgroundColor: colors.cardBg,
          padding: "18px 36px 18px",
          borderRadius: "20px 20px 0 0",
          boxShadow: "0 -12px 48px rgba(0,0,0,0.32)",
          fontFamily: '"Playfair Display", "Times New Roman", Georgia, serif',
          pointerEvents: frame < startFinalCard ? "none" : "auto",
          overflow: "visible",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", borderBottom: "1.5px solid #1c1917", paddingBottom: 8, marginBottom: 12 }}>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 2.4, color: "#1c1917", fontFamily: "Inter, Helvetica, Arial, sans-serif", textTransform: "uppercase" as const }}>Restatement Notice</span>
          <span style={{ fontSize: 9, fontWeight: 500, letterSpacing: 0.6, color: "#a8a29e", fontFamily: "Inter, Helvetica, Arial, sans-serif" }}>FY2023 · AUDIT COMMITTEE</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 22, rowGap: 4, flex: 1, perspective: "900px", alignContent: "start", overflow: "hidden" }}>
          {finalLines.map((line, i) => {
            const lineDelay = startFinalCard + 10 + i * 6;
            const lineP = spring({ frame: Math.max(0, frame - lineDelay), fps, config: { damping: 18, stiffness: 120 } });
            const isFocus = line.highlight;
            const lineOpacity = interpolate(lineP, [0, 1], [0, 1]);
            const lineY = interpolate(lineP, [0, 1], [10, 0]);
            const isBlurred = !isFocus && frame >= highlightStart;
            const blurVal = isBlurred ? otherBlur : 0;
            const appeared = frame >= lineDelay;
            const isHighlighted = isFocus && frame >= highlightStart;
            return (
              <div
                key={i}
                style={{
                  position: "relative",
                  fontSize: 27,
                  fontWeight: isHighlighted ? 700 : 400,
                  lineHeight: 1.35,
                  letterSpacing: isHighlighted ? -0.1 : 0.1,
                  color: isHighlighted ? colors.focusText : colors.dim,
                  opacity: lineOpacity,
                  maxWidth: "100%",
                  wordBreak: "break-word",
                  textAlign: "justify" as const,
                  hyphens: "auto" as const,
                  fontFamily: isHighlighted ? '"Playfair Display", Georgia, serif' : '"Inter", Helvetica, Arial, sans-serif',
                  fontStyle: isHighlighted ? "italic" as const : "normal" as const,
                  transform: appeared && isHighlighted
                    ? `translateY(${lineY}px) scale(${focusScale}) perspective(900px) rotateX(${focusRotX}deg) rotateY(${focusRotY}deg)`
                    : `translateY(${lineY}px)`,
                  transformOrigin: "left center",
                  transformStyle: "preserve-3d",
                  filter: blurVal > 0.1 ? `blur(${blurVal}px)` : isHighlighted ? `drop-shadow(0 2px 6px rgba(120,113,108,0.08))` : "none",
                  background: isHighlighted ? colors.highlight : "transparent",
                  padding: isHighlighted ? "8px 10px" : "4px 8px",
                  borderRadius: isHighlighted ? 6 : 4,
                  border: isHighlighted ? `1px solid ${colors.highlightBorder}` : "1px solid transparent",
                  gridColumn: isHighlighted ? "1 / -1" as const : isFocus ? "1 / -1" as const : undefined,
                  borderLeft: !isHighlighted ? "2px solid #e7e5e4" : undefined,
                }}
              >
                <span style={{ fontSize: 9, fontWeight: 700, color: "#a8a29e", marginRight: 6, verticalAlign: "top", fontFamily: "Inter, sans-serif" }}>{String(i + 1).padStart(2, "0")}</span>
                {line.text}
                {isHighlighted && (
                  <span style={{
                    position: "absolute",
                    left: 10, right: 10, bottom: 4, height: 1,
                    background: `rgba(120,113,108,${interpolate(highlightEased, [0, 1], [0, 0.18])})`,
                    transform: `scaleX(${highlightEased})`,
                    transformOrigin: "left",
                    borderRadius: 1,
                  }} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* —— 音效层（只对应明确物理事件） —— */}
      {/* 首张图片卡片弹入堆叠（第 2、3 张入场不重复配） */}
      <音效 文件="03弹跳/pop-02.wav" 帧={6} 音量={0.4} />
      {/* 三张卡片齐刷扇形展开（大板块推移） */}
      <音效 文件="01转场/whoosh-02.wav" 帧={75} 音量={0.3} />
      {/* 底部大纸卡从画面外重推上台（重元素定场） */}
      <音效 文件="01转场/whoosh-04.wav" 帧={270} 音量={0.4} />
      {/* 高亮行聚焦切换：其余行虚化让位（16 行逐行淡入不加音效） */}
      <音效 文件="04点击/click-02.wav" 帧={396} 音量={0.25} />
    </AbsoluteFill>
  );
};

export default FanOutStack;
