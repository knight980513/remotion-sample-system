import { useCurrentFrame, interpolate, interpolateColors, Audio, Sequence, staticFile } from 'remotion';
import { useMemo } from 'react';
import { interpolate as flubberInterpolate } from 'flubber';

// 音效辅助组件：在指定全局帧播放音效库音效，不参与画面渲染
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const applePath = 'M100,45 C75,45 50,70 50,105 C50,150 75,175 100,175 C125,175 150,150 150,105 C150,70 125,45 100,45 Z';

const earthPath = 'M100,40 A60,60 0 1,1 100,160 A60,60 0 1,1 100,40 Z';

export const AppleToEarth = () => {
  const frame = useCurrentFrame();

  const morphProgress = interpolate(frame, [15, 45], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pathInterpolator = useMemo(
    () => flubberInterpolate(applePath, earthPath, { maxSegmentLength: 2 }),
    [],
  );

  const currentPath = pathInterpolator(morphProgress);

  const fillColor = interpolateColors(morphProgress, [0, 1], ['#ff3b30', '#007aff']);

  const appleDetailOpacity = interpolate(frame, [10, 25], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const earthLineOpacity = interpolate(frame, [35, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: '#f5f5f7',
      }}
    >
      <svg viewBox="0 0 200 200" width={300} height={300}>
        <path
          d={currentPath}
          fill={fillColor}
          stroke="#222"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        <g opacity={appleDetailOpacity}>
          <path
            d="M100,45 L100,28"
            stroke="#795548"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <path
            d="M100,32 Q118,22 128,35 Q115,45 100,32 Z"
            fill="#4cd964"
            stroke="#2e7d32"
            strokeWidth={1.5}
          />
        </g>

        <g opacity={earthLineOpacity}>
          <line x1="40" y1="100" x2="160" y2="100" stroke="white" strokeWidth={1.5} opacity={0.7} />
          <ellipse cx="100" cy="100" rx="60" ry="20" fill="none" stroke="white" strokeWidth={1.5} opacity={0.7} />
          <ellipse cx="100" cy="100" rx="20" ry="60" fill="none" stroke="white" strokeWidth={1.5} opacity={0.7} />
        </g>
      </svg>

      {/* 音效层（不参与画面）：变身三段式——蓄力→魔法变身→经纬线浮现 */}
      {/* 第 0 帧：变身前蓄力上扬（压向第 15 帧变身起点） */}
      <音效 文件="10上升/riser-04.wav" 帧={0} 音量={0.3} />
      {/* 第 15 帧：苹果形态开始向地球变换（魔法扫过） */}
      <音效 文件="11魔法/whoosh-magic.wav" 帧={15} 音量={0.4} />
      {/* 第 38 帧：地球经纬线高光浮现 */}
      <音效 文件="11魔法/shimmer-01.wav" 帧={38} 音量={0.3} />
    </div>
  );
};
