import { useCurrentFrame, useVideoConfig, interpolate, AbsoluteFill, spring, Audio, Sequence, staticFile } from 'remotion';

// 音效辅助：在指定全局帧播放音效库中的文件（不动动画逻辑）
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const CANVAS_W = 800;
const CANVAS_H = 600;
const CENTER_X = CANVAS_W / 2;
const CENTER_Y = CANVAS_H / 2 + 10;
const RADIUS = 180;
const NODE_SIZE = 120;
const ANGLES = [-150, -30, 90];

const getNodePos = (angleDeg: number) => {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CENTER_X + RADIUS * Math.cos(rad),
    y: CENTER_Y + RADIUS * Math.sin(rad),
  };
};

interface CycleNodeProps {
  emoji: string;
  label: string;
  angleDeg: number;
  index: number;
  frame: number;
  fps: number;
}

const CycleNode: React.FC<CycleNodeProps> = ({ emoji, label, angleDeg, index, frame, fps }) => {
  const loopFrames = 240;
  const frameInLoop = frame % loopFrames;
  const showFrame = 20 + index * 35;
  const delayFrame = Math.max(0, frameInLoop - showFrame);

  const scale = spring({ frame: delayFrame, fps, from: 0.2, to: 1, config: { damping: 8 } });
  const opacity = interpolate(delayFrame, [0, 15], [0, 1], { extrapolateRight: 'clamp' });

  const breathFrame = Math.max(0, delayFrame - 30);
  const float = Math.sin(breathFrame * 0.06 + index * 2) * 3;

  const pos = getNodePos(angleDeg);

  return (
    <div style={{
      position: 'absolute',
      left: pos.x - NODE_SIZE / 2,
      top: pos.y - NODE_SIZE / 2,
      width: NODE_SIZE,
      height: NODE_SIZE,
      opacity,
      transform: `translateY(${float}px) scale(${scale})`,
    }}>
      <div style={{
        width: NODE_SIZE, height: NODE_SIZE, borderRadius: '50%',
        background: '#fff', border: '3px solid #3498db',
        boxShadow: '0 4px 16px rgba(52,152,219,0.2)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 2,
      }}>
        <div style={{ fontSize: 42, lineHeight: 1 }}>{emoji}</div>
        <div style={{ fontSize: 15, fontWeight: 'bold', color: '#333',
          fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif', letterSpacing: 1,
        }}>{label}</div>
      </div>
    </div>
  );
};

interface CurvedArrowProps {
  fromAngle: number;
  toAngle: number;
  frame: number;
  index: number;
}

const CurvedArrow: React.FC<CurvedArrowProps> = ({ fromAngle, toAngle, frame, index }) => {
  const loopFrames = 240;
  const frameInLoop = frame % loopFrames;
  const showFrame = 55 + index * 35;
  const opacity = interpolate(frameInLoop, [showFrame, showFrame + 20], [0, 1], { extrapolateRight: 'clamp' });

  const arrowOffset = 22;
  const startAngleDeg = fromAngle + arrowOffset;
  const endAngleDeg = toAngle - arrowOffset;
  const startRad = (startAngleDeg * Math.PI) / 180;
  const endRad = (endAngleDeg * Math.PI) / 180;
  const sx = CENTER_X + RADIUS * Math.cos(startRad);
  const sy = CENTER_Y + RADIUS * Math.sin(startRad);
  const ex = CENTER_X + RADIUS * Math.cos(endRad);
  const ey = CENTER_Y + RADIUS * Math.sin(endRad);

  let adjustedEnd = endAngleDeg;
  if (adjustedEnd < startAngleDeg) adjustedEnd += 360;
  const midAngle = (startAngleDeg + adjustedEnd) / 2;
  const midRad = (midAngle * Math.PI) / 180;
  const bulge = RADIUS + 55;
  const cx1 = CENTER_X + bulge * Math.cos(midRad);
  const cy1 = CENTER_Y + bulge * Math.sin(midRad);

  const arrowLen = 18;
  const dx = ex - cx1; const dy = ey - cy1;
  const len = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / len; const uy = dy / len;
  const px = -uy; const py = ux;
  const tip1x = ex - ux * arrowLen + px * 9;
  const tip1y = ey - uy * arrowLen + py * 9;
  const tip2x = ex - ux * arrowLen - px * 9;
  const tip2y = ey - uy * arrowLen - py * 9;

  return (
    <svg width={CANVAS_W} height={CANVAS_H} viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
      style={{ position: 'absolute', top: 0, left: 0, opacity }}>
      <path d={`M${sx},${sy} Q${cx1},${cy1} ${ex},${ey}`}
        stroke="#3498db" strokeWidth="4" fill="none" strokeLinecap="round" />
      <polygon points={`${ex},${ey} ${tip1x},${tip1y} ${tip2x},${tip2y}`} fill="#3498db" />
    </svg>
  );
};

export const CycleFlowchart: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const nodes = [
    { emoji: '🤖', label: 'AI识别', angle: ANGLES[0] },
    { emoji: '👤', label: '你审核', angle: ANGLES[1] },
    { emoji: '📋', label: '反馈学习', angle: ANGLES[2] },
  ];

  const arrows = [
    { from: ANGLES[0], to: ANGLES[1] },
    { from: ANGLES[1], to: ANGLES[2] },
    { from: ANGLES[2], to: ANGLES[0] },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: '#fff' }}>
      {arrows.map((arrow, i) => (
        <CurvedArrow key={i} fromAngle={arrow.from} toAngle={arrow.to} frame={frame} index={i} />
      ))}
      {nodes.map((node, i) => (
        <CycleNode key={i} emoji={node.emoji} label={node.label}
          angleDeg={node.angle} index={i} frame={frame} fps={fps} />
      ))}
      {/* 首个节点"AI识别" spring 弹入（frame 20） */}
      <音效 文件="03弹跳/pop-01.wav" 帧={20} 音量={0.4} />
      {/* 第三个节点"反馈学习"弹入，三个节点成环（关键节奏点，frame 90） */}
      <音效 文件="03弹跳/pop-02.wav" 帧={90} 音量={0.4} />
    </AbsoluteFill>
  );
};
