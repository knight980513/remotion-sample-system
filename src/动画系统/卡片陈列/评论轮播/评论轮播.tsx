import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, Easing, staticFile} from 'remotion';
import {CommentCard} from './评论卡片';

// 音效辅助组件：在指定全局帧播放一次音效，不参与画面布局
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const COMMENTS = [
  {name: '@技术一哥', text: "到500，可以用在航空上了"},
  {name: '@老王说车', text: "一个性能图都没有，真能吹。"},
  {name: '@物理帝', text: "爱因斯坦的棺材板都压不住了"},
  {name: '@实验党', text: "全篇展望废话，实验数据都没有..."},
  {name: '@理性派', text: "理论可行，但量产还早着呢。"},
];

const HOLD = 42;
const TRANS = 18;
const PER_CARD = HOLD + TRANS;

export const CommentCarousel: React.FC = () => {
  const frame = useCurrentFrame();

  const rawIndex = Math.min(frame / PER_CARD, COMMENTS.length - 1);
  const current = Math.floor(rawIndex);
  const local = frame - current * PER_CARD;

  let t: number;
  if (local < HOLD) {
    t = 0;
  } else {
    const p = (local - HOLD) / TRANS;
    t = interpolate(p, [0, 1], [0, 1], {easing: Easing.bezier(0.17, 0.73, 0.27, 1.05)});
  }

  const smoothProgress = current + t;

  return (
    <AbsoluteFill>
      <div style={{flex: 1, display: "flex", justifyContent: "center", alignItems: "center", position: "relative", width: "100%", height: "100%"}}>
        {COMMENTS.map((c, i) => (
          <CommentCard key={i} index={i} name={c.name} text={c.text} activeProgress={smoothProgress} />
        ))}
      </div>

      {/* 音效层：轮播每次切换 = 卡片上滑换位（whoosh），首次落位补一声轻点（click） */}
      {/* 帧42 第1次轮播切换，评论卡上滑换位 */}
      <音效 文件="01转场/whoosh-01.wav" 帧={42} 音量={0.3} />
      {/* 帧59 首次切换卡片落定回稳，轻点一下 */}
      <音效 文件="04点击/click-01.wav" 帧={59} 音量={0.2} />
      {/* 帧102 第2次轮播切换 */}
      <音效 文件="01转场/whoosh-01.wav" 帧={102} 音量={0.3} />
      {/* 帧162 第3次轮播切换 */}
      <音效 文件="01转场/whoosh-01.wav" 帧={162} 音量={0.3} />
      {/* 帧222 第4次轮播切换 */}
      <音效 文件="01转场/whoosh-01.wav" 帧={222} 音量={0.3} />
    </AbsoluteFill>
  );
};
