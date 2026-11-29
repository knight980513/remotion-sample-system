import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, nz, snz, backOut} from '../repl/kit';

/* ============================================================
   kit2.tsx — 复刻视频2 共享套件
   做旧黑板背景 / 双风格字幕 / VW logo / 思考涂鸦泡 / 荧绿图标集
   ============================================================ */

/* ---------- 本地像素块字体 ---------- */
const FONT_CSS = `@font-face{font-family:"ZCOOL QingKe HuangYou";src:url("${staticFile(
  'fonts/ZCOOLQingKeHuangYou-Regular.ttf'
)}") format("truetype");font-display:swap}`;

export const FontInjector: React.FC = () => <style>{FONT_CSS}</style>;

export const F_PIXEL = '"ZCOOL QingKe HuangYou","SimHei","Microsoft YaHei",sans-serif';
export const F_UI = '"Microsoft YaHei","微软雅黑",sans-serif';
export const LIME = '#c6f21e';

const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='240' height='240' filter='url(%23n)' opacity='0.5'/></svg>")`;

/* ---------- 做旧黑板/水泥背景（复刻 阿Test 系列底） ---------- */
export const GrungeBg: React.FC<{base?: string; cloud?: number; seed?: number}> = ({
  base = '#141414',
  cloud = 0.1,
  seed = 3,
}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: base, overflow: 'hidden'}}>
      <svg width="100%" height="100%" style={{position: 'absolute', opacity: cloud, mixBlendMode: 'screen'}}>
        <filter id={`grunge-cloud-${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="4" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.75  0 0 0 0 0.75  0 0 0 0 0.73  0 0 0 0.6 0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grunge-cloud-${seed})`} />
      </svg>
      {/* 划痕 */}
      <svg width="100%" height="100%" style={{position: 'absolute'}} viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        <g stroke="rgba(255,255,255,0.07)" fill="none">
          <path d="M -20 180 Q 300 140 620 190 T 1300 150" strokeWidth="1.4" opacity={0.5 + nz(seed) * 0.3} />
          <path d="M 1500 -20 Q 1560 260 1450 520 T 1600 1100" strokeWidth="1.1" opacity={0.4 + nz(seed + 2) * 0.3} />
          <path d="M 200 1100 Q 420 900 380 700 T 470 380" strokeWidth="1.2" opacity={0.35 + nz(seed + 5) * 0.3} />
          <path d="M 1100 1060 Q 1250 940 1230 780" strokeWidth="1" opacity={0.4 + nz(seed + 7) * 0.3} />
        </g>
        <g stroke="rgba(0,0,0,0.35)" fill="none">
          <path d="M -30 620 Q 260 600 520 640 T 1100 600" strokeWidth="2" opacity="0.5" />
          <path d="M 1700 200 Q 1780 420 1720 640" strokeWidth="1.6" opacity="0.5" />
        </g>
        <g transform={`translate(${snz(f / 700, seed) * 14}px, ${snz(f / 800, seed + 4) * 10}px)`} opacity="0.55">
          <path d="M 80 60 l 46 34 l -14 10 l 40 30" stroke="rgba(255,255,255,0.10)" strokeWidth="2" fill="none" />
          <rect x="60" y="40" width="70" height="70" stroke="rgba(255,255,255,0.07)" strokeWidth="1.4" fill="none" />
          <rect x="1780" y="860" width="90" height="90" stroke="rgba(255,255,255,0.07)" strokeWidth="1.4" fill="none" />
        </g>
      </svg>
      <AbsoluteFill
        style={{
          opacity: 0.16,
          mixBlendMode: 'overlay',
          backgroundImage: NOISE,
          backgroundSize: '240px 240px',
          transform: `translate(${(nz(Math.floor(f / 2)) - 0.5) * 8}px, ${(nz(Math.floor(f / 2) + 40) - 0.5) * 8}px)`,
        }}
      />
      <AbsoluteFill style={{background: 'radial-gradient(130% 115% at 50% 42%, transparent 52%, rgba(0,0,0,0.52) 100%)'}} />
    </AbsoluteFill>
  );
};

/* ---------- 字幕：黄字黑底框（TRT 风） ---------- */
export type SubEntry = [number, number, string];
export const SubY: React.FC<{subs: SubEntry[]; bottom?: number; size?: number}> = ({subs, bottom = 56, size = 46}) => {
  const f = useCurrentFrame();
  return (
    <>
      {subs.map(([t0, t1, text], i) => {
        if (f < t0 || f > t1) return null;
        const pin = ss((f - t0) / 10);
        const pout = ss((f - (t1 - 8)) / 8);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom,
              zIndex: 85,
              display: 'flex',
              justifyContent: 'center',
              opacity: clamp01(pin) * (1 - pout),
              transform: `translateY(${(1 - pin) * 18}px)`,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                backgroundColor: 'rgba(0,0,0,0.92)',
                padding: '10px 26px',
                fontFamily: F_UI,
                fontSize: size,
                fontWeight: 800,
                color: '#f6c916',
                letterSpacing: 2,
                whiteSpace: 'nowrap',
                lineHeight: 1.35,
              }}
            >
              {text}
            </div>
          </div>
        );
      })}
    </>
  );
};

/* ---------- 字幕：白字描边（阿Test 风） ---------- */
export const SubW: React.FC<{subs: SubEntry[]; bottom?: number; size?: number}> = ({subs, bottom = 62, size = 54}) => {
  const f = useCurrentFrame();
  return (
    <>
      {subs.map(([t0, t1, text], i) => {
        if (f < t0 - 8 || f > t1 + 8) return null;
        const pin = ss((f - t0) / 10);
        const pout = ss((f - (t1 - 8)) / 8);
        const op = clamp01(pin) * (1 - pout);
        if (op <= 0.01) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom,
              zIndex: 85,
              display: 'flex',
              justifyContent: 'center',
              opacity: op,
              transform: `translateY(${(1 - pin) * 20 - pout * 12}px)`,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                fontFamily: F_UI,
                fontSize: size,
                fontWeight: 900,
                color: '#fff',
                letterSpacing: 3,
                whiteSpace: 'nowrap',
                textShadow:
                  '0 0 10px rgba(0,0,0,0.95), 2px 2px 0 #000, -2px 2px 0 #000, 2px -2px 0 #000, -2px -2px 0 #000, 0 4px 8px rgba(0,0,0,0.8)',
                WebkitTextStroke: '1px rgba(0,0,0,0.85)',
              }}
            >
              {text}
            </div>
          </div>
        );
      })}
    </>
  );
};

/* ---------- 水印：阿Test 正经比比 ---------- */
export const Wm: React.FC<{opacity?: number}> = ({opacity = 1}) => (
  <div style={{position: 'absolute', left: 44, top: 30, zIndex: 86, opacity, fontFamily: F_PIXEL, color: '#e9e9e6', textShadow: '2px 3px 0 rgba(0,0,0,0.75)'}}>
    <div style={{fontSize: 62, letterSpacing: 4, lineHeight: 1}}>阿Test</div>
    <div style={{fontSize: 36, letterSpacing: 10, marginTop: 8, marginLeft: 6}}>正经比比</div>
  </div>
);

/* ---------- VW 标志 ---------- */
export const VWLogo: React.FC<{size: number; color: string; ringOnly?: boolean; fill?: string; style?: React.CSSProperties}> = ({
  size,
  color,
  ringOnly = false,
  fill = 'transparent',
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={style}>
    <circle cx="50" cy="50" r="45" fill={fill} stroke={color} strokeWidth={ringOnly ? 4.5 : 4} />
    <text x="50" y="47" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize="30" fill={color}>
      V
    </text>
    <text x="50" y="80" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize="34" fill={color}>
      W
    </text>
  </svg>
);

/* ---------- 思考涂鸦泡（半调网点 + 乱线，沿路径从小飞大） ---------- */
export const ThoughtCloud: React.FC<{
  at: number;
  from: [number, number];
  to: [number, number];
  size?: number;
  seed?: number;
  dur?: number;
}> = ({at, from, to, size = 230, seed = 0, dur = 26}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  const p = ss(Math.min(1, t / dur));
  const pop = backOut(Math.min(1, t / dur), 2.1);
  const x = lerp(from[0], to[0], p);
  const y = lerp(from[1], to[1], p);
  const rot = lerp(-18, 0, p) + snz(t / 26, seed) * 4;
  const bob = Math.sin((f + seed * 20) / 20) * 4;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: size,
        height: size * 0.82,
        transform: `translate(-50%,-50%) scale(${lerp(0.12, 1, pop)}) rotate(${rot}deg) translateY(${bob}px)`,
        opacity: clamp01(t / 4),
        zIndex: 30,
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 260 214">
        <defs>
          <pattern id={`ht-${seed}`} width="7.5" height="7.5" patternUnits="userSpaceOnUse">
            <circle cx="2.2" cy="2.2" r="2" fill="#f2f2ef" />
          </pattern>
        </defs>
        <g fill={`url(#ht-${seed})`}>
          <circle cx="148" cy="88" r="64" />
          <circle cx="84" cy="64" r="42" />
          <circle cx="196" cy="58" r="38" />
          <circle cx="118" cy="146" r="36" />
          <circle cx="186" cy="134" r="40" />
          <circle cx="60" cy="116" r="26" />
        </g>
        <g stroke="#101010" strokeWidth="8" fill="none" strokeLinecap="round">
          <path d="M 116 98 Q 132 48 176 64 Q 216 80 194 110 Q 172 136 140 116 Q 112 96 150 76 Q 190 60 200 96" />
          <path d="M 96 124 Q 124 146 158 132" strokeWidth="6" />
        </g>
        <g stroke="#101010" strokeWidth="5" strokeLinecap="round">
          <path d="M 232 34 l 14 -12 M 238 96 l 18 2 M 30 152 l -14 10" />
        </g>
        <g fill="#101010">
          <circle cx="34" cy="186" r="9" />
          <circle cx="16" cy="204" r="5" />
        </g>
      </svg>
    </div>
  );
};

/* ---------- 荧绿图标集（S5 信息板） ---------- */
export type LimeIconName =
  | 'bolt'
  | 'home'
  | 'nuke'
  | 'shield'
  | 'dam'
  | 'year'
  | 'yuan'
  | 'crane'
  | 'solar'
  | 'area'
  | 'wind';

export const LimeIcon: React.FC<{name: LimeIconName; size?: number}> = ({name, size = 92}) => {
  const c = LIME;
  const glyphs: Record<LimeIconName, React.ReactNode> = {
    bolt: (
      <g fill={c}>
        <rect x="24" y="30" width="52" height="48" rx="6" />
        <rect x="30" y="18" width="9" height="12" rx="3" />
        <rect x="46" y="18" width="9" height="12" rx="3" />
        <rect x="62" y="18" width="9" height="12" rx="3" />
        <path d="M 56 36 L 40 58 L 50 58 L 44 74 L 62 52 L 51 52 Z" fill="#101408" />
        <rect x="18" y="82" width="64" height="6" rx="3" />
      </g>
    ),
    home: (
      <g fill="none" stroke={c} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 22 46 L 50 22 L 78 46" />
        <path d="M 30 44 L 30 74 L 70 74 L 70 44" />
        <path d="M 50 74 Q 50 88 66 88 Q 82 88 82 74" strokeWidth="7" />
        <rect x="76" y="70" width="14" height="10" rx="3" fill={c} stroke="none" />
      </g>
    ),
    nuke: (
      <g fill="none" stroke={c} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 20 48 L 50 22 L 80 48" />
        <path d="M 28 46 L 28 76 L 72 76 L 72 46" />
        <path d="M 44 40 Q 52 30 58 40 Q 62 48 54 52 Q 46 55 44 40 Z" fill={c} stroke="none" />
        <path d="M 24 80 L 76 32" strokeWidth="9" />
      </g>
    ),
    shield: (
      <g>
        <path d="M 50 16 L 80 28 Q 80 62 50 84 Q 20 62 20 28 Z" fill={c} />
        <path d="M 36 48 L 47 60 L 66 38" stroke="#101408" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    dam: (
      <g fill={c}>
        <path d="M 30 20 L 44 20 L 44 82 L 30 82 Z" />
        <path d="M 44 30 Q 62 30 74 38 Q 62 44 44 44 Z" opacity="0.9" />
        <path d="M 12 64 Q 22 56 32 64 Q 42 72 52 64 Q 62 56 72 64 L 72 72 Q 62 64 52 72 Q 42 80 32 72 Q 22 64 12 72 Z" />
        <path d="M 12 80 Q 22 72 32 80 Q 42 88 52 80 Q 62 72 72 80 L 72 86 Q 62 78 52 86 Q 42 94 32 86 Q 22 78 12 86 Z" opacity="0.85" />
      </g>
    ),
    year: (
      <g>
        <circle cx="50" cy="52" r="32" fill={c} />
        <path d="M 56 30 L 38 56 L 49 56 L 44 74 L 62 48 L 51 48 Z" fill="#101408" />
        <path d="M 30 78 Q 50 94 70 78" stroke={c} strokeWidth="7" fill="none" strokeLinecap="round" />
      </g>
    ),
    yuan: (
      <g fill="none" stroke={c} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 36 22 L 50 44 L 64 22" />
        <path d="M 50 44 L 50 62 M 38 50 L 62 50" />
        <path d="M 18 70 Q 40 60 58 66 Q 74 72 82 82 L 60 88 Q 40 92 24 84 Z" fill={c} stroke="none" />
      </g>
    ),
    crane: (
      <g fill={c}>
        <rect x="46" y="18" width="8" height="64" />
        <rect x="18" y="18" width="64" height="8" />
        <path d="M 18 18 L 50 34 L 82 18 L 82 26 L 50 42 L 18 26 Z" />
        <rect x="66" y="26" width="4" height="18" />
        <rect x="56" y="44" width="24" height="16" rx="2" />
        <path d="M 34 82 L 58 82 L 66 90 L 26 90 Z" />
      </g>
    ),
    solar: (
      <g>
        <path d="M 24 26 L 76 26 L 68 62 L 32 62 Z" fill={c} />
        <path d="M 36 26 L 32 62 M 50 26 L 50 62 M 64 26 L 68 62 M 28 44 L 72 44" stroke="#101408" strokeWidth="5" />
        <rect x="46" y="62" width="8" height="20" fill={c} />
        <rect x="34" y="80" width="32" height="7" rx="3" fill={c} />
      </g>
    ),
    area: (
      <g fill="none" stroke={c} strokeWidth="7" strokeDasharray="12 8">
        <rect x="22" y="22" width="56" height="56" />
      </g>
    ),
    wind: (
      <g fill={c}>
        <circle cx="50" cy="50" r="8" />
        <path d="M 50 46 L 50 12 L 60 22 Z" />
        <path d="M 54 54 L 84 70 L 70 76 Z" />
        <path d="M 46 54 L 18 72 L 32 78 Z" />
        <rect x="46" y="56" width="8" height="34" rx="3" />
      </g>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{filter: `drop-shadow(0 0 14px rgba(198,242,30,0.35))`}}>
      {glyphs[name]}
    </svg>
  );
};

/* ---------- 交叉溶解窗口 ---------- */
export const fadeWin = (f: number, a: number, b: number, pad = 24) => ss((f - a) / pad) * ss((b - f) / pad);
