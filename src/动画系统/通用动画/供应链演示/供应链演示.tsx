import React, { useState, useEffect, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile, Audio, Sequence } from 'remotion';
import { preloadAll, getMedians, getStrokes } from '../../数据/stroke-data';
import { 本地字体 } from "../../../字体/本地字体";

const fontFamily = 本地字体('ZCOOL KuaiLe', 'fonts/ZCOOLKuaiLe-Regular.ttf');

// 音效辅助组件：在指定帧播放音效库中的一条音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const FONT_SIZE = 36;
const CHAR_GAP = 16;
const LINE_GAP = 56;
const TEXT_X = 100;
const TEXT_Y = 200;
const FRAMES_PER_CHAR = 6;

const LINES = [
  "让我们从头梳理整个思路，假设现在拆解中国供应链轻而易举，",
  "那么很多人所讲的中国替代，中国加1究竟可以加谁，",
  "当我们翻开世界地图，",
  "可以发现真正在理论上有替代中国可能性的只有非洲、东欧、西亚、南亚东南亚和美洲",
  "非洲和西亚几乎不用考虑，",
  "东欧属于典型的没西欧命得西欧病，更何况gdp也不低，也pass，",
  "至于美洲，南美大区优秀的匹配机制不可能让打螺丝在这片土地上大规模存活",
];

const LINE_STARTS: number[] = [];
let s = 30;
LINES.forEach((line) => {
  LINE_STARTS.push(s);
  s += line.length * FRAMES_PER_CHAR + 10;
});
export const TOTAL_FRAMES = s + 30 + 2000;

const STROKE_DURATION = 2;
const STROKE_STEP = STROKE_DURATION;

const STROKE_LINES = [
  "让我们从头梳理整个思路，假设现在拆解中国供应链轻而易举，",
  "那么很多人所讲的中国替代，中国加1究竟可以加谁，",
];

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

const PenHand: React.FC<{ x: number; y: number; small?: boolean }> = ({ x, y, small }) => {
  const w = small ? 120 : 180;
  const h = small ? 96 : 144;
  const ox = small ? 36 : 54;
  const oy = small ? 32 : 49;
  return (
    <div style={{ position: 'absolute', left: x, top: y, zIndex: 999, pointerEvents: 'none' }}>
      <img
        src={staticFile('pen-transparent.png')} alt=""
        style={{
          width: w, height: h,
          transformOrigin: `${ox}px ${oy}px`,
          transform: `translate(-${ox}px, -${oy}px) rotate(-10deg)`,
          filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
        }}
      />
    </div>
  );
};

interface LineRevealProps {
  text: string;
  x: number; y: number;
  fontSize: number;
  fontFamily: string;
  startFrame: number;
  lineFrames: number;
  charMedians: (number[][][] | null)[];
  globalCharIdx: number;
  charCount: number;
}

const LineReveal: React.FC<LineRevealProps> = ({
  text, x, y, fontSize, fontFamily, startFrame, lineFrames, charMedians, globalCharIdx, charCount,
}) => {
  const frame = useCurrentFrame();
  const textFrame = frame - startFrame;
  if (textFrame < 0) return null;

  const scale = fontSize / 1024;
  const charStep = fontSize + 16;
  const framesPerChar = Math.floor(lineFrames / Math.max(1, charCount));

  const curIdx = Math.min(Math.floor(textFrame / framesPerChar), charCount - 1);
  const charProg = Math.min(1, (textFrame - curIdx * framesPerChar) / framesPerChar);

  let trailPoints: { x: number; y: number }[] = [];

  const md = charMedians[globalCharIdx + curIdx];
  if (md) {
    const pts: { x: number; y: number }[] = [];
    md.forEach((stroke) => {
      stroke.forEach(([mx, my]) => {
        const vb = { x: mx * scale, y: (900 - my) * scale };
        pts.push({ x: curIdx * charStep + vb.x, y: vb.y });
      });
    });
    const cutIdx = Math.floor(charProg * pts.length);
    trailPoints = pts.slice(0, Math.max(1, cutIdx));
  }

  const lastPt = trailPoints.length > 0 ? trailPoints[trailPoints.length - 1] : null;
  const penX = lastPt ? x + lastPt.x : x;
  const penY = lastPt ? y + lastPt.y : y + fontSize * 0.5;
  const showPen = textFrame < lineFrames - 1 && charProg < 1;

  const svgH = fontSize + 20;

  return (
    <>
      <svg
        width={charStep * charCount}
        height={svgH}
        viewBox={`0 0 ${charStep * charCount} ${svgH}`}
        style={{ position: 'absolute', left: x, top: y }}
      >
        <defs>
          <mask id={`wmask-${startFrame}`}>
            <rect width="100%" height="100%" fill="black" />
            {trailPoints.length > 0 && (
              <circle cx={trailPoints[0].x} cy={trailPoints[0].y} r={fontSize * 0.45} fill="white" />
            )}
            {trailPoints.map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y} r={fontSize * 0.35} fill="white" />
            ))}
          </mask>
        </defs>
        {text.split('').map((char, idx) => {
          if (idx > curIdx) return null;
          const hasMd = charMedians[globalCharIdx + idx] !== null;
          return (
            <text
              key={idx}
              x={idx * charStep}
              y={fontSize + 6}
              fontFamily={fontFamily}
              fontSize={fontSize}
              fill="#000000"
              mask={idx === curIdx && hasMd && charProg < 1 ? `url(#wmask-${startFrame})` : undefined}
            >
              {char}
            </text>
          );
        })}
      </svg>
      {showPen && penX > x && <PenHand x={penX} y={penY} small />}
    </>
  );
};

interface StrokeWithMedians {
  charIdx: number;
  path: string;
  medians: number[][];
}

const TextStrokeLinesComp: React.FC<{
  text: string; x: number; y: number;
  fontSize: number; startFrame: number;
}> = ({ text, x, y, fontSize, startFrame }) => {
  const frame = useCurrentFrame();
  const textFrame = frame - startFrame;

  const scale = fontSize / 1024;
  const charStep = fontSize + 16;
  const svgH = fontSize + 20;

  const allStrokes = useMemo(() => {
    const result: StrokeWithMedians[] = [];
    text.split('').forEach((char, ci) => {
      const strokes = getStrokes(char);
      const mediansRaw = getMedians(char);
      if (strokes) {
        strokes.forEach((path, si) => {
          result.push({
            charIdx: ci,
            path,
            medians: mediansRaw?.[si] || [],
          });
        });
      }
    });
    return result;
  }, [text]);

  if (textFrame < 0) return null;

  const absIdx = Math.min(Math.floor(textFrame / STROKE_STEP), Math.max(0, allStrokes.length - 1));
  const localF = textFrame - absIdx * STROKE_STEP;
  const drawing = localF < STROKE_DURATION;
  const prog = drawing ? Math.min(1, localF / (STROKE_DURATION - 1)) : 1;

  const stroke = allStrokes[absIdx];
  const medians = stroke?.medians || [];
  const cutIdx = Math.floor(prog * medians.length);
  const trailPoints = medians.slice(0, Math.max(1, cutIdx));
  const lastPt = trailPoints.length > 0 ? trailPoints[trailPoints.length - 1] : null;
  const lastMx = lastPt ? lastPt[0] : null;
  const lastMy = lastPt ? lastPt[1] : null;

  let handX: number | null = null;
  let handY: number | null = null;
  if (drawing && lastMx !== null && lastMy !== null) {
    handX = x + stroke.charIdx * charStep + lastMx * scale;
    handY = y + (900 - lastMy) * scale;
  }

  const totalW = charStep * text.length;
  const MASK_R = 24; // in 1024-space, matches strokeWidth

  return (
    <>
      <svg
        width={totalW} height={svgH}
        viewBox={`0 0 ${totalW} ${svgH}`}
        style={{ position: 'absolute', left: x, top: y }}
        filter="url(#handdrawn-sketch)"
      >
        {allStrokes.map((st, i) => {
          if (textFrame < i * STROKE_STEP) return null;
          const hasMd = st.medians && st.medians.length > 0;
          const sLocalF = textFrame - i * STROKE_STEP;
          const sProg = Math.min(1, sLocalF / (STROKE_DURATION - 1));
          const cut = Math.floor(sProg * st.medians.length);
          const trail = st.medians.slice(0, Math.max(1, cut));
          const hidden = sProg < 1 && hasMd;
          return (
            <g key={i}
              transform={`translate(${st.charIdx * charStep}, 0) scale(${scale}) scale(1, -1) translate(0, -900)`}>
              {hidden && (
                <defs>
                  <mask id={`fm-${startFrame}-${i}`}
                    maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
                    <rect x="0" y="0" width="1024" height="1024" fill="black" />
                    {trail.map(([mx, my], pi) => (
                      <circle key={pi} cx={mx} cy={my} r={MASK_R} fill="white" />
                    ))}
                  </mask>
                </defs>
              )}
              <path d={st.path} fill="#000000"
                mask={hidden ? `url(#fm-${startFrame}-${i})` : undefined} />
            </g>
          );
        })}
      </svg>
      {handX !== null && <PenHand x={handX} y={handY!} />}
    </>
  );
};

const SupplyChainSketch: React.FC = () => {
  const [mmhReady, setMmhReady] = useState(false);
  useEffect(() => {
    const handle = delayRender();
    preloadAll().then(() => { setMmhReady(true); continueRender(handle); });
  }, []);

  const allChars = LINES.join('');
  const charMedians = useMemo(() => {
    if (!mmhReady) return allChars.split('').map(() => null);
    return allChars.split('').map((char) => {
      const m = getMedians(char);
      return m && m.length > 0 ? m : null;
    });
  }, [mmhReady]);

  const lineCharIndices: number[] = [];
  let ci = 0;
  LINES.forEach((line) => {
    lineCharIndices.push(ci);
    ci += line.length;
  });

  const strokeLineStarts = useMemo(() => {
    if (!mmhReady) return [0, 0];
    const lastLineEnd = LINE_STARTS[LINES.length - 1] + LINES[LINES.length - 1].length * FRAMES_PER_CHAR;
    const starts: number[] = [];
    let cur = lastLineEnd + 10;
    STROKE_LINES.forEach((line) => {
      starts.push(cur);
      line.split('').forEach((char) => {
        const strokes = getStrokes(char);
        cur += (strokes ? strokes.length : 0) * STROKE_STEP;
      });
      cur += 10;
    });
    return starts;
  }, [mmhReady]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#fbf8f3', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute', inset: 0, opacity: 0.08,
          mixBlendMode: 'multiply', pointerEvents: 'none',
          backgroundImage: "url('https://www.transparenttextures.com/patterns/paper-fibers.png')",
        }}
      />
      <SketchFilter />
      {mmhReady && LINES.map((line, i) => (
        <LineReveal
          key={i}
          text={line}
          x={TEXT_X}
          y={TEXT_Y + i * LINE_GAP}
          fontSize={FONT_SIZE}
          fontFamily={fontFamily}
          startFrame={LINE_STARTS[i]}
          lineFrames={line.length * FRAMES_PER_CHAR}
          charMedians={charMedians}
          globalCharIdx={lineCharIndices[i]}
          charCount={line.length}
        />
      ))}
      {mmhReady && STROKE_LINES.map((line, i) => (
        <TextStrokeLinesComp
          key={`stroke-${i}`}
          text={line}
          x={TEXT_X}
          y={TEXT_Y + LINES.length * LINE_GAP + 10 + i * (FONT_SIZE + 20 + 4)}
          fontSize={FONT_SIZE}
          startFrame={strokeLineStarts[i]}
        />
      ))}
    </AbsoluteFill>
  );
};

export const SupplyChainDemo: React.FC = () => (
  <>
    <SupplyChainSketch />
    {/* 音效：落笔起手，第一行文字开始逐字书写 */}
    <音效 文件="05打字/typewriter-01.wav" 帧={30} 音量={0.3} />
    {/* 音效：大场景切换，逐字显字转为逐笔手绘阶段 */}
    <音效 文件="01转场/whoosh-02.wav" 帧={1168} 音量={0.3} />
  </>
);