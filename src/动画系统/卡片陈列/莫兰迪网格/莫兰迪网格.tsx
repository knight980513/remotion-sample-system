import { useCurrentFrame, useVideoConfig, interpolate, AbsoluteFill, spring, Audio, Sequence, staticFile } from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库中的音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const BOX_WIDTH = 140;
const BOX_HEIGHT = 140;
const GAP_X = 40;
const GAP_Y = 40;
const COLS = 3;
const TOTAL_WIDTH = COLS * BOX_WIDTH + (COLS - 1) * GAP_X;
const START_X = (800 - TOTAL_WIDTH) / 2 + 10;
const START_Y = 140;

const positions = [
  { row: 0, col: 0, next: 'right' },
  { row: 0, col: 1, next: 'right' },
  { row: 0, col: 2, next: 'down' },
  { row: 1, col: 2, next: 'left' },
  { row: 1, col: 1, next: 'none' },
];

const colors = [
  { bg: '#e8c4c4', border: '#d4a5a5', accent: '#b89090' },
  { bg: '#b8d4e3', border: '#a3c4d4', accent: '#82a4b5' },
  { bg: '#c4e8c4', border: '#a8d4a8', accent: '#88b888' },
  { bg: '#e3d4b8', border: '#d4c4a3', accent: '#b4a483' },
  { bg: '#d4c4e3', border: '#c4a8d4', accent: '#a488b5' },
];

const FlowBox: React.FC<{
  title: string; desc: string; index: number;
  frame: number; fps: number; total: number;
}> = ({ title, desc, index, frame, fps }) => {
  const loopFrames = 210;
  const frameInLoop = frame % loopFrames;
  const showFrame = index * 40;
  const delayFrame = Math.max(0, frameInLoop - showFrame);

  const scale = spring({ frame: delayFrame, fps, from: 0.5, to: 1, config: { damping: 10 } });
  const opacity = interpolate(delayFrame, [0, 15], [0, 1], { extrapolateRight: 'clamp' });
  const translateY = spring({ frame: delayFrame, fps, from: 30, to: 0 });

  const pos = positions[index];
  const x = START_X + pos.col * (BOX_WIDTH + GAP_X);
  const y = START_Y + pos.row * (BOX_HEIGHT + GAP_Y);
  const arrowOpacity = delayFrame > 20 ? 1 : 0;
  const color = colors[index] || colors[0];
  const arrowDir = pos.next;

  const Arrow = () => {
    if (arrowDir === 'right') return (
      <div style={{ position: 'absolute', top: BOX_HEIGHT/2-10, left: BOX_WIDTH, width: GAP_X, height: 20, opacity: arrowOpacity,
        display: 'flex', alignItems: 'center' }}>
        <div style={{ flex: 1, height: 2, background: '#666' }} />
        <svg width="18" height="18" viewBox="0 0 18 18">
          <path d="M5 9 L13 9 M13 9 L9 5 M13 9 L9 13" stroke="#666" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    );
    if (arrowDir === 'left') return (
      <div style={{ position: 'absolute', top: BOX_HEIGHT/2-10, left: -GAP_X, width: GAP_X, height: 20, opacity: arrowOpacity,
        display: 'flex', alignItems: 'center', flexDirection: 'row-reverse' }}>
        <div style={{ flex: 1, height: 2, background: '#666' }} />
        <svg width="18" height="18" viewBox="0 0 18 18">
          <path d="M13 9 L5 9 M5 9 L9 5 M5 9 L9 13" stroke="#666" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    );
    if (arrowDir === 'down') return (
      <div style={{ position: 'absolute', top: BOX_HEIGHT, left: BOX_WIDTH/2-1, opacity: arrowOpacity }}>
        <div style={{ width: 2, height: GAP_Y, background: '#666' }} />
        <svg width="20" height="20" viewBox="0 0 20 20" style={{ position: 'absolute', bottom: -2, left: -9 }}>
          <path d="M10 3 L10 17 M10 17 L6 12 M10 17 L14 12" stroke="#666" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    );
    return null;
  };

  return (
    <div style={{ position: 'absolute', top: y, left: x }}>
      <Arrow />
      <div style={{
        width: BOX_WIDTH, height: BOX_HEIGHT, backgroundColor: color.bg,
        borderRadius: 20, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        opacity, transform: `translateY(${translateY}px) scale(${scale})`,
        boxShadow: '6px 6px 16px rgba(0,0,0,0.12), -3px -3px 10px rgba(255,255,255,0.1)',
        border: `2px solid ${color.border}`, position: 'relative',
      }}>
        <div style={{ position: 'absolute', top: 10, left: 14, width: 26, height: 26,
          borderRadius: '50%', backgroundColor: '#fff', display: 'flex',
          alignItems: 'center', justifyContent: 'center', fontSize: 12,
          fontWeight: 'bold', color: color.accent,
          boxShadow: '2px 2px 5px rgba(0,0,0,0.08)',
        }}>{index + 1}</div>
        <span style={{ color: '#4a4a4a', fontSize: 16, fontWeight: 'bold',
          fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif', textAlign: 'center', padding: '0 8px',
        }}>{title}</span>
        <span style={{ color: '#7a7a7a', fontSize: 10, marginTop: 6,
          fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif', textAlign: 'center', padding: '0 8px',
        }}>{desc}</span>
      </div>
    </div>
  );
};

export const MorandiGrid: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const items = [
    { title: '原理研究', desc: '根基（决定上限）' },
    { title: '热加载', desc: '基础条件（边用边改）' },
    { title: '过程反馈', desc: '用时给反馈' },
    { title: '数据反馈', desc: '发布后数据' },
    { title: '自更新机制', desc: 'AI帮你写skill' },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: '#f5f0eb' }}>
      <div style={{ position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)', width: 500, height: 500,
        background: 'radial-gradient(circle, rgba(200,180,170,0.2) 0%, transparent 60%)',
      }} />
      <div style={{ position: 'absolute', top: 30, left: 0, right: 0, textAlign: 'center',
        fontSize: 30, fontWeight: 'bold', color: '#5a4a42',
        fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif', letterSpacing: 6,
      }}>
        Skills 自更新体系
      </div>
      {items.map((item, index) => (
        <FlowBox key={index} {...item} index={index} frame={frame} fps={fps} total={items.length} />
      ))}

      {/* 音效：第①张卡片 spring 弹入落位（同类卡片只配首张） */}
      <音效 文件="03弹跳/pop-01.wav" 帧={0} 音量={0.3} />
      {/* 音效：第⑤张"自更新机制"卡片弹入，五步闭环落定 */}
      <音效 文件="03弹跳/pop-02.wav" 帧={160} 音量={0.3} />
    </AbsoluteFill>
  );
};
