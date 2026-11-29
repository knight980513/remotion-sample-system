import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

/* ============================================================
   kit.tsx — 纪录片动效套件 v2
   核心：平滑关键帧相机 / 呼吸漂移微动 / 场景交叉溶解(dolly 穿越感)
        逐字排版揭示 / 平滑图表生长 / 胶片质感(噪点·暗角·光扫·尘埃)
   ============================================================ */

/* ---------- 数学 ---------- */
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// smootherstep（C2 连续，丝滑无抖动）
export const ss = (t: number) => {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeOutQuint = (t: number) => 1 - Math.pow(1 - clamp01(t), 5);
// 小回弹（入场落位的物理感）
export const backOut = (t: number, s = 1.35) => {
  const x = clamp01(t);
  return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
};

// 确定性伪随机
export const nz = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// 平滑噪声（-1..1 连续）
export const snz = (t: number, seed = 0) => {
  const i = Math.floor(t);
  const u = ss(t - i);
  return lerp(nz(seed + i), nz(seed + i + 1), u) * 2 - 1;
};

/* ---------- 关键帧插值 ---------- */
// 一维：kf(frame, [[t0,v0],[t1,v1],...])，段间 smootherstep
export const kf = (f: number, keys: [number, number][], ease: (t: number) => number = ss): number => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (f <= t1) return lerp(v0, v1, ease((f - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
};

// 窗口进度（带淡入淡出缓冲），Stage 内部用
const win = (f: number, a: number, b: number, pad: number) =>
  ss((f - a) / pad) * ss((b - f) / pad);

/* ---------- 相机 ---------- */
export type CamKey = [frame: number, scale: number, x: number, y: number, rot?: number];

// 相机样式：纯关键帧平滑插值（已移除手持呼吸抖动）
export const camStyle = (f: number, keys: CamKey[] | undefined): React.CSSProperties => {
  const scale = keys ? kf(f, keys.map((k) => [k[0], k[1]] as [number, number])) : 1;
  const x = keys ? kf(f, keys.map((k) => [k[0], k[2]] as [number, number])) : 0;
  const y = keys ? kf(f, keys.map((k) => [k[0], k[3]] as [number, number])) : 0;
  const rot = keys && keys[0].length > 4 ? kf(f, keys.map((k) => [k[0], (k[4] as number) ?? 0] as [number, number])) : 0;
  return {
    transform: `scale(${scale}) translate(${x}px, ${y}px) rotate(${rot}deg)`,
  };
};

/* ---------- 呼吸 / 漂移（已废弃：返回静止值，保留导出以兼容旧调用） ---------- */
export const useBreath = (amp = 4, period = 130, seed = 0) => {
  void amp; void period; void seed;
  return { x: 0, y: 0, r: 0 };
};

/* ---------- 场景容器：交叉溶解 + dolly 穿越感 ---------- */
export const Stage: React.FC<{
  from: number;
  to: number;
  z?: number;
  cam?: CamKey[];                 // 场景内相机关键帧
  pad?: number;                   // 溶接缓冲帧数（默认 26）
  enterPush?: number;             // 入场时从 scale+enterPush 缩回（dolly 感）
  exitPush?: number;              // 出场时放大穿出
  bg?: string;                    // 场景底色（可选）
  breath?: number;                // 已废弃：保留兼容旧调用，不再产生任何抖动
  children: React.ReactNode;
}> = ({from, to, z = 0, cam, pad = 26, enterPush = 0.05, exitPush = 0, bg, children}) => {
  const f = useCurrentFrame();
  const opacity = win(f, from, to, pad);
  if (opacity <= 0.002) return null;
  const c = camStyle(f, cam);
  const push = f < from + pad ? -enterPush * (1 - (f - from) / pad) : exitPush * ss((f - (to - pad)) / pad);
  return (
    <AbsoluteFill style={{zIndex: z, opacity, backgroundColor: bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{...c, transform: `${(c.transform as string)} scale(${1 + push})`}}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- 氛围背景：渐变网 + 缓漂光斑 ---------- */
export const Bg: React.FC<{base: string; blobs?: [string, number, number, number, number][]; dark?: number}> = ({base, blobs, dark = 0}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: base}}>
      {(blobs ?? []).map(([c, x, y, s, seed], i) => (
        <div key={i} style={{
          position: 'absolute',
          left: `calc(${x}% + ${snz(f / 420, seed) * 60}px)`,
          top: `calc(${y}% + ${snz(f / 380, seed + 9) * 50}px)`,
          width: `${s}%`,
          paddingBottom: `${s * 0.7}%`,
          borderRadius: '50%',
          backgroundColor: c,
          filter: 'blur(90px)',
          transform: `translate(-50%,-50%) rotate(${snz(f / 500, seed + 3) * 20}deg)`,
        }} />
      ))}
      {dark ? <AbsoluteFill style={{background: `rgba(8,8,10,${dark})`}} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- 胶片质感 ---------- */
const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='240' height='240' filter='url(%23n)' opacity='0.5'/></svg>")`;

export const FilmLook: React.FC<{grain?: number; vig?: number; dust?: boolean}> = ({grain = 0.08, vig = 0.4, dust = true}) => {
  const f = useCurrentFrame();
  const j = Math.floor(f / 2);
  return (
    <>
      {dust ? (
        <AbsoluteFill style={{zIndex: 96, pointerEvents: 'none', overflow: 'hidden'}}>
          {Array.from({length: 7}).map((_, i) => {
            const t = f / (260 + nz(i) * 240) + nz(i + 9);
            return (
              <div key={i} style={{
                position: 'absolute',
                left: `${(nz(i * 3) * 110 + t * 6) % 100}%`,
                top: `${(nz(i * 5 + 2) * 100 + Math.sin(t * 6 + i) * 4) % 100}%`,
                width: 2 + nz(i + 4) * 3,
                height: 2 + nz(i + 4) * 3,
                borderRadius: '50%',
                backgroundColor: 'rgba(255,252,240,0.5)',
                filter: 'blur(1px)',
                opacity: 0.16 + nz(i + 8) * 0.2,
              }} />
            );
          })}
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{
        zIndex: 97, pointerEvents: 'none', opacity: grain, mixBlendMode: 'overlay',
        backgroundImage: NOISE, backgroundSize: '240px 240px',
        transform: `translate(${(nz(j) - 0.5) * 8}px, ${(nz(j + 40) - 0.5) * 8}px)`,
      }} />
      <AbsoluteFill style={{
        zIndex: 96, pointerEvents: 'none',
        background: `radial-gradient(125% 110% at 50% 44%, transparent 55%, rgba(0,0,0,${vig}) 100%)`,
      }} />
    </>
  );
};

/* 斜向光扫（周期性掠过，赋予"活着"的材质感） */
export const LightSweep: React.FC<{period?: number; z?: number; opacity?: number}> = ({period = 420, z = 90, opacity = 0.07}) => {
  const f = useCurrentFrame();
  const t = ((f % period) / period) * 1.6 - 0.3;
  return (
    <AbsoluteFill style={{zIndex: z, pointerEvents: 'none', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', inset: '-30%',
        background: `linear-gradient(115deg, transparent 40%, rgba(255,253,244,${opacity}) 50%, transparent 60%)`,
        transform: `translateX(${t * 120}%)`,
      }} />
    </AbsoluteFill>
  );
};

/* ---------- 排版：逐字揭示（丝滑上滑 + 遮罩） ---------- */
export const RevealText: React.FC<{
  text: string; at: number; stagger?: number; dur?: number;
  style?: React.CSSProperties; from?: number;
}> = ({text, at, stagger = 2.2, dur = 26, style, from = 46}) => {
  const f = useCurrentFrame();
  return (
    <div style={{display: 'flex', flexWrap: 'wrap', ...style}}>
      {Array.from(text).map((ch, i) => {
        const p = ss((f - at - i * stagger) / dur);
        return (
          <span key={i} style={{
            display: 'inline-block',
            transform: `translateY(${(1 - p) * from}px)`,
            opacity: clamp01(p * 1.6),
            clipPath: 'inset(-20% -10% -8% -10%)',
            whiteSpace: 'pre',
          }}>{ch}</span>
        );
      })}
    </div>
  );
};

/* 块级揭示（整行上滑遮罩） */
export const MaskRise: React.FC<{at: number; dur?: number; y?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({at, dur = 30, y = 60, style, children}) => {
  const f = useCurrentFrame();
  const p = ss((f - at) / dur);
  return (
    <div style={{
      ...style,
      opacity: clamp01(p * 1.8),
      transform: `translateY(${(1 - p) * y}px)`,
    }}>
      {children}
    </div>
  );
};

/* ---------- 图表基元 ---------- */
// 平滑描边折线（含生长光点）
export const SmoothLine: React.FC<{
  d: string; color: string; width?: number; draw: number; len: number;
  dotAt?: {x: number; y: number; glow?: boolean};
}> = ({d, color, width = 5, draw, len, dotAt}) => {
  const f = useCurrentFrame();
  return (
    <>
      <path d={d} fill="none" stroke={color} strokeWidth={width}
        strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray={`${len * draw} ${len * draw + 30}`} />
      {dotAt ? (
        <g opacity={draw > 0.02 && draw < 0.99 ? 1 : 0}>
          <circle cx={dotAt.x} cy={dotAt.y} r={16 + snz(f / 30, 5) * 3} fill={color} opacity={0.22} />
          <circle cx={dotAt.x} cy={dotAt.y} r={8} fill={color} />
        </g>
      ) : null}
    </>
  );
};

// 平滑生长柱
export const GrowBar: React.FC<{p: number; w: number | string; h: string; color: string; style?: React.CSSProperties}> = ({p, w, h, color, style}) => (
  <div style={{width: w, height: h, display: 'flex', alignItems: 'flex-end', ...style}}>
    <div style={{width: '100%', height: `calc(${h} * ${clamp01(p)})`, backgroundColor: color, borderRadius: 3, transition: 'none'}} />
  </div>
);

// 环形进度扫出
export const Ring: React.FC<{size: number; pct: number; sweep: number; color: string; width?: number; track?: string; children?: React.ReactNode}> = ({size, pct, sweep, color, width = 22, track = 'rgba(255,255,255,0.14)', children}) => {
  const r = size / 2 - width;
  return (
    <div style={{position: 'relative', width: size, height: size}}>
      <svg width={size} height={size} style={{position: 'absolute', inset: 0}}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={width} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={width}
          strokeDasharray={2 * Math.PI * r}
          strokeDashoffset={2 * Math.PI * r * (1 - clamp01(sweep) * pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} strokeLinecap="round" />
      </svg>
      <div style={{position: 'absolute', inset: width + 8, borderRadius: '50%', overflow: 'hidden'}}>{children}</div>
    </div>
  );
};

/* ---------- 图像：Ken Burns + 调色 + 可选羽化 ---------- */
export const KenImg: React.FC<{
  src: string; at: number; dur?: number;
  zoom?: [number, number]; pan?: [number, number, number, number];
  grade?: string; mask?: string; style?: React.CSSProperties; opacity?: number;
}> = ({src, at, dur = 400, zoom = [1.06, 1.14], pan = [0, 0, -30, -20], grade = 'saturate(0.95) contrast(1.08)', mask, style, opacity = 1}) => {
  const f = useCurrentFrame();
  const t = ss((f - at) / dur);
  return (
    <Img
      src={staticFile(src)}
      style={{
        width: '100%', height: '100%', objectFit: 'cover',
        transform: `scale(${lerp(zoom[0], zoom[1], t)}) translate(${lerp(pan[0], pan[2], t)}px, ${lerp(pan[1], pan[3], t)}px)`,
        filter: grade,
        maskImage: mask,
        WebkitMaskImage: mask,
        opacity,
        ...style,
      }}
    />
  );
};

/* ---------- 字幕（平滑弹簧感，无阶梯） ---------- */
export const Sub: React.FC<{subs: [number, number, string][]; bottom?: number; size?: number}> = ({subs, bottom = 44, size = 45}) => {
  const f = useCurrentFrame();
  const active = subs.filter(([t0, t1]) => f >= t0 - 10 && f < t1 + 8);
  return (
    <>
      {active.map(([t0, t1, text], idx) => {
        const pin = ss((f - t0) / 12);
        const pout = ss((f - (t1 - 10)) / 10);
        const op = clamp01(pin) * (1 - pout);
        if (op <= 0.01) return null;
        return (
          <div key={idx} style={{
            position: 'absolute', left: 0, right: 0, bottom, zIndex: 85,
            display: 'flex', justifyContent: 'center',
            opacity: op,
            transform: `translateY(${(1 - pin) * 22 - pout * 12}px)`,
            pointerEvents: 'none',
          }}>
            <div style={{
              backgroundColor: 'rgba(6,6,8,0.55)',
              padding: '10px 34px', borderRadius: 8,
              backdropFilter: 'blur(6px)',
              fontFamily: '"Microsoft YaHei","微软雅黑",sans-serif',
              fontSize: size, fontWeight: 700, color: '#fff', letterSpacing: 2.5,
              textShadow: '0 0 8px rgba(0,0,0,0.9), 0 2px 3px #000',
              WebkitTextStroke: '0.7px rgba(0,0,0,0.9)',
              whiteSpace: 'nowrap',
            }}>
              {text}
            </div>
          </div>
        );
      })}
    </>
  );
};

/* ---------- 常用字体 ---------- */
export const F_HEAD = '"STZhongsong","华文中宋","STSong","SimSun",serif';
export const F_BODY = '"SimSun","NSimSun",serif';
export const F_YH = '"Microsoft YaHei","微软雅黑",sans-serif';
export const F_HEI = '"SimHei","黑体","Microsoft YaHei",sans-serif';
export const F_KAI = '"STKaiti","楷体","KaiTi",serif';
export const GREEN = '#b8e63c';
export const CHALK = 'rgba(232,232,226,0.78)';

/* 半调网点覆盖（贴图材质感） */
export const Halftone: React.FC<{size?: number; opacity?: number; ink?: string}> = ({size = 5, opacity = 0.5, ink = 'rgba(18,14,8,0.6)'}) => (
  <AbsoluteFill style={{
    pointerEvents: 'none',
    backgroundImage: `radial-gradient(circle, ${ink} 1.05px, transparent 1.3px)`,
    backgroundSize: `${size}px ${size}px`,
    mixBlendMode: 'multiply',
    opacity,
  }} />
);
