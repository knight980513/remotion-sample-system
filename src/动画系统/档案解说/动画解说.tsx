import React from "react";
import { AbsoluteFill, Img, staticFile, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Video } from "@remotion/media";

export const 视频配置 = {
  id: "档案解说-武器思辨",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 3471,
} as const;

const C = { bg: "#202331", white: "#F5F3E8", yellow: "#F4DC68" };

const ASSETS = {
  character: staticFile("素材/档案解说/character-rmbg.png"),
  tank: staticFile("素材/档案解说/tank-rmbg.png"),
  mortar: staticFile("素材/档案解说/mortar-rmbg.png"),
  cannon: staticFile("素材/档案解说/cannon-rmbg.png"),
  apc: staticFile("素材/档案解说/apc-rmbg.png"),
  soldier: staticFile("素材/档案解说/soldier-old.png"),
  halftrack: staticFile("素材/档案解说/halftrack-rmbg.png"),
  bgVideo: staticFile("city_street_night_1_pexels_540p.mp4"),
};

const Slide: React.FC<{
  from: { x: number; y: number; r: number };
  to: { x: number; y: number; r: number };
  exitTo?: { x: number; y: number; r: number };
  enter: number; exit: number;
  enterConfig?: { damping: number; stiffness: number };
  exitConfig?: { damping: number; stiffness: number };
  children: React.ReactNode;
}> = ({ from, to, exitTo, enter, exit, enterConfig, exitConfig, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enterP = spring({ frame: frame - enter, fps, config: enterConfig || { damping: 18, stiffness: 90, mass: 0.9 } });
  const exitP = spring({ frame: frame - exit, fps, config: exitConfig || { damping: 16, stiffness: 100, mass: 0.9 } });
  const et = exitTo || { x: to.x + (to.x >= 0 ? 1920 : -1920), y: to.y, r: to.r };
  if (frame < enter) return null;
  let x, y, r, op;
  if (frame < exit) {
    x = interpolate(enterP, [0, 1], [from.x, to.x]);
    y = interpolate(enterP, [0, 1], [from.y, to.y]);
    r = interpolate(enterP, [0, 1], [from.r, to.r]);
    op = interpolate(enterP, [0, 1], [0, 1]);
  } else {
    x = interpolate(exitP, [0, 1], [to.x, et.x]);
    y = interpolate(exitP, [0, 1], [to.y, et.y]);
    r = interpolate(exitP, [0, 1], [to.r, et.r]);
    op = interpolate(exitP, [0, 1], [1, 0]);
  }
  if (frame >= exit + 28) return null;
  return <div style={{ position: "absolute", left: 960 + to.x, top: 540 + to.y, transform: `translate(-50%, -50%) translate(${x - to.x}px, ${y - to.y}px) rotate(${r}deg)`, opacity: op, willChange: "transform, opacity" }}>{children}</div>;
};

const KeepSlide: React.FC<{
  from: { x: number; y: number; r: number };
  to: { x: number; y: number; r: number };
  keepTo: { x: number; y: number; r: number };
  enter: number; keepAt: number; exit: number;
  enterConfig?: { damping: number; stiffness: number };
  keepConfig?: { damping: number; stiffness: number };
  exitConfig?: { damping: number; stiffness: number };
  exitTo?: { x: number; y: number; r: number };
  children: React.ReactNode;
}> = ({ from, to, keepTo, enter, keepAt, exit, enterConfig, keepConfig, exitConfig, exitTo, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enterP = spring({ frame: frame - enter, fps, config: enterConfig || { damping: 16, stiffness: 110, mass: 0.9 } });
  const keepP = spring({ frame: frame - keepAt, fps, config: keepConfig || { damping: 14, stiffness: 90, mass: 0.9 } });
  const exitP = spring({ frame: frame - exit, fps, config: exitConfig || { damping: 16, stiffness: 100, mass: 0.9 } });
  const et = exitTo || { x: keepTo.x + (keepTo.x >= 0 ? 1920 : -1920), y: keepTo.y, r: keepTo.r };
  if (frame < enter) return null;
  let x, y, r, op;
  if (frame < keepAt) {
    x = interpolate(enterP, [0, 1], [from.x, to.x]);
    y = interpolate(enterP, [0, 1], [from.y, to.y]);
    r = interpolate(enterP, [0, 1], [from.r, to.r]);
    op = interpolate(enterP, [0, 1], [0, 1]);
  } else if (frame < exit) {
    x = interpolate(keepP, [0, 1], [to.x, keepTo.x]);
    y = interpolate(keepP, [0, 1], [to.y, keepTo.y]);
    r = interpolate(keepP, [0, 1], [to.r, keepTo.r]);
    op = 1;
  } else {
    x = interpolate(exitP, [0, 1], [keepTo.x, et.x]);
    y = interpolate(exitP, [0, 1], [keepTo.y, et.y]);
    r = interpolate(exitP, [0, 1], [keepTo.r, et.r]);
    op = interpolate(exitP, [0, 1], [1, 0]);
  }
  if (frame >= exit + 28) return null;
  const ax = frame < keepAt ? to.x : keepTo.x;
  const ay = frame < keepAt ? to.y : keepTo.y;
  return <div style={{ position: "absolute", left: 960 + ax, top: 540 + ay, transform: `translate(-50%, -50%) translate(${x - ax}px, ${y - ay}px) rotate(${r}deg)`, opacity: op, willChange: "transform, opacity" }}>{children}</div>;
};

type BBox = { cx: number; cy: number; w: number; h: number };

const TextTicker: React.FC<{ text: string; startFrame: number; style?: React.CSSProperties }> = ({ text, startFrame, style }) => {
  const frame = useCurrentFrame();
  const idx = Math.min(text.length, Math.floor(Math.max(0, frame - startFrame) / 1.15));
  return <span dangerouslySetInnerHTML={{ __html: text.substring(0, idx) }} style={style as any} />;
};

const PaperBackground: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#171b2e", overflow: "hidden" }}>
      <Video src={ASSETS.bgVideo} muted loop style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", filter: "blur(16px) brightness(0.42) saturate(0.6)", opacity: 0.48, transform: "scale(1.06)" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 55%, transparent 52%, rgba(0,0,0,0.62) 100%)" }} />
    </AbsoluteFill>
  );
};

const Camera: React.FC<{ children: React.ReactNode; x?: number; y?: number; s?: number; start: number }> = ({ children, x = 0, y = 0, s = 0, start }) => {
  const frame = useCurrentFrame();
  const p = spring({ frame: frame - start, fps: 30, config: { damping: 18, stiffness: 60 } });
  const cx = interpolate(p, [0, 1], [0, x]);
  const cy = interpolate(p, [0, 1], [0, y]);
  const cs = interpolate(p, [0, 1], [1, 1 + s]);
  return <AbsoluteFill style={{ transform: `translate(${cx}px, ${cy}px) scale(${cs})`, willChange: "transform" }}>{children}</AbsoluteFill>;
};

const 档案解说: React.FC = () => {
  const frame = useCurrentFrame();
  const isS1 = frame >= 0 && frame < 100;
  const isS2 = frame >= 100 && frame < 220;
  const isS3 = frame >= 220 && frame < 360;
  const isS4 = frame >= 360 && frame < 450;
  const isS5 = frame >= 450 && frame < 580;
  const isS6 = frame >= 580 && frame < 670;
  const isS7 = frame >= 670 && frame < 760;
  const isS8 = frame >= 760 && frame < 889;
  const isS9 = frame >= 889 && frame < 1018;
  const isS10 = frame >= 1018 && frame < 1147;
  const isS11 = frame >= 1147 && frame < 1276;
  const isS12 = frame >= 1276 && frame < 1405;
  const isS13 = frame >= 1405 && frame < 1534;
  const isS14 = frame >= 1534 && frame < 1663;
  const isS15 = frame >= 1663 && frame < 1792;
  const isS16 = frame >= 1792 && frame < 1942;
  const isS17 = frame >= 1942 && frame < 2071;
  const isS18 = frame >= 2071 && frame < 2200;
  const isS19 = frame >= 2200 && frame < 2329;
  const isS20 = frame >= 2329 && frame < 2458;
  const isS21 = frame >= 2458 && frame < 2587;
  const isS22 = frame >= 2587 && frame < 2716;
  const isS23 = frame >= 2716 && frame < 2845;
  const isS24 = frame >= 2845 && frame < 2974;
  const isS25 = frame >= 2974 && frame < 3103;
  const isS26 = frame >= 3103 && frame < 3232;
  const isS27 = frame >= 3232 && frame < 3361;
  const isS28 = frame >= 3361 && frame < 3471;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: "hidden" }}>
      <PaperBackground />

      {isS1 && (
        <Camera x={-50} s={0.05} start={34}>
          <Slide from={{ x: -1920, y: 0, r: -4 }} to={{ x: -420, y: 160, r: 0 }} enter={0} exit={80}>
            <Img src={ASSETS.character} style={{ width: 620, height: 900, objectFit: "contain", filter: "grayscale(0.18) contrast(1.12) drop-shadow(0 12px 24px rgba(0,0,0,0.6))" }} />
          </Slide>
          <Slide from={{ x: 1920, y: -260, r: 2 }} to={{ x: 0, y: -260, r: 0 }} enter={12} exit={80} enterConfig={{ damping: 14, stiffness: 110 }}>
            <div style={{ display: "flex", gap: 18, whiteSpace: "nowrap" }}>
              <span style={{ fontSize: 112, fontWeight: 900, color: C.white, textShadow: "0 4px 0 rgba(0,0,0,0.6)" }}>抗战</span>
              <span style={{ fontSize: 112, fontWeight: 900, color: C.yellow, textShadow: "0 4px 0 rgba(0,0,0,0.6)" }}>中国军队</span>
            </div>
          </Slide>
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 420, r: 0 }} enter={34} exit={80}>
            <div style={{ fontSize: 28, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "12px 22px", borderRadius: 12 }}><TextTicker text="抗战时期，中国军队的装备究竟有多差？" startFrame={34} /></div>
          </Slide>
        </Camera>
      )}

      {isS2 && (
        <Camera s={0.07} start={128}>
          <Slide from={{ x: -1920, y: -320, r: -4 }} to={{ x: 0, y: -320, r: 0 }} enter={100} exit={200} enterConfig={{ damping: 12, stiffness: 130 }}>
            <div style={{ display: "flex", gap: 20, whiteSpace: "nowrap" }}>
              <span style={{ fontSize: 128, fontWeight: 900, color: C.white }}>重炮</span>
              <span style={{ fontSize: 128, fontWeight: 900, color: C.yellow }}>坦克</span>
            </div>
          </Slide>
          <div
            style={{
              position: "absolute",
              left: 960,
              top: 620,
              width: 1320,
              height: 720,
              transform: `translate(-50%, -50%) translate(${
                frame < 124 ? 0 : frame < 162 ? 0 : interpolate(spring({ frame: frame - 162, fps: 30, config: { damping: 16, stiffness: 90 } }), [0, 1], [0, -520])
              }px, ${
                frame < 124 ? interpolate(spring({ frame: frame - 124, fps: 30, config: { damping: 6, stiffness: 220 } }), [0, 1], [-1080, 80]) - 80 : 0
              }px) scale(${frame < 162 ? 1 : interpolate(spring({ frame: frame - 162, fps: 30, config: { damping: 16, stiffness: 90 } }), [0, 1], [1, 0.47])})`,
              opacity: frame < 124 ? 0 : 1,
              display: frame < 124 || frame >= 200 ? "none" : "flex",
              justifyContent: "center",
              alignItems: "center",
              willChange: "transform, opacity",
            }}
          >
            <Img src={ASSETS.tank} style={{ width: "100%", height: "100%", objectFit: "contain", filter: "drop-shadow(0 16px 32px rgba(0,0,0,0.65))" }} />
          </div>
          {frame >= 170 && (
            <>
              <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 80, r: 0 }} enter={170} exit={200}>
                <div style={{ fontSize: 84, fontWeight: 900, color: C.white }}>=</div>
              </Slide>
              <Slide from={{ x: 1920, y: 80, r: 6 }} to={{ x: 520, y: 80, r: 0 }} enter={176} exit={200} enterConfig={{ damping: 12, stiffness: 100 }}>
                <div style={{ display: "flex", gap: 8 }}>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Img key={i} src={ASSETS.mortar} style={{ width: 110, height: 140, objectFit: "contain", filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.45))" }} />
                  ))}
                </div>
              </Slide>
            </>
          )}
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 420, r: 0 }} enter={150} exit={200}>
            <div style={{ fontSize: 26, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "10px 18px", borderRadius: 10 }}><TextTicker text="一辆重型坦克的造价，能换十几门迫击炮。" startFrame={150} /></div>
          </Slide>
        </Camera>
      )}

      {isS3 && (
        <Camera x={frame >= 292 ? -180 : 0} s={frame >= 292 ? 0.04 : 0} start={292}>
          <Slide from={{ x: -1920, y: -1080, r: -8 }} to={{ x: -420, y: 80, r: 0 }} enter={220} exit={320} enterConfig={{ damping: 6, stiffness: 220 }}>
            <Img src={ASSETS.mortar} style={{ width: 760, height: 860, objectFit: "contain", filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.6))" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -280, r: 0 }} enter={228} exit={320}>
            <div style={{ display: "flex", gap: 16, whiteSpace: "nowrap" }}><span style={{ fontSize: 112, fontWeight: 900, color: C.white }}>轻炮</span><span style={{ fontSize: 112, fontWeight: 900, color: C.yellow }}>迫击炮</span></div>
          </Slide>
          {frame >= 292 && (
            <Slide from={{ x: 1920, y: 80, r: 0 }} to={{ x: 340, y: 80, r: 0 }} enter={292} exit={360}>
              <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 106, fontWeight: 900, color: C.white }}>是不是</span><span style={{ fontSize: 106, fontWeight: 900, color: C.yellow }}>更好</span></div>
            </Slide>
          )}
          {frame >= 330 && (
            <Slide from={{ x: -1920, y: 280, r: 0 }} to={{ x: -280, y: 280, r: 0 }} enter={330} exit={360}>
              <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 96, fontWeight: 900, color: C.white }}>再想想</span><span style={{ fontSize: 96, fontWeight: 900, color: C.yellow }}>代价</span></div>
            </Slide>
          )}
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 420, r: 0 }} enter={236} exit={360}>
            <div style={{ fontSize: 28, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "12px 22px", borderRadius: 12 }}><TextTicker text={frame < 292 ? "轻炮机动灵活，适合山地作战。" : "如果全换成迫击炮，是不是更好？"} startFrame={236} /></div>
          </Slide>
        </Camera>
      )}

      {isS4 && (
        <Slide from={{ x: 0, y: -1080, r: 0 }} to={{ x: 0, y: -10, r: 0 }} enter={360} exit={430} enterConfig={{ damping: 18, stiffness: 70 }}>
          <div style={{ display: "flex", gap: 16, whiteSpace: "nowrap" }}><span style={{ fontSize: 176, fontWeight: 900, color: C.white }}>这种假设</span><span style={{ fontSize: 176, fontWeight: 900, color: C.yellow }}>好吗？</span></div>
        </Slide>
      )}

      {isS5 && (
        <Camera s={0.05} start={470}>
          <Slide from={{ x: -1920, y: -300, r: -2 }} to={{ x: 0, y: -300, r: 0 }} enter={450} exit={560} enterConfig={{ damping: 20, stiffness: 80 }}>
            <div style={{ display: "flex", gap: 16, whiteSpace: "nowrap" }}><span style={{ fontSize: 168, fontWeight: 900, color: C.white }}>装甲</span><span style={{ fontSize: 168, fontWeight: 900, color: C.yellow }}>不可替代</span></div>
          </Slide>
          <Slide from={{ x: -1920, y: 120, r: -4 }} to={{ x: -560, y: 120, r: 0 }} enter={460} exit={560} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.apc} style={{ width: 560, height: 640, objectFit: "contain", filter: "drop-shadow(0 14px 24px rgba(0,0,0,0.55))" }} />
          </Slide>
          <Slide from={{ x: 0, y: 1080, r: 6 }} to={{ x: 0, y: 120, r: 0 }} enter={482} exit={560} enterConfig={{ damping: 12, stiffness: 110 }}>
            <Img src={ASSETS.tank} style={{ width: 560, height: 640, objectFit: "contain", filter: "drop-shadow(0 14px 24px rgba(0,0,0,0.55))" }} />
          </Slide>
          <Slide from={{ x: 1920, y: 120, r: 4 }} to={{ x: 560, y: 120, r: 0 }} enter={504} exit={560} enterConfig={{ damping: 16, stiffness: 85 }}>
            <Img src={ASSETS.halftrack} style={{ width: 560, height: 640, objectFit: "contain", filter: "drop-shadow(0 14px 24px rgba(0,0,0,0.55))" }} />
          </Slide>
        </Camera>
      )}

      {isS6 && (
        <Camera y={-24} s={0.04} start={590}>
          <Slide from={{ x: 0, y: -1080, r: 6 }} to={{ x: 0, y: 60, r: 0 }} enter={580} exit={650} enterConfig={{ damping: 6, stiffness: 220 }}>
            <Img src={ASSETS.cannon} style={{ width: 1320, maxHeight: 720, objectFit: "contain", filter: "drop-shadow(0 16px 32px rgba(0,0,0,0.65))" }} />
          </Slide>
          <Slide from={{ x: -1920, y: -280, r: -2 }} to={{ x: -360, y: -280, r: 0 }} enter={600} exit={650} enterConfig={{ damping: 18, stiffness: 110 }}>
            <div style={{ fontSize: 218, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>重型</div>
          </Slide>
          <Slide from={{ x: 1920, y: -280, r: 2 }} to={{ x: 360, y: -280, r: 0 }} enter={610} exit={650} enterConfig={{ damping: 18, stiffness: 110 }}>
            <div style={{ fontSize: 218, fontWeight: 900, color: C.yellow, whiteSpace: "nowrap" }}>加农炮</div>
          </Slide>
        </Camera>
      )}

      {isS7 && (
        <Camera y={-30} start={680}>
          <Slide from={{ x: -1920, y: -60, r: -2 }} to={{ x: -360, y: -60, r: 0 }} enter={670} exit={740} enterConfig={{ damping: 20, stiffness: 80 }}>
            <div style={{ fontSize: 164, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>有效杀伤</div>
          </Slide>
          <Slide from={{ x: 1920, y: -60, r: 2 }} to={{ x: 360, y: -60, r: 0 }} enter={680} exit={740} enterConfig={{ damping: 20, stiffness: 80 }}>
            <div style={{ fontSize: 164, fontWeight: 900, color: C.yellow, whiteSpace: "nowrap" }}>摧毁工事</div>
          </Slide>
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 180, r: 0 }} enter={710} exit={740}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 96, fontWeight: 900, color: C.white }}>步坦</span><span style={{ fontSize: 96, fontWeight: 900, color: C.yellow }}>协同</span></div>
          </Slide>
        </Camera>
      )}

      {/* S08 横移接力·流水线 */}
      {isS8 && (
        <Camera x={18} start={772}>
          <Slide from={{ x: -1920, y: 80, r: -3 }} to={{ x: -480, y: 80, r: 0 }} enter={760} exit={875} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.mortar} style={{ width: 520, height: 520, objectFit: "contain", filter: "drop-shadow(0 12px 20px rgba(0,0,0,0.55))" }} />
          </Slide>
          <Slide from={{ x: -1920, y: 80, r: -3 }} to={{ x: 0, y: 80, r: 0 }} enter={782} exit={877} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.tank} style={{ width: 560, height: 480, objectFit: "contain", filter: "drop-shadow(0 12px 20px rgba(0,0,0,0.55))" }} />
          </Slide>
          <Slide from={{ x: -1920, y: 80, r: -3 }} to={{ x: 480, y: 80, r: 0 }} enter={804} exit={879} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.halftrack} style={{ width: 540, height: 480, objectFit: "contain", filter: "drop-shadow(0 12px 20px rgba(0,0,0,0.55))" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -260, r: 0 }} enter={816} exit={875}>
            <div style={{ display: "flex", gap: 14, whiteSpace: "nowrap" }}><span style={{ fontSize: 72, fontWeight: 900, color: C.white }}>流水线</span><span style={{ fontSize: 72, fontWeight: 900, color: C.yellow }}>持续横移</span></div>
          </Slide>
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 360, r: 0 }} enter={826} exit={875}>
            <div style={{ fontSize: 26, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "10px 16px", borderRadius: 10 }}><TextTicker text="没有静止时刻，像流水线一样向右流动" startFrame={826} /></div>
          </Slide>
        </Camera>
      )}

      {/* S09 弹跳连锁·多米诺 */}
      {isS9 && (
        <Camera s={0.04} start={901}>
          <Slide from={{ x: -1920, y: 100, r: -6 }} to={{ x: -420, y: 100, r: 0 }} enter={889} exit={1004} enterConfig={{ damping: 8, stiffness: 180 }}>
            <Img src={ASSETS.tank} style={{ width: 720, height: 540, objectFit: "contain", filter: "drop-shadow(0 12px 20px rgba(0,0,0,0.55))" }} />
          </Slide>
          <Slide from={{ x: -420, y: -100, r: -12 }} to={{ x: -80, y: 100, r: 22 }} enter={925} exit={1006} enterConfig={{ damping: 10, stiffness: 140 }}>
            <div style={{ width: 18, height: 220, background: C.yellow, borderRadius: 6, boxShadow: "0 4px 16px rgba(244,220,104,0.6)" }} />
          </Slide>
          <Slide from={{ x: 1920, y: 100, r: 6 }} to={{ x: 200, y: 100, r: 0 }} enter={937} exit={1006} enterConfig={{ damping: 10, stiffness: 160 }}>
            <Img src={ASSETS.apc} style={{ width: 520, height: 420, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 1920, y: 100, r: 4 }} to={{ x: 520, y: 100, r: 0 }} enter={951} exit={1008} enterConfig={{ damping: 12, stiffness: 140 }}>
            <Img src={ASSETS.halftrack} style={{ width: 520, height: 420, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 380, r: 0 }} enter={963} exit={1004}>
            <div style={{ fontSize: 32, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "8px 14px", borderRadius: 10 }}><TextTicker text="一撞一倒，连锁反应" startFrame={963} /></div>
          </Slide>
        </Camera>
      )}

      {/* S10 视差重叠散开 */}
      {isS10 && (
        <Camera s={-0.04} start={1030}>
          <KeepSlide from={{ x: -1920, y: 60, r: -8 }} to={{ x: 0, y: 60, r: -2 }} keepTo={{ x: -260, y: 90, r: -1 }} enter={1018} keepAt={1066} exit={1147} enterConfig={{ damping: 16, stiffness: 110 }} keepConfig={{ damping: 12, stiffness: 90 }}>
            <Img src={ASSETS.apc} style={{ width: 820, height: 600, objectFit: "contain", filter: "drop-shadow(0 16px 28px rgba(0,0,0,0.6))" }} />
          </KeepSlide>
          <KeepSlide from={{ x: 0, y: 1080, r: 6 }} to={{ x: 0, y: 60, r: 0 }} keepTo={{ x: 80, y: 130, r: 1 }} enter={1028} keepAt={1066} exit={1147} enterConfig={{ damping: 16, stiffness: 110 }} keepConfig={{ damping: 12, stiffness: 90 }}>
            <Img src={ASSETS.tank} style={{ width: 1100, height: 780, objectFit: "contain", filter: "drop-shadow(0 20px 32px rgba(0,0,0,0.65))" }} />
          </KeepSlide>
          <KeepSlide from={{ x: 1920, y: 60, r: 8 }} to={{ x: 0, y: 60, r: 2 }} keepTo={{ x: 320, y: 70, r: 2 }} enter={1038} keepAt={1066} exit={1147} enterConfig={{ damping: 16, stiffness: 110 }} keepConfig={{ damping: 12, stiffness: 90 }}>
            <Img src={ASSETS.halftrack} style={{ width: 560, height: 420, objectFit: "contain", opacity: 0.92 }} />
          </KeepSlide>
          <Slide from={{ x: -1920, y: -320, r: -3 }} to={{ x: -280, y: -340, r: 0 }} enter={1090} exit={1147}>
            <div style={{ fontSize: 132, fontWeight: 900, color: C.white, whiteSpace: "nowrap", transform: "rotate(-2deg)" }}>聚</div>
          </Slide>
          <Slide from={{ x: 1920, y: -320, r: 3 }} to={{ x: 280, y: -240, r: 0 }} enter={1100} exit={1147}>
            <div style={{ fontSize: 96, fontWeight: 900, color: C.yellow, whiteSpace: "nowrap", transform: "rotate(2deg)" }}>散 · 重叠</div>
          </Slide>
        </Camera>
      )}

      {/* S11 大变小分裂 */}
      {isS11 && (
        <Camera s={0.04} start={1159}>
          <Slide from={{ x: 0, y: -1080, r: 8 }} to={{ x: 0, y: 40, r: 0 }} enter={1147} exit={1183} enterConfig={{ damping: 6, stiffness: 220 }} exitConfig={{ damping: 18, stiffness: 90 }}>
            <Img src={ASSETS.cannon} style={{ width: 900, height: 520, objectFit: "contain", filter: "drop-shadow(0 16px 28px rgba(0,0,0,0.6))", opacity: frame >= 1183 ? interpolate(spring({ frame: frame - 1183, fps: 30, config: { damping: 18, stiffness: 90 } }), [0, 1], [1, 0]) : 1 } as any} />
          </Slide>
          <Slide from={{ x: 0, y: 40, r: 0 }} to={{ x: -480, y: 120, r: -4 }} enter={1183} exit={1276} enterConfig={{ damping: 10, stiffness: 140 }}>
            <Img src={ASSETS.apc} style={{ width: 480, height: 380, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: 40, r: 0 }} to={{ x: 0, y: 140, r: 0 }} enter={1191} exit={1276} enterConfig={{ damping: 10, stiffness: 140 }}>
            <Img src={ASSETS.tank} style={{ width: 480, height: 380, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: 40, r: 0 }} to={{ x: 480, y: 120, r: 4 }} enter={1199} exit={1276} enterConfig={{ damping: 10, stiffness: 140 }}>
            <Img src={ASSETS.mortar} style={{ width: 420, height: 420, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 380, r: 0 }} enter={1207} exit={1276}>
            <div style={{ fontSize: 26, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "10px 16px", borderRadius: 10 }}><TextTicker text="一个变三个，代价被拆解" startFrame={1207} /></div>
          </Slide>
        </Camera>
      )}

      {/* S12 交换 */}
      {isS12 && (
        <Camera s={0.03} start={1288}>
          <KeepSlide from={{ x: -1920, y: 40, r: -4 }} to={{ x: -380, y: 40, r: 0 }} keepTo={{ x: 380, y: -30, r: 4 }} enter={1276} keepAt={1312} exit={1405} enterConfig={{ damping: 16, stiffness: 100 }} keepConfig={{ damping: 12, stiffness: 80 }}>
            <Img src={ASSETS.apc} style={{ width: 720, height: 520, objectFit: "contain" }} />
          </KeepSlide>
          <KeepSlide from={{ x: 1920, y: 40, r: 4 }} to={{ x: 380, y: 40, r: 0 }} keepTo={{ x: -380, y: 70, r: -4 }} enter={1288} keepAt={1312} exit={1405} enterConfig={{ damping: 16, stiffness: 100 }} keepConfig={{ damping: 12, stiffness: 80 }}>
            <Img src={ASSETS.tank} style={{ width: 720, height: 520, objectFit: "contain" }} />
          </KeepSlide>
          <Slide from={{ x: -1920, y: -260, r: -2 }} to={{ x: -260, y: -300, r: 0 }} enter={1296} exit={1405}>
            <div style={{ fontSize: 118, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>左</div>
          </Slide>
          <Slide from={{ x: 1920, y: -260, r: 2 }} to={{ x: 260, y: -300, r: 0 }} enter={1304} exit={1405}>
            <div style={{ fontSize: 118, fontWeight: 900, color: C.yellow, whiteSpace: "nowrap" }}>右</div>
          </Slide>
        </Camera>
      )}

      {/* S13 四角 */}
      {isS13 && (
        <Camera s={0.04} start={1417}>
          <Slide from={{ x: -900, y: -500, r: -12 }} to={{ x: -380, y: -180, r: 0 }} enter={1405} exit={1534} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.mortar} style={{ width: 520, height: 440, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 900, y: -500, r: 12 }} to={{ x: 380, y: -180, r: 0 }} enter={1420} exit={1534} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.apc} style={{ width: 520, height: 440, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: -900, y: 500, r: -12 }} to={{ x: -380, y: 180, r: 0 }} enter={1435} exit={1534} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.tank} style={{ width: 520, height: 440, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 900, y: 500, r: 12 }} to={{ x: 380, y: 180, r: 0 }} enter={1450} exit={1534} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.halftrack} style={{ width: 520, height: 440, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -300, r: 0 }} enter={1477} exit={1534}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 132, fontWeight: 900, color: C.white }}>四角</span><span style={{ fontSize: 132, fontWeight: 900, color: C.yellow }}>汇聚</span></div>
          </Slide>
        </Camera>
      )}

      {/* S14 遮板 — BBox */}
      {isS14 && (
        <Camera s={0.04} start={1546}>
          <div style={{ position: "absolute", left: 960, top: 580, transform: "translate(-50%, -50%)", width: 960, height: 580, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1 }}>
            <Img src={ASSETS.cannon} style={{ width: "100%", height: "100%", objectFit: "contain", filter: "drop-shadow(0 16px 28px rgba(0,0,0,0.6))" }} />
          </div>
          <div style={{ position: "absolute", left: 960, top: 580, transform: `translate(-50%, -50%) translate(${frame < 1570 ? 0 : interpolate(spring({ frame: frame - 1570, fps: 30, config: { damping: 16, stiffness: 100 } }), [0, 1], [0, 1920])}px)`, width: 1120, height: 620, background: "#2a2f4a", borderRadius: 18, border: "3px solid rgba(244,220,104,0.35)", boxShadow: "0 12px 32px rgba(0,0,0,0.5)", zIndex: 10, willChange: "transform" }} />
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -300, r: 0 }} enter={1582} exit={1663}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 132, fontWeight: 900, color: C.white }}>遮板</span><span style={{ fontSize: 132, fontWeight: 900, color: C.yellow }}>揭示</span></div>
          </Slide>
        </Camera>
      )}

      {/* S15 文字推开 — 仅炮套框，立即触碰 */}
      {isS15 && (
        <Camera x={-30} start={1675}>
          {(() => {
            const textHitX = -20 - 860 / 2 - 720 / 2 - 8;
            const textP = spring({ frame: frame - 1695, fps: 30, config: { damping: 12, stiffness: 150 } });
            const textX = frame < 1695 ? -1920 : interpolate(textP, [0, 1], [-1920, textHitX]);
            const hit = textX >= textHitX - 2;
            const pushP = spring({ frame: frame - 1722, fps: 30, config: { damping: 9, stiffness: 160 } });
            const cannonCx = 960 + (hit ? interpolate(pushP, [0, 1], [-20, 320]) : -20);
            const scale = hit ? interpolate(pushP, [0, 1], [1, 0.82]) : 1;
            const rot = hit ? interpolate(pushP, [0, 1], [0, -3.5]) : 0;
            const squashX = hit ? interpolate(pushP, [0, 1], [1.14, 1]) : 1;
            const squashY = hit ? interpolate(pushP, [0, 1], [0.86, 1]) : 1;
            return (
              <>
                {frame >= 1663 && (
                  <div style={{ position: "absolute", left: cannonCx, top: 620, width: 860, height: 600, transform: "translate(-50%,-50%)", zIndex: 1 }}>
                    <div style={{ position: "absolute", inset: 0, border: "1px solid rgba(255,255,255,0)", borderRadius: 16 }} />
                    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${scale}) scaleX(${squashX}) scaleY(${squashY}) translateY(${frame < 1722 ? interpolate(spring({ frame: frame - 1663, fps: 30, config: { damping: 16, stiffness: 90 } }), [0, 1], [1000, 0]) : 0}px) rotate(${rot}deg)`, willChange: "transform" }}>
                      <Img src={ASSETS.cannon} style={{ width: 860, height: 600, objectFit: "contain", filter: "drop-shadow(0 16px 28px rgba(0,0,0,0.6))" }} />
                    </div>
                  </div>
                )}
                {frame >= 1695 && (
                  <div style={{ position: "absolute", left: 960 + Math.min(textX, textHitX), top: 620, transform: "translate(-50%,-50%)", zIndex: 2, whiteSpace: "nowrap", width: 720, display: "flex", justifyContent: "center" }}>
                    <div style={{ display: "flex", gap: 0, whiteSpace: "nowrap" }}>
                      <span style={{ fontSize: 112, fontWeight: 900, color: C.white, textShadow: "0 6px 0 rgba(0,0,0,0.5)" }}>文字</span>
                      <span style={{ fontSize: 112, fontWeight: 900, color: C.yellow, textShadow: "0 6px 0 rgba(0,0,0,0.5)" }}>推开巨炮</span>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
          <Slide from={{ x: -1920, y: 280, r: 2 }} to={{ x: 220, y: 340, r: 0 }} enter={1730} exit={1792}>
            <div style={{ fontSize: 28, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "10px 14px", borderRadius: 12 }}><TextTicker text="文字撞框前移入画，炮被撞倾斜回弹" startFrame={1730} /></div>
          </Slide>
        </Camera>
      )}

      {/* S16 画中画 */}
      {isS16 && (
        <Camera s={0.03} start={1804}>
          <Slide from={{ x: -1920, y: 40, r: -4 }} to={{ x: 0, y: 40, r: 0 }} enter={1792} exit={1942} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.apc} style={{ width: 860, height: 560, objectFit: "contain", filter: "drop-shadow(0 14px 24px rgba(0,0,0,0.5))" }} />
          </Slide>
          <Slide from={{ x: 1920, y: 280, r: 4 }} to={{ x: 380, y: 220, r: 0 }} enter={1820} exit={1868} enterConfig={{ damping: 16, stiffness: 90 }}>
            <div style={{ width: 820, height: 600, border: "3px solid #F4DC68", borderRadius: 14, background: "rgba(0,0,0,0.32)", boxShadow: "0 8px 20px rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Img src={ASSETS.mortar} style={{ width: 300, height: 240, objectFit: "contain" }} />
            </div>
          </Slide>
          {frame >= 1868 && (
            <Slide from={{ x: 380, y: 220, r: 0 }} to={{ x: -320, y: -160, r: -4 }} enter={1868} exit={1942} enterConfig={{ damping: 16, stiffness: 85 }}>
              <div style={{ width: 820, height: 600, border: "3px solid #F4DC68", borderRadius: 14, background: "rgba(0,0,0,0.32)", boxShadow: "0 8px 20px rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Img src={ASSETS.mortar} style={{ width: 300, height: 240, objectFit: "contain" }} />
              </div>
            </Slide>
          )}
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -300, r: 0 }} enter={1840} exit={1942}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 110, fontWeight: 900, color: C.white }}>画中画</span><span style={{ fontSize: 110, fontWeight: 900, color: C.yellow }}>沿边滑行</span></div>
          </Slide>
        </Camera>
      )}

      {/* S17 环形 */}
      {isS17 && (
        <Camera s={0.04} start={1954}>
          <Slide from={{ x: -600, y: 300, r: -16 }} to={{ x: -420, y: 120, r: -8 }} enter={1942} exit={2071} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.apc} style={{ width: 720, height: 540, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: 400, r: 0 }} to={{ x: 0, y: -80, r: 0 }} enter={1954} exit={2071} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.tank} style={{ width: 720, height: 540, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 600, y: 300, r: 16 }} to={{ x: 420, y: 120, r: 8 }} enter={1966} exit={2071} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.halftrack} style={{ width: 720, height: 540, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -300, r: 0 }} enter={1986} exit={2071}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 132, fontWeight: 900, color: C.white }}>环形</span><span style={{ fontSize: 132, fontWeight: 900, color: C.yellow }}>入场</span></div>
          </Slide>
        </Camera>
      )}

      {/* S18 循环 */}
      {isS18 && (
        <Camera x={-20} start={2083}>
          <Slide from={{ x: -1920, y: 60, r: -3 }} to={{ x: 0, y: 60, r: 0 }} enter={2071} exit={2103} enterConfig={{ damping: 14, stiffness: 110 }}>
            <Img src={ASSETS.apc} style={{ width: 600, height: 460, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: -1920, y: 60, r: -3 }} to={{ x: 0, y: 60, r: 0 }} enter={2103} exit={2135} enterConfig={{ damping: 14, stiffness: 110 }}>
            <Img src={ASSETS.tank} style={{ width: 600, height: 460, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: -1920, y: 60, r: -3 }} to={{ x: 0, y: 60, r: 0 }} enter={2135} exit={2188} enterConfig={{ damping: 14, stiffness: 110 }}>
            <Img src={ASSETS.mortar} style={{ width: 600, height: 460, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -280, r: 0 }} enter={2143} exit={2188}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 110, fontWeight: 900, color: C.white }}>循环</span><span style={{ fontSize: 110, fontWeight: 900, color: C.yellow }}>传送带</span></div>
          </Slide>
        </Camera>
      )}

      {/* S19 骤停 */}
      {isS19 && (
        <Camera s={0.03} start={2212}>
          <Slide from={{ x: -1920, y: 60, r: -8 }} to={{ x: 0, y: 60, r: 0 }} enter={2200} exit={2317} enterConfig={{ damping: 6, stiffness: 280 }}>
            <Img src={ASSETS.cannon} style={{ width: 860, height: 520, objectFit: "contain", filter: "drop-shadow(0 16px 28px rgba(0,0,0,0.6))" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -280, r: 0 }} enter={2232} exit={2317} enterConfig={{ damping: 16, stiffness: 90 }}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 132, fontWeight: 900, color: C.white }}>极快</span><span style={{ fontSize: 132, fontWeight: 900, color: C.yellow }}>骤停</span></div>
          </Slide>
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 340, r: 0 }} enter={2244} exit={2317}>
            <div style={{ fontSize: 32, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "8px 14px", borderRadius: 10 }}><TextTicker text="冲过头再刹死，落地压扁回弹" startFrame={2244} /></div>
          </Slide>
        </Camera>
      )}

      {/* S20 轻装VS */}
      {isS20 && (
        <Camera s={0.04} start={2341}>
          <KeepSlide from={{ x: -1920, y: 40, r: -4 }} to={{ x: -260, y: 40, r: 0 }} keepTo={{ x: -420, y: 40, r: -2 }} enter={2329} keepAt={2410} exit={2458} enterConfig={{ damping: 14, stiffness: 110 }} keepConfig={{ damping: 12, stiffness: 80 }}>
            <Img src={ASSETS.apc} style={{ width: 880, height: 640, objectFit: "contain" }} />
          </KeepSlide>
          <KeepSlide from={{ x: 1920, y: 40, r: 4 }} to={{ x: 260, y: 40, r: 0 }} keepTo={{ x: 420, y: 40, r: 2 }} enter={2337} keepAt={2410} exit={2458} enterConfig={{ damping: 14, stiffness: 110 }} keepConfig={{ damping: 12, stiffness: 80 }}>
            <Img src={ASSETS.tank} style={{ width: 880, height: 640, objectFit: "contain" }} />
          </KeepSlide>
          <KeepSlide from={{ x: -1920, y: -180, r: -2 }} to={{ x: -260, y: -220, r: 0 }} keepTo={{ x: -420, y: -240, r: 0 }} enter={2335} keepAt={2410} exit={2458} enterConfig={{ damping: 16, stiffness: 100 }} keepConfig={{ damping: 12, stiffness: 80 }}>
            <div style={{ fontSize: 132, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>轻装</div>
          </KeepSlide>
          <KeepSlide from={{ x: 1920, y: -180, r: 2 }} to={{ x: 260, y: -220, r: 0 }} keepTo={{ x: 420, y: -240, r: 0 }} enter={2343} keepAt={2410} exit={2458} enterConfig={{ damping: 16, stiffness: 100 }} keepConfig={{ damping: 12, stiffness: 80 }}>
            <div style={{ fontSize: 132, fontWeight: 900, color: C.yellow, whiteSpace: "nowrap" }}>重装</div>
          </KeepSlide>
          <Slide from={{ x: 0, y: 0, r: -12 }} to={{ x: 0, y: 0, r: 0 }} enter={2410} exit={2458} enterConfig={{ damping: 6, stiffness: 180 }}>
            <div style={{ fontSize: 140, fontWeight: 900, color: C.yellow, textShadow: "0 6px 0 rgba(0,0,0,0.6)", transform: "scale(0.6)" }}>VS</div>
          </Slide>
        </Camera>
      )}

      {/* S21 追逐 */}
      {isS21 && (
        <Camera s={0.04} start={2470}>
          <Slide from={{ x: -1920, y: 100, r: -4 }} to={{ x: -120, y: 100, r: 0 }} enter={2458} exit={2575} enterConfig={{ damping: 18, stiffness: 70 }}>
            <Img src={ASSETS.tank} style={{ width: 760, height: 560, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: -1920, y: 100, r: -4 }} to={{ x: 200, y: 100, r: 0 }} enter={2482} exit={2575} enterConfig={{ damping: 14, stiffness: 110 }}>
            <Img src={ASSETS.apc} style={{ width: 720, height: 540, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -260, r: 0 }} enter={2506} exit={2575}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 132, fontWeight: 900, color: C.white }}>追逐</span><span style={{ fontSize: 132, fontWeight: 900, color: C.yellow }}>速度差</span></div>
          </Slide>
        </Camera>
      )}

      {/* S22 缩放递进 */}
      {isS22 && (
        <Camera s={0.06} start={2599}>
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 60, r: 0 }} enter={2587} exit={2704} enterConfig={{ damping: 16, stiffness: 80 }}>
            <div style={{ transform: `scale(${frame < 2627 ? interpolate(spring({ frame: frame - 2587, fps: 30, config: { damping: 16, stiffness: 80 } }), [0, 1], [0.42, 1]) : interpolate(spring({ frame: frame - 2627, fps: 30, config: { damping: 18, stiffness: 60 } }), [0, 1], [1, 1.22])})`, willChange: "transform" }}>
              <Img src={ASSETS.cannon} style={{ width: 1100, height: 750, objectFit: "contain" }} />
            </div>
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -280, r: 0 }} enter={2615} exit={2704}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 82, fontWeight: 900, color: C.white }}>远</span><span style={{ fontSize: 82, fontWeight: 900, color: C.yellow }}>→近→更大</span></div>
          </Slide>
          <Slide from={{ x: 0, y: 900, r: 0 }} to={{ x: 0, y: 340, r: 0 }} enter={2631} exit={2704}>
            <div style={{ fontSize: 32, color: "#fff", background: "rgba(0,0,0,0.38)", padding: "8px 14px", borderRadius: 10 }}><TextTicker text="镜头推近，素材持续放大" startFrame={2631} /></div>
          </Slide>
        </Camera>
      )}

      {/* S23 错位叠加 */}
      {isS23 && (
        <Camera s={0.03} start={2728}>
          <Slide from={{ x: -1200, y: 600, r: 18 }} to={{ x: -320, y: 120, r: 0 }} enter={2716} exit={2833} enterConfig={{ damping: 16, stiffness: 85 }}>
            <Img src={ASSETS.apc} style={{ width: 760, height: 560, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 1200, y: 600, r: -18 }} to={{ x: 320, y: 120, r: 0 }} enter={2732} exit={2833} enterConfig={{ damping: 16, stiffness: 85 }}>
            <Img src={ASSETS.halftrack} style={{ width: 760, height: 560, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -260, r: 0 }} enter={2748} exit={2833}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 132, fontWeight: 900, color: C.white }}>错位</span><span style={{ fontSize: 132, fontWeight: 900, color: C.yellow }}>叠加</span></div>
          </Slide>
        </Camera>
      )}

      {/* S24 换层穿插 */}
      {isS24 && (
        <Camera s={-0.03} start={2857}>
          <Slide from={{ x: -1920, y: 60, r: -3 }} to={{ x: -120, y: 60, r: 0 }} enter={2845} exit={2962} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.cannon} style={{ width: 860, height: 580, objectFit: "contain", filter: "drop-shadow(0 14px 24px rgba(0,0,0,0.55))" }} />
          </Slide>
          <Slide from={{ x: 1920, y: 80, r: 4 }} to={{ x: 260, y: 100, r: 0 }} enter={2869} exit={2962} enterConfig={{ damping: 14, stiffness: 110 }}>
            <Img src={ASSETS.mortar} style={{ width: 420, height: 440, objectFit: "contain", filter: "brightness(0.82) drop-shadow(0 8px 14px rgba(0,0,0,0.4))" }} />
          </Slide>
          <Slide from={{ x: 0, y: -900, r: 0 }} to={{ x: 0, y: -280, r: 0 }} enter={2885} exit={2962}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 132, fontWeight: 900, color: C.white }}>穿插</span><span style={{ fontSize: 132, fontWeight: 900, color: C.yellow }}>纵深</span></div>
          </Slide>
        </Camera>
      )}

      {/* S25 穿场拖拽 */}
      {isS25 && (
        <Camera x={-20} start={2986}>
          <Slide from={{ x: -1920, y: -40, r: -2 }} to={{ x: 1920, y: -40, r: -2 }} enter={2974} exit={3000} enterConfig={{ damping: 18, stiffness: 80 }}>
            <div style={{ fontSize: 148, fontWeight: 900, color: C.white, whiteSpace: "nowrap" }}>穿场标题拖拽出图形</div>
          </Slide>
          <Slide from={{ x: -1920, y: 80, r: -3 }} to={{ x: 0, y: 80, r: 0 }} enter={3002} exit={3091} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.apc} style={{ width: 720, height: 540, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: -1920, y: 80, r: -2 }} to={{ x: 420, y: 120, r: 0 }} enter={3018} exit={3091} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.halftrack} style={{ width: 360, height: 260, objectFit: "contain" }} />
          </Slide>
        </Camera>
      )}

      {/* S26 切入打断 */}
      {isS26 && (
        <Camera x={-30} start={3115}>
          <Slide from={{ x: -1920, y: 60, r: 6 }} to={{ x: -60, y: 60, r: 0 }} enter={3103} exit={3148} enterConfig={{ damping: 18, stiffness: 70 }}>
            <Img src={ASSETS.tank} style={{ width: 860, height: 580, objectFit: "contain" }} />
          </Slide>
          <Slide from={{ x: 1920, y: -120, r: -4 }} to={{ x: 120, y: -120, r: 0 }} enter={3131} exit={3216} enterConfig={{ damping: 12, stiffness: 140 }}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 64, fontWeight: 900, color: C.white }}>切入</span><span style={{ fontSize: 64, fontWeight: 900, color: C.yellow }}>打断</span></div>
          </Slide>
          {frame >= 3148 && (
            <Slide from={{ x: -60, y: 60, r: 0 }} to={{ x: -420, y: 60, r: -4 }} enter={3148} exit={3216} enterConfig={{ damping: 14, stiffness: 110 }}>
              <Img src={ASSETS.tank} style={{ width: 860, height: 580, objectFit: "contain", filter: "brightness(0.82)" }} />
            </Slide>
          )}
        </Camera>
      )}

      {/* S27 绕行进场 */}
      {isS27 && (
        <Camera y={-16} start={3244}>
          <Slide from={{ x: -1920, y: -40, r: -3 }} to={{ x: -320, y: -40, r: 0 }} enter={3232} exit={3353} enterConfig={{ damping: 16, stiffness: 90 }}>
            <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 82, fontWeight: 900, color: C.white }}>绕行</span><span style={{ fontSize: 82, fontWeight: 900, color: C.yellow }}>避让</span></div>
          </Slide>
          <Slide from={{ x: 1920, y: 80, r: 8 }} to={{ x: 120, y: 80, r: 4 }} enter={3248} exit={3280} enterConfig={{ damping: 16, stiffness: 90 }}>
            <Img src={ASSETS.apc} style={{ width: 760, height: 560, objectFit: "contain" }} />
          </Slide>
          {frame >= 3280 && (
            <Slide from={{ x: 120, y: 80, r: 4 }} to={{ x: -40, y: 200, r: -6 }} enter={3280} exit={3353} enterConfig={{ damping: 16, stiffness: 90 }}>
              <Img src={ASSETS.apc} style={{ width: 760, height: 560, objectFit: "contain" }} />
            </Slide>
          )}
        </Camera>
      )}

      {/* S28 中心穿透 */}
      {isS28 && (
        <Camera s={0.05} start={3373}>
          <Slide from={{ x: 0, y: -300, r: 0 }} to={{ x: 0, y: -300, r: 0 }} enter={3361} exit={3388} enterConfig={{ damping: 18, stiffness: 80 }}>
            <div style={{ display: "flex", gap: 14, whiteSpace: "nowrap" }}><span style={{ fontSize: 148, fontWeight: 900, color: C.white }}>穿透</span><span style={{ fontSize: 148, fontWeight: 900, color: C.yellow }}>中心</span></div>
          </Slide>
          <Slide from={{ x: 0, y: 40, r: 0 }} to={{ x: 0, y: 40, r: 0 }} enter={3385} exit={3459} enterConfig={{ damping: 16, stiffness: 80 }}>
            <div style={{
              width: 860, height: 580, display: "flex", alignItems: "center", justifyContent: "center",
              transform: `scale(${frame < 3385 ? 0.18 : interpolate(spring({ frame: frame - 3385, fps: 30, config: { damping: 14, stiffness: 90 } }), [0, 1], [0.18, 1])})`,
              opacity: frame < 3385 ? 0 : 1
            }}>
              <Img src={ASSETS.cannon} style={{ width: "100%", height: "100%", objectFit: "contain", filter: "drop-shadow(0 16px 28px rgba(0,0,0,0.6))" }} />
            </div>
          </Slide>
          {frame >= 3409 && (
            <>
              <Slide from={{ x: 0, y: -300, r: 0 }} to={{ x: 0, y: -420, r: 0 }} enter={3409} exit={3459} enterConfig={{ damping: 16, stiffness: 90 }}>
                <div style={{ display: "flex", gap: 12, whiteSpace: "nowrap" }}><span style={{ fontSize: 64, fontWeight: 900, color: C.white }}>被推开的</span></div>
              </Slide>
              <Slide from={{ x: 0, y: -300, r: 0 }} to={{ x: 0, y: 360, r: 0 }} enter={3409} exit={3459} enterConfig={{ damping: 16, stiffness: 90 }}>
                <div style={{ fontSize: 64, fontWeight: 900, color: C.yellow }}>标题上下分开</div>
              </Slide>
            </>
          )}
        </Camera>
      )}
    </AbsoluteFill>
  );
};

export default 档案解说;
