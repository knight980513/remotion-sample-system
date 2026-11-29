import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const FRAMEWORK_IMAGE_OVERLAY_FRAMES = 780;

// 底图满屏 16:9 + 7个透明图标按原位置依次飞入（位置不变）
// 图标bbox来自 fdyWGFox8.jpeg 2848x1600 的实际透明区域检测
const ICON_BOXES = [
  { id: "A", x0: 304, y0: 470, x1: 607, y1: 774 },   // 笼子 100%锁定
  { id: "B", x0: 722, y0: 511, x1: 1165, y1: 803 },  // 钱 MAX
  { id: "D", x0: 1781, y0: 501, x1: 2082, y1: 777 }, // 日历 50年
  { id: "E", x0: 2234, y0: 510, x1: 2567, y1: 774 }, // 钱堆 外币
  { id: "C", x0: 778, y0: 978, x1: 1093, y1: 1322 }, // 天平 国家中间人
  { id: "F", x0: 1757, y0: 983, x1: 2103, y1: 1278 }, // 法槌 特殊法庭
  { id: "G", x0: 2225, y0: 1027, x1: 2577, y1: 1247 }, // 地球 空位
];

// 2848x1600 -> 2560x1440 百分比相同
const toClip = (b: { x0: number; y0: number; x1: number; y1: number }) =>
  `inset(${(b.y0 / 1600) * 100}% ${(1 - b.x1 / 2848) * 100}% ${(1 - b.y1 / 1600) * 100}% ${(b.x0 / 2848) * 100}%)`;

export const FrameworkImageOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {/* 底图满屏 16:9 */}
      <AbsoluteFill>
        <Img src={staticFile("framework-base.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>

      {/* 7图标：按原位置不变，依次飞入 */}
      {ICON_BOXES.map((box, idx) => {
        const start = 20 + idx * 68;
        const p = spring({ frame: frame - start, fps, config: { damping: 18, stiffness: 160 } });
        const progress = interpolate(p, [0, 1], [0, 1], { extrapolateLeft: "clamp" });
        if (progress <= 0) return null;
        const flyY = interpolate(progress, [0, 1], [40, 0], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
        const scale = interpolate(progress, [0, 1], [0.92, 1]);
        const cx = (box.x0 + box.x1) / 2 / 2848 * 100;
        const cy = (box.y0 + box.y1) / 2 / 1600 * 100;
        return (
          <AbsoluteFill
            key={box.id}
            style={{
              opacity: progress,
              clipPath: toClip(box),
              WebkitClipPath: toClip(box) as any,
              transform: `translateY(${flyY}px) scale(${scale})`,
              transformOrigin: `${cx}% ${cy}%`,
            }}
          >
            <Img src={staticFile("framework-info-cut.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};
