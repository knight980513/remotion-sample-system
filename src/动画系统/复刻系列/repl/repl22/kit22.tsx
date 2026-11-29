/**
 * Repl22 公共组件库 —— 「医学边界 / 阿Test」拼贴科普风
 *
 * 复刻两组 B 站科普视频的公共效果：
 *  - 暗色网格背景（白细线 + 红/蓝色散副线 + 模糊烟雾团漂移）
 *  - 右上角「医学边界 bilibili」水印
 *  - 底部黑描边白字字幕（整句切换，带轻微弹入）
 *  - 底部蓝色分段播放进度条
 *  - 白光晕抠图元素（spring 弹入 + 呼吸浮动）
 *  - 蓝色节点图（胶囊/圆形节点 + 白色连线 draw-on + 斜体边标签）
 *  - 逐字打字机文本（蓝色斜体引号词）
 *  - 版画剪影人像（撕纸白边 + 白辉光）
 */
import React, {useId} from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { 本地字体 } from "../../../../字体/本地字体";

const notoFamily = 本地字体('Noto Sans SC', 'fonts/NotoSansSC-Variable.ttf', { weight: '100 900' });

export const F_SANS = `"${notoFamily}","Microsoft YaHei","微软雅黑",sans-serif`;

// ---------- 工具 ----------
/** 确定性伪随机（0..1） */
export const rand = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
/** [a,b) 区间线性进度 0..1 */
export const seg = (f: number, a: number, b: number): number =>
  clamp01((f - a) / (b - a));

/** 二次贝塞尔取点（电线火花沿线移动用） */
export const qPoint = (
  t: number,
  p0: [number, number],
  c: [number, number],
  p1: [number, number],
): [number, number] => {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
    u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1],
  ];
};

// ---------- 背景 ----------
const BLUR_BLOB_ABS: React.CSSProperties = {
  position: 'absolute',
  borderRadius: '50%',
  filter: 'blur(70px)',
};

/** 漂移的模糊色团，模拟背景视频虚焦画面 */
export const DriftBlobs: React.FC<{
  blobs: Array<{
    color: string;
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    seed: number;
    amp?: number;
    speed?: number;
  }>;
}> = ({blobs}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {blobs.map((b, i) => {
        const sp = b.speed ?? 0.011;
        const amp = b.amp ?? 60;
        const x = b.cx + Math.sin(f * sp + b.seed * 7.3) * amp;
        const y = b.cy + Math.cos(f * sp * 0.8 + b.seed * 3.1) * amp * 0.6;
        return (
          <div
            key={i}
            style={{
              ...BLUR_BLOB_ABS,
              background: b.color,
              width: b.rx,
              height: b.ry,
              left: x - b.rx / 2,
              top: y - b.ry / 2,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** 白细线方格网格 + 红/蓝色散副线（医学边界标志性背景） */
export const GridLines: React.FC<{
  cell?: number;
  color?: string;
  opacity?: number;
  chroma?: boolean;
}> = ({cell = 62, color = '#ffffff', opacity = 0.13, chroma = true}) => {
  const id = `g22-${cell}-${Math.round(opacity * 1000)}`;
  const line = (stroke: string, dx: number, dy: number, key: string) => (
    <svg
      key={key}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        transform: `translate(${dx}px, ${dy}px)`,
      }}
    >
      <defs>
        <pattern id={`${id}-${key}`} width={cell} height={cell} patternUnits="userSpaceOnUse">
          <path
            d={`M ${cell} 0 L 0 0 0 ${cell}`}
            fill="none"
            stroke={stroke}
            strokeWidth={1.4}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id}-${key})`} />
    </svg>
  );
  return (
    <AbsoluteFill style={{opacity}}>
      {chroma && line('rgba(255,70,70,0.35)', 2, 0, 'r')}
      {chroma && line('rgba(80,140,255,0.3)', -2, 0, 'b')}
      {line(color, 0, 0, 'w')}
    </AbsoluteFill>
  );
};

// ---------- 水印 / 字幕 / 进度条 ----------
/** 右上角「医学边界 bilibili」水印 */
export const Watermark: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      top: 34,
      right: 46,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      fontFamily: F_SANS,
      color: '#fff',
      opacity: 0.92,
      textShadow: '0 1px 4px rgba(0,0,0,0.6)',
    }}
  >
    <span style={{fontSize: 32, fontWeight: 700, letterSpacing: 2}}>医学边界</span>
    {/* bilibili 小电视图标 */}
    <svg width="46" height="40" viewBox="0 0 46 40">
      <rect x="3" y="10" width="40" height="26" rx="7" fill="none" stroke="#fff" strokeWidth="3.4" />
      <path d="M12 3 L19 10 M34 3 L27 10" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <rect x="13" y="18" width="4.6" height="9" rx="2.3" fill="#fff" />
      <rect x="28.4" y="18" width="4.6" height="9" rx="2.3" fill="#fff" />
    </svg>
    <span style={{fontSize: 34, fontWeight: 900, fontStyle: 'italic', letterSpacing: 1}}>
      bilibili
    </span>
  </div>
);

const SUB_STYLE_BASE: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 26,
  textAlign: 'center',
  fontFamily: F_SANS,
  fontWeight: 900,
  color: '#fff',
  fontSize: 64,
  letterSpacing: 3,
  WebkitTextStrokeWidth: 10,
  WebkitTextStrokeColor: '#000',
  paintOrder: 'stroke fill',
  textShadow: '0 4px 10px rgba(0,0,0,0.55)',
};

/** 底部字幕：subs = [起始帧, 结束帧, 文本]，切换时轻微弹入 */
export const Subtitles: React.FC<{
  subs: Array<[number, number, string]>;
  size?: number;
  bottom?: number;
}> = ({subs, size = 64, bottom = 26}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <>
      {subs.map(([a, b, text], i) => {
        if (f < a || f >= b) {
          return null;
        }
        const pop = spring({
          frame: f - a,
          fps,
          config: {damping: 14, stiffness: 160, mass: 0.5},
        });
        return (
          <div
            key={i}
            style={{
              ...SUB_STYLE_BASE,
              bottom,
              fontSize: size,
              transform: `scale(${0.94 + pop * 0.06})`,
              opacity: interpolate(f - a, [0, 3], [0, 1], {extrapolateRight: 'clamp'}),
            }}
          >
            {text}
          </div>
        );
      })}
    </>
  );
};

/** 底部蓝色分段播放进度条（复刻录屏中播放器进度条观感） */
export const ProgressBar: React.FC = () => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const p = clamp01(f / durationInFrames);
  const segs = [0.0, 0.18, 0.36, 0.52, 0.7, 0.86, 1.0];
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 10,
        height: 5,
        display: 'flex',
        gap: 6,
        padding: '0 8px',
      }}
    >
      {segs.slice(0, -1).map((a, i) => {
        const b = segs[i + 1] - 0.006;
        const fill = clamp01((p - a) / (b - a));
        return (
          <div key={i} style={{flex: b - a, position: 'relative', overflow: 'hidden'}}>
            <div style={{position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.16)'}} />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transformOrigin: 'left',
                transform: `scaleX(${fill})`,
                background: '#2e8fe8',
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

/** 左下角素材来源小字 */
export const SourceCredit: React.FC<{text: string}> = ({text}) => (
  <div
    style={{
      position: 'absolute',
      left: 18,
      bottom: 20,
      fontFamily: F_SANS,
      fontSize: 17,
      fontWeight: 700,
      color: 'rgba(255,255,255,0.55)',
      letterSpacing: 1,
    }}
  >
    {text}
  </div>
);

// ---------- 抠图白辉光元素 ----------
/** 白光晕容器：spring 弹入 + 呼吸浮动 */
export const GlowItem: React.FC<{
  at: number;
  x: number;
  y: number;
  w: number;
  glow?: number;
  float?: number;
  children: React.ReactNode;
}> = ({at, x, y, w, glow = 26, float = 7, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({
    frame: f - at,
    fps,
    config: {damping: 11, stiffness: 110, mass: 0.7},
  });
  const bob = Math.sin(f * 0.055) * float;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        transform: `scale(${0.72 + pop * 0.28}) translateY(${bob}px)`,
        opacity: interpolate(f - at, [0, 6], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        filter: `drop-shadow(0 0 ${glow}px rgba(255,255,255,0.95)) drop-shadow(0 0 ${glow * 2.2}px rgba(255,255,255,0.45))`,
      }}
    >
      {children}
    </div>
  );
};

// ---------- 代码内图像处理组件 ----------
// 素材只存原始矩形裁切（相当于下载的原图），抠像 / 键控 / 边缘处理全部在渲染时代码完成，
// 未来替换任何图片只需调整阈值参数。

/** 亮度键控抠图：亮主体压深色背景（明信片 / 文献 / 版画纸片）。lo/hi 为亮度阈值（0-255）
 *  invert=true 反向键控：保留暗主体、抠掉亮背景（如亮天空前的铁塔剪影）；tint 可整体着色 */
export const LumaKeyImage: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lo?: number;
  hi?: number;
  feather?: number;
  shadow?: boolean;
  invert?: boolean;
  tint?: string;
}> = ({src, x, y, w, h, lo = 50, hi = 92, feather = 1.6, shadow = true, invert = false, tint}) => {
  const fid = 'lk' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const s = 1 / (hi - lo);
  const ii = -lo / (255 * (hi - lo));
  const alphaRow = invert
    ? `${(-s * 0.2126).toFixed(6)} ${(-s * 0.7152).toFixed(6)} ${(-s * 0.0722).toFixed(6)} 0 ${(1 + ii).toFixed(6)}`
    : `${(s * 0.2126).toFixed(6)} ${(s * 0.7152).toFixed(6)} ${(s * 0.0722).toFixed(6)} 0 ${ii.toFixed(6)}`;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h}}>
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <filter id={fid} x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${alphaRow}`}
            result="k"
          />
          {tint && (
            <feColorMatrix
              in="k"
              type="matrix"
              values={`0 0 0 0 ${parseInt(tint.slice(1, 3), 16) / 255}  0 0 0 0 ${parseInt(tint.slice(3, 5), 16) / 255}  0 0 0 0 ${parseInt(tint.slice(5, 7), 16) / 255}  0 0 0 1 0`}
              result="t"
            />
          )}
          <feGaussianBlur in={tint ? 't' : 'k'} stdDeviation={feather} result="soft" />
          <feComposite in={tint ? 't' : 'k'} in2="soft" operator="in" />
        </filter>
      </svg>
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: `url(#${fid})${shadow ? ' drop-shadow(0 20px 44px rgba(0,0,0,0.55))' : ''}`,
        }}
      />
    </div>
  );
};

/** screen 混合抠像：深色背景上的人像 / 实物。色阶压暗把背景推到纯黑，
 *  screen 混合让背景消失、主体与烘焙辉光自然保留 */
export const ScreenCutout: React.FC<{
  src: string;
  x?: number;
  y?: number;
  w: number;
  h: number;
  crush?: number;
  gain?: number;
  fit?: 'cover' | 'contain';
}> = ({src, x = 0, y = 0, w, h, crush = 24, gain = 1.2, fit = 'cover'}) => {
  const fid = 'sc' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const o = (-crush / 255).toFixed(6);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        WebkitMaskImage: 'radial-gradient(ellipse at center, black 84%, transparent 100%)',
        maskImage: 'radial-gradient(ellipse at center, black 84%, transparent 100%)',
      }}
    >
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <filter id={fid} colorInterpolationFilters="sRGB">
          {/* RGB 色阶：out = in * gain - crush/255 */}
          <feColorMatrix
            type="matrix"
            values={`${gain} 0 0 0 ${o} 0 ${gain} 0 0 ${o} 0 0 ${gain} 0 ${o} 0 0 0 1 0`}
          />
        </filter>
      </svg>
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: fit,
          filter: `url(#${fid})`,
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
};

/** 纸面贴纸：矩形原始裁切 + 软边融合（贴在同一张纸面上，如胶带 / 字块 / 舞台层） */
export const PaperSticker: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  soft?: number; // 边缘渐隐比例 0-0.5
  rotate?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({src, x, y, w, h, soft = 0.07, rotate = 0, style, children}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      transform: rotate ? `rotate(${rotate}deg)` : undefined,
      WebkitMaskImage: `radial-gradient(ellipse 100% 100% at center, black ${100 - soft * 100}%, transparent 100%)`,
      maskImage: `radial-gradient(ellipse 100% 100% at center, black ${100 - soft * 100}%, transparent 100%)`,
      ...style,
    }}
  >
    <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    {children}
  </div>
);

// ---------- 蓝色节点图 ----------
export const NODE_BLUE = '#1f7ae0';

/** 蓝色胶囊节点，spring 弹入 */
export const NodePill: React.FC<{
  at: number;
  x: number;
  y: number;
  label: string;
  size?: number;
  color?: string;
  textColor?: string;
}> = ({at, x, y, label, size = 44, color = NODE_BLUE, textColor = '#fff'}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({
    frame: f - at,
    fps,
    config: {damping: 10, stiffness: 130, mass: 0.6},
  });
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${pop})`,
        background: `linear-gradient(180deg, #3f95f2, ${color})`,
        color: textColor,
        fontFamily: F_SANS,
        fontWeight: 900,
        fontSize: size * 0.62,
        letterSpacing: 2,
        padding: `${size * 0.28}px ${size * 0.55}px`,
        borderRadius: 999,
        boxShadow: '0 6px 18px rgba(0,40,90,0.45)',
        whiteSpace: 'nowrap',
        opacity: interpolate(f - at, [0, 4], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      }}
    >
      {label}
    </div>
  );
};

/** 蓝色圆形节点，spring 弹入 */
export const NodeCircle: React.FC<{
  at: number;
  x: number;
  y: number;
  label: string;
  r?: number;
}> = ({at, x, y, label, r = 78}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({
    frame: f - at,
    fps,
    config: {damping: 10, stiffness: 120, mass: 0.65},
  });
  return (
    <div
      style={{
        position: 'absolute',
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `scale(${pop})`,
        background: `radial-gradient(circle at 35% 30%, #4fa2f5, ${NODE_BLUE} 70%)`,
        borderRadius: '50%',
        color: '#fff',
        fontFamily: F_SANS,
        fontWeight: 900,
        fontSize: r * 0.42,
        letterSpacing: 3,
        boxShadow: '0 8px 24px rgba(0,40,90,0.5)',
        opacity: interpolate(f - at, [0, 4], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      }}
    >
      {label}
    </div>
  );
};

/** 白色连线 draw-on，端点小白点，progress 0..1 */
export const DrawEdge: React.FC<{
  at: number;
  dur?: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  width?: number;
}> = ({at, dur = 26, x1, y1, x2, y2, color = '#fff', width = 3.4}) => {
  const f = useCurrentFrame();
  const p = seg(f, at, at + dur);
  const len = Math.hypot(x2 - x1, y2 - y1);
  return (
    <svg
      style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
      width="1920"
      height="1080"
      viewBox="0 0 1920 1080"
    >
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - p)}
      />
      {p > 0 && <circle cx={x1} cy={y1} r={5.5} fill={color} />}
      {p > 0.97 && <circle cx={x2} cy={y2} r={5.5} fill={color} />}
    </svg>
  );
};

/** 连线上的斜体小标签（如「水解」「氧化」） */
export const EdgeLabel: React.FC<{
  at: number;
  x: number;
  y: number;
  text: string;
  rot?: number;
}> = ({at, x, y, text, rot = 0}) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%,-50%) rotate(${rot}deg)`,
        fontFamily: F_SANS,
        fontStyle: 'italic',
        fontWeight: 700,
        fontSize: 27,
        color: 'rgba(255,255,255,0.92)',
        opacity: interpolate(f - at, [0, 8], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        textShadow: '0 1px 6px rgba(0,0,0,0.6)',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

// ---------- 打字机文本 ----------
/** 逐字打字机：from 起每 step 帧出现一个字 */
export const TypingText: React.FC<{
  at: number;
  step?: number;
  text: string;
  style?: React.CSSProperties;
}> = ({at, step = 4, text, style}) => {
  const f = useCurrentFrame();
  if (f < at) {
    return null;
  }
  const n = Math.min(text.length, Math.floor((f - at) / step) + 1);
  return <div style={{...style, whiteSpace: 'pre-wrap'}}>{text.slice(0, n)}</div>;
};

// ---------- 版画剪影人像（撕纸白边 + 白辉光） ----------
const BUST_BODY =
  'M56 486 C64 396 108 348 168 330 L172 296 C130 268 116 216 120 168 C124 104 158 58 202 58 C246 58 280 104 284 168 C288 216 274 268 232 296 L236 330 C296 348 340 396 348 486 Z';

const ROUGH_FILTER = (id: string, freq: number, scale: number) => (
  <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves="3" seed="7" result="n" />
    <feDisplacementMap in="SourceGraphic" in2="n" scale={scale} />
  </filter>
);

/** 版画风剪影人像：白色撕纸底 + 深色人像剪影 + 排线阴影，palette 控制色调 */
export const EngravedPortrait: React.FC<{
  w: number;
  seed?: number;
  variant?: 'wig' | 'bald' | 'whitehair';
  paper?: string;
  ink?: string;
  skin?: string;
}> = ({
  w,
  seed = 1,
  variant = 'wig',
  paper = '#f4efe4',
  ink = '#3a3128',
  skin = '#c9b28c',
}) => {
  const fid = `rough22-${seed}`;
  const hatchId = `hatch22-${seed}`;
  const hair =
    variant === 'wig' ? (
      <path
        d="M118 190 C96 120 130 46 202 44 C274 46 308 120 286 190 C296 120 268 74 202 72 C136 74 108 120 118 190 Z M104 200 C88 150 96 96 130 70 C100 110 98 160 112 208 Z M300 200 C316 150 308 96 274 70 C304 110 306 160 292 208 Z"
        fill={ink}
      />
    ) : variant === 'bald' ? (
      <path
        d="M132 130 C142 84 170 62 202 62 C234 62 262 84 272 130 C258 96 234 80 202 80 C170 80 146 96 132 130 Z"
        fill={ink}
      />
    ) : (
      <path
        d="M120 180 C110 110 148 54 202 52 C256 54 294 110 284 180 C288 130 262 84 202 82 C142 84 116 130 120 180 Z M112 210 C104 170 106 130 122 100 C112 140 114 178 120 214 Z M292 210 C300 170 298 130 282 100 C292 140 290 178 284 214 Z"
        fill="#ddd6c8"
      />
    );
  return (
    <svg width={w} viewBox="0 0 404 490" style={{display: 'block'}}>
      <defs>
        {ROUGH_FILTER(fid, 0.028, 10)}
        <pattern id={hatchId} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <rect width="7" height="7" fill="none" />
          <line x1="0" y1="0" x2="0" y2="7" stroke={ink} strokeWidth="1.1" opacity="0.28" />
        </pattern>
        <linearGradient id={`suit22-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={ink} />
          <stop offset="100%" stopColor="#241f1a" />
        </linearGradient>
      </defs>
      <g filter={`url(#${fid})`}>
        {/* 撕纸白底 */}
        <path d={BUST_BODY} transform="translate(202 245) scale(1.075) translate(-202 -245)" fill={paper} />
        {/* 人像 */}
        <g>
          <path d={BUST_BODY} fill={`url(#suit22-${seed})`} />
          <ellipse cx="202" cy="182" rx="80" ry="98" fill={skin} />
          {hair}
          {/* 五官示意刻线 */}
          <g stroke={ink} strokeWidth="2.4" opacity="0.75" fill="none">
            <path d="M164 176 q10 -7 22 0" />
            <path d="M220 176 q10 -7 22 0" />
            <path d="M196 214 q6 5 14 0" />
            <path d="M182 236 q20 12 42 2" />
          </g>
          {variant === 'bald' && (
            <g stroke={ink} strokeWidth="2" opacity="0.7" fill="none">
              <circle cx="168" cy="176" r="15" />
              <circle cx="238" cy="176" r="15" />
              <line x1="183" y1="176" x2="223" y2="176" />
            </g>
          )}
          {/* 排线阴影 */}
          <path d={BUST_BODY} fill={`url(#${hatchId})`} />
        </g>
      </g>
    </svg>
  );
};

/** 撕纸白边版画卡：下载的肖像/版画装进白色撕边纸卡（feTurbulence 位移做撕纸边），代码内完成 */
export const TornPaperImage: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pad?: number;
  disp?: number;
  seed?: number;
  float?: number;
  fit?: 'cover' | 'contain';
  imgPos?: string;
  grade?: string;
}> = ({src, x, y, w, h, pad = 14, disp = 16, seed = 5, float = 6, fit = 'cover', imgPos = 'center', grade}) => {
  const f = useCurrentFrame();
  const fid = 'tp' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const bob = Math.sin(f * 0.05) * float;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        transform: `translateY(${bob}px)`,
        filter: `url(#${fid}) drop-shadow(0 0 30px rgba(255,255,255,0.3)) drop-shadow(0 22px 44px rgba(0,0,0,0.5))`,
      }}
    >
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <filter id={fid} x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={disp} />
        </filter>
      </svg>
      <div style={{position: 'absolute', inset: 0, background: '#efe9dc', padding: pad}}>
        <Img
          src={staticFile(src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: fit,
            objectPosition: imgPos,
            ...(grade ? {filter: grade} : {}),
          }}
        />
      </div>
    </div>
  );
};

/** 半调网点拼贴：照片 → 报纸印刷风（灰阶 + 色阶 + 网点叠印 + 双色调），代码内完成 */
export const HalftoneImage: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot?: number;
  dot?: number;
  tint?: string;
  position?: string;
}> = ({src, x, y, w, h, rot = 0, dot = 5, tint = '#eef0e8', position = 'center'}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      transform: `rotate(${rot}deg)`,
      overflow: 'hidden',
      WebkitMaskImage: 'radial-gradient(ellipse at center, black 88%, transparent 100%)',
      maskImage: 'radial-gradient(ellipse at center, black 88%, transparent 100%)',
      background: '#22262b',
      boxShadow: '6px 8px 0 rgba(60,54,42,0.25)',
    }}
  >
    <Img
      src={staticFile(src)}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: position,
        filter: 'grayscale(1) contrast(1.5) brightness(1.02)',
      }}
    />
    {/* 双色调罩色 */}
    <div style={{position: 'absolute', inset: 0, background: tint, mixBlendMode: 'lighten', opacity: 0.32}} />
    {/* 网点叠印 */}
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'radial-gradient(circle, rgba(18,20,24,0.9) 1px, transparent 1.4px)',
        backgroundSize: `${dot}px ${dot}px`,
        mixBlendMode: 'multiply',
        opacity: 0.5,
      }}
    />
    {/* 底部火光/阴影条 */}
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 10, background: '#241f1c'}} />
  </div>
);

/** 圆形辉光徽章：照片圆裁 + 白圈 + 白辉光（药碗 / 树皮等实物道具） */
export const CircleGlow: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  imgPos?: string;
  grade?: string;
}> = ({src, x, y, w, h, imgPos = 'center', grade}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: '50%',
      overflow: 'hidden',
      border: '5px solid rgba(255,255,255,0.95)',
      boxShadow:
        '0 0 26px rgba(255,255,255,0.9), 0 0 60px rgba(255,255,255,0.45)',
    }}
  >
    <Img
      src={staticFile(src)}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: imgPos,
        ...(grade ? {filter: grade} : {}),
      }}
    />
  </div>
);

/** 实景底图：Ken Burns 缓推 + 代码调色 + 暗角（下载照片当视频底用） */
export const KenImage: React.FC<{
  src: string;
  zoomFrom?: number;
  zoomTo?: number;
  grade?: string;
  vig?: number;
  blur?: number;
  darken?: number;
  style?: React.CSSProperties;
}> = ({src, zoomFrom = 1.0, zoomTo = 1.12, grade, vig = 0.45, blur = 0, darken = 0, style}) => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const z = interpolate(f, [0, durationInFrames], [zoomFrom, zoomTo]);
  const px = Math.sin(f * 0.004) * 18;
  const py = Math.cos(f * 0.003) * 12;
  return (
    <AbsoluteFill style={style}>
      <AbsoluteFill
        style={{
          transform: `scale(${z}) translate(${px}px, ${py}px)`,
          filter: `${grade ?? ''}${blur ? ` blur(${blur}px)` : ''}`,
          overflow: 'hidden',
        }}
      >
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      {darken > 0 && <AbsoluteFill style={{background: `rgba(6,8,10,${darken})`}} />}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at center, transparent ${100 - vig * 90}%, rgba(0,0,0,${vig}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
