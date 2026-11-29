import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Easing,
  staticFile,
  Audio,
  Sequence,
} from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库音效（不参与画面布局）
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

export interface HighlightTextAnimProps {
  text?: string;
  highlight?: string;
  sub?: string;
  bg?: string;
  markerColor?: string;
}

export const HighlightTextAnim: React.FC<HighlightTextAnimProps> = ({
  text = 'The Rupee has emerged as the worst-performing currency in Asia',
  highlight = 'worst-performing',
  sub = 'Analysts say banks may be holding much more than $100 in long US dollar positions and unwinding them. This will lead to a near-term surge in dollar supply, in turn lifting the rupee.',
  bg = 'bg-landscape.jpg',
  markerColor = '#FFD600',
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 80 } });
  const rise = (1 - enter) * 180;
  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const wob = enter;
  const rot = Math.sin(frame * 0.048) * 0.6 * wob;
  const dx = Math.sin(frame * 0.04) * 3 * wob;
  const dy = Math.cos(frame * 0.035) * 2 * wob;

  const markP = interpolate(frame, [22, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const subOpacity = interpolate(frame, [45, 65], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const idx = highlight ? text.indexOf(highlight) : -1;
  const before = idx >= 0 ? text.slice(0, idx) : text;
  const mid = idx >= 0 ? text.slice(idx, idx + highlight.length) : '';
  const after = idx >= 0 ? text.slice(idx + highlight.length) : '';

  const titleSize = width * 0.048;
  const subSize = width * 0.018;

  return (
    <AbsoluteFill style={{ backgroundColor: '#08080c' }}>
      <img
        src={staticFile(bg)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'brightness(0.35) saturate(0.6)',
        }}
        alt=""
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 60%, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.7) 100%)',
        }}
      />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 10%',
          gap: 0,
        }}
      >
        <div
          style={{
            transform: `translateY(${rise}px) translate(${dx}px, ${dy}px) rotate(${rot}deg)`,
            opacity,
          }}
        >
          <div
            style={{
              fontSize: titleSize,
              fontWeight: 900,
              color: '#FFFFFF',
              fontFamily:
                'Arial Black, Impact, "PingFang SC", "Microsoft YaHei", sans-serif',
              lineHeight: 1.35,
              letterSpacing: '-0.01em',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.06em',
              textShadow: '0 2px 8px rgba(0,0,0,0.5)',
            }}
          >
            <span>{before}</span>
            {idx >= 0 && (
              <span style={{ position: 'relative', display: 'inline-block' }}>
                <span style={{ position: 'relative', zIndex: 1, color: '#000' }}>
                  {mid}
                </span>
                <span
                  style={{
                    position: 'absolute',
                    left: '-0.06em',
                    right: '-0.06em',
                    bottom: '0.05em',
                    height: '0.82em',
                    background: markerColor,
                    borderRadius: 4,
                    transformOrigin: 'left center',
                    transform: `scaleX(${markP})`,
                    boxShadow: `0 0 18px ${markerColor}88`,
                    zIndex: 0,
                  }}
                />
              </span>
            )}
            <span>{after}</span>
          </div>

          <div
            style={{
              marginTop: '0.6em',
              fontSize: subSize,
              fontWeight: 400,
              color: '#c8ccd4',
              fontFamily: 'Georgia, "Times New Roman", serif',
              lineHeight: 1.5,
              maxWidth: '82%',
              opacity: subOpacity,
              textShadow: '0 1px 6px rgba(0,0,0,0.6)',
            }}
          >
            {sub}
          </div>
        </div>
      </AbsoluteFill>

      {/* 音效：标题文字自下而上弹起入场 */}
      <音效 文件="01转场/whoosh-05.wav" 帧={0} 音量={0.25} />
      {/* 音效：黄色荧光笔从左向右扫过高亮词（帧22起 scaleX 划过） */}
      <音效 文件="01转场/whoosh-03.wav" 帧={22} 音量={0.3} />
    </AbsoluteFill>
  );
};
