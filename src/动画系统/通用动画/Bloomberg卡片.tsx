import { AbsoluteFill, staticFile, useCurrentFrame, interpolate, spring, Easing } from "remotion";
import { Video } from "@remotion/media";

export const 视频配置 = { id: "Bloomberg卡片", fps: 30, width: 1920, height: 1080, durationInFrames: 300 } as const;

export const Bloomberg卡片: React.FC = () => {
  const frame = useCurrentFrame();
  const videoSrc = staticFile("素材/上下滑动巡航/视频样例.mp4");
  const s = (delay: number, cfg = { damping: 18, stiffness: 120 }) => spring({ frame: Math.max(0, frame - delay), fps: 30, config: cfg });
  const bloomIn = s(0);
  const econIn = s(16);
  const titleA = s(32);
  const titleB = s(56);
  const authorIn = s(80);
  const dateIn = s(96);
  const econBlurP = s(132);
  const bloomGlowP = s(144);
  const underlineP = s(156);
  const hlDelay = 180;
  const author3DP = s(240);
  const otherBlur = interpolate(author3DP, [0, 1], [0, 8]);
  return (
    <AbsoluteFill style={{ background: "#0B1A2E", overflow: "hidden" }}>
      <Video
        src={videoSrc}
        muted
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: "blur(18px) brightness(0.85) saturate(0.9)",
          transform: "scale(1.08)",
        }}
      />
      <div style={{ position: "absolute", inset: 0, background: "rgba(18, 38, 68, 0.62)", backdropFilter: "blur(2px)", WebkitBackdropFilter: "blur(2px)" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(10,22,44,0.18) 0%, rgba(8,18,36,0.42) 55%, rgba(6,14,28,0.55) 100%)" }} />

      <div style={{ position: "absolute", left: 76, right: 76, top: 74, bottom: 76, display: "flex", flexDirection: "column" }}>
        <div
          style={{
            alignSelf: "flex-start",
            background: "#000000",
            color: "#FFFFFF",
            fontSize: 46,
            fontWeight: 700,
            letterSpacing: -0.3,
            padding: "14px 36px 16px",
            lineHeight: 1,
            fontFamily: "Inter, Helvetica, Arial, sans-serif",
            transform: `scale(${interpolate(bloomIn, [0, 1], [0.86, 1])})`,
            transformOrigin: "left center",
            opacity: bloomIn,
            border: `1px solid rgba(255,255,255,${interpolate(bloomGlowP, [0, 1], [0, 0.18])})`,
            boxShadow: `0 0 ${interpolate(bloomGlowP, [0, 1], [0, 18])}px rgba(255,255,255,0.22), inset 0 1px 0 rgba(255,255,255,0.12)`,
            WebkitTextStroke: `1px rgba(255,255,255,${interpolate(bloomGlowP, [0, 1], [0, 0.14])})`,
            filter: `blur(${otherBlur}px)`,
          }}
        >
          Bloomberg
        </div>

        <div
          style={{
            marginTop: 0,
            borderLeft: "1.5px solid rgba(255,255,255,0.65)",
            paddingLeft: 28,
            marginLeft: 2,
            paddingTop: 18,
            transform: `scaleY(${interpolate(econIn, [0, 1], [0, 1])})`,
            transformOrigin: "top",
            opacity: interpolate(econIn, [0, 1], [0, 1]),
          }}
        >
          <div
            style={{
              fontSize: 36,
              fontWeight: 400,
              color: "rgba(255,255,255,0.92)",
              letterSpacing: 0.2,
              marginBottom: 26,
              fontFamily: "Inter, Helvetica, Arial, sans-serif",
              transform: `translateY(${interpolate(econIn, [0, 1], [10, 0])}px)`,
              opacity: econIn,
              filter: `blur(${Math.max(interpolate(econBlurP, [0, 1], [8, 0]), otherBlur)}px)`,
            }}
          >
            Economics
          </div>

          <div
            style={{
              fontSize: 88,
              fontWeight: 900,
              color: "#FFFFFF",
              lineHeight: 1.05,
              letterSpacing: -1.6,
              fontFamily: "Inter, Helvetica, Arial, sans-serif",
              maxWidth: 1680,
              filter: `blur(${otherBlur}px)`,
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0, overflow: "visible" }}>
              <span style={{ display: "inline-block", transform: `translateY(${interpolate(titleA, [0, 1], [28, 0])}px)`, opacity: titleA }}>
                Indonesian Growth Surges
              </span>
              {(() => {
                const hlP = spring({ frame: Math.max(0, frame - hlDelay), fps: 30, config: { damping: 14, stiffness: 110 } });
                const eased = Easing.bezier(0.22, 1, 0.36, 1)(hlP);
                const glow = interpolate(eased, [0, 1], [0, 16]);
                const enlargeStart = hlDelay + 36;
                const enlargeP = spring({ frame: Math.max(0, frame - enlargeStart), fps: 30, config: { damping: 16, stiffness: 90 } });
                const enlargeEased = Easing.bezier(0.22, 1, 0.36, 1)(enlargeP);
                const doubleScale = interpolate(enlargeEased, [0, 1], [1, 2]);
                const hoverY = enlargeP > 0.88 ? Math.sin((frame - enlargeStart) * 0.10) * 10 : 0;
                const hoverShadow = enlargeP > 0.5 ? interpolate(enlargeEased, [0, 1], [16, 28]) : glow;
                const shiftX = interpolate(enlargeEased, [0, 1], [0, -96]);
                return (
                  <span
                    style={{
                      position: "relative",
                      display: "inline-block",
                      marginLeft: 18,
                      padding: "6px 18px 10px",
                      fontSize: 84,
                      fontWeight: 900,
                      letterSpacing: -0.8,
                      lineHeight: 1,
                      color: "#FFFFFF",
                      background: "#E53935",
                      borderRadius: 3,
                      isolation: "isolate",
                      transform: `translateY(${interpolate(titleB, [0, 1], [28, 0]) + hoverY}px) translateX(${shiftX}px) scale(${interpolate(titleB, [0, 1], [0.98, 1]) * doubleScale})`,
                      transformOrigin: "left center",
                      opacity: titleB,
                      filter: `drop-shadow(0 ${hoverY > 0 ? 12 : 0}px ${hoverShadow}px rgba(0,0,0,0.38))`,
                      boxShadow: `0 0 ${hoverShadow}px rgba(229,57,53,0.55), inset 0 1px 0 rgba(255,255,255,0.22)`,
                    }}
                  >
                    <span style={{ position: "relative", zIndex: 1, display: "inline-block" }}>to 5.6%</span>
                  </span>
                );
              })()}
            </div>
            <div style={{ position: "relative", display: "inline-block", padding: "2px 0", transform: `translateY(${interpolate(titleB, [0, 1], [28, 0])}px)`, opacity: titleB }}>
              Despite Iran Energy Crisis
              <span style={{ position: "absolute", left: 0, right: 0, top: -4, height: 1.5, background: "rgba(255,255,255,0.85)", transform: `scaleX(${interpolate(underlineP, [0, 1], [0, 1])})`, transformOrigin: "left" }} />
              <span style={{ position: "absolute", left: 0, right: 0, bottom: -4, height: 1.5, background: "rgba(229,57,53,0.9)", transform: `scaleX(${interpolate(underlineP, [0, 1], [0, 1])})`, transformOrigin: "right" }} />
            </div>
          </div>

          <div style={{ marginTop: 60, perspective: "900px", overflow: "visible" }}>
            <div
              style={{
                position: "relative",
                display: "inline-block",
                maxWidth: "calc(100vw - 160px)",
                whiteSpace: "nowrap",
                fontSize: 34,
                fontWeight: 400,
                color: "rgba(255,255,255,0.92)",
                fontFamily: "Inter, Helvetica, Arial, sans-serif",
                opacity: authorIn,
                transform: `translateY(${interpolate(authorIn, [0, 1], [14, 0])}px) scale(${interpolate(author3DP, [0, 1], [1, 2.6])}) perspective(900px) rotateX(${interpolate(author3DP, [0, 1], [0, 14])}deg) rotateY(${interpolate(author3DP, [0, 1], [0, -10])}deg)`,
                transformOrigin: "left center",
                transformStyle: "preserve-3d",
                filter: `drop-shadow(0 ${interpolate(author3DP, [0, 1], [0, 14])}px ${interpolate(author3DP, [0, 1], [0, 20])}px rgba(0,0,0,0.42))`,
              }}
            >
              {/* 放大后的悬浮底板 + 光晕 */}
              <span
                style={{
                  position: "absolute",
                  inset: "-10px -18px -10px -18px",
                  background: `rgba(0,0,0,${interpolate(author3DP, [0, 1], [0, 0.38])})`,
                  border: `1px solid rgba(255,213,79,${interpolate(author3DP, [0, 1], [0, 0.22])})`,
                  borderRadius: 12,
                  backdropFilter: `blur(${interpolate(author3DP, [0, 1], [0, 8])}px)`,
                  boxShadow: `0 12px 32px rgba(0,0,0,${interpolate(author3DP, [0, 1], [0, 0.38])}), inset 0 1px 0 rgba(255,255,255,${interpolate(author3DP, [0, 1], [0, 0.14])})`,
                  opacity: author3DP,
                  pointerEvents: "none",
                }}
              />
              By{" "}
              <span
                style={{
                  position: "relative",
                  display: "inline-block",
                  fontWeight: 800,
                  background: interpolate(author3DP, [0, 1], [0, 1]) > 0.5 ? "linear-gradient(180deg, #FFFFFF 0%, #FFFDE7 18%, #FFE082 42%, #FFCA28 68%, #FFA000 100%)" : "none",
                  WebkitBackgroundClip: (interpolate(author3DP, [0, 1], [0, 1]) > 0.5 ? "text" : undefined) as any,
                  WebkitTextFillColor: (interpolate(author3DP, [0, 1], [0, 1]) > 0.5 ? "transparent" as any : undefined) as any,
                  WebkitTextStroke: `1px rgba(${interpolate(author3DP, [0, 1], [0, 60])},${interpolate(author3DP, [0, 1], [0, 40])},0,${interpolate(author3DP, [0, 1], [0, 0.42])})`,
                  textShadow:
                    interpolate(author3DP, [0, 1], [0, 1]) > 0.5
                      ? "0 1px 0 #FFF, 0 2px 0 #FFE082, 0 6px 14px rgba(0,0,0,0.28), 0 0 22px rgba(255,193,7,0.42)"
                      : "none",
                  filter: interpolate(author3DP, [0, 1], [0, 1]) > 0.5 ? "drop-shadow(0 2px 10px rgba(255,213,79,0.35))" : undefined,
                  padding: "0 2px",
                }}
              >
                Grace Sihombing
                <span style={{ position: "absolute", left: 0, right: 0, bottom: -2, height: 1.5, background: "rgba(255,255,255,0.9)", transform: `scaleX(${interpolate(authorIn, [0, 1], [0, 1])})`, transformOrigin: "left" }} />
              </span>
            </div>
            <div style={{ marginTop: 16, fontSize: 30, fontWeight: 400, color: "rgba(255,255,255,0.82)", lineHeight: 1.45, fontFamily: "Inter, Helvetica, Arial, sans-serif", opacity: dateIn, transform: `translateY(${interpolate(dateIn, [0, 1], [12, 0])}px)`, filter: `blur(${otherBlur}px)` }}>
              May 5, 2026 at 12:16 PM GMT+8
            </div>
            <div style={{ fontSize: 30, fontWeight: 400, fontStyle: "italic", color: "rgba(255,255,255,0.72)", fontFamily: "Inter, Helvetica, Arial, sans-serif", opacity: interpolate(dateIn, [0, 1], [0, 0.72]), transform: `translateY(${interpolate(dateIn, [0, 1], [12, 0])}px)`, filter: `blur(${otherBlur}px)` }}>
              Updated on May 5, 2026 at 6:45 PM GMT+8
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default Bloomberg卡片;
