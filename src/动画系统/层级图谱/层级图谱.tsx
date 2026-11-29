import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  Img,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";

/** 音效辅助：在指定全局帧播放音效库中的一个音效（不参与布局，不影响画面） */
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

export const 视频配置 = {
  id: "层级图谱-生态层级",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 300,
} as const;

const useSpr = (delay: number, cfg = { damping: 15, stiffness: 110 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: Math.max(0, frame - delay), fps, config: cfg });
};

// ---------- BBox 锚点工具（全项目规范§5） ----------
type BBox = { cx: number; cy: number; w: number; h: number };
const sidePoint = (box: BBox, target: { x: number; y: number }) => {
  const dx = target.x - box.cx;
  const dy = target.y - box.cy;
  const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360; // Y向下，0°=正东
  if (deg >= 315 || deg < 45) return { x: box.cx + box.w / 2, y: box.cy }; // 右
  if (deg >= 45 && deg < 135) return { x: box.cx, y: box.cy + box.h / 2 }; // 下
  if (deg >= 135 && deg < 225) return { x: box.cx - box.w / 2, y: box.cy }; // 左
  return { x: box.cx, y: box.cy - box.h / 2 }; // 上
};
const lineEndpoints = (from: BBox, to: BBox) => ({
  start: sidePoint(from, { x: to.cx, y: to.cy }),
  end: sidePoint(to, { x: from.cx, y: from.cy }),
});

// ---------- 拟物深色标签 ----------
const SlateTag: React.FC<{ title: string; sub: string; delay: number; w?: number }> = ({
  title,
  sub,
  delay,
  w = 220,
}) => {
  const frame = useCurrentFrame();
  const p = useSpr(delay);
  if (frame < delay) return null;
  return (
    <div
      style={{
        width: w,
        background: "linear-gradient(180deg, #3d4659 0%, #2e3546 55%, #252d3b 100%)",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: 12,
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.16), inset 0 -6px 12px rgba(0,0,0,0.42), 0 10px 22px rgba(0,0,0,0.48), 0 0 0 1px rgba(0,0,0,0.5)",
        padding: "12px 14px 11px",
        textAlign: "center",
        opacity: p,
        transform: `translateY(${interpolate(p, [0, 1], [12, 0])}px) scale(${interpolate(p, [0, 1], [0.92, 1])})`,
      }}
    >
      <div
        style={{
          fontSize: 22,
          fontWeight: 900,
          color: "#eef3ff",
          lineHeight: 1,
          letterSpacing: 0.3,
          textShadow: "0 1px 0 rgba(0,0,0,0.6)",
          fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
        }}
      >
        {title}
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(232,238,248,0.68)", marginTop: 6, letterSpacing: 0.3 }}>
        {sub}
      </div>
    </div>
  );
};

// ---------- 金色数据带 ----------
const GoldBand: React.FC<{
  text: string;
  delay: number;
  x: number;
  y: number;
  w?: number;
}> = ({ text, delay, x, y, w = 380 }) => {
  const frame = useCurrentFrame();
  const p = useSpr(delay, { damping: 13, stiffness: 120 });
  if (frame < delay) return null;
  const scale = interpolate(p, [0, 1], [0.78, 1]);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        opacity: p,
        transform: `translate(-50%, -50%) scale(${scale})`,
        transformOrigin: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: -10,
          background: "rgba(255,195,0,0.28)",
          filter: "blur(18px)",
          borderRadius: 14,
          opacity: interpolate(p, [0, 1], [0, 1]),
        }}
      />
      <div
        style={{
          position: "relative",
          background: "linear-gradient(180deg, #ffdb4a 0%, #ffb800 55%, #ff9a00 100%)",
          border: "2px solid #1a1a1a",
          borderRadius: 8,
          boxShadow: "inset 0 1.5px 0 rgba(255,255,255,0.6), inset 0 -2px 0 rgba(0,0,0,0.2), 0 8px 20px rgba(0,0,0,0.55)",
          padding: "14px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span
          style={{
            fontSize: 38,
            fontWeight: 900,
            color: "#1a1200",
            letterSpacing: -0.8,
            lineHeight: 1,
            fontFamily: "PingFang SC, Microsoft YaHei, Inter, sans-serif",
            textShadow: "0 1px 0 rgba(255,255,255,0.5)",
            whiteSpace: "nowrap",
          }}
        >
          {text}
        </span>
      </div>
      <span style={{ position: "absolute", left: -3, top: "50%", width: 8, height: 8, background: "#111", borderRadius: "50%", transform: "translateY(-50%)" }} />
      <span style={{ position: "absolute", right: -3, top: "50%", width: 8, height: 8, background: "#111", borderRadius: "50%", transform: "translateY(-50%)" }} />
    </div>
  );
};

// ---------- 连接线（BBox 版） ----------
const LineBBox: React.FC<{ from: BBox; to: BBox; delay: number; withArrow?: boolean }> = ({ from, to, delay, withArrow = true }) => {
  const frame = useCurrentFrame();
  const p = useSpr(delay, { damping: 16, stiffness: 120 });
  if (frame < delay) return null;
  const { start, end } = lineEndpoints(from, to);
  const x1 = start.x, y1 = start.y, x2 = end.x, y2 = end.y;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const off = len * (1 - p);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const opacity = interpolate(p, [0, 0.15, 1], [0, 1, 1]);
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, overflow: "visible", pointerEvents: "none", opacity }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,0.9)" strokeWidth={5} strokeLinecap="round" opacity={0.06} strokeDasharray={len} strokeDashoffset={off} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(233,238,250,0.96)" strokeWidth={2.2} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={off} />
      {withArrow && p > 0.88 && (
        <g transform={`translate(${x2},${y2}) rotate(${ang})`}>
          <path d="M 0 0 L -14 -7 L -14 7 Z" fill="rgba(233,238,250,0.98)" stroke="rgba(0,0,0,0.22)" strokeWidth={0.8} />
        </g>
      )}
      {p > 0.04 && p < 0.97 && <circle cx={interpolate(p, [0, 1], [x1, x2])} cy={interpolate(p, [0, 1], [y1, y2])} r={4.2} fill="white" style={{ filter: "drop-shadow(0 0 7px rgba(255,255,255,0.95))" }} />}
    </svg>
  );
};
// 兼容旧签名（保留顶栏引导线）
const Line: React.FC<{ x1: number; y1: number; x2: number; y2: number; delay: number; withArrow?: boolean }> = ({ x1, y1, x2, y2, delay, withArrow = true }) => {
  const frame = useCurrentFrame();
  const p = useSpr(delay, { damping: 16, stiffness: 120 });
  if (frame < delay) return null;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const off = len * (1 - p);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const opacity = interpolate(p, [0, 0.15, 1], [0, 1, 1]);
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, overflow: "visible", pointerEvents: "none", opacity }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(233,238,250,0.96)" strokeWidth={2.2} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={off} />
      {withArrow && p > 0.88 && (
        <g transform={`translate(${x2},${y2}) rotate(${ang})`}>
          <path d="M 0 0 L -14 -7 L -14 7 Z" fill="rgba(233,238,250,0.98)" />
        </g>
      )}
    </svg>
  );
};

const LogoImg: React.FC<{ src: string; w: number; h: number; alt: string; fallback: React.ReactNode }> = ({ src, w, h, alt, fallback }) => {
  const [err, setErr] = React.useState(false);
  if (err) return <>{fallback}</>;
  return <Img src={src} style={{ width: w, height: h, objectFit: "contain", filter: "drop-shadow(0 3px 12px rgba(0,0,0,0.45))" }} alt={alt} onError={() => setErr(true)} />;
};
const LogoText: React.FC<{ en: string; sub?: string; size?: number }> = ({ en, sub, size = 40 }) => (
  <div style={{ textAlign: "center", filter: "drop-shadow(0 3px 12px rgba(0,0,0,0.45))" }}>
    <div style={{ fontSize: size, fontWeight: 900, letterSpacing: -1, color: "#eef3ff", lineHeight: 0.95, fontFamily: "Inter, Cinzel, serif", textShadow: "0 1px 0 rgba(255,255,255,0.2), 0 10px 28px rgba(0,0,0,0.5)" }}>{en}</div>
    {sub && <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2.6, color: "rgba(230,238,255,0.62)", marginTop: 6 }}>{sub}</div>}
  </div>
);
const Gate: React.FC<{ delay: number; children: React.ReactNode }> = ({ delay, children }) => {
  const frame = useCurrentFrame();
  if (frame < delay) return null;
  return <>{children}</>;
};

const HierarchyInfographic: React.FC = () => {
  const frame = useCurrentFrame();
  const bgScale = interpolate(frame, [0, 300], [1.05, 1.0]);
  const breathe = 0.92 + Math.sin(frame * 0.035) * 0.08;

  // ----- 坐标（与隐藏框一一对应） -----
  const topY = 32, personCX = 960, personW = 300, personH = 220;
  const vinpearlX = 360, vinpearlY = 260;
  const vincomX = 1560, vincomY = 270;
  const vgX = 960, vgY = 600;
  const vfX = 860, vfY = 900; // 右移 120px，使 VG→VF 指向左下 30°内（下边）
  const greenX = 1540, greenY = 904; // 上移 4px，使底横 Y 与 VFtag 完全对齐（961）

  // 隐藏方形框（四边紧贴最远点，卡片类取 logo+tag 外包围）
  const boxPerson: BBox = { cx: personCX, cy: topY + personH / 2, w: personW, h: personH }; // 人物框 300×220
  const boxPersonTag: BBox = { cx: personCX, cy: topY + personH + 18 + 23, w: 190, h: 46 }; // 190×46
  const boxVPLoth: BBox = { cx: vinpearlX, cy: vinpearlY, w: 260, h: 56 };
  const boxVPtag: BBox = { cx: vinpearlX, cy: vinpearlY + 62 + 23, w: 240, h: 46 };
  const boxVPouter: BBox = { cx: vinpearlX, cy: vinpearlY + 31, w: 260, h: 148 };
  const boxVCLogo: BBox = { cx: vincomX, cy: vincomY, w: 240, h: 48 };
  const boxVCtag: BBox = { cx: vincomX, cy: vincomY + 62 + 23, w: 250, h: 46 };
  const boxVCouter: BBox = { cx: vincomX, cy: vincomY + 35, w: 250, h: 156 };
  const boxVGcircle: BBox = { cx: vgX, cy: vgY - 18, w: 116, h: 116 };
  const boxVGtag: BBox = { cx: vgX, cy: vgY + 56 + 23, w: 250, h: 46 };
  const boxVGouter: BBox = { cx: vgX, cy: vgY + 16, w: 250, h: 178 };
  const boxVFlogo: BBox = { cx: vfX, cy: vfY - 26, w: 300, h: 96 };
  const boxVFtag: BBox = { cx: vfX, cy: vfY + 38 + 23, w: 220, h: 46 };
  const boxVFouter: BBox = { cx: vfX, cy: vfY + 18, w: 300, h: 158 };
  const boxGreenLogo: BBox = { cx: greenX, cy: greenY - 22, w: 260, h: 48 };
  const boxGreenTag: BBox = { cx: greenX, cy: greenY + 34 + 23, w: 220, h: 46 };

  const topBarY = 98;

  return (
    <AbsoluteFill style={{ backgroundColor: "#070a12", overflow: "hidden" }}>
      <OffthreadVideo src={staticFile("city_street_day_1_pexels_540p.mp4")} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${bgScale})`, opacity: 0.2, filter: "saturate(0.22) brightness(0.52) contrast(1.18) blur(1px)" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 950px 620px at 50% 48%, rgba(22,34,62,0.36) 0%, rgba(6,10,20,0.9) 70%), linear-gradient(180deg, rgba(5,8,18,0.7) 0%, rgba(5,8,18,0.12) 30%, rgba(5,8,18,0.82) 100%)" }} />
      <Img src={staticFile("world.svg")} style={{ position: "absolute", left: -60, top: 70, width: 1380, height: 980, objectFit: "cover", objectPosition: "left top", opacity: 0.13, filter: "invert(1) brightness(0.9) contrast(1.4) grayscale(1)", mixBlendMode: "screen" as any }} />

      <Gate delay={0}>
        <div style={{ position: "absolute", left: 36, top: 22, display: "flex", alignItems: "center", gap: 10, opacity: useSpr(0) }}>
          <span style={{ width: 30, height: 2, background: "rgba(255,255,255,0.45)" }} />
          <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: 2.6, color: "rgba(255,255,255,0.66)" }}>ECOSYSTEM MAP · VINGROUP</span>
        </div>
      </Gate>

      {/* 人物 */}
      <Gate delay={0}>
        <div style={{ position: "absolute", left: boxPerson.cx, top: boxPerson.cy, width: boxPerson.w, height: boxPerson.h, transform: "translate(-50%, -50%)", opacity: useSpr(0) }}>
          <div style={{ position: "absolute", inset: -12, borderRadius: 12, background: "rgba(56,132,255,0.55)", filter: "blur(20px)", opacity: 0.6 * breathe }} />
          <div style={{ position: "absolute", inset: 0, borderRadius: 10, background: "#0b1e3a", padding: 4, boxShadow: "0 0 0 2.5px rgba(84,160,255,0.98), 0 0 26px rgba(56,132,255,0.7), inset 0 1px 0 rgba(255,255,255,0.2)", overflow: "hidden" }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 7, overflow: "hidden", background: "linear-gradient(180deg, #f7d23a 0%, #f0c000 55%, #e6a600 100%)", position: "relative" }}>
              <Img src={staticFile("素材/层级图谱/pham-nhat-vuong-rmbg.png")} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top", transform: "scale(1.08)", filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.35))" }} />
            </div>
          </div>
        </div>
      </Gate>
      <Gate delay={14}>
        <div style={{ position: "absolute", left: boxPersonTag.cx, top: boxPersonTag.cy, transform: "translate(-50%, -50%)" }}>
          <SlateTag title="潘日旺" sub="创始人 · 董事长" delay={14} w={190} />
        </div>
      </Gate>

      {/* 顶栏：两段横线留空人物，两垂线至 Logo 顶中（BBox 上边） */}
      <Line x1={vinpearlX} y1={topBarY} x2={personCX - personW / 2 - 22} y2={topBarY} delay={76} withArrow={false} />
      <Line x1={personCX + personW / 2 + 22} y1={topBarY} x2={vincomX} y2={topBarY} delay={78} withArrow={false} />
      <Line x1={vinpearlX} y1={topBarY} x2={vinpearlX} y2={boxVPLoth.cy - boxVPLoth.h / 2 - 10} delay={88} />
      <Line x1={vincomX} y1={topBarY} x2={vincomX} y2={boxVCLogo.cy - boxVCLogo.h / 2 - 10} delay={92} />

      {/* VINPEARL */}
      <Gate delay={28}>
        <div style={{ position: "absolute", left: boxVPLoth.cx, top: boxVPLoth.cy, width: boxVPLoth.w, height: boxVPLoth.h, transform: "translate(-50%, -50%)", opacity: useSpr(28), display: "flex", alignItems: "center", justifyContent: "center" }}>
          <LogoText en="VINPEARL" sub="RESORT & VILLAS" size={42} />
        </div>
      </Gate>
      <Gate delay={42}>
        <div style={{ position: "absolute", left: boxVPtag.cx, top: boxVPtag.cy, transform: "translate(-50%, -50%)" }}>
          <SlateTag title="珍珠集团" sub="度假村 / 游乐园 / 高尔夫" delay={42} w={240} />
        </div>
      </Gate>

      {/* VINCOM */}
      <Gate delay={54}>
        <div style={{ position: "absolute", left: boxVCLogo.cx, top: boxVCLogo.cy, width: boxVCLogo.w, height: boxVCLogo.h, transform: "translate(-50%, -50%)", opacity: useSpr(54), display: "flex", alignItems: "center", justifyContent: "center" }}>
          <LogoText en="VINCOM" size={46} />
        </div>
      </Gate>
      <Gate delay={66}>
        <div style={{ position: "absolute", left: boxVCtag.cx, top: boxVCtag.cy, transform: "translate(-50%, -50%)" }}>
          <SlateTag title="Vincom集团" sub="商业地产 / 购物中心" delay={66} w={250} />
        </div>
      </Gate>

      {/* 指线：BBox 版（严格侧中） */}
      <LineBBox from={boxPersonTag} to={boxVGcircle} delay={142} />
      <LineBBox from={boxVPtag} to={boxVGcircle} delay={110} />
      <LineBBox from={boxVCtag} to={boxVGcircle} delay={118} />

      {/* VINGROUP — 不规则米白微光（再提亮30%） */}
      <Gate delay={136}>
        <div style={{ position: "absolute", left: boxVGcircle.cx, top: boxVGcircle.cy, width: boxVGcircle.w, height: boxVGcircle.h, transform: "translate(-50%, -50%)", opacity: useSpr(136) }}>
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 148, height: 128, transform: "translate(-68%, -62%)", background: "radial-gradient(ellipse at 36% 38%, rgba(255,251,235,1) 0%, rgba(255,244,210,0.78) 48%, transparent 74%)", borderRadius: "62% 38% 44% 56% / 44% 56% 62% 38%", filter: "blur(10px)", opacity: 1 }} />
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 112, height: 96, transform: "translate(-28%, -32%) rotate(12deg)", background: "radial-gradient(ellipse at 58% 62%, rgba(255,253,245,1) 0%, rgba(245,236,200,0.62) 56%, transparent 78%)", borderRadius: "38% 62% 58% 42% / 58% 42% 38% 62%", filter: "blur(8px)", opacity: 0.96 }} />
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #fffdf5 0%, #fdf8e8 45%, #f5ecd0 100%)", boxShadow: "0 0 0 2.5px rgba(255,251,235,1), 0 0 22px rgba(255,243,200,0.82), inset 0 1px 0 rgba(255,255,255,0.95)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            <Img src={staticFile("素材/层级图谱/vingroup.png")} style={{ width: 88, height: 88, objectFit: "contain", filter: "contrast(1.10) brightness(1.12)" }} />
          </div>
        </div>
      </Gate>
      <Gate delay={140}>
        <div style={{ position: "absolute", left: boxVGcircle.cx, top: boxVGcircle.cy + 58, transform: "translateX(-50%)" }}>
          <LogoText en="VINGROUP" sub="VIN GROUP" size={36} />
        </div>
      </Gate>
      <Gate delay={154}>
        <div style={{ position: "absolute", left: boxVGtag.cx, top: boxVGtag.cy, transform: "translate(-50%, -50%)" }}>
          <SlateTag title="温纳集团" sub="母公司 / 控股中枢" delay={154} w={250} />
        </div>
      </Gate>

      <LineBBox from={boxVGouter} to={boxVFouter} delay={172} />

      {/* VINFAST — 不规则米白微光（再提亮30%） */}
      <Gate delay={190}>
        <div style={{ position: "absolute", left: boxVFlogo.cx, top: boxVFlogo.cy, width: boxVFlogo.w, height: boxVFlogo.h, transform: "translate(-50%, -50%)", opacity: useSpr(190), display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 168, height: 118, transform: "translate(-64%, -58%)", background: "radial-gradient(ellipse at 34% 36%, rgba(255,251,235,1) 0%, rgba(255,244,210,0.74) 50%, transparent 74%)", borderRadius: "64% 36% 52% 44% / 44% 52% 36% 64%", filter: "blur(10px)", opacity: 1 }} />
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 128, height: 92, transform: "translate(-32%, -38%) rotate(10deg)", background: "radial-gradient(ellipse at 62% 58%, rgba(255,253,245,1) 0%, rgba(245,236,200,0.58) 58%, transparent 78%)", borderRadius: "36% 64% 48% 52% / 52% 48% 64% 36%", filter: "blur(9px)", opacity: 0.92 }} />
          <Img src={staticFile("素材/层级图谱/vinfast.png")} style={{ width: 260, height: 88, objectFit: "contain", filter: "brightness(1.26) contrast(1.20) drop-shadow(0 3px 12px rgba(0,0,0,0.38))" }} />
        </div>
      </Gate>
      <Gate delay={204}>
        <div style={{ position: "absolute", left: boxVFtag.cx, top: boxVFtag.cy, transform: "translate(-50%, -50%)" }}>
          <SlateTag title="VinFast" sub="风快汽车" delay={204} w={220} />
        </div>
      </Gate>

      <Gate delay={220}>
        <GoldBand text="占股 95.0%" x={vgX + 210} y={vgY + 148} w={360} delay={220} />
      </Gate>

      {/* 底部单线：VinFast 标签右侧中 → Green 标签左侧中（严格水平，Y=961） */}
      <LineBBox from={boxVFtag} to={boxGreenTag} delay={236} />

      <Gate delay={250}>
        <div style={{ position: "absolute", left: boxGreenLogo.cx, top: boxGreenLogo.cy, width: boxGreenLogo.w, height: boxGreenLogo.h, transform: "translate(-50%, -50%)", opacity: useSpr(250), display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile("素材/层级图谱/green-sm.svg")} style={{ width: 260, height: 48, objectFit: "contain", filter: "drop-shadow(0 3px 12px rgba(0,0,0,0.45))" }} />
        </div>
      </Gate>
      <Gate delay={264}>
        <div style={{ position: "absolute", left: boxGreenTag.cx, top: boxGreenTag.cy, transform: "translate(-50%, -50%)" }}>
          <SlateTag title="Green SM" sub="绿色出行" delay={264} w={220} />
        </div>
      </Gate>
      <Gate delay={278}>
        <GoldBand text="销售额占比 72%" x={(boxVFtag.cx + boxGreenTag.cx) / 2} y={boxVFtag.cy - 42} w={440} delay={278} />
      </Gate>

      {/* —— 音效层（只对应明确物理事件） —— */}
      {/* 首个业务节点「VINPEARL」spring 弹入（后续各节点弹入不重复配） */}
      <音效 文件="03弹跳/pop-01.wav" 帧={28} 音量={0.45} />
      {/* 首条节点连线画出：珍珠集团→温纳集团（后续连线不重复配） */}
      <音效 文件="09电子/beep-01.wav" 帧={110} 音量={0.3} />
      {/* 中心枢纽 VINGROUP 圆形徽标弹入（全图核心节奏点） */}
      <音效 文件="03弹跳/pop-02.wav" 帧={136} 音量={0.5} />
      {/* 金色数据带「占股 95.0%」过弹入场（spring 过冲） */}
      <音效 文件="03弹跳/boing-01.wav" 帧={220} 音量={0.5} />
      {/* 收尾数据带「销售额占比 72%」落定，全图完成 */}
      <音效 文件="11魔法/chime-01.wav" 帧={278} 音量={0.4} />
    </AbsoluteFill>
  );
};

export default HierarchyInfographic;
