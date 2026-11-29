import React from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

// 音效辅助组件：按全局帧对齐播放音效库素材
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

type CardItem = {
  year: string;
  price: string;
  imgLabel: string;
  bgFrom: string;
  bgTo: string;
  accent: string;
};

const SingleCard: React.FC<{
  data: CardItem;
  offsetX: number;
  cardWidth: number;
  cardHeight: number;
  enterProgress: number;
  swayAngle: number;
}> = ({data, offsetX, cardWidth, cardHeight, enterProgress, swayAngle}) => {
  return (
    <div style={{
      position: "absolute",
      left: offsetX,
      top: "8%",
      width: cardWidth,
      height: cardHeight,
      borderRadius: 18,
      transform: `translateX(${interpolate(enterProgress, [0, 1], [-120, 0])}px)`,
    }}>
      <div style={{
        width: "100%", height: "100%", borderRadius: 18, position: "relative",
        overflow: "hidden", border: "2px solid rgba(255, 215, 120, 0.6)",
        transformOrigin: "top center", transform: `rotate(${swayAngle}deg)`,
      }}>
        <div style={{position: "absolute", inset: 0, background: `linear-gradient(160deg, ${data.bgFrom}, ${data.bgTo})`}} />
        <div style={{position: "absolute", inset: 0, background: "repeating-linear-gradient(90deg, transparent, transparent 30px, rgba(255,255,255,0.03) 30px, rgba(255,255,255,0.03) 31px)"}} />
        <div style={{position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 30%, rgba(0,0,0,0.05) 70%, rgba(0,0,0,0.10) 100%)"}} />
        <div style={{position: "absolute", inset: "2px", borderRadius: 16, border: "1px solid rgba(255,255,255,0.08)", pointerEvents: "none"}} />
        <div style={{position: "relative", width: "100%", height: "100%", padding: 20, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: 6}}>
          <div style={{fontSize: 42, color: "#fff", fontWeight: 400, letterSpacing: 6, textAlign: "center"}}>{data.year}</div>
          <div style={{fontSize: 100, fontWeight: "bold", color: "#ffdf60", textAlign: "center", lineHeight: 1.2}}>{data.price}</div>
          <div style={{width: "78%", flex: 1, borderRadius: 12, background: "linear-gradient(145deg, rgba(255,255,255,0.08), rgba(255,255,255,0.01))", border: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10}}>
            <div style={{width: 56, height: 26, borderRadius: 13, background: `linear-gradient(90deg, ${data.accent}55, ${data.accent}22)`, border: "1px solid rgba(255,255,255,0.08)", position: "relative", overflow: "hidden"}}>
              <div style={{position: "absolute", top: 5, left: 7, right: 7, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.12)"}} />
              <div style={{position: "absolute", bottom: 5, left: 11, right: 11, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.08)"}} />
            </div>
            <span style={{fontSize: 18, color: "rgba(255,255,255,0.35)", fontWeight: 300, letterSpacing: 1}}>{data.imgLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const IbuprofenCompare: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();

  const enterProgress = spring({frame, fps, config: {damping: 120, stiffness: 300}, delay: 5});
  const swayAngle = Math.sin(frame * 0.03) * 0.6;

  const cardWidth = width * 0.30;
  const cardHeight = height * 0.72;

  const left: CardItem = {year: "2017", price: "¥15/盒", imgLabel: "芬必得", bgFrom: "rgba(90, 35, 140, 0.55)", bgTo: "rgba(45, 12, 85, 0.55)", accent: "rgba(160, 80, 200)"};
  const right: CardItem = {year: "2026", price: "¥5/盒", imgLabel: "布洛芬", bgFrom: "rgba(35, 80, 140, 0.55)", bgTo: "rgba(12, 35, 85, 0.55)", accent: "rgba(80, 150, 220)"};

  return (
    <AbsoluteFill>
      <SingleCard data={left} offsetX={width * 0.17} cardWidth={cardWidth} cardHeight={cardHeight} enterProgress={enterProgress} swayAngle={swayAngle} />
      <SingleCard data={right} offsetX={width - cardWidth - width * 0.17} cardWidth={cardWidth} cardHeight={cardHeight} enterProgress={enterProgress} swayAngle={-swayAngle} />
      {/* 音效：双卡片自左侧开始滑入（弹簧起点第5帧） */}
      <音效 文件="01转场/whoosh-04.wav" 帧={5} 音量={0.3} />
      {/* 音效：双卡片减速滑到落位（无过冲的软着陆） */}
      <音效 文件="02冲击/impact-07.wav" 帧={45} 音量={0.4} />
    </AbsoluteFill>
  );
};
