import { AbsoluteFill, useCurrentFrame, interpolate, Easing, spring } from "remotion";
import React, { useMemo } from "react";

const catmullRom = (p0: number, p1: number, p2: number, p3: number, t: number): number => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
};

const GroundGrid: React.FC = () => (
  <div style={{
    position: "absolute",
    left: "50%",
    top: "55%",
    width: 3000,
    height: 3000,
    transform: "translate3d(-50%, -50%, 0) rotateX(80deg)",
    backgroundImage: `
      linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px)
    `,
    backgroundSize: "80px 80px",
    opacity: 0.4,
    pointerEvents: "none" as const,
  }} />
);

const Pillars: React.FC<{ frame: number }> = ({ frame }) => {
  const pillars = useMemo(() => [
    { x: -700, z: 800,  h: 350, color: "#e8f4f8" },
    { x: 800,  z: 1800, h: 400, color: "#f0f4ff" },
    { x: -600, z: 2800, h: 380, color: "#fff3e0" },
    { x: 700,  z: 3800, h: 420, color: "#f3e5f5" },
  ], []);

  return (
    <>
      {pillars.map((p, i) => {
        const floatY = Math.sin((frame + i * 40) / 100) * 20;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: "55%",
              width: 60,
              height: p.h,
              background: p.color,
              borderRadius: 8,
              opacity: 0.4,
              transform: `translate3d(-50%, -50%, 0) translateX(${p.x}px) translateZ(${p.z}px) translateY(${floatY}px)`,
              willChange: "transform",
            }}
          />
        );
      })}
    </>
  );
};

const VideoCard: React.FC<{
  title: string;
  subtitle: string;
  accentColor: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
}> = ({ title, subtitle, accentColor, x, y, z, rotY }) => (
  <div style={{
    position: "absolute",
    left: "50%",
    top: "45%",
    transformStyle: "preserve-3d" as const,
    transform: `translate3d(-50%, -50%, 0) translateX(${x}px) translateY(${y}px) translateZ(${z}px) rotateY(${rotY}deg)`,
    willChange: "transform",
  }}>
    <div style={{
      width: 480,
      height: 280,
      borderRadius: 16,
      padding: 28,
      background: "#ffffff",
      border: "1px solid rgba(0,0,0,0.05)",
      boxShadow: "0 20px 60px rgba(0,0,0,0.08)",
      display: "flex",
      flexDirection: "column",
    }}>
      <div style={{ width: 50, height: 3, borderRadius: 2, background: accentColor, marginBottom: 16 }} />
      <div style={{ fontSize: 28, fontWeight: 700, color: "#1a1a2e", marginBottom: 6 }}>
        {title}
      </div>
      <div style={{ fontSize: 14, color: "#888", marginBottom: 20 }}>
        {subtitle}
      </div>
      <div style={{
        flex: 1,
        borderRadius: 10,
        background: `${accentColor}0D`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: `1px solid ${accentColor}18`,
      }}>
        <div style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: `${accentColor}18`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}>
          <div style={{
            width: 0,
            height: 0,
            borderLeft: `12px solid ${accentColor}`,
            borderTop: "7px solid transparent",
            borderBottom: "7px solid transparent",
            marginLeft: 3,
          }} />
        </div>
      </div>
    </div>
  </div>
);

interface CameraKeyframe {
  frame: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  rotX: number;
}

const cameraPath: CameraKeyframe[] = [
  { frame: 0,    x: 500,  y: 250,  z: -1000, rotY: -15, rotX: 8 },
  { frame: 120,  x: 100,  y: 50,   z: -200,  rotY: -5,  rotX: 3 },
  { frame: 220,  x: -350, y: -30,  z: 100,   rotY: 10,  rotX: -2 },
  { frame: 300,  x: 300,  y: 20,   z: 200,   rotY: -8,  rotX: 2 },
  { frame: 400,  x: 200,  y: -200, z: 1400,  rotY: -3,  rotX: -10 },
  { frame: 500,  x: -300, y: -350, z: 2400,  rotY: 8,   rotX: -15 },
  { frame: 600,  x: 400,  y: -280, z: 2800,  rotY: -10, rotX: -12 },
  { frame: 720,  x: 150,  y: -100, z: 3800,  rotY: -3,  rotX: -5 },
  { frame: 820,  x: 50,   y: 20,   z: 4400,  rotY: -1,  rotX: 2 },
  { frame: 900,  x: 30,   y: 10,   z: 4500,  rotY: 0,   rotX: 1 },
];

const sampleCameraPath = (
  path: CameraKeyframe[],
  frame: number
): { x: number; y: number; z: number; rotY: number; rotX: number } => {
  let i = 0;
  for (i = 0; i < path.length - 1; i++) {
    if (frame <= path[i + 1].frame) break;
  }

  if (i >= path.length - 1) {
    const last = path[path.length - 1];
    return { x: last.x, y: last.y, z: last.z, rotY: last.rotY, rotX: last.rotX };
  }

  const k0 = path[Math.max(0, i - 1)];
  const k1 = path[i];
  const k2 = path[i + 1];
  const k3 = path[Math.min(path.length - 1, i + 2)];

  const t = (frame - k1.frame) / (k2.frame - k1.frame);

  return {
    x: catmullRom(k0.x, k1.x, k2.x, k3.x, t),
    y: catmullRom(k0.y, k1.y, k2.y, k3.y, t),
    z: catmullRom(k0.z, k1.z, k2.z, k3.z, t),
    rotY: catmullRom(k0.rotY, k1.rotY, k2.rotY, k3.rotY, t),
    rotX: catmullRom(k0.rotX, k1.rotX, k2.rotX, k3.rotX, t),
  };
};

const cards = [
  { z: 0,    x: -350, y: -50, rotY: 20, accentColor: "#4a90d9", title: "大一 · 筑基", subtitle: "通识矩阵初始化" },
  { z: 1500, x: 300,  y: 40, rotY: -18, accentColor: "#52c99e", title: "大二 · 分流", subtitle: "算法与逻辑分支" },
  { z: 3000, x: -400, y: -30, rotY: 25, accentColor: "#7c5ce7", title: "大三 · 格物", subtitle: "科研深度挖掘" },
  { z: 4500, x: 250,  y: 50, rotY: -12, accentColor: "#f0a050", title: "大四 · 破茧", subtitle: "毕业跃迁视界" },
];

export const AdvancedUniversityGallery: React.FC = () => {
  const frame = useCurrentFrame();
  const totalFrames = 900;

  const camera = useMemo(() => sampleCameraPath(cameraPath, frame), [frame]);

  const activeProgress = camera.z / 4500;
  const activeCardIndex = Math.min(
    cards.length - 1,
    Math.max(0, Math.floor(activeProgress * cards.length))
  );

  return (
    <AbsoluteFill style={{
      background: "linear-gradient(180deg, #fafbfc 0%, #eef1f5 100%)",
      overflow: "hidden",
      fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
    }}>
      <AbsoluteFill style={{
        perspective: "3000px",
        transformStyle: "preserve-3d" as const,
      }}>
        <div style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d" as const,
          transformOrigin: "50% 50% 0",
          transform: `
            rotateX(${-camera.rotX}deg)
            rotateY(${-camera.rotY}deg)
            translateX(${-camera.x}px)
            translateY(${-camera.y}px)
            translateZ(${-camera.z}px)
          `,
          willChange: "transform",
        }}>
          <GroundGrid />
          <Pillars frame={frame} />
          {cards.map((card, i) => (
            <VideoCard key={i} {...card} />
          ))}
        </div>
      </AbsoluteFill>

      <div style={{
        position: "absolute",
        bottom: 40,
        left: 60,
        right: 60,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        pointerEvents: "none" as const,
      }}>
        <div>
          <div style={{ fontSize: 11, color: "#999", letterSpacing: 2, marginBottom: 4, fontFamily: "monospace" }}>
            PHASE
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#333" }}>
            {cards[activeCardIndex]?.title}
          </div>
          <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
            {cards[activeCardIndex]?.subtitle}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, color: "#999", letterSpacing: 2, marginBottom: 4, fontFamily: "monospace" }}>
            CAMERA
          </div>
          <div style={{ fontSize: 14, color: "#666", fontFamily: "monospace" }}>
            X:{Math.round(camera.x)} Y:{Math.round(camera.y)} Z:{Math.round(camera.z)}
          </div>
          <div style={{ fontSize: 14, color: "#666", fontFamily: "monospace" }}>
            PAN:{camera.rotY.toFixed(1)}° TILT:{camera.rotX.toFixed(1)}°
          </div>
        </div>
      </div>

      <div style={{
        position: "absolute",
        bottom: 16,
        left: 60,
        right: 60,
        height: 2,
        background: "rgba(0,0,0,0.06)",
        borderRadius: 1,
      }}>
        <div style={{
          width: `${(frame / totalFrames) * 100}%`,
          height: "100%",
          background: cards[activeCardIndex]?.accentColor || "#4a90d9",
          borderRadius: 1,
        }} />
      </div>
    </AbsoluteFill>
  );
};
