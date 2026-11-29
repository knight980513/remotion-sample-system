import { AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { Video } from "@remotion/media";

export const 视频配置 = {
  id: "水球卡片",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 300,
} as const;

const FPS = 30;
const BALL = 380;
const R = BALL / 2;

/** 面积占比 → 水深占直径比（圆缺公式二分求解；65% 面积 → 水深≈0.618直径，水面略高于中心线） */
const areaToDepth = (f: number): number => {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    const cosA = Math.max(-1, Math.min(1, 1 - 2 * m));
    const seg = Math.acos(cosA) - cosA * Math.sqrt(Math.max(0, 1 - cosA * cosA));
    if (seg / Math.PI < f) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};
const WATER_FRAC = areaToDepth(0.65);

export const 水球卡片: React.FC = () => {
  const frame = useCurrentFrame();
  const s = (d: number, c = { damping: 17, stiffness: 110 }) =>
    spring({ frame: Math.max(0, frame - d), fps: FPS, config: c });

  const bgScale = interpolate(frame, [0, 300], [1.06, 1.12]);
  const bgOpacity = interpolate(frame, [0, 24], [0, 1]);

  const doorP = spring({ frame: Math.max(0, frame - 15), fps: FPS, config: { damping: 15, stiffness: 140, mass: 1 } });
  const doorDeg = interpolate(doorP, [0, 1], [82, 22]);
  const cardOpacity = interpolate(frame, [15, 32], [0, 1]);
  const cardX = interpolate(doorP, [0, 1], [-140, 0]);
  const hingeGlow = interpolate(doorP, [0, 1], [0.9, 0.35]);
  const floorShadowW = interpolate(doorP, [0, 1], [220, 640]);

  /* 水量：50f→150f 上升到 65% 面积（水深≈61.8%直径，水面略高于中心线），到顶钳住不再涨 */
  const levelFrac = interpolate(frame, [50, 150], [0, WATER_FRAC], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const breathe = Math.sin(frame / 24) * 0.002;
  const frac = Math.max(0, levelFrac + (frame > 50 ? breathe : 0));
  const waterH = frac * BALL;
  const surfaceY = BALL - waterH;
  const ballPop = s(40, { damping: 14, stiffness: 100 });

  const pctP = s(160, { damping: 15, stiffness: 130 });
  const pctNum = Math.round(interpolate(frame, [160, 190], [0, 65], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const pctOpacity = interpolate(frame, [160, 172], [0, 1]);

  const FONT = '"Microsoft YaHei","PingFang SC",sans-serif';

  return (
    <AbsoluteFill style={{ background: "#060d1a", overflow: "hidden", fontFamily: FONT }}>
      <Video
        src={staticFile("素材/上下滑动巡航/视频样例.mp4")}
        muted
        loop
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: bgOpacity, transform: `scale(${bgScale})` }}
      />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(100deg, rgba(4,10,22,0.5) 0%, rgba(4,10,22,0.3) 46%, rgba(4,10,22,0.55) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(900px 520px at 78% 30%, rgba(56,189,248,0.14), transparent 70%)" }} />

      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 1180, display: "flex", alignItems: "center", perspective: "1600px", perspectiveOrigin: "0% 50%" }}>
        <div style={{
          width: 880, height: 780, marginLeft: 0, opacity: cardOpacity,
          transform: `translateX(${cardX}px) rotateY(${doorDeg}deg)`,
          transformOrigin: "left center", transformStyle: "preserve-3d",
            background: "rgba(246,231,196,0.55)",
            backdropFilter: "blur(24px) saturate(1.2)", WebkitBackdropFilter: "blur(24px) saturate(1.2)",
            border: "1px solid rgba(255,255,255,0.7)", borderLeft: "none",
            borderRadius: "0 30px 30px 0",
            boxShadow: "40px 40px 100px rgba(20,16,10,0.35), -18px -18px 55px rgba(255,255,255,0.35), inset 3px 3px 14px rgba(120,105,80,0.22), inset -5px -5px 16px rgba(255,255,255,0.65)",
          boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ position: "absolute", left: 0, top: 36, bottom: 36, width: 4, borderRadius: 4, background: `linear-gradient(180deg, rgba(190,150,95,${hingeGlow}), rgba(190,150,95,0.05))`, boxShadow: `0 0 24px rgba(210,170,110,${hingeGlow})` }} />

          <div style={{ transform: `scale(${interpolate(ballPop, [0, 1], [0.7, 1])})`, opacity: ballPop }}>
            <svg width={BALL} height={BALL} viewBox={`0 0 ${BALL} ${BALL}`}>
              <defs>
                <clipPath id="ball-c"><circle cx={R} cy={R} r={R - 1} /></clipPath>
                <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" />
                  <stop offset="40%" stopColor="#0ea5e9" />
                  <stop offset="100%" stopColor="#075985" />
                </linearGradient>
                <radialGradient id="gh" cx="0.32" cy="0.28" r="0.5">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.45)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </radialGradient>
              </defs>

              <g clipPath="url(#ball-c)">
                {/* 空气区：提亮到0.3+0.12，和蓝色水体形成强对比 */}
                <circle cx={R} cy={R} r={R - 1} fill="rgba(255,255,255,0.3)" />
                <rect x={0} y={0} width={BALL} height={surfaceY} fill="rgba(255,255,255,0.12)" />

                {/* 水体：填充路径的顶部就是波浪线本身，泡沫描同一条线，严格重合 */}
                {(() => {
                  const W = BALL + 40;
                  const ox = -20;
                  const amp = 9;
                  let d = "";
                  for (let x = 0; x <= W; x += 4) {
                    const wx = x + ox;
                    const y = surfaceY
                      + Math.sin(wx * 0.04 + frame * 0.24) * amp
                      + Math.sin(wx * 0.075 + frame * 0.38 + 1.5) * amp * 0.45;
                    d += `${x === 0 ? "M" : "L"} ${x} ${y.toFixed(2)}`;
                  }
                  return (
                    <>
                      <path d={`${d} L ${W} ${BALL + 20} L 0 ${BALL + 20} Z`} fill="url(#wg)" />
                      <path d={`${d} L ${W} ${surfaceY + 20} L 0 ${surfaceY + 20} Z`} fill="rgba(255,255,255,0.14)" />
                      <path d={d} fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth={9} strokeLinecap="round" />
                      <path d={d} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={3} strokeLinecap="round" />
                    </>
                  );
                })()}

                {/* 气泡 */}
                {waterH > 30 && [
                  { cx: BALL * 0.3, r: 5, spd: 2.1, off: 0 },
                  { cx: BALL * 0.52, r: 3.5, spd: 3.0, off: 80 },
                  { cx: BALL * 0.68, r: 6, spd: 1.7, off: 170 },
                  { cx: BALL * 0.8, r: 3, spd: 3.6, off: 250 },
                ].map((b, i) => {
                  const travel = waterH - 20;
                  const t = ((frame * b.spd + b.off) % travel) / travel;
                  const by = surfaceY + 10 + t * travel;
                  return <circle key={i} cx={b.cx} cy={by} r={b.r * (1 - t * 0.3)} fill="rgba(255,255,255,0.45)" opacity={1 - t * 0.6} />;
                })}

                {/* 玻璃高光 */}
                <circle cx={R} cy={R} r={R - 1} fill="url(#gh)" />

                {/* 65% */}
                <text x={R} y={R + 6} textAnchor="middle" dominantBaseline="middle" fontSize={100} fontWeight={900} fontFamily={FONT} fill="white" opacity={pctOpacity}>
                  {pctNum}%
                </text>
              </g>

              <circle cx={R} cy={R} r={R - 1} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={2} />
              <ellipse cx={R * 0.6} cy={R * 0.32} rx={R * 0.28} ry={R * 0.14} fill="rgba(255,255,255,0.18)" transform={`rotate(-20 ${R * 0.6} ${R * 0.32})`} />
            </svg>
          </div>
        </div>

        <div style={{ position: "absolute", left: 40, bottom: 96, width: floorShadowW, height: 34, borderRadius: "50%", background: "rgba(0,0,0,0.45)", filter: "blur(18px)", opacity: cardOpacity * 0.8 }} />
      </div>
    </AbsoluteFill>
  );
};

export default 水球卡片;
