// @ts-nocheck
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, staticFile, Audio, Sequence } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { VIDEOSCRIBE } from './videoscribe-paths';

const STROKE_COLOR = '#2c3e50';
const STROKE_WIDTH = 35;
const PAGE_HOLD = 15;
const FADE_IN = 10;
const VB_W = 2732;
const VB_H = 1534;

// 音效辅助组件：在指定帧播放音效库中的一条音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

function getDrawDuration(plen: number): number {
  if (plen < 500) return 1;       // 33ms — fragments, fast
  if (plen < 2000) return 2;      // 66ms — short strokes, quick
  if (plen < 10000) return 3;     // 100ms — medium, visible
  return 15;                       // 500ms — people contours, slow
}

const PROP_CACHE = new Map<string, any>();

function getProps(d: string): any {
  let p = PROP_CACHE.get(d);
  if (!p) { p = new svgPathProperties(d); PROP_CACHE.set(d, p); }
  return p;
}

function getPlen(d: string): number {
  try { return getProps(d).getTotalLength(); }
  catch { return 1000; }
}

// ─── Pre-compute timing ───

interface PathTiming { d: string; plen: number; startFrame: number; duration: number; }
interface PageTiming { firstPathStart: number; fadeOutStart: number; pageEnd: number; }

const pagePaths: PathTiming[][] = [];
const flatPaths: PathTiming[] = [];
const pageTiming: PageTiming[] = [];

VIDEOSCRIBE.forEach((page, pi) => {
  const isLast = pi === VIDEOSCRIBE.length - 1;
  const firstPathStart = pi === 0 ? 0 : pageTiming[pi - 1].fadeOutStart;

  let curStart = firstPathStart;
  const paths: PathTiming[] = page.paths.map(p => {
    const plen = getPlen(p.d);
    const dur = getDrawDuration(plen);
    const t: PathTiming = { d: p.d, plen, startFrame: curStart, duration: dur };
    curStart += dur;
    return t;
  });

  pagePaths.push(paths);
  paths.forEach(p => flatPaths.push(p));

  const totalDraw = paths.reduce((s, p) => s + p.duration, 0);
  const fadeOutStart = firstPathStart + totalDraw + PAGE_HOLD;
  const pageEnd = isLast ? fadeOutStart + PAGE_HOLD : fadeOutStart + FADE_IN;
  pageTiming.push({ firstPathStart, fadeOutStart, pageEnd });
});

const TOTAL_FRAMES = pageTiming[pageTiming.length - 1].pageEnd;
export { TOTAL_FRAMES };

// ─── Paper texture ───
const PaperTexture: React.FC = () => (
  <svg style={{ position: 'absolute', width: '100%', height: '100%' }}>
    <defs>
      <filter id="vspaper">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" result="noise" />
        <feDiffuseLighting in="noise" lightingColor="#fff" surfaceScale="2">
          <feDistantLight azimuth="45" elevation="60" />
        </feDiffuseLighting>
      </filter>
    </defs>
    <rect width="100%" height="100%" filter="url(#vspaper)" />
  </svg>
);

const SketchFilter: React.FC = () => (
  <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
      <filter id="vshanddrawn">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

const Hand: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: 'absolute', left: x, top: y, zIndex: 999, pointerEvents: 'none' }}>
    <img src={staticFile('pen-transparent.png')} alt=""
      style={{
        width: 180, height: 144,
        transformOrigin: '54px 49px',
        transform: 'translate(-54px, -49px) rotate(-10deg)',
        filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
      }} />
  </div>
);

// ─── Single page layer ───
const VPage: React.FC<{
  paths: PathTiming[];
  pt: PageTiming;
  isLast: boolean;
}> = ({ paths, pt, isLast }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame,
    [pt.firstPathStart - FADE_IN, pt.firstPathStart, pt.fadeOutStart, pt.pageEnd],
    isLast ? [0, 1, 1, 1] : [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (opacity <= 0) return null;

  return (
    <div style={{ position: 'absolute', inset: 0, opacity }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${VB_W} ${VB_H}`}
        style={{ position: 'absolute', left: 0, top: 0 }}>
        <g transform={`translate(0,${VB_H}) scale(0.1,-0.1)`} filter="url(#vshanddrawn)">
          {paths.map(p => {
            const progress = frame >= p.startFrame
              ? interpolate(frame, [p.startFrame, p.startFrame + p.duration], [0, 1],
                  { extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
                    easing: Easing.bezier(0.4, 0, 0.2, 1) })
              : 0;
            return <path key={p.d.substring(0, 20)} d={p.d} fill="none"
              stroke={STROKE_COLOR} strokeWidth={STROKE_WIDTH}
              strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray={p.plen} strokeDashoffset={p.plen * (1 - progress)} />;
          })}
        </g>
      </svg>
    </div>
  );
};

export const VideoScribeScene: React.FC = () => {
  const frame = useCurrentFrame();

  // Hand follows the tip of the currently drawing major path
  let handEl: React.ReactNode = null;
  const cur = flatPaths.find(p => frame >= p.startFrame && frame < p.startFrame + p.duration);
  if (cur) {
    const progress = interpolate(frame, [cur.startFrame, cur.startFrame + cur.duration], [0, 1],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        easing: Easing.bezier(0.4, 0, 0.2, 1) });
    const props = getProps(cur.d);
    const pt = props.getPointAtLength(props.getTotalLength() * progress);
    const vx = pt.x * 0.1;
    const vy = VB_H - pt.y * 0.1;
    handEl = <Hand x={vx * (1920 / VB_W)} y={vy * (1080 / VB_H)} />;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#f9f6f0', overflow: 'hidden' }}>
      <PaperTexture />
      <SketchFilter />
      {pagePaths.map((paths, pi) => (
        <VPage key={pi} paths={paths} pt={pageTiming[pi]}
          isLast={pi === VIDEOSCRIBE.length - 1} />
      ))}
      {handEl}
      {/* 音效：落笔起手，第一页开始手绘书写 */}
      <音效 文件="05打字/typewriter-01.wav" 帧={0} 音量={0.3} />
      {/* 音效：翻页，第一页淡出、第二页开始书写 */}
      <音效 文件="08纸张/page-flip-01.wav" 帧={100} 音量={0.3} />
    </AbsoluteFill>
  );
};
