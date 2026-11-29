import React from "react";
import { AbsoluteFill, Audio, Sequence, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

/** 音效辅助：在指定全局帧播放音效库中的一个音效（不参与布局，不影响画面） */
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

export const 视频配置 = {
  id: "图文分层飞入",
  fps: 60,
  width: 2560,
  height: 1440,
  durationInFrames: 780,
} as const;

// 底图 framework-base.png (2848x1600) + 透明切图 framework-info-cut.png (2848x1600 RGBA)
// 旧方法：按透明通道紧 bbox 直接对整张 2848x1600 做 clipPath inset，图标保持“原图坐标”不动。
//        结果：生成图本身 A y0=470 与 B y0=511 相差 41px，导致顶部视觉错位。
// 新方法：先用 cv2.Canny 在底图上检测出 7 个卡片槽位（card slot），再把每个图标用 cut_icons 单图
//        居中摆入对应槽位（flex center），保证“槽顶对齐”，图标自身再在槽内居中，实现水平/顶部对齐。

// 卡片槽位（2848x1600 坐标系，来自 cv2.findContours 面积过滤，精确对齐底图卡片）
// 上排 y=450 h=427，下排 y=930 h≈427
const SLOTS = [
  { id: "A", x: 241, y: 450, w: 419, h: 427 },   // 左上1
  { id: "B", x: 712, y: 450, w: 419, h: 427 },   // 左上2
  { id: "D", x: 1710, y: 450, w: 422, h: 427 },  // 右上1
  { id: "E", x: 2186, y: 450, w: 422, h: 427 },  // 右上2
  { id: "C", x: 241, y: 930, w: 890, h: 427 },   // 左下宽
  { id: "F", x: 1710, y: 930, w: 422, h: 426 },  // 右下1
  { id: "G", x: 2186, y: 930, w: 422, h: 426 },  // 右下2
] as const;

// 图标紧 bbox（用于决定显示尺寸，保持原图比例），与切图一一对应
const ICON_BOXES = [
  { id: "A", x0: 304, y0: 470, x1: 607, y1: 774, file: "cut_icons/cut-A-cage.png" },
  { id: "B", x0: 722, y0: 511, x1: 1165, y1: 803, file: "cut_icons/cut-B-money.png" },
  { id: "D", x0: 1781, y0: 501, x1: 2082, y1: 777, file: "cut_icons/cut-D-calendar.png" },
  { id: "E", x0: 2234, y0: 510, x1: 2567, y1: 774, file: "cut_icons/cut-E-stack.png" },
  { id: "C", x0: 778, y0: 978, x1: 1093, y1: 1322, file: "cut_icons/cut-C-scales.png" },
  { id: "F", x0: 1757, y0: 983, x1: 2103, y1: 1278, file: "cut_icons/cut-F-gavel.png" },
  { id: "G", x0: 2225, y0: 1027, x1: 2577, y1: 1247, file: "cut_icons/cut-G-globe.png" },
] as const;

// 每个模块配套的文字说明（占位文案，随图标一同入场，位置锚定在图标正下方）
const CAPTIONS: { title: string; desc: string }[] = [
  { title: "示例标题 A", desc: "这里是占位说明文字，演示跟随入场" },
  { title: "示例标题 B", desc: "占位文案内容，随模块一起滑入出现" },
  { title: "示例标题 C", desc: "演示文字效果，无需对应真实业务" },
  { title: "示例标题 D", desc: "配套说明文字，自动跟随图标动画" },
  { title: "示例标题 E", desc: "占位描述信息，模拟图文分层效果" },
  { title: "示例标题 F", desc: "辅助说明文本，与图标同一节奏入场" },
  { title: "示例标题 G", desc: "占位文案收尾，展示分层飞入完成" },
];

const toClip = (_b: { x0: number; y0: number; x1: number; y1: number }) =>
  `inset(${(_b.y0 / 1600) * 100}% ${(1 - _b.x1 / 2848) * 100}% ${(1 - _b.y1 / 1600) * 100}% ${(_b.x0 / 2848) * 100}%)`;
// 保留以备回退到“整图 clip”方案；当前主方案已改为槽位居中，不再使用

export default function 图文分层飞入() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {/* 底图满屏 16:9，仅一张 */}
      <AbsoluteFill>
        <Img src={staticFile("framework-base.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>

      {/* 图标对齐：改用槽位居中（SLOT）+ cut_icons 单图，替代整图 clip，顶部 y=450 / 930 完全对齐 */}
      {SLOTS.map((slot, idx) => {
        const box = ICON_BOXES[idx];
        const start = 20 + idx * 68;
        const p = spring({ frame: frame - start, fps, config: { damping: 18, stiffness: 160 } });
        const progress = interpolate(p, [0, 1], [0, 1], { extrapolateLeft: "clamp" });
        if (progress <= 0) return null;
        let transform = "";
        if (idx === 0) {
          const x = interpolate(progress, [0, 1], [-90, 0], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
          const s = interpolate(progress, [0, 1], [0.92, 1]);
          transform = `translateX(${x}px) scale(${s})`;
        } else if (idx === 1) {
          const s = interpolate(progress, [0, 1], [0.62, 1], { easing: Easing.bezier(0.34, 1.56, 0.64, 1) });
          transform = `scale(${s})`;
        } else if (idx === 2) {
          const y = interpolate(progress, [0, 1], [-64, 0], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
          const s = interpolate(progress, [0, 1], [0.88, 1]);
          transform = `translateY(${y}px) scale(${s})`;
        } else if (idx === 3) {
          const x = interpolate(progress, [0, 1], [90, 0], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
          const s = interpolate(progress, [0, 1], [0.92, 1]);
          transform = `translateX(${x}px) scale(${s})`;
        } else if (idx === 4) {
          const y = interpolate(progress, [0, 1], [56, 0], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
          const r = interpolate(progress, [0, 1], [-6, 0]);
          const s = interpolate(progress, [0, 1], [0.9, 1]);
          transform = `translateY(${y}px) rotate(${r}deg) scale(${s})`;
        } else if (idx === 5) {
          const s = interpolate(progress, [0, 1], [0.7, 1], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
          const r = interpolate(progress, [0, 1], [-14, 0]);
          transform = `scale(${s}) rotate(${r}deg)`;
        } else {
          const s = interpolate(progress, [0, 1], [0.78, 1], { easing: Easing.bezier(0.16, 1, 0.3, 1) });
          const ry = interpolate(progress, [0, 1], [22, 0]);
          transform = `scale(${s}) perspective(600px) rotateY(${ry}deg)`;
        }
        const slotCx = (slot.x + slot.w / 2) / 2848 * 100;
        const slotCy = (slot.y + slot.h / 2) / 1600 * 100;
        // 图标在槽内按原 bbox 比例等比缩放，避免拉伸
        const iconW = box.x1 - box.x0;
        const iconH = box.y1 - box.y0;
        const scaleToSlot = Math.min(slot.w / iconW, slot.h / iconH) * 0.72;
        const dispW = iconW * scaleToSlot;
        const dispH = iconH * scaleToSlot;
        return (
          <div
            key={slot.id}
            style={{
              position: "absolute",
              left: `${(slot.x / 2848) * 100}%`,
              top: `${(slot.y / 1600) * 100}%`,
              width: `${(slot.w / 2848) * 100}%`,
              height: `${(slot.h / 1600) * 100}%`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: progress,
              transform,
              transformOrigin: `${slotCx}% ${slotCy}%`,
            }}
          >
            <Img
              src={staticFile(box.file)}
              style={{
                width: dispW,
                height: dispH,
                objectFit: "contain",
              }}
            />
          </div>
        );
      })}

      {/* 每个模块的文字说明：与图标同节奏、延迟 10 帧入场，锚定到槽位正下方居中（跟随槽对齐） */}
      {SLOTS.map((slot, idx) => {
        const cap = CAPTIONS[idx];
        const start = 20 + idx * 68 + 10;
        const p = spring({ frame: frame - start, fps, config: { damping: 18, stiffness: 160 } });
        const progress = interpolate(p, [0, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        if (progress <= 0) return null;
        const cxPct = (slot.x + slot.w / 2) / 2848 * 100;
        // 靠近图标：不再锚到槽底 (y+h)，而是锚到槽中心 + 图标半高 + 8px 间隙
        const box2 = ICON_BOXES[idx];
        const iconW2 = box2.x1 - box2.x0;
        const iconH2 = box2.y1 - box2.y0;
        const s2 = Math.min(slot.w / iconW2, slot.h / iconH2) * 0.72;
        const dispH2 = iconH2 * s2;
        const cyPct = (slot.y + slot.h / 2 + dispH2 / 2 + 10) / 1600 * 100;
        const y = interpolate(progress, [0, 1], [18, 0], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
        const scale = interpolate(progress, [0, 1], [0.88, 1], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
        // 下方宽卡 C 占位较宽，文字适当加宽
        const isWide = idx === 4;
        return (
          <div
            key={`cap-${slot.id}`}
            style={{
              position: "absolute",
              left: `${cxPct}%`,
              top: `${cyPct}%`,
              transform: `translate(-50%, ${y}px) scale(${scale})`,
              opacity: progress,
              width: isWide ? 520 : 380,
              maxWidth: isWide ? 520 : 380,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
              pointerEvents: "none",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: 26,
                fontWeight: 800,
                lineHeight: 1.2,
                color: "#0F172A",
                letterSpacing: 0.4,
                whiteSpace: "nowrap",
                textShadow: "0 1px 0 rgba(255,255,255,0.9), 0 8px 18px rgba(0,0,0,0.12)",
              }}
            >
              {cap.title}
            </div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 500,
                lineHeight: 1.4,
                color: "#334155",
                whiteSpace: "nowrap",
                textShadow: "0 1px 0 rgba(255,255,255,0.85)",
              }}
            >
              {cap.desc}
            </div>
          </div>
        );
      })}

      {/* —— 音效层（只对应明确物理事件） —— */}
      {/* 首个图标从左快速滑入（7 个同类型飞入只配首 次 + 关键节奏点） */}
      <音效 文件="01转场/whoosh-01.wav" 帧={20} 音量={0.3} />
      {/* 图标 B 带过冲曲线（bezier 1.56）回弹弹出 */}
      <音效 文件="03弹跳/boing-01.wav" 帧={88} 音量={0.4} />
      {/* 末位图标翻转入位，七宫格合体完成定格 */}
      <音效 文件="04点击/click-04.wav" 帧={456} 音量={0.3} />
    </AbsoluteFill>
  );
}
