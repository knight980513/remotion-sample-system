/**
 * Repl22 场景1 —— 「阿Test 正经比比」拼贴剪报风（592 帧）
 * 素材全部来自网络公开图库（Wikimedia Commons），本地零视频提取：
 *  - 高压铁塔：输电塔照片 → 反向亮度键控剪影 + 墨色着色（代码内）
 *  - 工厂 A/B：工业厂房照片 → 半调网点拼贴处理（代码内）
 *  - 纸纹画布：feTurbulence 程序化生成（代码内）
 *  - 胶带 / 勒索信 / 问号卡：代码绘制
 * 动效：64% 弹入 / 盖章标题淡入 / 镜头在宽画布上左移 / 美国侧从右滑入 /
 * 胶带与勒索信原位盖章 / 问号卡片错峰弹入 / 电火花沿电线滑动 / 硬切实景
 */
import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  F_SANS,
  HalftoneImage,
  KenImage,
  LumaKeyImage,
  Subtitles,
  qPoint,
} from './kit22';

export const SCENE1_DURATION = 592;

const STAMP = 'rgba(140,132,120,0.52)';
const LIME = '#b8e620';
const PAPER_BASE = '#cbc6bc';
const INK = '#33302b';

const T64_IN = 24;
const TITLE_IN: [number, number] = [70, 130];
const PAN: [number, number] = [204, 252];
const PAN_DIST = 585;
const US_SLIDE = 700;
const TAPE_AT = 258;
const RANSOM_AT = 266;
const CARDS_AT = [345, 360, 375];
const LIVE_CUT = 537;

const WIRES: Array<{
  p0: [number, number];
  c: [number, number];
  p1: [number, number];
  speed: number;
  off: number;
}> = [
  {p0: [380, 240], c: [950, 660], p1: [1480, 590], speed: 0.0042, off: 0.0},
  {p0: [390, 300], c: [950, 716], p1: [1480, 632], speed: 0.0051, off: 0.3},
  {p0: [400, 356], c: [950, 770], p1: [1484, 672], speed: 0.0037, off: 0.62},
  {p0: [408, 408], c: [950, 824], p1: [1488, 712], speed: 0.0046, off: 0.85},
];

/** 无限画布纸纹（程序化：噪点 + 格线 + 斑块），与元素同一坐标系随镜头平移 */
const CanvasPaper: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: -1200,
      top: 0,
      width: 4600,
      height: 1080,
      background: PAPER_BASE,
      overflow: 'hidden',
    }}
  >
    <svg width="4600" height="1080" style={{position: 'absolute', inset: 0}}>
      <defs>
        <filter id="s1grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="8" stitchTiles="stitch" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.46  0 0 0 0 0.44  0 0 0 0 0.40  0 0 0 0.55 0" />
        </filter>
        <pattern id="s1grid" width="62" height="62" patternUnits="userSpaceOnUse">
          <path d="M62 0 L0 0 0 62" fill="none" stroke="rgba(120,110,95,0.17)" strokeWidth="1.1" />
        </pattern>
      </defs>
      <rect width="4600" height="1080" filter="url(#s1grain)" opacity="0.55" />
      <rect width="4600" height="1080" fill="url(#s1grid)" />
      <ellipse cx="1750" cy="180" rx="130" ry="46" fill="rgba(150,135,110,0.2)" />
      <ellipse cx="2350" cy="720" rx="90" ry="34" fill="rgba(150,135,110,0.16)" />
      <ellipse cx="980" cy="930" rx="150" ry="40" fill="rgba(160,145,120,0.15)" />
      <ellipse cx="2400" cy="120" rx="70" ry="24" fill="rgba(160,145,120,0.18)" />
      <ellipse cx="500" cy="90" rx="90" ry="30" fill="rgba(150,135,110,0.16)" />
    </svg>
  </div>
);

/** 黑胶带 =（代码绘制） */
const TapeStamp: React.FC<{pop: number}> = ({pop}) => (
  <div
    style={{
      position: 'absolute',
      left: 1094,
      top: 518,
      width: 164,
      height: 108,
      transform: `rotate(-3deg) scale(${pop})`,
      opacity: Math.min(1, pop * 1.5),
      background: '#171717',
      borderRadius: 8,
      boxShadow: '4px 6px 10px rgba(50,45,35,0.4)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    }}
  >
    <div style={{width: 66, height: 9, background: '#f5f2ea', transform: 'rotate(-1deg)'}} />
    <div style={{width: 66, height: 9, background: '#f5f2ea', transform: 'rotate(1.2deg)'}} />
  </div>
);

/** 勒索信 1.5×（代码绘制色块字母） */
const Ransom: React.FC<{pop: number}> = ({pop}) => {
  const f = useCurrentFrame();
  const letters = [
    {ch: '1', bg: '#1e9e8f', fg: '#eafff9', rot: -5},
    {ch: '.', bg: '#2b52c4', fg: '#fff', rot: 0, dot: true},
    {ch: '5', bg: '#2b3f8f', fg: '#f2f2ff', rot: 4},
    {ch: '×', bg: '#8b8b83', fg: '#fff', rot: -7},
  ];
  return (
    <div
      style={{
        position: 'absolute',
        left: 1447,
        top: 400,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        transform: `scale(${pop})`,
        opacity: Math.min(1, pop * 1.5),
      }}
    >
      {letters.map((l, i) => (
        <div
          key={i}
          style={{
            transform: `rotate(${l.rot + Math.sin(f * 0.06 + i) * 1.5}deg)`,
            background: l.bg,
            color: l.fg,
            fontFamily: F_SANS,
            fontWeight: 900,
            fontSize: l.dot ? 60 : 92,
            lineHeight: 1,
            padding: l.dot ? '0 8px 12px' : '10px 16px 16px',
            borderRadius: 6,
            boxShadow: '4px 6px 0 rgba(50,45,35,0.3)',
          }}
        >
          {l.ch}
        </div>
      ))}
    </div>
  );
};

/** 问号卡片（代码绘制） */
const QCard: React.FC<{at: number; x: number; y: number; rot: number; seed: number}> = ({
  at,
  x,
  y,
  rot,
  seed,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f - at, fps, config: {damping: 9, stiffness: 150, mass: 0.5}});
  const wob = Math.sin(f * 0.09 + seed * 5) * 2.4;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 150,
        height: 198,
        transform: `scale(${pop}) rotate(${rot + wob}deg)`,
        opacity: pop,
        background: '#f4e9ec',
        borderRadius: 10,
        boxShadow: '5px 8px 14px rgba(60,50,40,0.35)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: F_SANS,
        fontWeight: 900,
        fontSize: 134,
        color: seed === 2 ? '#5a4fc4' : '#3b4fc4',
      }}
    >
      ?
    </div>
  );
};

export const Scene1Collage: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const zoom = interpolate(f, [0, LIVE_CUT], [1, 1.05], {extrapolateRight: 'clamp'});
  const panT = interpolate(f, PAN, [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const usIn = spring({frame: f - PAN[0], fps, config: {damping: 16, stiffness: 75, mass: 0.8}});
  const usX = (1 - usIn) * US_SLIDE;
  const tapePop = spring({frame: f - TAPE_AT, fps, config: {damping: 10, stiffness: 150, mass: 0.5}});
  const ransomPop = spring({frame: f - RANSOM_AT, fps, config: {damping: 9, stiffness: 150, mass: 0.5}});
  const pop64 = spring({frame: f - T64_IN, fps, config: {damping: 10, stiffness: 130, mass: 0.55}});
  const titleP = interpolate(f, TITLE_IN, [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sparks = WIRES.map((w, i) => {
    const t = (f * w.speed + w.off) % 1;
    return qPoint(t, w.p0, w.c, w.p1);
  });

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      {f < LIVE_CUT ? (
        <>
          <AbsoluteFill style={{transform: `scale(${zoom})`}}>
            {/* —— 镜头层：无限画布 + 画布元素，整体左移 —— */}
            <div style={{position: 'absolute', inset: 0, transform: `translateX(${-PAN_DIST * panT}px)`}}>
              <CanvasPaper />

              {/* 高压铁塔：输电塔照片 → 反向亮度键控剪影 + 墨色着色（代码内处理） */}
              <LumaKeyImage
                src="repl22/net/tower.jpg"
                x={200}
                y={110}
                w={520}
                h={800}
                invert
                lo={70}
                hi={150}
                feather={2}
                shadow={false}
                tint={INK}
              />

              {/* 电线（代码绘制） + 电火花 */}
              <svg style={{position: 'absolute', inset: 0}} width="1920" height="1080" viewBox="0 0 1920 1080">
                {WIRES.map((w, i) => (
                  <path
                    key={i}
                    d={`M${w.p0[0]} ${w.p0[1]} Q${w.c[0]} ${w.c[1]} ${w.p1[0]} ${w.p1[1]}`}
                    stroke="#4a463f"
                    strokeWidth={2.6}
                    fill="none"
                    opacity={0.6}
                  />
                ))}
              </svg>
              {sparks.map(([sx, sy], i) => (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: sx - 30,
                    top: sy - 30,
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    background:
                      'radial-gradient(circle, rgba(235,255,255,0.95) 0%, rgba(70,200,240,0.8) 30%, rgba(70,200,240,0) 70%)',
                    filter: 'blur(1px)',
                  }}
                />
              ))}

              {/* 盖章大字「中国工业耗电」 */}
              <div
                style={{
                  position: 'absolute',
                  left: 745,
                  top: 348,
                  transform: `rotate(-1.6deg) translateY(${(1 - titleP) * 40}px)`,
                  fontFamily: F_SANS,
                  fontWeight: 900,
                  fontSize: 205,
                  letterSpacing: 12,
                  color: STAMP,
                  whiteSpace: 'nowrap',
                  opacity: titleP,
                }}
              >
                中国工业耗电
              </div>

              {/* 64% */}
              <div
                style={{
                  position: 'absolute',
                  left: 158,
                  top: 616,
                  transform: `scale(${pop64})`,
                  transformOrigin: 'left bottom',
                  fontFamily: F_SANS,
                  fontWeight: 900,
                  fontSize: 300,
                  lineHeight: 1,
                  color: LIME,
                  textShadow: '10px 10px 0 rgba(70,64,40,0.28)',
                }}
              >
                64%
              </div>

              {/* 工厂 A：厂房照片 → 半调网点拼贴（代码内处理） */}
              <div style={{position: 'absolute', left: 700, top: 560}}>
                <HalftoneImage src="repl22/net/factory.jpg" x={0} y={0} w={900} h={306} position="center 70%" />
              </div>
            </div>

            {/* —— 美国侧：文字 + 工厂 B 从右滑入（镜头层之外） —— */}
            <div style={{position: 'absolute', inset: 0, transform: `translateX(${usX}px)`}}>
              <div
                style={{
                  position: 'absolute',
                  left: 1308,
                  top: 560,
                  transform: 'rotate(-1.2deg)',
                  fontFamily: F_SANS,
                  fontWeight: 900,
                  fontSize: 92,
                  letterSpacing: 5,
                  color: STAMP,
                  whiteSpace: 'nowrap',
                }}
              >
                美国工业耗电
              </div>
              <HalftoneImage src="repl22/net/factory.jpg" x={1339} y={742} w={560} h={208} rot={-0.5} dot={4} position="center 60%" />
            </div>

            {/* 黑胶带 = / 勒索信 1.5×：镜头落位后原位盖章 */}
            {f >= TAPE_AT - 8 && <TapeStamp pop={tapePop} />}
            {f >= RANSOM_AT - 8 && <Ransom pop={ransomPop} />}

            {/* 问号卡片 */}
            <QCard at={CARDS_AT[0]} x={1370} y={30} rot={-9} seed={1} />
            <QCard at={CARDS_AT[1]} x={1550} y={10} rot={4} seed={2} />
            <QCard at={CARDS_AT[2]} x={1698} y={52} rot={12} seed={3} />
          </AbsoluteFill>

          <Subtitles
            subs={[
              [0, 178, '2025年我国有64%的电都流向了工业'],
              [180, 272, '仅工业耗电量'],
              [276, 344, '就等于1.5个美国了'],
              [348, 478, '那工业的耗电用到了哪了呢'],
              [480, LIVE_CUT - 2, '有多耗电呢'],
            ]}
          />
        </>
      ) : (
        <>
          {/* 结尾真人出镜：书房人物照片 + 缓推 + 暗角（代码处理） */}
          <KenImage
            src="repl22/net/speaker.jpg"
            zoomFrom={1.0}
            zoomTo={1.09}
            grade="saturate(0.85)"
            vig={0.5}
          />
          <Subtitles
            subs={[[LIVE_CUT, SCENE1_DURATION, '我们就拿最基础的原材料来说']]}
          />
        </>
      )}
    </AbsoluteFill>
  );
};
