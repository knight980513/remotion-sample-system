import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, staticFile, Audio, Sequence } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { 本地字体 } from "../../../字体/本地字体";
import { WindLines } from '../../物理/WindLines';
import { calculateDrift } from '../../物理/behaviors/Drift';
import { calculateFanRotation } from '../../物理/behaviors/Spin';

const maShanZheng = 本地字体('Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf');

// 音效辅助组件：在指定帧播放音效库中的一条音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const pseudoRandom = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const HandDrawnFilter: React.FC = () => {
  const frame = useCurrentFrame();
  const sketchSeed = Math.floor(frame / 3);
  return (
    <svg style={{ position: 'absolute', width: 0, height: 0 }}>
      <defs>
        <filter id="handdrawn-sketch">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" seed={sketchSeed} />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="ink-bleed-soft">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id="ink-bleed-wide">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
    </svg>
  );
};

const SketchPath: React.FC<{
  path: string;
  startFrame: number;
  duration: number;
  stroke?: string;
  strokeWidth?: number;
}> = ({ path, startFrame, duration, stroke = '#2d3436', strokeWidth = 5 }) => {
  const frame = useCurrentFrame();
  const pathLength = useMemo(() => {
    try { return new svgPathProperties(path).getTotalLength(); }
    catch { return 1000; }
  }, [path]);
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const strokeOffset = pathLength * (1 - progress);
  if (frame < startFrame) return null;
  return (
    <path d={path} fill="none" stroke={stroke} strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={pathLength} strokeDashoffset={strokeOffset}
      style={{ filter: 'url(#handdrawn-sketch)' }} />
  );
};

const DrawnPath: React.FC<{
  d: string;
  drawStart: number;
  drawDuration: number;
  stroke?: string;
  strokeWidth?: number;
  fill?: string;
  strokeDasharray?: string;
}> = ({ d, drawStart, drawDuration, stroke, strokeWidth, fill, strokeDasharray }) => {
  const frame = useCurrentFrame();
  if (frame < drawStart) return null;
  if (frame <= drawStart + drawDuration) {
    return <SketchPath path={d} startFrame={drawStart} duration={drawDuration} stroke={stroke} strokeWidth={strokeWidth} />;
  }
  return (
    <path d={d} fill={fill || 'none'} stroke={stroke || '#2d3436'} strokeWidth={strokeWidth || 5}
      strokeLinecap="round" strokeLinejoin="round" strokeDasharray={strokeDasharray}
      style={{ filter: 'url(#handdrawn-sketch)' }} />
  );
};

const WhiteboardHand: React.FC<{ path: string; startFrame: number; duration: number }> = ({ path, startFrame, duration }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const coords = useMemo(() => {
    if (frame < startFrame || frame > startFrame + duration) return { x: 0, y: 0 };
    try {
      const properties = new svgPathProperties(path);
      return properties.getPointAtLength(properties.getTotalLength() * progress);
    } catch { return { x: 0, y: 0 }; }
  }, [path, progress, startFrame, duration, frame]);
  if (frame < startFrame || frame > startFrame + duration) return null;
  return (
    <div style={{ position: 'absolute', left: coords.x, top: coords.y, zIndex: 999, pointerEvents: 'none' }}>
      <img src={staticFile('pen-transparent.png')} alt="hand" style={{
        width: '180px', height: '144px', transformOrigin: '54px 49px',
        transform: 'translate(-54px, -49px)',
        filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
      }} />
    </div>
  );
};

const StopMotionText: React.FC<{
  text: string; x: number; y: number; fontSize: number;
  color: string; startFrame: number; duration?: number;
}> = ({ text, x, y, fontSize, color, startFrame, duration = 1 }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const chars = text.split('');
  const charsToShow = duration <= 1 ? chars.length
    : Math.min(chars.length, Math.ceil(((frame - startFrame) / duration) * chars.length));
  return (
    <div style={{ position: 'absolute', left: x, top: y, fontFamily: maShanZheng, fontSize: `${fontSize}px`, color, letterSpacing: '0.05em' }}>
      {chars.slice(0, charsToShow).map((char, i) => {
        const jitterX = Math.round(pseudoRandom(startFrame + i * 7) * 2);
        const jitterY = Math.round(pseudoRandom(startFrame + i * 13) * 2);
        const jitterRotate = Math.round(pseudoRandom(startFrame + i * 19) * 3) - 1;
        return (
          <span key={i} style={{ display: 'inline-block', transform: `translate(${jitterX}px, ${jitterY}px) rotate(${jitterRotate}deg)` }}>
            {char}
          </span>
        );
      })}
    </div>
  );
};

const HandwrittenTextSVG: React.FC<{
  text: string; x: number; y: number; fontSize: number;
  color: string; startFrame: number; duration: number;
  charSpacing?: number;
}> = ({ text, x, y, fontSize, color, startFrame, duration, charSpacing = 0 }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const chars = text.split('');
  const charsToShow = Math.min(chars.length, Math.ceil(((frame - startFrame) / duration) * chars.length));
  return (
    <text x={x} y={y} fontFamily={maShanZheng} fontSize={fontSize} fill={color}
      style={{ filter: 'url(#handdrawn-sketch)' }}>
      {chars.slice(0, charsToShow).map((char, i) => {
        const jx = (pseudoRandom(startFrame * 3 + i * 7) - 0.5) * 3;
        const jy = (pseudoRandom(startFrame * 3 + i * 13) - 0.5) * 3;
        return (
          <tspan key={i} dx={i === 0 ? 0 : charSpacing} dy={jy} style={{ transform: `translateX(${jx}px)` }}>
            {char}
          </tspan>
        );
      })}
    </text>
  );
};

const HandAtPosition: React.FC<{ x: number; y: number; startFrame: number; endFrame: number }> = ({ x, y, startFrame, endFrame }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame || frame > endFrame) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, zIndex: 999, pointerEvents: 'none' }}>
      <img src={staticFile('pen-transparent.png')} alt="hand" style={{
        width: '180px', height: '144px', transformOrigin: '54px 49px',
        transform: 'translate(-54px, -49px)',
        filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
      }} />
    </div>
  );
};

const makeTextPath = (text: string, x: number, y: number, charWidth: number): string => {
  return `M ${x} ${y} L ${x + text.length * charWidth} ${y}`;
};

const PATH_TITLE_UL = 'M 100,180 L 380,180';
const PATH_SUBTITLE_UL = 'M 400,220 L 800,220';

const P_FEATHER_SHAFT = 'M 280,420 L 290,570';
const P_FEATHER_LEFT = 'M 280,420 C 230,450 210,510 240,560 C 250,575 270,580 290,570';
const P_FEATHER_RIGHT = 'M 290,420 C 340,450 360,510 330,560 C 320,575 300,580 290,570';
const P_FEATHER_BARBS = [
  'M 235,480 L 285,490',
  'M 225,515 L 285,520',
  'M 235,545 L 285,548',
  'M 335,480 L 285,490',
  'M 345,515 L 285,520',
  'M 335,545 L 285,548',
];

const P_FAN_BLADES = [
  'M 1550,500 C 1520,420 1580,420 1550,500',
  'M 1550,500 C 1470,530 1470,590 1550,500',
  'M 1550,500 C 1630,530 1630,590 1550,500',
];
const P_FAN_CENTER = 'M 1535,500 A 15,15 0 1,0 1565,500 A 15,15 0 1,0 1535,500';

const PATH_FEATHER_LABEL_UL = 'M 150,620 L 350,620';
const PATH_FAN_LABEL_UL = 'M 1370,460 L 1550,460';

const T = {
  TITLE:        0,    TITLE_DUR:    30,
  TITLE_UL:     6,    TITLE_UL_DUR: 22,
  SUBTITLE:     30,   SUBTITLE_DUR: 30,
  SUBTITLE_UL:  36,   SUBTITLE_UL_DUR: 22,
  FEATHER_SHAFT:     60,   FEATHER_SHAFT_DUR: 18,
  FEATHER_LEFT:      78,   FEATHER_LEFT_DUR:  22,
  FEATHER_RIGHT:     100,  FEATHER_RIGHT_DUR: 22,
  BARB_1:  122,  BARB_DUR: 4,
  BARB_2:  126,
  BARB_3:  130,
  BARB_4:  134,
  BARB_5:  138,
  BARB_6:  142,
  FAN_CENTER: 146,  FAN_CENTER_DUR: 12,
  FAN_BLADE_1: 158, FAN_BLADE_DUR: 16,
  FAN_BLADE_2: 174,
  FAN_BLADE_3: 190,
  FEATHER_LABEL: 206, FEATHER_LABEL_DUR: 14,
  FEATHER_LABEL_UL: 210, FEATHER_LABEL_UL_DUR: 10,
  FAN_LABEL:      220, FAN_LABEL_DUR: 14,
  FAN_LABEL_UL:   224, FAN_LABEL_UL_DUR: 10,
  PHYSICS:  234,
  WIND:     239,
  DRIFT:    245,
  FADE:     265,
  FADE_END: 292,
};

const S1_BASE = 300;
const S2_BASE = 500;
const S3_BASE = 700;
const S4_BASE = 900;
const TOTAL_FRAMES = 1020;

const NewtonScene: React.FC = () => {
  const frame = useCurrentFrame();
  const CS = S1_BASE + 18;
  const f = frame - CS;
  const APPLE_STR = 0; const APPLE_DUR = 18;
  const STEM_STR = 20; const STEM_DUR = 5;
  const LEAF_STR = 27; const LEAF_DUR = 5;
  const TITLE_STR = 34; const TITLE_DUR = 18;
  const UL_STR = 54; const UL_DUR = 10;
  const FALL_STR = 66;
  const IMPACT_STR = 74;

  const appleP = 'M 236,260 C 224,245 218,230 222,218 C 226,206 236,200 246,202 C 256,204 262,214 258,226 C 254,238 246,254 238,264 Z';
  const stemP = 'M 244,208 C 247,202 250,194 246,186';
  const leafP = 'M 247,194 Q 260,186 270,194';
  const textPath = 'M 200,380 L 500,380';

  const titleCenterX = 225; const titleCenterY = 380;
  const impactX = 280; const impactY = 380;

  const fallY = interpolate(f, [FALL_STR, FALL_STR + 10], [0, 130], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 0, 0.28, 1),
  });

  const bouncePhase = Math.max(0, f - IMPACT_STR);
  const squashX = bouncePhase < 4
    ? interpolate(bouncePhase, [0, 2, 4], [1, 0.65, 0.85])
    : bouncePhase < 10
    ? interpolate(bouncePhase, [4, 7, 10], [0.85, 0.95, 1])
    : 1;
  const squashY = bouncePhase < 4
    ? interpolate(bouncePhase, [0, 2, 4], [1, 1.5, 1.12])
    : bouncePhase < 10
    ? interpolate(bouncePhase, [4, 7, 10], [1.12, 1.04, 1])
    : 1;
  const bounces = bouncePhase < 4
    ? interpolate(bouncePhase, [0, 4], [0, -12])
    : bouncePhase < 10
    ? interpolate(bouncePhase, [4, 7, 10], [-12, -4, 0])
    : 0;
  const shake = bouncePhase > 0 && bouncePhase < 12 ? Math.sin(bouncePhase * 1.8) * (4 - bouncePhase * 0.3) : 0;

  return (
    <>
      <svg style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible' }}>
        <g transform={`translate(${shake}, 0)`}>
          <g transform={`translate(0 ${f >= FALL_STR ? fallY : 0}) scale(${squashX}, ${squashY})`}>
            <g transform={f >= IMPACT_STR ? `translate(0, ${bounces})` : ''}>
              <DrawnPath d={appleP} drawStart={CS + APPLE_STR} drawDuration={APPLE_DUR} strokeWidth={4} fill="#c0392b22" />
              <DrawnPath d={stemP} drawStart={CS + STEM_STR} drawDuration={STEM_DUR} strokeWidth={3} stroke="#5d4037" />
              <DrawnPath d={leafP} drawStart={CS + LEAF_STR} drawDuration={LEAF_DUR} strokeWidth={3} stroke="#27ae60" />
            </g>
          </g>
        </g>
        <DrawnPath d={textPath} drawStart={CS + UL_STR} drawDuration={UL_DUR} strokeWidth={3} stroke="#8d6e63" />
        {f < IMPACT_STR && (
          <HandwrittenTextSVG text="牛顿发现苹果" x={titleCenterX} y={titleCenterY + 4} fontSize={40} color="#5d4037"
            startFrame={CS + TITLE_STR} duration={TITLE_DUR} charSpacing={36} />
        )}
        {f >= IMPACT_STR + 1 && f < IMPACT_STR + 20 && (() => {
          const flashT = (f - IMPACT_STR) / 10;
          const flashOp = interpolate(flashT, [0, 0.1, 0.3], [0, 0.5, 0], { extrapolateRight: 'clamp' });
          return <circle cx={impactX} cy={impactY} r={100} fill="#ff0" opacity={flashOp} style={{ filter: 'url(#ink-bleed-wide)' }} />;
        })()}
        {f >= IMPACT_STR && '牛顿发现苹果'.split('').map((char, i) => {
          const delay = i * 2;
          const t = Math.max(0, (f - IMPACT_STR - delay) / 22);
          const seed = i * 31 + 7;
          const cx = titleCenterX + i * 36;
          const cy = titleCenterY + 4;
          const dx = cx - impactX;
          const dy = cy - impactY;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          const speed = 4 + pseudoRandom(seed) * 3;
          const sx = (dx / d) * speed * t * 70;
          const sy = (dy / d) * speed * t * 70 + 130 * t * t;
          const rot = (pseudoRandom(seed + 6) - 0.5) * 600 * t;
          const s = 1 + t * 2;
          const blur = Math.max(0, (t - 0.2) * 15);
          const op = 1 - Math.min(1, t * 0.9);
          return (
            <text key={i} x={cx} y={cy}
              fontFamily={maShanZheng} fontSize={40} fill="#5d4037"
              opacity={op}
              transform={`translate(${sx}, ${sy}) rotate(${rot} ${cx} ${cy}) scale(${s})`}
              style={{ filter: blur > 0 ? `blur(${blur}px)` : 'none' }}>
              {char}
            </text>
          );
        })}
        {f >= IMPACT_STR && f < IMPACT_STR + 18 && Array.from({ length: 8 }).map((_, i) => {
          const t = (f - IMPACT_STR) / 16;
          const seed = i * 37;
          const a = pseudoRandom(seed) * Math.PI * 2;
          const d = (pseudoRandom(seed + 3) * 50 + 15) * t;
          return <circle key={i} cx={impactX + Math.cos(a) * d}
            cy={impactY + Math.sin(a) * d + 50 * t * t}
            r={Math.max(1, 3 - t * 3)}
            fill="#5d4037" opacity={1 - t} />;
        })}
      </svg>
      <WhiteboardHand path={appleP} startFrame={CS + APPLE_STR} duration={APPLE_DUR} />
      <WhiteboardHand path={stemP} startFrame={CS + STEM_STR} duration={STEM_DUR} />
      <WhiteboardHand path={leafP} startFrame={CS + LEAF_STR} duration={LEAF_DUR} />
      <WhiteboardHand path={textPath} startFrame={CS + UL_STR} duration={UL_DUR} />
      <WhiteboardHand path={makeTextPath("牛顿发现苹果", 225, 364, 36)} startFrame={CS + TITLE_STR} duration={TITLE_DUR} />
    </>
  );
};

const PendulumScene: React.FC = () => {
  const frame = useCurrentFrame();
  const CS = S2_BASE + 18;
  const f = frame - CS;
  const PIVOT_STR = 0; const PIVOT_DUR = 6;
  const COIN_STR = 8; const COIN_DUR = 18;
  const INNER_STR = 28; const INNER_DUR = 6;
  const YUAN_STR = 36; const YUAN_DUR = 4;
  const ROPE_STR = 42; const ROPE_DUR = 10;
  const ANCHOR_STR = 54; const ANCHOR_DUR = 5;
  const TITLE_STR = 61; const TITLE_DUR = 14;
  const SWING_STR = 77;

  const pivotPath = 'M 300,100 A 5,5 0 1,0 300,90 A 5,5 0 1,0 300,100';
  const coinBody = 'M 480,150 C 465,135 465,165 480,180 C 495,165 495,135 480,150 Z';
  const coinInner = 'M 480,156 C 472,148 472,170 480,174 C 488,170 488,148 480,156 Z';
  const initRope = 'M 300,100 L 480,150';
  const anchorX = 'M 294,95 L 306,105 M 306,95 L 294,105';

  const pivotX = 300; const pivotY = 100; const ropeLen = 200;
  const initAngle = 70;
  const swingT = f - SWING_STR;
  const damping = useMemo(() => Math.exp(-Math.max(0, swingT) * 0.005), [swingT]);
  const angle = useMemo(() => initAngle * Math.cos(Math.max(0, swingT) * 0.11) * damping, [swingT, damping]);
  const coinX = useMemo(() => pivotX + ropeLen * Math.sin(angle * Math.PI / 180), [angle]);
  const coinY = useMemo(() => pivotY + ropeLen * Math.cos(angle * Math.PI / 180), [angle]);

  return (
    <>
      <svg style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible' }}>
        <DrawnPath d={pivotPath} drawStart={CS + PIVOT_STR} drawDuration={PIVOT_DUR} strokeWidth={4} stroke="#2d3436" fill="#2d3436" />
        <DrawnPath d={anchorX} drawStart={CS + ANCHOR_STR} drawDuration={ANCHOR_DUR} strokeWidth={3} stroke="#5d4037" />
        {frame < CS + SWING_STR ? (
          <DrawnPath d={initRope} drawStart={CS + ROPE_STR} drawDuration={ROPE_DUR} strokeWidth={3} stroke="#8d6e63" />
        ) : (
          <line x1={pivotX} y1={pivotY} x2={coinX} y2={coinY}
            stroke="#8d6e63" strokeWidth={3} strokeLinecap="round"
            style={{ filter: 'url(#handdrawn-sketch)' }} />
        )}
        <g transform={f >= SWING_STR ? `translate(${coinX - 480}, ${coinY - 150})` : ''}>
          <DrawnPath d={coinBody} drawStart={CS + COIN_STR} drawDuration={COIN_DUR} strokeWidth={4} fill="#f39c1222" />
          <DrawnPath d={coinInner} drawStart={CS + INNER_STR} drawDuration={INNER_DUR} strokeWidth={2} stroke="#e67e22" />
          <HandwrittenTextSVG text="¥" x={475} y={172} fontSize={22} color="#e67e22"
            startFrame={CS + YUAN_STR} duration={YUAN_DUR} charSpacing={0} />
        </g>
      </svg>
      <WhiteboardHand path={pivotPath} startFrame={CS + PIVOT_STR} duration={PIVOT_DUR} />
      <WhiteboardHand path={coinBody} startFrame={CS + COIN_STR} duration={COIN_DUR} />
      <WhiteboardHand path={coinInner} startFrame={CS + INNER_STR} duration={INNER_DUR} />
      <WhiteboardHand path={initRope} startFrame={CS + ROPE_STR} duration={ROPE_DUR} />
      <WhiteboardHand path={anchorX} startFrame={CS + ANCHOR_STR} duration={ANCHOR_DUR} />
      <HandAtPosition x={300} y={160} startFrame={CS + ROPE_STR + 2} endFrame={CS + ROPE_STR + 8} />
      <StopMotionText text="金币摆锤" x={360} y={300} fontSize={36} color="#5d4037"
        startFrame={CS + TITLE_STR} duration={TITLE_DUR} />
      <WhiteboardHand path={makeTextPath("¥", 475, 172, 24)} startFrame={CS + YUAN_STR} duration={YUAN_DUR} />
      <WhiteboardHand path={makeTextPath("金币摆锤", 360, 300, 36)} startFrame={CS + TITLE_STR} duration={TITLE_DUR} />
    </>
  );
};

const BeringScene: React.FC = () => {
  const frame = useCurrentFrame();
  const CS = S3_BASE + 18;
  const f = frame - CS;
  const TITLE_STR = 0; const TITLE_DUR = 18;
  const RUS_STR = 19; const RUS_DUR = 20;
  const US_STR = 40; const US_DUR = 18;
  const I_BIG_S = 59; const I_BIG_D = 4;
  const I_SML_S = 64; const I_SML_D = 3;
  const DL_S = 68; const DL_D = 5;
  const DL_L_S = 74; const DL_L_D = 7;
  const ST_S = 82; const ST_D = 6;
  const ST_L_S = 89; const ST_L_D = 7;
  const RU_L_S = 97; const RU_L_D = 5;
  const US_L_S = 103; const US_L_D = 9;
  const SUB_S = 113; const SUB_D = 9;
  const BOAT_S = 123; const BOAT_D = 10;
  const SAIL_S = 134;

  const RUS_COAST = 'M 70,20 C 100,22 130,35 155,55 C 175,72 200,95 220,118 C 238,140 258,160 275,176 C 288,188 300,200 310,210 C 316,216 320,220 318,224 C 310,234 296,246 276,260 C 252,276 228,296 206,318 C 186,338 168,360 152,386 C 140,408 132,430 128,440';
  const US_COAST = 'M 620,20 C 590,22 560,35 535,55 C 515,72 490,95 470,118 C 452,140 432,160 415,176 C 402,188 390,200 380,210 C 374,216 370,220 372,224 C 380,234 394,246 414,260 C 438,276 462,296 484,318 C 504,338 522,360 538,386 C 550,408 558,430 562,440';
  const BIG_DIOMEDE = 'M 330,172 C 336,166 342,173 338,180 C 334,186 326,182 330,172 Z';
  const SML_DIOMEDE = 'M 368,176 C 372,172 376,177 373,181 C 370,184 365,181 368,176 Z';

  const prog = Math.max(0, Math.min(1, (f - SAIL_S) / 55));
  const bx = interpolate(prog, [0, 1], [310, 375]);
  const by = 215 + Math.sin(prog * Math.PI * 2.5) * 6;
  const rock = Math.sin((f - SAIL_S) * 0.2) * 4;

  const hull = `M ${bx - 18},${by} L ${bx + 18},${by} L ${bx + 10},${by + 6} L ${bx - 10},${by + 6} Z`;
  const mast = `M ${bx},${by} L ${bx},${by - 24}`;
  const sail = `M ${bx + 2},${by - 22} L ${bx + 2},${by - 2} L ${bx + 15},${by - 11} Z`;

  return (
    <>
      <StopMotionText text="白令海峡" x={300} y={60} fontSize={36} color="#5d4037"
        startFrame={CS + TITLE_STR} duration={TITLE_DUR} />
      <svg style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible' }}>
        <DrawnPath d={RUS_COAST} drawStart={CS + RUS_STR} drawDuration={RUS_DUR} strokeWidth={5} stroke="#5d4037" />
        <DrawnPath d={US_COAST} drawStart={CS + US_STR} drawDuration={US_DUR} strokeWidth={5} stroke="#5d4037" />
        <DrawnPath d={BIG_DIOMEDE} drawStart={CS + I_BIG_S} drawDuration={I_BIG_D} strokeWidth={3} stroke="#5d4037" fill="#5d403722" />
        <DrawnPath d={SML_DIOMEDE} drawStart={CS + I_SML_S} drawDuration={I_SML_D} strokeWidth={3} stroke="#5d4037" fill="#5d403722" />
        <DrawnPath d={'M 352,100 L 352,440'} drawStart={CS + DL_S} drawDuration={DL_D} strokeWidth={2} stroke="#e74c3c66" strokeDasharray="6 4" />
        <HandwrittenTextSVG text="国际日期变更线" x={358} y={115} fontSize={14} color="#e74c3c88"
          startFrame={CS + DL_L_S} duration={DL_L_D} charSpacing={18} />
        <DrawnPath d={'M 315,290 L 395,290'} drawStart={CS + ST_S} drawDuration={ST_D} strokeWidth={2} stroke="#3498db" />
        <HandwrittenTextSVG text="白令海峡" x={330} y={308} fontSize={18} color="#2980b9"
          startFrame={CS + ST_L_S} duration={ST_L_D} charSpacing={22} />
        <HandwrittenTextSVG text="俄罗斯" x={130} y={465} fontSize={20} color="#5d4037"
          startFrame={CS + RU_L_S} duration={RU_L_D} charSpacing={24} />
        <HandwrittenTextSVG text="阿拉斯加(美国)" x={475} y={465} fontSize={20} color="#5d4037"
          startFrame={CS + US_L_S} duration={US_L_D} charSpacing={24} />
        <HandwrittenTextSVG text="穿越白令海峡的古代先民" x={260} y={520} fontSize={18} color="#8d6e63"
          startFrame={CS + SUB_S} duration={SUB_D} charSpacing={22} />
        {f >= SAIL_S && (
          <g transform={`rotate(${rock} ${bx} ${by})`}>
            <path d={hull} fill="#8d6e6322" stroke="#5d4037" strokeWidth={3}
              strokeLinecap="round" style={{ filter: 'url(#handdrawn-sketch)' }} />
            <path d={mast} fill="none" stroke="#5d4037" strokeWidth={2}
              strokeLinecap="round" style={{ filter: 'url(#handdrawn-sketch)' }} />
            <path d={sail} fill="#f5f0e822" stroke="#5d4037" strokeWidth={2}
              strokeLinecap="round" style={{ filter: 'url(#handdrawn-sketch)' }} />
          </g>
        )}
        {f >= SAIL_S && (
          <path d={`M ${bx - 28} ${by + 10} Q ${bx - 10} ${by + 6} ${bx + 3} ${by + 10} T ${bx + 32} ${by + 10}`}
            fill="none" stroke="#3498db66" strokeWidth={1.5} strokeLinecap="round"
            style={{ filter: 'url(#handdrawn-sketch)' }} />
        )}
      </svg>
      <WhiteboardHand path={RUS_COAST} startFrame={CS + RUS_STR} duration={RUS_DUR} />
      <WhiteboardHand path={US_COAST} startFrame={CS + US_STR} duration={US_DUR} />
      <WhiteboardHand path={BIG_DIOMEDE} startFrame={CS + I_BIG_S} duration={I_BIG_D} />
      <WhiteboardHand path={SML_DIOMEDE} startFrame={CS + I_SML_S} duration={I_SML_D} />
      <WhiteboardHand path={makeTextPath("白令海峡", 300, 60, 36)} startFrame={CS + TITLE_STR} duration={TITLE_DUR} />
      <WhiteboardHand path={makeTextPath("国际日期变更线", 358, 115, 18)} startFrame={CS + DL_L_S} duration={DL_L_D} />
      <WhiteboardHand path={makeTextPath("白令海峡", 330, 308, 22)} startFrame={CS + ST_L_S} duration={ST_L_D} />
      <WhiteboardHand path={makeTextPath("俄罗斯", 130, 465, 24)} startFrame={CS + RU_L_S} duration={RU_L_D} />
      <WhiteboardHand path={makeTextPath("阿拉斯加(美国)", 475, 465, 24)} startFrame={CS + US_L_S} duration={US_L_D} />
      <WhiteboardHand path={makeTextPath("穿越白令海峡的古代先民", 260, 520, 22)} startFrame={CS + SUB_S} duration={SUB_D} />
      <WhiteboardHand path={hull} startFrame={CS + BOAT_S} duration={BOAT_D} />
    </>
  );
};

const WaterDropScene: React.FC = () => {
  const frame = useCurrentFrame();
  const CS = S4_BASE + 18;
  const f = frame - CS;
  const TITLE_STR = 0; const TITLE_DUR = 18;
  const DROP_STR = 20; const DROP_DUR = 10;
  const UL_STR = 32; const UL_DUR = 12;
  const BLEED_STR = 46;

  const ulPath = 'M 280,280 L 440,280';
  const dropPath = 'M 360,80 C 355,88 350,106 350,120 C 350,138 360,148 360,148 C 360,148 370,138 370,120 C 370,106 365,88 360,80 Z';

  const dropFall = interpolate(f, [DROP_STR, DROP_STR + 10], [0, 120], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 0, 0.28, 1),
  });

  const bleedT = Math.max(0, (f - BLEED_STR) / 45);
  const bleedRx = bleedT * 130;
  const bleedRy = bleedT * 55;
  const bleedOp = interpolate(bleedT, [0, 0.25, 0.6, 1], [0, 0.4, 0.2, 0.06], { extrapolateRight: 'clamp' });

  const rippleT = Math.max(0, (f - BLEED_STR) / 20);
  const rippleR = rippleT * 120;
  const rippleOp = interpolate(rippleT, [0, 0.3, 1], [0.6, 0.3, 0], { extrapolateRight: 'clamp' });

  return (
    <>
      <svg style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible' }}>
        <g transform={`translate(0 ${f >= DROP_STR ? dropFall : 0})`}>
          <DrawnPath d={dropPath} drawStart={CS + DROP_STR} drawDuration={DROP_DUR} strokeWidth={3} stroke="#2980b9" fill="#2980b922" />
        </g>
        <DrawnPath d={ulPath} drawStart={CS + UL_STR} drawDuration={UL_DUR} strokeWidth={3} stroke="#8d6e63" />
        <g style={{
          filter: f >= BLEED_STR ? `blur(${Math.min(bleedT * 12, 18)}px)` : 'none',
          opacity: f >= BLEED_STR ? interpolate(bleedT, [0, 0.3, 0.7], [1, 0.5, 0]) : 1,
        }}>
          <HandwrittenTextSVG text="水滴" x={320} y={260} fontSize={52} color="#2980b9"
            startFrame={CS + TITLE_STR} duration={TITLE_DUR} charSpacing={48} />
        </g>
        {f >= BLEED_STR && (
          <>
            <ellipse cx={360} cy={280} rx={bleedRx} ry={bleedRy}
              fill="#2980b9" opacity={bleedOp}
              style={{ filter: 'url(#ink-bleed-wide)' }} />
            <ellipse cx={360} cy={280} rx={bleedRx * 0.6} ry={bleedRy * 0.6}
              fill="#2980b944" opacity={bleedOp * 0.6}
              style={{ filter: 'url(#ink-bleed-wide)' }} />
            <ellipse cx={360} cy={280} rx={bleedRx * 0.3} ry={bleedRy * 0.3}
              fill="#2980b988" opacity={bleedOp * 0.4}
              style={{ filter: 'url(#ink-bleed-wide)' }} />
          </>
        )}
        {f >= BLEED_STR && f < BLEED_STR + 25 && (
          <ellipse cx={360} cy={280} rx={rippleR} ry={rippleR * 0.5}
            fill="none" stroke="#2980b9" strokeWidth={1.5}
            opacity={rippleOp}
            style={{ filter: 'url(#handdrawn-sketch)' }} />
        )}
        {f >= BLEED_STR + 2 && f < BLEED_STR + 18 && Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2 + pseudoRandom(i * 11) * 0.3;
          const t = (f - BLEED_STR - 2) / 14;
          const dist = t * 70 + 10;
          const gravity = t * t * 30;
          const sx = 360 + Math.cos(a) * dist;
          const sy = 280 + Math.sin(a) * dist * 0.4 + gravity;
          const r = Math.max(0.5, 3.5 - t * 3);
          const op = Math.max(0, 1 - t * 1.6);
          return (
            <circle key={i} cx={sx} cy={sy} r={r} fill="#2980b9" opacity={op} />
          );
        })}
      </svg>
      <WhiteboardHand path={dropPath} startFrame={CS + DROP_STR} duration={DROP_DUR} />
      <WhiteboardHand path={ulPath} startFrame={CS + UL_STR} duration={UL_DUR} />
      <WhiteboardHand path={makeTextPath("水滴", 320, 260, 48)} startFrame={CS + TITLE_STR} duration={TITLE_DUR} />
    </>
  );
};

const SceneTitle: React.FC<{ text: string; start: number; color: string }> = ({ text, start, color }) => (
  <>
    <StopMotionText text={text} x={80} y={50} fontSize={24} color={color}
      startFrame={start} duration={16} />
    <WhiteboardHand path={makeTextPath(text, 80, 50, 28)} startFrame={start} duration={16} />
  </>
);

export const FeatherWindScene: React.FC = () => {
  const frame = useCurrentFrame();

  const isPhysics = frame >= T.PHYSICS;
  const fanAngle = calculateFanRotation(frame, T.PHYSICS);
  const drift = calculateDrift(frame, T.DRIFT, 1);
  const driftOpacity = interpolate(frame, [T.FADE, T.FADE_END], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const showWind = frame >= T.WIND;

  return (
    <AbsoluteFill style={{ backgroundColor: '#fbf8f3', overflow: 'hidden' }}>
      <HandDrawnFilter />

      <AbsoluteFill style={{
        backgroundImage: `url('https://www.transparenttextures.com/patterns/paper-fibers.png')`,
        opacity: 0.08, mixBlendMode: 'multiply', pointerEvents: 'none',
      }} />

      {frame < S1_BASE && (
        <>
          <StopMotionText text="羽毛与风扇" x={100} y={150} fontSize={64} color="#5d4037"
            startFrame={T.TITLE} duration={T.TITLE_DUR} />
          <StopMotionText text="—— 手绘物理小实验" x={400} y={190} fontSize={28} color="#8d6e63"
            startFrame={T.SUBTITLE} duration={T.SUBTITLE_DUR} />
          <StopMotionText text="羽毛" x={150} y={600} fontSize={26} color="#5d4037"
            startFrame={T.FEATHER_LABEL} duration={T.FEATHER_LABEL_DUR} />
          <StopMotionText text="风扇" x={1370} y={440} fontSize={26} color="#5d4037"
            startFrame={T.FAN_LABEL} duration={T.FAN_LABEL_DUR} />
          <svg style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible' }}>
            <DrawnPath d={PATH_TITLE_UL} drawStart={T.TITLE_UL} drawDuration={T.TITLE_UL_DUR} strokeWidth={4} />
            <DrawnPath d={PATH_SUBTITLE_UL} drawStart={T.SUBTITLE_UL} drawDuration={T.SUBTITLE_UL_DUR} strokeWidth={4} />
            <g transform={isPhysics ? `translate(${drift.x} ${drift.y}) rotate(${drift.rotation} 280 500)` : undefined}>
              <DrawnPath d={P_FEATHER_SHAFT} drawStart={T.FEATHER_SHAFT} drawDuration={T.FEATHER_SHAFT_DUR} />
              <DrawnPath d={P_FEATHER_LEFT} drawStart={T.FEATHER_LEFT} drawDuration={T.FEATHER_LEFT_DUR} />
              <DrawnPath d={P_FEATHER_RIGHT} drawStart={T.FEATHER_RIGHT} drawDuration={T.FEATHER_RIGHT_DUR} />
              <DrawnPath d={P_FEATHER_BARBS[0]} drawStart={T.BARB_1} drawDuration={T.BARB_DUR} strokeWidth={4} />
              <DrawnPath d={P_FEATHER_BARBS[1]} drawStart={T.BARB_2} drawDuration={T.BARB_DUR} strokeWidth={4} />
              <DrawnPath d={P_FEATHER_BARBS[2]} drawStart={T.BARB_3} drawDuration={T.BARB_DUR} strokeWidth={4} />
              <DrawnPath d={P_FEATHER_BARBS[3]} drawStart={T.BARB_4} drawDuration={T.BARB_DUR} strokeWidth={4} />
              <DrawnPath d={P_FEATHER_BARBS[4]} drawStart={T.BARB_5} drawDuration={T.BARB_DUR} strokeWidth={4} />
              <DrawnPath d={P_FEATHER_BARBS[5]} drawStart={T.BARB_6} drawDuration={T.BARB_DUR} strokeWidth={4} />
            </g>
            <g opacity={driftOpacity}
               transform={isPhysics ? `translate(${drift.x + 50} ${drift.y - 20}) rotate(${drift.rotation + 10} 280 500)` : undefined}
               style={{ display: isPhysics ? undefined : 'none' }}>
              <path d={P_FEATHER_SHAFT} fill="none" stroke="#2d3436" strokeWidth="5" strokeLinecap="round" style={{ filter: 'url(#handdrawn-sketch)' }} />
              <path d={P_FEATHER_LEFT} fill="none" stroke="#2d3436" strokeWidth="5" strokeLinecap="round" style={{ filter: 'url(#handdrawn-sketch)' }} />
              <path d={P_FEATHER_RIGHT} fill="none" stroke="#2d3436" strokeWidth="5" strokeLinecap="round" style={{ filter: 'url(#handdrawn-sketch)' }} />
            </g>
            <g transform={isPhysics ? `rotate(${fanAngle} 1550 500)` : undefined}>
              <DrawnPath d={P_FAN_CENTER} drawStart={T.FAN_CENTER} drawDuration={T.FAN_CENTER_DUR} />
              <DrawnPath d={P_FAN_BLADES[0]} drawStart={T.FAN_BLADE_1} drawDuration={T.FAN_BLADE_DUR} />
              <DrawnPath d={P_FAN_BLADES[1]} drawStart={T.FAN_BLADE_2} drawDuration={T.FAN_BLADE_DUR} />
              <DrawnPath d={P_FAN_BLADES[2]} drawStart={T.FAN_BLADE_3} drawDuration={T.FAN_BLADE_DUR} />
            </g>
            <DrawnPath d={PATH_FEATHER_LABEL_UL} drawStart={T.FEATHER_LABEL_UL} drawDuration={T.FEATHER_LABEL_UL_DUR} stroke="#8d6e63" strokeWidth={3} />
            <DrawnPath d={PATH_FAN_LABEL_UL} drawStart={T.FAN_LABEL_UL} drawDuration={T.FAN_LABEL_UL_DUR} stroke="#8d6e63" strokeWidth={3} />
          </svg>
          <WhiteboardHand path={PATH_TITLE_UL} startFrame={T.TITLE_UL} duration={T.TITLE_UL_DUR} />
          <WhiteboardHand path={PATH_SUBTITLE_UL} startFrame={T.SUBTITLE_UL} duration={T.SUBTITLE_UL_DUR} />
          <WhiteboardHand path={P_FEATHER_SHAFT} startFrame={T.FEATHER_SHAFT} duration={T.FEATHER_SHAFT_DUR} />
          <WhiteboardHand path={P_FEATHER_LEFT} startFrame={T.FEATHER_LEFT} duration={T.FEATHER_LEFT_DUR} />
          <WhiteboardHand path={P_FEATHER_RIGHT} startFrame={T.FEATHER_RIGHT} duration={T.FEATHER_RIGHT_DUR} />
          <WhiteboardHand path={P_FEATHER_BARBS[0]} startFrame={T.BARB_1} duration={T.BARB_DUR} />
          <WhiteboardHand path={P_FEATHER_BARBS[1]} startFrame={T.BARB_2} duration={T.BARB_DUR} />
          <WhiteboardHand path={P_FEATHER_BARBS[2]} startFrame={T.BARB_3} duration={T.BARB_DUR} />
          <WhiteboardHand path={P_FEATHER_BARBS[3]} startFrame={T.BARB_4} duration={T.BARB_DUR} />
          <WhiteboardHand path={P_FEATHER_BARBS[4]} startFrame={T.BARB_5} duration={T.BARB_DUR} />
          <WhiteboardHand path={P_FEATHER_BARBS[5]} startFrame={T.BARB_6} duration={T.BARB_DUR} />
          <WhiteboardHand path={P_FAN_CENTER} startFrame={T.FAN_CENTER} duration={T.FAN_CENTER_DUR} />
          <WhiteboardHand path={P_FAN_BLADES[0]} startFrame={T.FAN_BLADE_1} duration={T.FAN_BLADE_DUR} />
          <WhiteboardHand path={P_FAN_BLADES[1]} startFrame={T.FAN_BLADE_2} duration={T.FAN_BLADE_DUR} />
          <WhiteboardHand path={P_FAN_BLADES[2]} startFrame={T.FAN_BLADE_3} duration={T.FAN_BLADE_DUR} />
          <WhiteboardHand path={PATH_FEATHER_LABEL_UL} startFrame={T.FEATHER_LABEL_UL} duration={T.FEATHER_LABEL_UL_DUR} />
          <WhiteboardHand path={PATH_FAN_LABEL_UL} startFrame={T.FAN_LABEL_UL} duration={T.FAN_LABEL_UL_DUR} />
          {showWind && <WindLines />}
        </>
      )}

      {frame >= S1_BASE && frame < S1_BASE + 195 && <><SceneTitle text="一、牛顿的苹果" start={S1_BASE} color="#c0392b" /><NewtonScene /></>}
      {frame >= S2_BASE && frame < S2_BASE + 195 && <><SceneTitle text="二、金币摆锤" start={S2_BASE} color="#e67e22" /><PendulumScene /></>}
      {frame >= S3_BASE && frame < S3_BASE + 195 && <><SceneTitle text="三、白令海峡" start={S3_BASE} color="#2980b9" /><BeringScene /></>}
      {frame >= S4_BASE && <><SceneTitle text="四、水滴晕染" start={S4_BASE} color="#3498db" /><WaterDropScene /></>}

      {/* 音效：风起，风扇从静止开始加速旋转 */}
      <音效 文件="15材质/flag-01.wav" 帧={234} 音量={0.4} />
      {/* 音效：苹果砸落地面，压扁弹起并闪出冲击波 */}
      <音效 文件="02冲击/impact-07.wav" 帧={392} 音量={0.6} />
      {/* 音效：金币摆锤释放，从高点开始摆动 */}
      <音效 文件="01转场/whoosh-01.wav" 帧={595} 音量={0.25} />
      {/* 音效：水滴晕染溅开，荡出水纹与飞溅粒子 */}
      <音效 文件="07液体/splash-02.wav" 帧={964} 音量={0.45} />
    </AbsoluteFill>
  );
};
