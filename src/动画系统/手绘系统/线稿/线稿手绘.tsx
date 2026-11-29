import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { svgPathProperties } from "svg-path-properties";
import { 线稿30 } from "./lineart30";

/**
 * 线稿手绘 —— 把外部 SVG 折线稿用「手绘笔」一笔一笔画出来
 *
 * 输入：lineart30.svg（viewBox 0 0 1000 1000，11 条折线路径，总长 3660）
 * 手法：
 *   1. 每条路径按原始顺序、按长度分配时长，strokeDashoffset 逐笔推进
 *   2. 笔尖位置取当前路径 getPointAtLength(len * p)，全程跟随，路径间做抬笔
 *   3. 纸纹 + 轻微 feDisplacementMap 手抖，颜色沿用原稿 #1A1E2A
 *
 * 60fps / 1920×1080
 */

const PAPER = "#f9f6f0";
const INK = "#1A1E2A";
const ART = 1000;
const SCALE = 1.04;
const CX = 960;
const CY = 540;
const SPEED = 4.2; // 1000 空间下每帧推进的长度：越大越快
const START = 26;
const GAP = 8;
const TAIL = 150;

const PATHS = 线稿30.map((p) => ({ ...p, props: new svgPathProperties(p.d) }));

const SEGS = (() => {
  const out: { d: string; 线宽: number; 长度: number; start: number; dur: number; props: (typeof PATHS)[number]["props"] }[] = [];
  let t = START;
  PATHS.forEach((p) => {
    const dur = Math.max(14, Math.round(p.长度 / SPEED));
    out.push({ d: p.d, 线宽: p.线宽, 长度: p.长度, props: p.props, start: t, dur });
    t += dur + GAP;
  });
  return out;
})();

const 总帧数 = SEGS[SEGS.length - 1].start + SEGS[SEGS.length - 1].dur + TAIL;

const 画布变换 = `translate(${CX} ${CY}) scale(${SCALE}) translate(${-ART / 2} ${-ART / 2})`;

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={120} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const PaperTexture: React.FC = () => (
  <svg style={{ position: "absolute", width: "100%", height: "100%" }} pointerEvents="none">
    <defs>
      <filter id="线稿-纸纹">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" seed={7} result="noise" />
        <feDiffuseLighting in="noise" lightingColor="#fff" surfaceScale="1.8">
          <feDistantLight azimuth="45" elevation="60" />
        </feDiffuseLighting>
      </filter>
    </defs>
    <rect width="100%" height="100%" filter="url(#线稿-纸纹)" opacity={0.45} />
  </svg>
);

const SketchFilter: React.FC = () => (
  <svg style={{ position: "absolute", width: 0, height: 0 }}>
    <defs>
      <filter id="线稿-抖动" filterUnits="userSpaceOnUse" x={420} y={0} width={1090} height={1080}>
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed={5} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale={4} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

const PenHand: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      zIndex: 999,
      pointerEvents: "none",
      transform: "translate(-44px, -40px) rotate(-10deg)",
      filter: "drop-shadow(3px 6px 4px rgba(0,0,0,0.18))",
    }}
  >
    <img src={staticFile("pen-transparent.png")} alt="" style={{ width: 148, height: 118 }} />
  </div>
);

export const 线稿手绘: React.FC = () => {
  const frame = useCurrentFrame();

  // 笔尖：当前正在画的那一条的末端
  let pen: { x: number; y: number } | null = null;
  for (const seg of SEGS) {
    if (frame < seg.start || frame >= seg.start + seg.dur) continue;
    const p = (frame - seg.start) / seg.dur;
    const pt = seg.props.getPointAtLength(seg.长度 * Math.min(1, p));
    pen = { x: CX + (pt.x - ART / 2) * SCALE, y: CY + (pt.y - ART / 2) * SCALE };
    break;
  }

  const paperIn = interpolate(frame, [0, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const endZoom = interpolate(frame, [总帧数 - 150, 总帧数], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const zoom = 1 + 0.02 * endZoom;

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER, overflow: "hidden" }}>
      <PaperTexture />
      <SketchFilter />

      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${zoom})`,
          transformOrigin: "50% 52%",
        }}
      >
        <svg
          viewBox="0 0 1920 1080"
          preserveAspectRatio="xMidYMid meet"
          style={{ position: "absolute", inset: 0, width: 1920, height: 1080 }}
        >
          <g opacity={paperIn} filter="url(#线稿-抖动)">
            <g transform={画布变换}>
              {SEGS.map((seg, i) => {
                const local = frame - seg.start;
                if (local < 0) return null;
                const p = Math.min(1, local / seg.dur);
                return (
                  <path
                    key={i}
                    d={seg.d}
                    fill="none"
                    stroke={INK}
                    strokeWidth={seg.线宽}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={seg.长度}
                    strokeDashoffset={seg.长度 * (1 - p)}
                  />
                );
              })}
            </g>
          </g>
        </svg>

        {pen && <PenHand x={pen.x} y={pen.y} />}
      </div>

      <音效 文件="08纸张/paper-slide.wav" 帧={0} 音量={0.26} />
      <音效 文件="01转场/whoosh-03.wav" 帧={START - 6} 音量={0.16} />
      <音效 文件="11魔法/chime-01.wav" 帧={总帧数 - 40} 音量={0.3} />
    </AbsoluteFill>
  );
};

export const 视频配置 = {
  id: "手绘线稿30",
  fps: 60,
  width: 1920,
  height: 1080,
  durationInFrames: 总帧数,
} as const;

export default 线稿手绘;
