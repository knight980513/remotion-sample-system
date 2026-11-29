import React, {useMemo} from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";

const WIDTH = 1920;
const HEIGHT = 1080;

const DUST_COUNT = 90;

// 确定性伪随机：保证同一条视频每次渲染灰尘分布完全一致
// （Math.random 在多 tab 并行渲染时各抽一套，会导致粒子跳变、预览与成片不一致）
const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const ArchiveDustBackground: React.FC = () => {
  const frame = useCurrentFrame();

  const dusts = useMemo(() => {
    const rand = mulberry32(20260101);
    return Array.from({length: DUST_COUNT}).map(() => ({
      x: rand() * WIDTH,
      y: rand() * HEIGHT,
      radius: 0.5 + rand() * 2.5,
      speed: 0.3 + rand() * 1.2,
      phase: rand() * Math.PI * 2,
    }));
  }, []);

  const flicker =
    0.97 +
    Math.sin(frame * 0.08) * 0.02;

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(135deg,#4a3822,#3e2e1a,#2f2214)",
        overflow: "hidden",
      }}
    >
      <svg
        width="100%"
        height="100%"
        style={{
          position: "absolute",
        }}
      >
        <defs>
          <linearGradient
            id="beam"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop
              offset="0%"
              stopColor="rgba(255,220,150,0.15)"
            />
            <stop
              offset="100%"
              stopColor="rgba(255,220,150,0)"
            />
          </linearGradient>
        </defs>

        <polygon
          points="
          150,0
          600,1080
          850,1080
          350,0
        "
          fill="url(#beam)"
        />
      </svg>

      {dusts.map((d, i) => {
        const y =
          (d.y - frame * d.speed + HEIGHT) %
          HEIGHT;

        const x =
          d.x +
          Math.sin(frame * 0.02 + d.phase) * 8;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: d.radius * 2,
              height: d.radius * 2,
              borderRadius: "50%",
              background:
                "rgba(245,225,180,0.8)",
              boxShadow:
                "0 0 6px rgba(255,220,180,0.8)",
            }}
          />
        );
      })}

      {Array.from({length: 600}).map((_, i) => (
        <div
          key={`noise-${i}`}
          style={{
            position: "absolute",
            left: (i * 73) % WIDTH,
            top: (i * 41) % HEIGHT,
            width: 1,
            height: 1,
            background:
              "rgba(220,190,130,0.04)",
          }}
        />
      ))}

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle, transparent 45%, rgba(0,0,0,0.55) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "#fff",
          opacity: 0.015 * flicker,
          mixBlendMode: "overlay",
        }}
      />
    </AbsoluteFill>
  );
};
