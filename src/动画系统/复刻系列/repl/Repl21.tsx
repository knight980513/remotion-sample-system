/**
 * Repl21 —— 复刻21：京海·高启强 影视解说开场（9s）
 *
 * 复刻对象：B 站影视解说视频的开场 9 秒（狂飙·高启强段落），逐层还原以下效果：
 *  1. 深炭灰图纸网格背景，网格自带红/蓝色散副线（持续微抖动，glitch 时错位加大）
 *  2. 右侧人物抠像（rembg 抠图），入场白闪曝光 + 缓慢推近
 *  3. 斜切黑条转场（两段扫屏，-12° 平行四边形，左→右）
 *  4. 铬金属 3D 大标题「京海·高启强」：逐字入场（模糊+RGB分裂+过曝辉光），
 *     每字随机倾斜/错位，左下方向 3D 挤压，常态周期性 glitch 爆发（色散/切片错位/色块）
 *  5. 斜体金属标语「这绝非闲笔」：SVG 置换 + 噪点侵蚀做磨损质感，左下角斜排
 *  6. 红色毛笔竖排「动物本能」：逐字从左侧带墨晕模糊滑入盖章
 *  7. 底部黄色描边字幕（分句切换）、左下角倒计时时间码（12:34 → 12:31）
 *  8. UP 水印（左上/右上/右下）、周期性竖向扫描线、全屏胶片颗粒 + 暗角
 *  9. 结尾硬切剧集画面（慢推近 + 白闪），图层全部让位于素材帧
 *
 * 时间轴（60fps，540 帧 = 9s）与原片对齐：
 *  0.0-0.2s 白闪 / 0.1-1.7s 黑条扫过 / 0.4-3.6s 标题 / 3.5-4.5s 二次黑条
 *  4.2-6.0s 标语 / 6.1-6.8s 空镜 / 6.8-8.2s 红字 / 8.2s 硬切剧集画面
 */
import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { 本地字体 } from "../../../字体/本地字体";

const qingKeFamily = 本地字体('ZCOOL QingKe HuangYou', 'fonts/ZCOOLQingKeHuangYou-Regular.ttf');
const notoFamily = 本地字体('Noto Sans SC', 'fonts/NotoSansSC-Variable.ttf', { weight: '100 900' });
const maShanFamily = 本地字体('Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf');
const monoFamily = 本地字体('Share Tech Mono', 'fonts/ShareTechMono-Regular.ttf');

export const REPL21_DURATION = 540;

// ---------- 时间轴常量（帧） ----------
const FLASH_OUT = 10; // 开场白闪结束
const SWEEP_1: [number, number] = [4, 100]; // 第一段黑条扫屏
const TITLE_IN_START = 26; // 标题开始入场
const TITLE_OUT: [number, number] = [214, 230]; // 标题退场
const SWEEP_2: [number, number] = [208, 272]; // 第二段黑条扫屏
const SLOGAN_IN: [number, number] = [254, 276]; // 标语入场
const SLOGAN_OUT: [number, number] = [354, 368]; // 标语退场
const RED_START = 408; // 红字开始（每字间隔 16 帧）
const RED_CHAR_STEP = 16;
const CUT_FOOTAGE = 492; // 硬切剧集画面

const SUBTITLES: Array<[number, number, string]> = [
  [0, 170, '高启强反复强调自己鱼贩子出身'],
  [172, 214, '对斤两的敏感'],
  [222, 262, '这绝非闲笔'],
  [264, 398, '而是他底层生存智慧'],
  [402, CUT_FOOTAGE, '淬炼出的动物本能'],
];

const TIMECODES: Array<[number, string]> = [
  [0, '12:34'],
  [266, '12:33'],
  [340, '12:32'],
  [470, '12:31'],
];

// ---------- 工具 ----------
/** 确定性伪随机（0..1），保证每一帧渲染结果稳定 */
const rand = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** 周期性 glitch 爆发强度：爆发窗口内 1→0 衰减，其余时间为 0 */
const burst = (frame: number, period = 26, len = 4, thresh = 0.45): number => {
  const bucket = Math.floor(frame / period);
  if (rand(bucket * 3.7 + 11.3) < thresh) {
    return 0;
  }
  const local = frame - bucket * period;
  return local < len ? 1 - local / len : 0;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// ---------- 网格背景 ----------
/**
 * 图纸网格：细线 73px 一格 + 粗线 292px 一格；
 * 同一套网格以红/蓝两色错位绘制，形成色散副线（原片网格线边缘的红蓝描边）。
 */
const GridLayer: React.FC<{
  cell: number;
  line: number;
  color: string;
  opacity: number;
  dx: number;
  dy: number;
}> = ({cell, line, color, opacity, dx, dy}) => {
  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `translate(${dx}px, ${dy}px)`,
        backgroundImage: [
          `repeating-linear-gradient(0deg, ${color} 0 ${line}px, transparent ${line}px ${cell}px)`,
          `repeating-linear-gradient(90deg, ${color} 0 ${line}px, transparent ${line}px ${cell}px)`,
        ].join(', '),
      }}
    />
  );
};

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const g = burst(frame);
  // 副线错位：常态 ±4px 慢速摆动，glitch 爆发时扩大到 ±12px
  const wob = Math.sin(frame * 0.7) * 1.5;
  const redOff = -4 - wob - g * 8;
  const blueOff = 4 + wob + g * 8;
  return (
    <AbsoluteFill style={{backgroundColor: '#3a3a40'}}>
      {/* 左下角压暗 */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(115deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.12) 34%, rgba(0,0,0,0) 55%)',
        }}
      />
      {/* 色散副线：红 / 蓝 */}
      <GridLayer
        cell={73}
        line={2}
        color="rgba(255,45,70,1)"
        opacity={0.13}
        dx={redOff}
        dy={redOff * 0.5}
      />
      <GridLayer
        cell={73}
        line={2}
        color="rgba(70,140,255,1)"
        opacity={0.13}
        dx={blueOff}
        dy={blueOff * 0.5}
      />
      {/* 主网格：细线 + 粗线 */}
      <GridLayer
        cell={73}
        line={2}
        color="rgba(255,255,255,1)"
        opacity={0.1}
        dx={0}
        dy={0}
      />
      <GridLayer
        cell={292}
        line={3}
        color="rgba(255,255,255,1)"
        opacity={0.17}
        dx={0}
        dy={0}
      />
      {/* 人物面部后的柔光 */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(420px 460px at 62% 44%, rgba(255,255,255,0.13), rgba(255,255,255,0) 70%)',
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- 人物抠像 ----------
const PORTRAIT_LEFT = 520;
const PORTRAIT_TOP = -40;
const PORTRAIT_WIDTH = 1290;

const PortraitLayer: React.FC = () => {
  const frame = useCurrentFrame();
  // 全片缓慢推近（原片人物层有轻微变焦）
  const scale = interpolate(frame, [0, REPL21_DURATION], [1.05, 1.0], {
    easing: Easing.inOut(Easing.ease),
  });
  // 入场白闪：过曝 + 模糊迅速回落
  const flash = clamp01(1 - frame / FLASH_OUT);
  const brightness = 1 + flash * 2.4;
  const blur = flash * 7;
  const drift = Math.sin(frame * 0.18) * 4; // 极轻微的呼吸漂移
  return (
    <Img
      src={staticFile('jinghai/portrait.png')}
      style={{
        position: 'absolute',
        left: PORTRAIT_LEFT + drift,
        top: PORTRAIT_TOP,
        width: PORTRAIT_WIDTH,
        transform: `scale(${scale})`,
        transformOrigin: '62% 70%',
        filter: `brightness(${brightness}) blur(${blur}px) drop-shadow(0 0 26px rgba(0,0,0,0.38))`,
      }}
    />
  );
};

// ---------- 斜切黑条转场 ----------
const BarStripe: React.FC<{
  width: number;
  x: number;
}> = ({width, x}) => (
  <div
    style={{
      position: 'absolute',
      left: `calc(50% + ${x}px)`,
      top: -400,
      width,
      height: 2000,
      backgroundColor: '#08080a',
      transform: 'skewX(-8deg)',
      transformOrigin: 'top center',
    }}
  />
);

/** 一段扫屏：-12° 的黑条组从左向右推过整块画面 */
const StripeSweep: React.FC<{
  from: number;
  to: number;
  bars: Array<{width: number; x: number}>;
}> = ({from, to, bars}) => {
  const frame = useCurrentFrame();
  const travel = interpolate(frame, [from, to], [-2400, 2900], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
  if (frame < from || frame > to + 6) {
    return null;
  }
  return (
    <AbsoluteFill style={{overflow: 'hidden', pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translateX(${travel}px) rotate(-12deg)`,
        }}
      >
        {bars.map((b, i) => (
          <BarStripe key={i} width={b.width} x={b.x} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** 标语段落专属的斜角黑色楔形（右上/左上角装饰，随标语进出场） */
const CornerWedges: React.FC = () => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, SLOGAN_IN, [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const outP = interpolate(frame, SLOGAN_OUT, [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.quad),
  });
  if (frame < SLOGAN_IN[0] || frame > SLOGAN_OUT[1] + 4) {
    return null;
  }
  const slideIn = (1 - inP) * 260;
  const slideOut = outP * 340;
  const opacity = inP * (1 - outP);
  return (
    <AbsoluteFill style={{overflow: 'hidden', pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          right: -160 + slideIn - slideOut,
          top: -260,
          width: 620,
          height: 480,
          backgroundColor: '#08080a',
          transform: 'rotate(-12deg) skewX(-8deg)',
          opacity,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -200 - slideIn * 0.6 + slideOut * 0.8,
          top: -220,
          width: 520,
          height: 420,
          backgroundColor: '#08080a',
          transform: 'rotate(-12deg) skewX(-8deg)',
          opacity,
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- 铬金属 3D 标题 ----------
const CHROME_GRADIENT =
  'linear-gradient(180deg, #ffffff 0%, #f0f1f4 30%, #c7c9cf 48%, #94959c 55%, #e2e3e7 62%, #8e8f96 85%, #d5d6da 100%)';

/** 左下方向的 3D 挤压阴影链 */
const extrusionShadow = (depth: number): string => {
  const steps: string[] = [];
  for (let i = 1; i <= depth; i++) {
    steps.push(`${-i * 1.4}px ${i * 1.4}px 0 #1b1b20`);
  }
  steps.push('0 16px 30px rgba(0,0,0,0.5)');
  return steps.join(', ');
};

const ChromeTitle: React.FC = () => {
  const frame = useCurrentFrame();
  const g = burst(frame);
  const outP = interpolate(frame, TITLE_OUT, [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.quad),
  });
  if (frame > TITLE_OUT[1]) {
    return null;
  }
  const tokens = ['京', '海', '·', '高', '启', '强'];
  const wrapperJitter = g * (rand(Math.floor(frame / 2) * 5.1) - 0.5) * 10;
  return (
    <div
      style={{
        position: 'absolute',
        left: 120,
        top: 195,
        transform: `rotate(-4deg) translateX(${outP * 140}px) translateX(${wrapperJitter}px)`,
        opacity: 1 - outP,
        filter: outP > 0 ? `blur(${outP * 8}px)` : undefined,
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {tokens.map((tk, i) => {
        const isDot = tk === '·';
        const appearStart = TITLE_IN_START + i * 9;
        const p = clamp01((frame - appearStart) / 16);
        if (p <= 0) {
          return null;
        }
        const ease = Easing.out(Easing.cubic);
        const scale = interpolate(p, [0, 1], [1.35, isDot ? 0.55 : 1], {easing: ease});
        const blur = (1 - p) * 10 + g * 1.5;
        const dx = (1 - p) * (rand(i * 7.1) - 0.5) * 90;
        const rot = (rand(i * 13.7) - 0.5) * 9;
        const dy = (rand(i * 7.3) - 0.5) * 34;
        const split = (1 - p) * 20 + g * 8;
        const glow = (1 - p) * 0.9 + g * 0.25;
        const charStyle: React.CSSProperties = {
          position: 'relative',
          display: 'inline-block',
          fontFamily: qingKeFamily,
          fontSize: isDot ? 120 : 235,
          lineHeight: 1,
          margin: '0 6px',
          transform: `translateX(${dx}px) translateY(${dy}px) rotate(${rot}deg) scale(${scale})`,
          filter: `blur(${blur}px)`,
          opacity: p,
        };
        const shadowLayer: React.CSSProperties = {
          color: '#17171a',
          textShadow: `0 0 ${(1 - p) * 46 + g * 18}px rgba(255,255,255,${glow}), ${extrusionShadow(12)}`,
        };
        const fillLayer: React.CSSProperties = {
          position: 'absolute',
          left: 0,
          top: 0,
          backgroundImage: CHROME_GRADIENT,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        };
        return (
          <span key={i} style={charStyle}>
            {/* RGB 色散副本（screen 混色叠加在字形边缘） */}
            <span
              aria-hidden
              style={{
                position: 'absolute',
                left: -split * 0.6,
                top: split * 0.4,
                color: 'rgba(255,30,60,0.75)',
                mixBlendMode: 'screen',
              }}
            >
              {tk}
            </span>
            <span
              aria-hidden
              style={{
                position: 'absolute',
                left: split * 0.6,
                top: -split * 0.4,
                color: 'rgba(40,140,255,0.75)',
                mixBlendMode: 'screen',
              }}
            >
              {tk}
            </span>
            {/* 深色实体层：承担 3D 挤压与辉光 */}
            <span style={shadowLayer}>{tk}</span>
            {/* 铬渐变填充层 */}
            <span style={fillLayer}>{tk}</span>
            {/* glitch 爆发时的横向切片错位 */}
            {g > 0.01 ? (
              <>
                <span
                  aria-hidden
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    clipPath: 'inset(0 0 52% 0)',
                    transform: `translateX(${g * 14}px)`,
                    backgroundImage: CHROME_GRADIENT,
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                  }}
                >
                  {tk}
                </span>
                <span
                  aria-hidden
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    clipPath: 'inset(52% 0 0 0)',
                    transform: `translateX(${-g * 12}px)`,
                    backgroundImage: CHROME_GRADIENT,
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                  }}
                >
                  {tk}
                </span>
              </>
            ) : null}
          </span>
        );
      })}
    </div>
  );
};

/** 标题层之上的故障色块（原片中盖在人物头发上的白/蓝色碎块与绿色块） */
const TitleGlitchFragments: React.FC = () => {
  const frame = useCurrentFrame();
  const g = burst(frame);
  const outP = interpolate(frame, TITLE_OUT, [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  if (g <= 0.01 || frame > TITLE_OUT[1]) {
    return null;
  }
  const bucket = Math.floor(frame / 26);
  const frags = [
    {
      x: 1150 + rand(bucket * 1.3) * 380,
      y: 150 + rand(bucket * 2.1) * 220,
      w: 70 + rand(bucket * 3.2) * 110,
      h: 46 + rand(bucket * 4.4) * 90,
      color: '#dfe9ff',
    },
    {
      x: 220 + rand(bucket * 5.9) * 500,
      y: 220 + rand(bucket * 6.1) * 180,
      w: 60 + rand(bucket * 7.7) * 130,
      h: 40 + rand(bucket * 8.3) * 70,
      color: '#57d977',
    },
  ];
  return (
    <AbsoluteFill style={{overflow: 'hidden', pointerEvents: 'none'}}>
      {frags.map((f, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: f.x,
            top: f.y,
            width: f.w,
            height: f.h,
            backgroundColor: f.color,
            opacity: g * 0.9 * (1 - outP),
            mixBlendMode: 'screen',
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

// ---------- 斜体金属标语（SVG 磨损质感） ----------
const SloganText: React.FC = () => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, SLOGAN_IN, [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const outP = interpolate(frame, SLOGAN_OUT, [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.quad),
  });
  if (frame < SLOGAN_IN[0] || frame > SLOGAN_OUT[1] + 4) {
    return null;
  }
  const g = burst(frame);
  const slideX = (1 - inP) * -280 + outP * -180;
  const split = (1 - inP) * 16 + g * 7;
  const opacity = inP * (1 - outP);
  const blur = (1 - inP) * 8;
  return (
    <div
      style={{
        position: 'absolute',
        left: 30,
        top: 520,
        opacity,
        transform: `translateX(${slideX}px)`,
        filter: `blur(${blur}px)`,
      }}
    >
      <svg width={1250} height={460} viewBox="0 0 1250 460" style={{overflow: 'visible'}}>
        <defs>
          {/* 置换扭曲 + 噪点侵蚀 → 磨损斑驳的边缘 */}
          <filter id="jinghai-grunge" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves={2} seed={8} result="warp" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="warp"
              scale={9}
              xChannelSelector="R"
              yChannelSelector="G"
              result="displaced"
            />
            <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves={2} seed={4} result="noise" />
            <feColorMatrix
              in="noise"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 3 3 -6.75 0"
              result="speckle"
            />
            <feComposite in="displaced" in2="speckle" operator="out" />
          </filter>
          <linearGradient id="jinghai-metal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#e8e9ec" />
            <stop offset="62%" stopColor="#b9bbc2" />
            <stop offset="100%" stopColor="#d9dade" />
          </linearGradient>
        </defs>
        <g transform="rotate(-8 625 230)">
          {/* RGB 色散副本 */}
          <g transform={`translate(${-split} ${split * 0.5})`} opacity={0.55}>
            <text
              x={70}
              y={330}
              transform="skewX(-12)"
              fontFamily={notoFamily}
              fontWeight={900}
              fontSize={185}
              fill="rgba(255,30,60,0.8)"
            >
              这绝非闲笔
            </text>
          </g>
          <g transform={`translate(${split} ${-split * 0.5})`} opacity={0.55}>
            <text
              x={70}
              y={330}
              transform="skewX(-12)"
              fontFamily={notoFamily}
              fontWeight={900}
              fontSize={185}
              fill="rgba(40,140,255,0.8)"
            >
              这绝非闲笔
            </text>
          </g>
          {/* 左下深色投影 */}
          <text
            x={58}
            y={344}
            transform="skewX(-12)"
            fontFamily={notoFamily}
            fontWeight={900}
            fontSize={185}
            fill="#101014"
          >
            这绝非闲笔
          </text>
          {/* 主体：描边 + 金属渐变 + 磨损滤镜 */}
          <g filter="url(#jinghai-grunge)">
            <text
              x={70}
              y={330}
              transform="skewX(-12)"
              fontFamily={notoFamily}
              fontWeight={900}
              fontSize={185}
              fill="url(#jinghai-metal)"
              stroke="#17171b"
              strokeWidth={7}
              paintOrder="stroke"
            >
              这绝非闲笔
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
};

// ---------- 红色毛笔竖排字 ----------
const RED_CHARS = ['动', '物', '本', '能'];
const RED_CENTERS = [200, 450, 700, 950];

const RedCalligraphy: React.FC = () => {
  const frame = useCurrentFrame();
  const local = frame - RED_START;
  if (local < 0 || frame >= CUT_FOOTAGE) {
    return null;
  }
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {RED_CHARS.map((ch, i) => {
        const p = clamp01((local - i * RED_CHAR_STEP) / 14);
        if (p <= 0) {
          return null;
        }
        const ease = Easing.out(Easing.quad);
        const x = interpolate(p, [0, 1], [-170, 0], {easing: ease});
        const scale = interpolate(p, [0, 1], [1.28, 1], {easing: Easing.out(Easing.back(1.6))});
        const blur = (1 - p) * 14;
        const rot = (rand(i * 9.4) - 0.5) * 14;
        return (
          <React.Fragment key={i}>
            {/* 墨晕底垫：滑入过程中是朦胧的红色墨团，落定后收干 */}
            <div
              style={{
                position: 'absolute',
                left: RED_CENTERS[i] - 150 + x * 0.7,
                top: RED_CENTERS[i] - 160,
                width: 300,
                height: 320,
                background:
                  'radial-gradient(closest-side, rgba(190,20,38,0.75), rgba(190,20,38,0) 72%)',
                filter: 'blur(24px)',
                opacity: (1 - p) * 0.95 + p * 0.18,
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: RED_CENTERS[i] - 125 + x,
                top: RED_CENTERS[i] - 135,
                width: 250,
                textAlign: 'center',
                fontFamily: maShanFamily,
                fontSize: 235,
                lineHeight: 1,
                color: '#c81f31',
                textShadow:
                  '0 0 24px rgba(210,30,45,0.45), 2px 3px 8px rgba(0,0,0,0.4)',
                transform: `rotate(${rot}deg) scale(${scale})`,
                filter: `blur(${blur}px)`,
                opacity: clamp01(p * 1.6),
              }}
            >
              {ch}
            </span>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- 黄色描边字幕 ----------
const SubtitleBar: React.FC = () => {
  const frame = useCurrentFrame();
  const active = SUBTITLES.find(([a, b]) => frame >= a && frame < b);
  if (!active || frame >= CUT_FOOTAGE) {
    return null;
  }
  const [, , text] = active;
  const [start] = active;
  const p = clamp01((frame - start) / 6);
  const scale = interpolate(p, [0, 1], [0.92, 1], {easing: Easing.out(Easing.cubic)});
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 968,
        display: 'flex',
        justifyContent: 'center',
        transform: `scale(${scale})`,
      }}
    >
      <span style={{position: 'relative', fontFamily: notoFamily, fontWeight: 900, fontSize: 68, letterSpacing: 5, lineHeight: 1}}>
        {/* 黑描边底层 */}
        <span
          aria-hidden
          style={{
            color: '#0c0c0e',
            WebkitTextStroke: '12px #0c0c0e',
            textShadow: '0 6px 14px rgba(0,0,0,0.55)',
          }}
        >
          {text}
        </span>
        {/* 金黄渐变面层 */}
        <span
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            backgroundImage:
              'linear-gradient(180deg, #fff3b0 0%, #ffe066 48%, #f6c445 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          {text}
        </span>
      </span>
    </div>
  );
};

// ---------- 时间码 / 水印 ----------
const Timecode: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame >= CUT_FOOTAGE) {
    return null;
  }
  let label = TIMECODES[0][1];
  for (const [start, text] of TIMECODES) {
    if (frame >= start) {
      label = text;
    }
  }
  return (
    <span
      style={{
        position: 'absolute',
        left: 52,
        top: 982,
        fontFamily: monoFamily,
        fontSize: 42,
        letterSpacing: 3,
        color: '#f2f2f2',
        textShadow: '2px 2px 0 #000, 0 0 8px rgba(0,0,0,0.85)',
      }}
    >
      {label}
    </span>
  );
};

const Watermarks: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame >= CUT_FOOTAGE) {
    return null;
  }
  return (
    <>
      {/* 左上 UP 标识 */}
      <div
        style={{
          position: 'absolute',
          left: 185,
          top: 30,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontFamily: qingKeFamily,
          fontSize: 36,
          color: 'rgba(255,255,255,0.92)',
          textShadow: '0 2px 6px rgba(0,0,0,0.6)',
        }}
      >
        <span
          style={{
            border: '3px solid rgba(255,255,255,0.92)',
            borderRadius: 8,
            padding: '0 6px',
            fontSize: 30,
          }}
        >
          回
        </span>
        <span>素舞嫣</span>
      </div>
      {/* 右上 UP + 平台标识 */}
      <div
        style={{
          position: 'absolute',
          right: 58,
          top: 28,
          display: 'flex',
          alignItems: 'baseline',
          gap: 16,
          color: 'rgba(255,255,255,0.95)',
          textShadow: '0 2px 6px rgba(0,0,0,0.6)',
        }}
      >
        <span style={{fontFamily: qingKeFamily, fontSize: 44}}>素舞嫣</span>
        <span
          style={{
            fontFamily: monoFamily,
            fontSize: 40,
            fontWeight: 700,
            transform: 'skewX(-6deg)',
          }}
        >
          bilibili
        </span>
      </div>
      {/* 右下免责声明 */}
      <span
        style={{
          position: 'absolute',
          right: 96,
          bottom: 14,
          fontFamily: notoFamily,
          fontWeight: 900,
          fontSize: 24,
          letterSpacing: 3,
          color: 'rgba(255,134,176,0.85)',
          textShadow: '0 1px 4px rgba(0,0,0,0.7)',
        }}
      >
        影视效果 不良引导
      </span>
    </>
  );
};

// ---------- 氛围层：白闪 / 扫描线 / 颗粒 / 暗角 ----------
const FlashOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const intro = clamp01(1 - frame / FLASH_OUT);
  // 硬切白闪只允许出现在 CUT_FOOTAGE 之后，此前必须为 0，
  // 否则 extrapolateLeft 会把整段视频钳制在白闪起始值上
  const cut =
    frame < CUT_FOOTAGE
      ? 0
      : interpolate(frame, [CUT_FOOTAGE, CUT_FOOTAGE + 4], [0.85, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const opacity = Math.max(intro * 0.95, cut);
  if (opacity <= 0.001) {
    return null;
  }
  return <AbsoluteFill style={{backgroundColor: '#fff', opacity}} />;
};

const Scanline: React.FC = () => {
  const frame = useCurrentFrame();
  const windows: Array<[number, number]> = [
    [148, 188],
    [326, 366],
  ];
  const win = windows.find(([a, b]) => frame >= a && frame < b);
  if (!win) {
    return null;
  }
  const [a, b] = win;
  const x = interpolate(frame, [a, b], [-120, 2040]);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
      <div
        style={{
          position: 'absolute',
          left: x - 60,
          top: 0,
          bottom: 0,
          width: 120,
          background:
            'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.12) 46%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0.12) 54%, rgba(255,255,255,0) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

/** 胶片颗粒：feTurbulence 生成一张静态噪声纹理，逐帧平移抖动 */
const FilmGrain: React.FC = () => {
  const frame = useCurrentFrame();
  const jx = (Math.floor(frame * 7.3) % 13) - 6;
  const jy = (Math.floor(frame * 11.7) % 11) - 5;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: 0.06}}>
      <svg width={1920} height={1080} style={{position: 'absolute', left: jx, top: jy}}>
        <filter id="jinghai-grain">
          <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={2} seed={frame % 8} stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0.9 0.9 -1.25 0" />
        </filter>
        <rect width={1920} height={1080} filter="url(#jinghai-grain)" />
      </svg>
    </AbsoluteFill>
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      background:
        'radial-gradient(ellipse 78% 72% at 54% 46%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.42) 100%)',
    }}
  />
);

// ---------- 结尾剧集画面硬切 ----------
const FootageCut: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < CUT_FOOTAGE) {
    return null;
  }
  const local = frame - CUT_FOOTAGE;
  const scale = interpolate(local, [0, REPL21_DURATION - CUT_FOOTAGE], [1.03, 1.12], {
    easing: Easing.inOut(Easing.ease),
  });
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Img
        src={staticFile('jinghai/footage.png')}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: '50% 100%',
          transform: `scale(${scale})`,
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- 主场景 ----------
export const Repl21: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#3a3a40', overflow: 'hidden'}}>
      <Background />
      <ChromeTitle />
      <PortraitLayer />
      <CornerWedges />
      <SloganText />
      <RedCalligraphy />
      <TitleGlitchFragments />
      <StripeSweep
        from={SWEEP_1[0]}
        to={SWEEP_1[1]}
        bars={[
          {width: 150, x: -1250},
          {width: 330, x: -760},
          {width: 95, x: -300},
          {width: 260, x: 60},
        ]}
      />
      <StripeSweep
        from={SWEEP_2[0]}
        to={SWEEP_2[1]}
        bars={[
          {width: 430, x: -1000},
          {width: 130, x: -430},
          {width: 520, x: 130},
        ]}
      />
      <SubtitleBar />
      <Timecode />
      <Watermarks />
      <Scanline />
      <Vignette />
      <FilmGrain />
      <FootageCut />
      <FlashOverlay />
    </AbsoluteFill>
  );
};
