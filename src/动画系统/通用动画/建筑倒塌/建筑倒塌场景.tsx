import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, staticFile, Audio, Sequence } from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库音效，不参与画面渲染
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);
import { svgPathProperties } from 'svg-path-properties';
import { 本地字体 } from "../../../字体/本地字体";

const maShanZheng = 本地字体('Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf');

const pseudoRandom = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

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
        <filter id="blur-lg">
          <feGaussianBlur stdDeviation="15" />
        </filter>
        <filter id="blur-md">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
    </svg>
  );
};

const SketchPath: React.FC<{
  path: string; startFrame: number; duration: number;
  stroke?: string; strokeWidth?: number;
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
  d: string; drawStart: number; drawDuration: number;
  stroke?: string; strokeWidth?: number;
}> = ({ d, drawStart, drawDuration, stroke, strokeWidth }) => {
  const frame = useCurrentFrame();
  if (frame < drawStart) return null;
  if (frame <= drawStart + drawDuration) {
    return <SketchPath path={d} startFrame={drawStart} duration={drawDuration} stroke={stroke} strokeWidth={strokeWidth} />;
  }
  return (
    <path d={d} fill="none" stroke={stroke || '#2d3436'} strokeWidth={strokeWidth || 5}
      strokeLinecap="round" strokeLinejoin="round"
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
    try {
      const properties = new svgPathProperties(path);
      return properties.getPointAtLength(properties.getTotalLength() * progress);
    } catch { return { x: 0, y: 0 }; }
  }, [path, progress]);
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

const FLOORS = [
  { path: 'M820 600 L1120 600 L1120 680 L820 680 Z', label: '底层', lx: 730, ly: 625, centerY: 640 },
  { path: 'M840 520 L1100 520 L1100 600 L840 600 Z', label: '二层', lx: 750, ly: 545, centerY: 560 },
  { path: 'M860 440 L1080 440 L1080 520 L860 520 Z', label: '三层', lx: 770, ly: 465, centerY: 480 },
  { path: 'M880 360 L1060 360 L1060 440 L880 440 Z', label: '四层', lx: 790, ly: 385, centerY: 400 },
  { path: 'M900 280 L1040 280 L1040 360 L900 360 Z', label: '顶层', lx: 1050, ly: 305, centerY: 320 },
];

interface FloorFragment {
  id: number;
  path: string;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  rotation: number;
  rotSpeed: number;
  scale: number;
  delay: number;
}

const generateFloorFragments = (floor: typeof FLOORS[0], floorIndex: number): FloorFragment[] => {
  const match = floor.path.match(/M(\d+)\s+(\d+)\s+L(\d+)\s+(\d+)\s+L(\d+)\s+(\d+)\s+L(\d+)\s+(\d+)\s+Z/);
  if (!match) return [];

  const x1 = parseFloat(match[1]);
  const y1 = parseFloat(match[2]);
  const x3 = parseFloat(match[5]);
  const y3 = parseFloat(match[6]);

  const centerX = (x1 + x3) / 2;
  const centerY = (y1 + y3) / 2;
  const width = x3 - x1;
  const height = y3 - y1;

  const fragments: FloorFragment[] = [];
  const cols = 4;
  const rows = 2;
  const fragW = width / cols;
  const fragH = height / rows;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const fragX = x1 + col * fragW;
      const fragY = y1 + row * fragH;
      const fragCenterX = fragX + fragW / 2;
      const fragCenterY = fragY + fragH / 2;

      fragments.push({
        id: floorIndex * 100 + row * cols + col,
        path: `M${fragX} ${fragY} L${fragX + fragW} ${fragY} L${fragX + fragW} ${fragY + fragH} L${fragX} ${fragY + fragH} Z`,
        originX: fragCenterX,
        originY: fragCenterY,
        vx: (pseudoRandom(floorIndex * 17 + row * 7 + col * 3) - 0.5) * 180,
        vy: 5 + pseudoRandom(floorIndex * 13 + row * 5 + col * 11) * 25,
        rotation: (pseudoRandom(floorIndex * 31 + row * 3 + col * 7) - 0.5) * 60,
        rotSpeed: (pseudoRandom(floorIndex * 19 + row * 11 + col * 5) - 0.5) * 15,
        scale: 0.6 + pseudoRandom(floorIndex * 23 + row * 7 + col * 13) * 0.8,
        delay: floorIndex * 3 + row * 2 + col * 1,
      });
    }
  }

  return fragments;
};

const allFloorFragments = FLOORS.flatMap((floor, i) => generateFloorFragments(floor, i));

const Shockwave: React.FC = () => {
  const frame = useCurrentFrame();
  const collapseStart = 180;
  const local = Math.max(0, frame - collapseStart);

  if (local < 0 || local > 40) return null;

  const radius = interpolate(local, [0, 30], [0, 350], { extrapolateRight: 'clamp' });
  const opacity = interpolate(local, [0, 15, 40], [0.6, 0.2, 0], { extrapolateRight: 'clamp' });
  const strokeWidth = interpolate(local, [0, 40], [8, 0.5], { extrapolateRight: 'clamp' });

  return (
    <circle cx="970" cy="540" r={radius}
      fill="none" stroke="#e0e0e0" strokeWidth={strokeWidth}
      opacity={opacity}
      style={{ filter: 'url(#blur-md)' }} />
  );
};

const DustCloud: React.FC = () => {
  const frame = useCurrentFrame();
  const collapseStart = 180;
  const local = Math.max(0, frame - collapseStart);

  if (local < 0) return null;

  const mainOpacity = interpolate(local, [5, 25, 80, 150], [0, 0.7, 0.4, 0], { extrapolateRight: 'clamp' });
  const mainScale = interpolate(local, [5, 60], [0.3, 2.5], { extrapolateRight: 'clamp' });
  const mainY = interpolate(local, [5, 60], [640, 720], { extrapolateRight: 'clamp' });

  const topOpacity = interpolate(local, [0, 15, 50], [0, 0.5, 0], { extrapolateRight: 'clamp' });
  const topScale = interpolate(local, [0, 40], [0.2, 1.8], { extrapolateRight: 'clamp' });

  const debrisOpacity = interpolate(local, [10, 40, 100], [0, 0.6, 0], { extrapolateRight: 'clamp' });

  return (
    <g>
      <ellipse cx="970" cy={mainY} rx={200 * mainScale} ry={80 * mainScale}
        fill="#b0a090" opacity={mainOpacity * 0.5}
        style={{ filter: 'url(#blur-lg)' }} />
      <ellipse cx="970" cy={mainY - 20} rx={160 * mainScale} ry={60 * mainScale}
        fill="#c8b898" opacity={mainOpacity * 0.4}
        style={{ filter: 'url(#blur-lg)' }} />
      <ellipse cx="970" cy={mainY + 30} rx={240 * mainScale} ry={70 * mainScale}
        fill="#8a7a6a" opacity={mainOpacity * 0.3}
        style={{ filter: 'url(#blur-lg)' }} />

      <ellipse cx="970" cy="500" rx={100 * topScale} ry={100 * topScale}
        fill="#d0c0a8" opacity={topOpacity * 0.6}
        style={{ filter: 'url(#blur-md)' }} />
      <ellipse cx="940" cy="480" rx={70 * topScale} ry={70 * topScale}
        fill="#c8b898" opacity={topOpacity * 0.4}
        style={{ filter: 'url(#blur-md)' }} />
      <ellipse cx="1000" cy="490" rx={80 * topScale} ry={80 * topScale}
        fill="#d8c8b0" opacity={topOpacity * 0.4}
        style={{ filter: 'url(#blur-md)' }} />

      <ellipse cx="900" cy="620" rx={80} ry={40}
        fill="#a89880" opacity={debrisOpacity * 0.5}
        style={{ filter: 'url(#blur-lg)' }} />
      <ellipse cx="1050" cy="630" rx={70} ry={35}
        fill="#a89880" opacity={debrisOpacity * 0.4}
        style={{ filter: 'url(#blur-lg)' }} />
    </g>
  );
};

const LargeDebris: React.FC = () => {
  const frame = useCurrentFrame();
  const collapseStart = 180;
  const local = Math.max(0, frame - collapseStart);

  if (local < 0) return null;

  const pieces = [
    { path: 'M820 600 L880 600 L875 650 L820 655 Z', delay: 0, vx: -60, vy: 15, rot: -15 },
    { path: 'M1080 600 L1120 605 L1120 660 L1075 655 Z', delay: 2, vx: 50, vy: 10, rot: 12 },
    { path: 'M900 360 L940 355 L935 420 L895 425 Z', delay: 5, vx: -35, vy: 5, rot: -20 },
    { path: 'M1020 360 L1060 365 L1055 430 L1015 425 Z', delay: 7, vx: 40, vy: 5, rot: 18 },
    { path: 'M840 520 L890 515 L885 580 L835 585 Z', delay: 3, vx: -45, vy: 20, rot: -10 },
    { path: 'M1040 520 L1100 525 L1095 590 L1035 585 Z', delay: 4, vx: 55, vy: 25, rot: 14 },
  ];

  const gravity = 0.25;

  return (
    <g>
      {pieces.map((piece, i) => {
        const t = Math.max(0, local - piece.delay);
        if (t <= 0) return null;

        const fallDuration = 80;
        const progress = Math.min(1, t / fallDuration);
        const easeProgress = Easing.bezier(0.25, 0.1, 0.25, 1)(progress);

        const x = piece.vx * t * 0.8;
        const y = piece.vy * t + 0.5 * gravity * t * t;
        const rotation = piece.rot * easeProgress * 3;
        const opacity = interpolate(t, [60, 80], [1, 0], { extrapolateRight: 'clamp' });

        return (
          <path key={i} d={piece.path} fill="#9b8b7b" stroke="#7a6a5a" strokeWidth={2}
            opacity={opacity}
            transform={`translate(${x}, ${y}) rotate(${rotation} ${(820 + 1120) / 2} ${(280 + 680) / 2})`}
            style={{ filter: 'url(#handdrawn-sketch)' }} />
        );
      })}
    </g>
  );
};

const FloorFragmentsPhysics: React.FC = () => {
  const frame = useCurrentFrame();
  const collapseStart = 180;

  if (frame < collapseStart) return null;

  const gravity = 0.3;
  const groundY = 680;

  return (
    <g>
      {allFloorFragments.map((frag) => {
        const t = Math.max(0, frame - collapseStart - frag.delay);
        if (t <= 0) return null;

        const x = frag.vx * t * 0.5;
        const y = frag.vy * t + 0.5 * gravity * t * t;
        const rotation = frag.rotation + frag.rotSpeed * t;
        const opacity = interpolate(t, [50, 70], [1, 0], { extrapolateRight: 'clamp' });

        const currentY = frag.originY + y;
        const groundCheck = currentY > groundY ? groundY - frag.originY : y;

        return (
          <g key={frag.id} transform={`translate(${x}, ${currentY > groundY ? groundCheck : y})`}
            opacity={opacity}>
            <path d={frag.path}
              fill="#a09080" stroke="#7a6a5a" strokeWidth={1.5}
              transform={`rotate(${rotation} ${frag.originX} ${frag.originY})`}
              style={{ filter: 'url(#handdrawn-sketch)' }} />
          </g>
        );
      })}
    </g>
  );
};

const CrackNetwork: React.FC = () => {
  const frame = useCurrentFrame();
  const crackStart = 155;
  const local = Math.max(0, frame - crackStart);

  if (local < 0) return null;

  const mainCrackProgress = Math.min(1, local / 15);
  const branchProgress = Math.max(0, Math.min(1, (local - 10) / 15));

  const cracks = [
    { path: 'M980 360 L960 400 L990 450 L940 510 L980 570 L950 630', progress: mainCrackProgress, stroke: '#c0392b', width: 4 },
    { path: 'M960 400 L920 390 L890 410', progress: branchProgress, stroke: '#d35400', width: 2.5 },
    { path: 'M990 450 L1020 440 L1050 460', progress: branchProgress, stroke: '#d35400', width: 2.5 },
    { path: 'M940 510 L910 530 L880 520', progress: branchProgress, stroke: '#d35400', width: 2 },
    { path: 'M980 570 L1010 590 L1040 580', progress: branchProgress, stroke: '#d35400', width: 2 },
    { path: 'M890 410 L870 430', progress: Math.max(0, (local - 20) / 10), stroke: '#e67e22', width: 1.5 },
    { path: 'M1050 460 L1070 450', progress: Math.max(0, (local - 20) / 10), stroke: '#e67e22', width: 1.5 },
  ];

  return (
    <g>
      {cracks.map((crack, i) => {
        const pathLength = 300;
        const strokeOffset = pathLength * (1 - crack.progress);

        return (
          <path key={i} d={crack.path}
            fill="none" stroke={crack.stroke} strokeWidth={crack.width}
            strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={pathLength} strokeDashoffset={strokeOffset}
            style={{ filter: 'url(#handdrawn-sketch)' }} />
        );
      })}
    </g>
  );
};

const ScreenShake: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();

  const shake1 = frame >= 155 && frame < 180
    ? { x: Math.sin(frame * 1.5) * 3, y: Math.cos(frame * 1.2) * 2 }
    : { x: 0, y: 0 };

  const shake2 = frame >= 180 && frame < 220
    ? { x: Math.sin(frame * 2.5) * (1 - (frame - 180) / 40) * 8, y: Math.cos(frame * 2.2) * (1 - (frame - 180) / 40) * 6 }
    : { x: 0, y: 0 };

  const shake3 = frame >= 220 && frame < 260
    ? { x: Math.sin(frame * 1.8) * (1 - (frame - 220) / 40) * 3, y: Math.cos(frame * 1.5) * (1 - (frame - 220) / 40) * 2 }
    : { x: 0, y: 0 };

  const totalShake = {
    x: shake1.x + shake2.x + shake3.x,
    y: shake1.y + shake2.y + shake3.y,
  };

  return (
    <g transform={`translate(${totalShake.x} ${totalShake.y})`}>
      {children}
    </g>
  );
};

const GroundCrack: React.FC = () => {
  const frame = useCurrentFrame();
  const local = Math.max(0, frame - 185);
  const progress = Math.min(1, local / 30);

  const pathLength = 400;
  const strokeOffset = pathLength * (1 - progress);

  return (
    <path d="M780 685 L860 690 L920 678 L980 688 L1040 675 L1100 685 L1140 680"
      fill="none" stroke="#5a4a3a" strokeWidth={3}
      strokeDasharray={pathLength} strokeDashoffset={strokeOffset}
      strokeLinecap="round"
      style={{ filter: 'url(#handdrawn-sketch)' }} />
  );
};

const SmallDebris: React.FC = () => {
  const frame = useCurrentFrame();
  const start = 182;
  const local = Math.max(0, frame - start);

  const particles = Array.from({ length: 40 }, (_, i) => {
    const angle = (i / 40) * Math.PI * 2 + pseudoRandom(i * 7) * 0.5;
    const speed = 3 + pseudoRandom(i * 13) * 8;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed + 3;
    const size = 2 + pseudoRandom(i * 17) * 4;
    const delay = pseudoRandom(i * 23) * 10;

    return { id: i, vx, vy, size, delay, color: pseudoRandom(i * 29) > 0.5 ? '#8a7a6a' : '#6a5a4a' };
  });

  return (
    <g>
      {particles.map((p) => {
        const t = Math.max(0, local - p.delay);
        if (t <= 0) return null;

        const gravity = 0.35;
        const x = p.vx * t;
        const y = p.vy * t + 0.5 * gravity * t * t;
        const opacity = interpolate(t, [0, 15, 40], [1, 0.6, 0], { extrapolateRight: 'clamp' });

        return (
          <circle key={p.id} cx={970 + x} cy={540 + y} r={p.size}
            fill={p.color} opacity={opacity} />
        );
      })}
    </g>
  );
};

const FLOOR_DUR = 16;
const FLOOR_GAP = 8;
const FLOOR_FIRST = 30;
const FLOOR_STARTS = FLOORS.map((_, i) => FLOOR_FIRST + i * (FLOOR_DUR + FLOOR_GAP));

const T = {
  TITLE: 0,       TITLE_DUR: 28,
  TITLE_UL: 6,    TITLE_UL_DUR: 22,
  FLOOR_DUR,
  SHAKE_START: 155,
  CRACK: 155,     CRACK_DUR: 25,
  COLLAPSE: 180,
};

const PATH_TITLE_UL = 'M 100,180 L 480,180';

export const BuildingCollapseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const isCollapse = frame >= T.COLLAPSE;

  return (
    <AbsoluteFill style={{ backgroundColor: '#fbf8f3', overflow: 'hidden' }}>
      <HandDrawnFilter />

      <AbsoluteFill style={{
        backgroundImage: `url('https://www.transparenttextures.com/patterns/paper-fibers.png')`,
        opacity: 0.08, mixBlendMode: 'multiply', pointerEvents: 'none',
      }} />

      <StopMotionText text="楼房倒塌" x={100} y={150} fontSize={64} color="#5d4037"
        startFrame={T.TITLE} duration={T.TITLE_DUR} />

      <svg style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible' }}>
        <DrawnPath d={PATH_TITLE_UL} drawStart={T.TITLE_UL} drawDuration={T.TITLE_UL_DUR} strokeWidth={4} />

        <ScreenShake>
          {FLOORS.map((floor, i) => {
            if (!isCollapse) {
              return (
                <DrawnPath key={i} d={floor.path} drawStart={FLOOR_STARTS[i]} drawDuration={T.FLOOR_DUR} />
              );
            }
            return null;
          })}

          <CrackNetwork />

          {isCollapse && (
            <>
              <Shockwave />
              <FloorFragmentsPhysics />
              <LargeDebris />
              <SmallDebris />
              <DustCloud />
              <GroundCrack />
            </>
          )}
        </ScreenShake>
      </svg>

      <WhiteboardHand path={PATH_TITLE_UL} startFrame={T.TITLE_UL} duration={T.TITLE_UL_DUR} />
      {!isCollapse && FLOORS.map((floor, i) => (
        <WhiteboardHand key={i} path={floor.path} startFrame={FLOOR_STARTS[i]} duration={T.FLOOR_DUR} />
      ))}
      {frame >= T.CRACK && frame < T.CRACK + T.CRACK_DUR && (
        <WhiteboardHand path="M980 360 L960 400 L990 450 L940 510 L980 570 L950 630"
          startFrame={T.CRACK} duration={T.CRACK_DUR} />
      )}

      {!isCollapse && FLOORS.map((floor, i) => (
        <StopMotionText key={i} text={floor.label}
          x={floor.lx} y={floor.ly}
          fontSize={16} color="#8d6e63"
          startFrame={FLOOR_STARTS[i] + T.FLOOR_DUR + 2} duration={6} />
      ))}

      <StopMotionText text="裂缝" x={850} y={380} fontSize={22} color="#c0392b"
        startFrame={T.CRACK + 5} duration={8} />

      {/* 音效层（不参与画面）：倒塌全过程四段式配音 */}
      {/* 第 155 帧：建筑开始震颤、裂缝蔓延（低频长震铺垫） */}
      <音效 文件="14倒塌/rumble-02.wav" 帧={155} 音量={0.5} />
      {/* 第 180 帧：倒塌起爆瞬间，冲击波扩散、楼体解体 */}
      <音效 文件="14倒塌/crash-01.wav" 帧={180} 音量={0.65} />
      {/* 第 184 帧：楼层逐块连环塌落 */}
      <音效 文件="14倒塌/collapse.wav" 帧={184} 音量={0.6} />
      {/* 第 225 帧：碎屑灰尘落定（震屏衰减尾段、碎片消散） */}
      <音效 文件="14倒塌/debris.wav" 帧={225} 音量={0.45} />
    </AbsoluteFill>
  );
};
