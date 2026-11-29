import React from 'react';
import {interpolate} from 'remotion';

interface CardProps {
  name: string;
  text: string;
  index: number;
  activeProgress: number;
}

export const CommentCard: React.FC<CardProps> = ({name, text, index, activeProgress}) => {
  const rel = index - activeProgress;

  const opacity = interpolate(rel, [-2, -1, 0, 1, 2], [0, 0.4, 1, 0.4, 0]);
  const translateY = interpolate(rel, [-1, 0, 1], [-250, 0, 250]);
  const translateZ = interpolate(rel, [-1, 0, 1], [200, 0, -450]);
  const rotateX = interpolate(rel, [-1, 0, 1], [18, 0, -18]);
  const rotateZ = interpolate(rel, [-1, 0, 1], [3, 0, -3]);
  const scale = interpolate(Math.abs(rel), [0, 0.5, 1, 1.5], [1, 0.95, 0.8, 0.6]);
  const blur = interpolate(Math.abs(rel), [0, 0.3, 0.8, 1.5], [0, 0.5, 3, 6]);

  return (
    <div style={{
      position: "absolute",
      width: 520,
      padding: "28px 32px",
      borderRadius: 24,
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      background: "linear-gradient(160deg, rgba(30, 40, 60, 0.92), rgba(20, 30, 45, 0.88))",
      border: "1px solid rgba(255,255,255,0.12)",
      color: "#fff",
      boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
      opacity,
      transform: `perspective(1000px) translateY(${translateY}px) translateZ(${translateZ}px) rotateX(${rotateX}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
      filter: blur > 0.3 ? `blur(${blur}px)` : "none",
      overflow: "hidden",
    }}>
      <div style={{position: "absolute", inset: 0, borderRadius: 24, background: "rgba(0,0,0,0.15)", pointerEvents: "none"}} />
      <div style={{position: "absolute", top: 0, left: 0, right: 0, height: "40%", borderRadius: "24px 24px 0 0", background: "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, transparent 100%)", pointerEvents: "none"}} />
      <div style={{position: "absolute", inset: "2px", borderRadius: 22, border: "1px solid rgba(255,255,255,0.06)", pointerEvents: "none"}} />
      <div style={{display: "flex", alignItems: "center", gap: 12, marginBottom: 14, position: "relative", zIndex: 1}}>
        <div style={{width: 40, height: 40, borderRadius: "50%", background: "linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.05))", border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, color: "#fff", fontWeight: 500}}>
          {name[0]}
        </div>
        <div style={{fontWeight: 700, fontSize: 18, color: "#fff", textShadow: '0 1px 2px rgba(0,0,0,0.3)'}}>{name}</div>
      </div>
      <div style={{fontSize: 24, lineHeight: 1.45, fontWeight: 700, color: "#fff", textShadow: '0 1px 3px rgba(0,0,0,0.4)', position: "relative", zIndex: 1}}>
        {text}
      </div>
    </div>
  );
};
