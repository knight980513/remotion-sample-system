import React, { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { svgPathProperties } from "svg-path-properties";
import { getMedians, getStrokes, preloadStrokeData } from "../数据/stroke-data";

/**
 * 手绘一笔路 —— 钢笔手绘叙事（对齐「创业旅程」的笔迹语言）
 *
 * 笔迹规范（与 通用动画/创业旅程 完全一致）：
 *   墨色 #2c3e50（蓝灰，不是纯黑）
 *   圆头圆角、feTurbulence + feDisplacementMap 手抖
 *   所有图形与文字都由「一笔」连续画完，笔手全程跟随当前笔尖
 *
 * 文字不使用遮罩淡入：直接取 chinese-strokes.json 的真实笔画路径，
 * 按书写顺序一笔一笔 dash 推进，笔画内部再用中线扫掠遮罩显影。
 *
 * 60fps / 1920×1080 / 1200 帧（20s）
 */

const PAPER = "#f9f6f0";
const INK = "#2c3e50";
const SEAL = "#b23a2e";

const TOTAL_FRAMES = 1200;
const START_AT = 22;
const FRAMES_PER_STROKE = 4;
/** 单线笔迹线宽（1024 字形坐标）≈ 字号的 9.5% */
const TEXT_STROKE_W = 108;

interface PathProps {
  getTotalLength(): number;
  getPointAtLength(len: number): { x: number; y: number };
}

const mk = (d: string): PathProps => new svgPathProperties(d) as unknown as PathProps;

const FONT_CSS = [
  ["LXGW WenKai", "fonts/LXGWWenKai-Regular.ttf"],
  ["Ma Shan Zheng", "fonts/MaShanZheng-Regular.ttf"],
]
  .map(
    ([name, file]) =>
      `@font-face{font-family:"${name}";src:url("${staticFile(file)}") format("truetype");font-display:swap}`,
  )
  .join("");

/* ---------------- 画面元素（全部用同一套笔迹语言） ---------------- */

const ROAD_D =
  "M 168 1044 C 420 1004 330 902 610 866 C 880 830 830 764 1080 730 C 1290 702 1320 668 1500 660 C 1600 655 1660 672 1700 690";
const HILL_1_D = "M 860 640 L 1000 500 L 1116 594 L 1260 452 L 1404 640";
const HILL_2_D = "M 1290 640 L 1444 516 L 1572 598 L 1688 512 L 1816 640";
const SUN_C_D = "M 1614 236 A 54 54 0 1 1 1722 236 A 54 54 0 1 1 1614 236";
const FLAG_POLE_D = "M 1700 690 L 1700 548";
const FLAG_D = "M 1700 548 C 1738 534 1780 552 1814 540 L 1814 598 C 1780 610 1738 592 1700 606 Z";
const UNDERLINE_D = "M 132 336 C 350 344 580 330 812 338";

const ROAD = mk(ROAD_D);
const ROAD_LEN = ROAD.getTotalLength();

const SUN_RAYS = Array.from({ length: 12 }).map((_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const x1 = 1668 + Math.cos(a) * 76;
  const y1 = 236 + Math.sin(a) * 76;
  const x2 = 1668 + Math.cos(a) * 98;
  const y2 = 236 + Math.sin(a) * 98;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
});

const TUFTS = [0.1, 0.22, 0.34, 0.47, 0.6, 0.72, 0.84].map((t, i) => {
  const p = ROAD.getPointAtLength(ROAD_LEN * t);
  const f = i % 2 === 0 ? 1 : -1;
  // 一丛草 = 一个多子路径，笔手顺着三段叶脉一次画完
  const d = [
    `M ${p.x.toFixed(1)} ${(p.y + 4).toFixed(1)} C ${(p.x - 4 * f).toFixed(1)} ${(p.y - 10).toFixed(1)} ${(p.x - 10 * f).toFixed(1)} ${(p.y - 18).toFixed(1)} ${(p.x - 16 * f).toFixed(1)} ${(p.y - 26).toFixed(1)}`,
    `M ${p.x.toFixed(1)} ${(p.y + 4).toFixed(1)} C ${(p.x + 1 * f).toFixed(1)} ${(p.y - 14).toFixed(1)} ${(p.x + 4 * f).toFixed(1)} ${(p.y - 24).toFixed(1)} ${(p.x + 6 * f).toFixed(1)} ${(p.y - 34).toFixed(1)}`,
    `M ${p.x.toFixed(1)} ${(p.y + 4).toFixed(1)} C ${(p.x + 7 * f).toFixed(1)} ${(p.y - 8).toFixed(1)} ${(p.x + 14 * f).toFixed(1)} ${(p.y - 14).toFixed(1)} ${(p.x + 20 * f).toFixed(1)} ${(p.y - 20).toFixed(1)}`,
  ].join(" ");
  return { id: `草${i}`, d };
});

/* ---------------- 文字版式 ---------------- */

interface LineCfg {
  key: string;
  text: string;
  x: number;
  y: number;
  size: number;
  gap: number;
}

const LINE1: LineCfg = { key: "l1", text: "路不是想出来的", x: 130, y: 210, size: 92, gap: 14 };
const LINE2: LineCfg = { key: "l2", text: "是一步一笔走出来的", x: 130, y: 372, size: 70, gap: 12 };
const SIGN = "写给还在路上的你";

/* ---------------- 笔迹调度 ---------------- */

type Seg =
  | {
      kind: "path";
      id: string;
      d: string;
      width: number;
      start: number;
      dur: number;
      props: PathProps;
    }
  | {
      kind: "text";
      id: string;
      d: string;
      start: number;
      dur: number;
      charIdx: number;
      line: LineCfg;
      medians: number[][];
      /** 中线折线（1024 字形坐标）—— 单线笔迹直接用这条线画画 */
      medianD: string;
      medianLen: number;
    };

interface Spec {
  id: string;
  d: string;
  width: number;
  dur: number;
}

const STATIC_SPECS: Spec[] = [
  { id: "山1", d: HILL_1_D, width: 8, dur: 34 },
  { id: "山2", d: HILL_2_D, width: 8, dur: 34 },
  { id: "路", d: ROAD_D, width: 11, dur: 146 },
  { id: "日", d: SUN_C_D, width: 8, dur: 28 },
  ...SUN_RAYS.map((d, i) => ({ id: `光${i}`, d, width: 6, dur: 4 })),
  ...TUFTS.map((t) => ({ id: t.id, d: t.d, width: 7, dur: 10 })),
  { id: "旗杆", d: FLAG_POLE_D, width: 9, dur: 16 },
  { id: "旗", d: FLAG_D, width: 8, dur: 22 },
];

const buildSweep = (pts: { x: number; y: number }[]): string => {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) d += ` L ${pts[i].x} ${pts[i].y}`;
  return d;
};

const buildTextSegs = (line: LineCfg, from: number): { segs: Seg[]; end: number } => {
  const segs: Seg[] = [];
  let t = from;
  [...line.text].forEach((ch, ci) => {
    const strokes = getStrokes(ch) ?? [];
    const medians = getMedians(ch) ?? [];
    strokes.forEach((d, si) => {
      const md = medians[si] ?? [];
      const dur = Math.min(9, Math.max(3, Math.round(FRAMES_PER_STROKE + md.length / 60)));
      const medianD = buildSweep(md.map(([x, y]) => ({ x, y })));
      segs.push({
        kind: "text",
        id: `${line.key}-${ci}-${si}`,
        d,
        start: t,
        dur,
        charIdx: ci,
        line,
        medians: md,
        medianD,
        medianLen: medianD ? mk(medianD).getTotalLength() : 0,
      });
      t += dur;
    });
    t += 2;
  });
  return { segs, end: t };
};

/* ---------------- 视觉零件 ---------------- */

const PaperTexture: React.FC = () => (
  <svg style={{ position: "absolute", width: "100%", height: "100%" }} pointerEvents="none">
    <defs>
      <filter id="一笔路-纸纹">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" seed={7} result="noise" />
        <feDiffuseLighting in="noise" lightingColor="#fff" surfaceScale="1.8">
          <feDistantLight azimuth="45" elevation="60" />
        </feDiffuseLighting>
      </filter>
    </defs>
    <rect width="100%" height="100%" filter="url(#一笔路-纸纹)" opacity={0.45} />
  </svg>
);

const SketchFilter: React.FC = () => (
  <svg style={{ position: "absolute", width: 0, height: 0 }}>
    <defs>
      {/* 与 创业旅程 同参：baseFrequency .03 / numOctaves 3 / scale 8 */}
      <filter id="一笔路-抖动" filterUnits="userSpaceOnUse" x={40} y={140} width={1850} height={960}>
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed={5} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale={8} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="一笔路-抖动-细" filterUnits="userSpaceOnUse" x={-240} y={-240} width={2400} height={1560}>
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed={5} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale={4} xChannelSelector="R" yChannelSelector="G" />
      </filter>
      {/* 文字：屏幕坐标下的轻轻手抖，和画面线条同一手感 */}
      <filter id="一笔路-字抖" filterUnits="userSpaceOnUse" x={60} y={150} width={1860} height={960}>
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed={9} result="noise" />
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
      transform: "translate(-48px, -44px) rotate(-10deg)",
      filter: "drop-shadow(3px 6px 4px rgba(0,0,0,0.18))",
    }}
  >
    <img src={staticFile("pen-transparent.png")} alt="" style={{ width: 160, height: 128 }} />
  </div>
);

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={120} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

/* ---------------- 主组件 ---------------- */

export const 手绘一笔路: React.FC = () => {
  const frame = useCurrentFrame();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const dataHandle = delayRender("手绘一笔路-笔画数据");
    const fontHandle = delayRender("手绘一笔路-字体");
    preloadStrokeData()
      .then(() => {
        setReady(true);
        continueRender(dataHandle);
      })
      .catch(() => continueRender(dataHandle));
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => continueRender(fontHandle)).catch(() => continueRender(fontHandle));
    } else {
      continueRender(fontHandle);
    }
  }, []);

  const schedule = useMemo(() => {
    const segs: Seg[] = [];
    let t = START_AT;
    STATIC_SPECS.forEach((spec) => {
      segs.push({ ...spec, kind: "path", start: t, props: mk(spec.d) });
      t += spec.dur;
    });
    const artEnd = t;

    const l1 = buildTextSegs(LINE1, artEnd + 10);
    segs.push(...l1.segs);
    t = l1.end;

    const ulStart = t + 6;
    segs.push({ kind: "path", id: "下划线", d: UNDERLINE_D, width: 9, start: ulStart, dur: 26, props: mk(UNDERLINE_D) });
    t = ulStart + 26;

    const l2 = buildTextSegs(LINE2, t + 8);
    segs.push(...l2.segs);
    t = l2.end;

    return { segs, artEnd, textEnd: t };
  }, [ready]);

  const sealFrame = Math.min(schedule.textEnd + 24, TOTAL_FRAMES - 190);
  const planeStart = schedule.artEnd + 60;
  const planeEnd = planeStart + 110;

  /* 笔尖：永远是「当前正在画的那一笔」的末端 */
  let pen: { x: number; y: number } | null = null;
  for (const seg of schedule.segs) {
    if (frame < seg.start || frame >= seg.start + seg.dur) continue;
    const p = (frame - seg.start) / seg.dur;
    if (seg.kind === "text") {
      if (!seg.medians.length) break;
      const idx = Math.min(seg.medians.length - 1, Math.floor(p * seg.medians.length));
      const [mx, my] = seg.medians[idx];
      const s = seg.line.size / 1024;
      const step = seg.line.size + seg.line.gap;
      pen = {
        x: seg.line.x + seg.charIdx * step + mx * s,
        y: seg.line.y + (900 - my) * s,
      };
    } else {
      const total = seg.props.getTotalLength();
      const pt = seg.props.getPointAtLength(total * p);
      pen = { x: pt.x, y: pt.y };
    }
    break;
  }

  /* 纸飞机沿路飞 */
  const planeP = Math.max(0, Math.min(1, (frame - planeStart) / (planeEnd - planeStart)));
  const pa = ROAD.getPointAtLength(ROAD_LEN * planeP);
  const pb = ROAD.getPointAtLength(ROAD_LEN * Math.min(1, planeP + 0.01));
  const planeAngle = (Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180) / Math.PI;

  const sealP = interpolate(frame, [sealFrame, sealFrame + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const signIn = interpolate(frame, [sealFrame + 6, sealFrame + 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const zoom = 1 + 0.03 * interpolate(frame, [TOTAL_FRAMES - 260, TOTAL_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER, overflow: "hidden" }}>
      <style>{FONT_CSS}</style>
      <PaperTexture />
      <SketchFilter />

      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${zoom})`,
          transformOrigin: "50% 55%",
        }}
      >
        <svg
          viewBox="0 0 1920 1080"
          preserveAspectRatio="xMidYMid meet"
          style={{ position: "absolute", inset: 0, width: 1920, height: 1080 }}
        >
          {/* 图形笔迹：整组套一次手抖滤镜（与创业旅程同一套笔迹质感） */}
          <g filter="url(#一笔路-抖动)">
            {schedule.segs.map((seg) => {
              if (seg.kind === "text") return null;
              const local = frame - seg.start;
              if (local < 0) return null;
              const p = Math.min(1, local / seg.dur);
              const len = seg.props.getTotalLength();
              const isFlag = seg.id === "旗";
              const wave = isFlag ? Math.sin(frame * 0.11) * 3 : 0;
              return (
                <g key={seg.id} transform={wave ? `translate(0 ${wave})` : undefined}>
                  <path
                    d={seg.d}
                    fill={isFlag ? INK : "none"}
                    fillOpacity={isFlag ? 0.12 : undefined}
                    stroke={INK}
                    strokeWidth={seg.width}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={len}
                    strokeDashoffset={len * (1 - p)}
                  />
                </g>
              );
            })}
          </g>

          {/* 手写文字：直接用笔画中线当墨迹，和画面线条同一支笔 */}
          <g filter="url(#一笔路-字抖)">
            {schedule.segs.map((seg) => {
              if (seg.kind !== "text") return null;
              const local = frame - seg.start;
              if (local < 0) return null;
              if (!seg.medianD || seg.medianLen <= 0) return null;
              const p = Math.min(1, local / seg.dur);
              const s = seg.line.size / 1024;
              const step = seg.line.size + seg.line.gap;
              const tx = seg.line.x + seg.charIdx * step;
              return (
                <g
                  key={seg.id}
                  transform={`translate(${tx}, ${seg.line.y}) scale(${s}) scale(1, -1) translate(0, -900)`}
                >
                  <path
                    d={seg.medianD}
                    fill="none"
                    stroke={INK}
                    strokeWidth={TEXT_STROKE_W}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={seg.medianLen}
                    strokeDashoffset={seg.medianLen * (1 - p)}
                  />
                </g>
              );
            })}
          </g>

          {/* 纸飞机 */}
          {frame >= planeStart && frame <= planeEnd + 6 && (
            <g transform={`translate(${pa.x} ${pa.y}) rotate(${planeAngle})`} opacity={Math.min(1, (frame - planeStart) / 10)}>
              <path
                d="M -20 -3 L 22 0 L -16 13 L -8 2 Z"
                fill="#ffffff"
                stroke={INK}
                strokeWidth={3.4}
                strokeLinejoin="round"
                filter="url(#一笔路-抖动-细)"
              />
              <path d="M -8 2 L 11 0" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
            </g>
          )}
        </svg>

        {/* 落款 */}
        <div
          style={{
            position: "absolute",
            left: 134,
            top: 516,
            fontFamily: "'LXGW WenKai', 'KaiTi', serif",
            fontSize: 32,
            letterSpacing: 3,
            color: "#5b6472",
            opacity: signIn,
            transform: `translateY(${(1 - signIn) * 8}px)`,
          }}
        >
          —— {SIGN}
        </div>

        {/* 红印章 */}
        {frame >= sealFrame && (
          <div
            style={{
              position: "absolute",
              left: 946,
              top: 448,
              width: 118,
              height: 118,
              border: `5px solid ${SEAL}`,
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `rotate(-8deg) scale(${sealP})`,
              opacity: Math.min(1, sealP * 1.4),
              color: SEAL,
              fontFamily: "'Ma Shan Zheng', 'KaiTi', serif",
              fontSize: 54,
              lineHeight: 1,
              boxShadow: "inset 0 0 0 3px rgba(178,58,46,0.18)",
            }}
          >
            出发
          </div>
        )}

        {/* 笔手 */}
        {pen && <PenHand x={pen.x} y={pen.y} />}
      </div>

      {/* 音效 */}
      <音效 文件="08纸张/paper-slide.wav" 帧={0} 音量={0.26} />
      <音效 文件="01转场/whoosh-03.wav" 帧={START_AT} 音量={0.2} />
      <音效 文件="03弹跳/pop-02.wav" 帧={START_AT + 214} 音量={0.16} />
      <音效 文件="01转场/whoosh-05.wav" 帧={planeStart} 音量={0.14} />
      <音效 文件="04点击/click-02.wav" 帧={sealFrame} 音量={0.3} />
      <音效 文件="10上升/riser-02.wav" 帧={sealFrame - 24} 音量={0.1} />
    </AbsoluteFill>
  );
};

export const 视频配置 = {
  id: "手绘一笔路",
  fps: 60,
  width: 1920,
  height: 1080,
  durationInFrames: TOTAL_FRAMES,
} as const;

export default 手绘一笔路;
