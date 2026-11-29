import React, { useMemo, useState, useEffect } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, staticFile, delayRender, continueRender } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { CHAR_DATA } from '../数据/char-strokes';
import { preloadStrokeData, getMedians } from '../数据/stroke-data';

/**
 * 手绘字体对比 —— 笔手绘制箭头 SVG → 逐笔写出「小猫的喝水日常」
 * → 下方 5 行相同文字，各用一种手写字体做中线遮罩揭示
 * 迁移自 D:\ceshi\src\categories\handdrawn\ArrowHandDrawn.tsx
 */

const FONT_FACES = [
  ['LXGW WenKai', 'fonts/LXGWWenKai-Regular.ttf'],
  ['Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf'],
  ['ZCOOL QingKe HuangYou', 'fonts/ZCOOLQingKeHuangYou-Regular.ttf'],
  ['Long Cang', 'fonts/LongCang-Regular.ttf'],
  ['Liu Jian Mao Cao', 'fonts/LiuJianMaoCao-Regular.ttf'],
] as const;

const fontCss = FONT_FACES.map(([name, file]) =>
  `@font-face{font-family:"${name}";src:url("${staticFile(file)}") format("truetype");font-display:swap}`
).join('');

const GlobalFonts: React.FC = () => (
  <style>{fontCss}</style>
);

const SketchFilter: React.FC = () => (
  <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
      <filter id="handdrawn-sketch">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

const VB_W = 186.5;
const VB_H = 57;
const SCALE = 10;

const rawPaths = [
  "m27.5 21.9c-2.1-2.2-5.5-6.4-5.5-12.5 0-4.8 2.2-9.1 4.6-9s3 2 2.7 4.6c-0.4 2.8-2.1 7.4 1.6 12.6",
  "m52.6 16c-1.8-0.8-5.7-2.3-8.9-2.2-10.7-0.1-19.6 7.4-19.8 20.2-0.1 3.6 0.4 11 2.8 13.6 1.2 1.2 6.1 0.6 6.9-0.1 2-1.6 0.3-4.1-1.5-4m1.7 3.8c2 0 6.1 0.3 10.1 0.3h8.5",
  "m49.7 46.8c4.2 1.2 7.8 2.2 10.6 2.1 2.1 0 4.3-0.3 4.2-3.1-0.4-1.9-2.7-2.1-5.6-2.8 2.8 0.6 4.6 1.3 7.6 1.2 1.1 0 1.6 0 2.6-0.1",
  "m68 37.1c0.9 1.8 1.4 3.9 1.5 7.5-0.1 1.9 0.1 3.8 1.2 3.8 2.7 0.1 2.4-5.5-0.5-12.2",
  "m72.6 43.5c4.9-1 9-3.7 10-8.2 1.1-5.3-1.4-10.4-3.4-13.1 0.3-3-0.9-8.9-2.4-9-1.8 0.2-4.4 3.2-5.7 5.1-1.6-0.4-5.7-1-10-0.1-0.9-1.6-3.9-5.5-5.5-5.5-1.4 0.1-4.1 5.4-4.8 8.7",
  "m80.8 33.4c2.2-0.4 4.5-0.8 6.1-0.9",
  "m80.6 35.7c1.3 0.1 3.8 0.7 5.1 1.1",
  "m0.6 46.8c-0.7 0-0.6 1.2 0 1.2h26.8c0.7-0.1 1-1.2-0.5-1.2h-26.3z",
  "m80.3 46.8c-0.6 0-0.7 1.2 0.1 1.2h51.4 0.2c0.8-0.1 0.5-1.2-0.4-1.2h-51.3z",
  "m173 46.8h0.1c-0.7-0.2-0.9 1.2 0 1.2h13.5v-1.2h-13.6z",
  "m147.2 39.2c3.5-2.8 8.7-1.7 8.9-1 0.3 0.5 0.1 1.4 0.1 1.4",
  "m162.3 42.1-0.6 0.5c-3.3-1.9-7.1-3.6-11.6-3.6-9 0-13.1 4-14 5.8 0.4 1 4.4 4.4 10.7 4.7 6.4 0.3 10.1-1.1 14.1-3.5l1.6-1c1.7 0.9 5 2.9 6 2.8 0.4-0.9-0.4-3.2-0.8-4.2 0.3-0.4 1.2-4.1 0.8-4.6-0.6-1-5.1 2.1-6.2 3.1z",
  "m144.6 39.5c3.2 2.4 3.3 7.4 0.1 9.4",
];

const timeline = [
  { path: rawPaths[0], dur: 20 },
  { path: rawPaths[1], dur: 35 },
  { path: rawPaths[2], dur: 20 },
  { path: rawPaths[3], dur: 15 },
  { path: rawPaths[4], dur: 28 },
  { path: rawPaths[5], dur: 10 },
  { path: rawPaths[6], dur: 10 },
  { path: rawPaths[7], dur: 15 },
  { path: rawPaths[8], dur: 18 },
  { path: rawPaths[9], dur: 12 },
  { path: rawPaths[10], dur: 12 },
  { path: rawPaths[11], dur: 25 },
  { path: rawPaths[12], dur: 14 },
];

interface TimelineItem { path: string; startFrame: number; duration: number; }
const computedTimeline: TimelineItem[] = [];
let arrowEndFrame = 0;
timeline.forEach(item => {
  computedTimeline.push({ path: item.path, startFrame: arrowEndFrame, duration: item.dur });
  arrowEndFrame += item.dur;
});

const SVG_W = VB_W * SCALE;
const SVG_H = VB_H * SCALE;
const OFF_X = (1920 - SVG_W) / 2;
const OFF_Y = (1080 - SVG_H) / 2 - 80;

const PenHand: React.FC<{ x: number; y: number; small?: boolean }> = ({ x, y, small }) => {
  const w = small ? 120 : 180;
  const h = small ? 96 : 144;
  const ox = small ? 36 : 54;
  const oy = small ? 32 : 49;
  return (
    <div style={{ position: 'absolute', left: x, top: y, zIndex: 999, pointerEvents: 'none' }}>
      <img src={staticFile('pen-transparent.png')} alt=""
        style={{ width: w, height: h, transformOrigin: `${ox}px ${oy}px`,
          transform: `translate(-${ox}px, -${oy}px) rotate(-10deg)`,
          filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))' }} />
    </div>
  );
};

const ArrowSegment: React.FC<{ path: string; startFrame: number; duration: number }> = ({ path, startFrame, duration }) => {
  const frame = useCurrentFrame();
  const props = useMemo(() => {
    try { return new svgPathProperties(path); } catch { return null; }
  }, [path]);
  const pathLength = props?.getTotalLength() ?? 1000;
  if (frame < startFrame) return null;
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const showHand = frame <= startFrame + duration;
  let hx = 0, hy = 0;
  if (showHand && props) {
    try { const p = props.getPointAtLength(pathLength * progress); hx = OFF_X + p.x * SCALE; hy = OFF_Y + p.y * SCALE; } catch {}
  }
  return (
    <>
      <path d={path} fill="none" stroke="#000000" strokeWidth={2}
        strokeLinecap="round" strokeLinejoin="round"
        filter="url(#handdrawn-sketch)"
        strokeDasharray={pathLength} strokeDashoffset={pathLength * (1 - progress)} />
      {showHand && <PenHand x={hx} y={hy} />}
    </>
  );
};

const FONT_SIZE = 36;
const CHAR_GAP = 28;
const CHAR_STEP = FONT_SIZE + CHAR_GAP;
const TEXT_X = 120;
const TEXT_Y = OFF_Y + SVG_H + 40;
const CHF_SCALE = FONT_SIZE / 1024;

const STROKE_DURATION = 3;
const STROKE_STEP = STROKE_DURATION;
const DRAW_FRAMES = STROKE_DURATION - 1;

interface FlatStroke { charIdx: number; path: string; }
const ALL_STROKES: FlatStroke[] = [];
CHAR_DATA.forEach((cd, ci) => {
  cd.strokes.forEach(path => { ALL_STROKES.push({ charIdx: ci, path }); });
});

const TARGET = '小猫的喝水日常';
const CHAR_COUNT = TARGET.length;

const TEXT_START = arrowEndFrame;
const TEXT_TOTAL = ALL_STROKES.length * STROKE_STEP;
const MASK_DUR = 28;
const MASK_GAP = 10;
const MASK_COUNT = 5;
const LINE_GAP = 48;
const END_GAP = 10;
const MASK_STARTS: number[] = [];
for (let i = 0; i < MASK_COUNT; i++) {
  MASK_STARTS.push(TEXT_START + TEXT_TOTAL + MASK_GAP + i * (MASK_DUR + MASK_GAP));
}
export const TOTAL_FRAMES = MASK_STARTS[MASK_COUNT - 1] + MASK_DUR + END_GAP;

const medianToViewBox = (mx: number, my: number, scale: number): { x: number; y: number } => ({
  x: mx * scale,
  y: (900 - my) * scale,
});

const buildMedianPoints = (medians: number[][][], scale: number, charOffset: number): { x: number; y: number }[] => {
  const pts: { x: number; y: number }[] = [];
  medians.forEach((stroke) => {
    stroke.forEach(([mx, my]) => {
      const vb = medianToViewBox(mx, my, scale);
      pts.push({ x: charOffset + vb.x, y: vb.y });
    });
  });
  return pts;
};

interface MedianRevealProps {
  x: number; y: number; fontSize: number; fontFamily: string;
  startFrame: number;
  charMedians: (number[][][] | null)[];
}
const MedianReveal: React.FC<MedianRevealProps> = ({
  x, y, fontSize, fontFamily, startFrame, charMedians,
}) => {
  const frame = useCurrentFrame();
  const textFrame = frame - startFrame;
  if (textFrame < 0) return null;

  const scale = fontSize / 1024;
  const FRAMES_PER_CHAR = Math.floor(MASK_DUR / CHAR_COUNT);

  const curIdx = Math.min(Math.floor(textFrame / FRAMES_PER_CHAR), CHAR_COUNT - 1);
  const charProg = Math.min(1, (textFrame - curIdx * FRAMES_PER_CHAR) / FRAMES_PER_CHAR);

  let trailPoints: { x: number; y: number }[] = [];

  const md = charMedians[curIdx];
  if (md) {
    const pts = buildMedianPoints(md, scale, curIdx * CHAR_STEP);
    const cutIdx = Math.floor(charProg * pts.length);
    trailPoints = pts.slice(0, Math.max(1, cutIdx));
  }

  const lastPt = trailPoints.length > 0 ? trailPoints[trailPoints.length - 1] : null;
  const penX = lastPt ? x + lastPt.x : x;
  const penY = lastPt ? y + lastPt.y : y + fontSize * 0.5;

  const showPen = textFrame < MASK_DUR - 1 && charProg < 1;

  return (
    <>
      <svg width={CHAR_STEP * CHAR_COUNT} height={fontSize}
        viewBox={`0 0 ${CHAR_STEP * CHAR_COUNT} ${fontSize}`}
        style={{ position: 'absolute', left: x, top: y }}>
        <defs>
          <mask id={`wmask-${startFrame}`}>
            <rect width="100%" height="100%" fill="black" />
            {trailPoints.length > 0 && (
              <circle cx={trailPoints[0].x} cy={trailPoints[0].y}
                r={fontSize * 0.45} fill="white" />
            )}
            {trailPoints.map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y}
                r={fontSize * 0.35} fill="white" />
            ))}
          </mask>
        </defs>
        {TARGET.split('').map((char, idx) => {
          if (idx > curIdx) return null;
          return (
              <text key={idx} x={idx * CHAR_STEP} y={fontSize}
              fontFamily={fontFamily} fontSize={fontSize} fill="#000000"
              mask={idx === curIdx ? `url(#wmask-${startFrame})` : undefined}>
              {char}
            </text>
          );
        })}
      </svg>
      {showPen && penX > x && <PenHand x={penX} y={penY} small />}
    </>
  );
};

const TextStrokeLine: React.FC = () => {
  const frame = useCurrentFrame();

  const propsArr = useMemo(() => ALL_STROKES.map(s => {
    try { return new svgPathProperties(s.path); } catch { return null; }
  }), []);

  const lengths = useMemo(() => propsArr.map(p => {
    try { return p?.getTotalLength() || 0; } catch { return 0; }
  }), [propsArr]);

  const textFrame = frame - TEXT_START;
  if (textFrame < 0) return null;

  const absIdx = Math.min(Math.floor(textFrame / STROKE_STEP), ALL_STROKES.length - 1);
  const localF = textFrame - absIdx * STROKE_STEP;
  const drawing = localF < STROKE_DURATION;
  const lastStroke = absIdx === ALL_STROKES.length - 1;
  const prog = drawing ? Math.min(1, localF / DRAW_FRAMES) : 1;

  let handX: number | null = null;
  let handY: number | null = null;
  if (drawing && !(lastStroke && localF >= STROKE_DURATION - 1) && absIdx < ALL_STROKES.length) {
    const props = propsArr[absIdx];
    if (props) {
      const len = lengths[absIdx];
      try {
        const pt = props.getPointAtLength(prog * len);
        const charOff = ALL_STROKES[absIdx].charIdx * CHAR_STEP;
        handX = TEXT_X + charOff + pt.x * CHF_SCALE;
        handY = TEXT_Y + (900 - pt.y) * CHF_SCALE;
      } catch {}
    }
  }

  const svgW = CHAR_STEP * 7;
  return (
    <>
      <svg width={svgW} height={FONT_SIZE}
        viewBox={`0 0 ${svgW} ${FONT_SIZE}`}
        style={{ position: 'absolute', left: TEXT_X, top: TEXT_Y }}>
        {ALL_STROKES.map((stroke, i) => {
          if (textFrame < i * STROKE_STEP) return null;
          const sLocalF = textFrame - i * STROKE_STEP;
          const sProg = Math.min(1, sLocalF / DRAW_FRAMES);
          const len = lengths[i] || 0;
          return (
            <g key={i}
              transform={`translate(${stroke.charIdx * CHAR_STEP}, 0) scale(${CHF_SCALE}) scale(1, -1) translate(0, -900)`}>
              <path d={stroke.path} fill="none" stroke="#000000" strokeWidth={24}
                strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={len} strokeDashoffset={len * (1 - sProg)} />
            </g>
          );
        })}
      </svg>
      {handX !== null && <PenHand x={handX} y={handY!} />}
    </>
  );
};

const FONT_NAMES = ['LXGW WenKai', 'Ma Shan Zheng', 'ZCOOL QingKe HuangYou', 'Long Cang', 'Liu Jian Mao Cao'];

const ArrowSketch: React.FC = () => {
  const [mmhReady, setMmhReady] = useState(false);
  useEffect(() => {
    const handle = delayRender();
    preloadStrokeData().then(() => { setMmhReady(true); continueRender(handle); });
  }, []);

  const charMedians: (number[][][] | null)[] = useMemo(() => {
    if (!mmhReady) return TARGET.split('').map(() => null);
    return TARGET.split('').map((char) => getMedians(char) ?? null);
  }, [mmhReady]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#fbf8f3', overflow: 'hidden' }}>
      <GlobalFonts />
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.08,
        mixBlendMode: 'multiply', pointerEvents: 'none',
        backgroundImage: `url('https://www.transparenttextures.com/patterns/paper-fibers.png')`,
      }} />
      <SketchFilter />
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        style={{
          position: 'absolute', left: OFF_X, top: OFF_Y,
          width: SVG_W, height: SVG_H,
        }}
      >
        {computedTimeline.map((item, i) => (
          <ArrowSegment key={i} path={item.path} startFrame={item.startFrame} duration={item.duration} />
        ))}
      </svg>
      <TextStrokeLine />
{mmhReady && FONT_NAMES.map((family, i) => (
          <MedianReveal key={family} x={TEXT_X} y={TEXT_Y + LINE_GAP * (i + 1)}
            fontSize={FONT_SIZE} fontFamily={family}
            startFrame={MASK_STARTS[i]} charMedians={charMedians} />
        ))}
    </AbsoluteFill>
  );
};

export const ArrowHandDrawn: React.FC = () => {
  return <ArrowSketch />;
};

export const 视频配置 = {
  id: "手绘字体对比",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: TOTAL_FRAMES,
} as const;

export default ArrowHandDrawn;
