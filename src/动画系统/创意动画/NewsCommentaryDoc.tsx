import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

/* ============================================================
   报纸纪录片风格（News Commentary Documentary）
   复刻要点（对应参考视频的分拍）：
   1. 新闻 footage 背景（暗色舞台 + 人物剪影 + 光带漂移）
   2. 报纸整版弹入 + Ken Burns 慢推 + 纸纹/颗粒
   3. 标题行暗红记号笔高亮扫过（阶梯步进）
   4. 黑白半调抠图人物从左滑入（呼吸微动）
   5. 像素风对话气泡弹出 + 换字抖动
   6. 第二个人物从右滑入 + 第二个气泡
   7. 故障横条纹 + 背景报纸交叉切换到第二版
   8. 人物退场，实体报纸三张堆叠落下
   9. 彩色半调照片卡擦入收尾
   全局：底部字幕条 / 胶片颗粒 / 扫描线 / 纸纹 multiply / 暗角
   ============================================================ */

/* ---------- 字体（Windows 系统字体，报纸经典组合） ---------- */
const F_HEAD = '"STZhongsong","华文中宋","STSong","SimSun",serif';
const F_BODY = '"SimSun","NSimSun",serif';
const F_SUB = '"Microsoft YaHei","微软雅黑",sans-serif';
const F_BUB = '"SimHei","黑体","Microsoft YaHei",sans-serif';

/* ---------- 动画引擎 ---------- */
// 图形元素 15fps 阶梯量化（60fps 下每 4 帧一步）
const gfx = (f: number) => Math.floor(f / 4) * 4;

// 快入慢出：前 20% 时间走 60% 距离
const voxEase = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x < 0.2) return (x / 0.2) * 0.6;
  const p = (x - 0.2) / 0.8;
  return 0.6 + 0.38 * (1 - Math.pow(1 - p, 2.4)) + 0.02 * Math.sin(p * Math.PI) * (1 - p);
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
// 阶梯步进（记号笔/擦除类效果用）
const stepped = (p: number, steps: number) => Math.floor(clamp01(p) * steps) / steps;
// 确定性伪随机
const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------- 时间轴（60fps，总长 20s = 1200 帧） ---------- */
const DURATION = 1200;
const T = {
  paperIn: 66, // 报纸1 弹入
  hlStart: 186, // 红色高亮
  hlDur: 46,
  p1In: 355, // 财长滑入
  bub1In: 420, // 气泡1
  bub1Swap: 500, // 气泡1 换字
  p2In: 585, // 泰总理滑入
  bub2In: 705, // 气泡2
  swapStart: 702, // 背景报纸切换（故障条纹）
  outStart: 830, // 人物退场
  photoIn: 884, // 半调照片背景
  stackStart: 884, // 报纸堆叠落下
  finalIn: 1080, // 彩色半调终卡
  fadeStart: 1182, // 整体淡出
};

/* ---------- 字幕轨 ---------- */
const SUBS: [number, number, string][] = [
  [12, 158, '8月份，印尼财长公开向丰田喊话'],
  [170, 272, '把你们的汽车生产基地'],
  [276, 350, '从泰国搬到印尼来吧'],
  [362, 452, '只要你愿意搬'],
  [470, 560, '条件随便开'],
  [590, 686, '正在新西兰访问的'],
  [692, 770, '泰国总理坐不住了'],
  [788, 866, '赶紧公开表态'],
  [878, 1036, '我们不会放弃那些在泰国扎根了几十年的日本伙伴'],
  [1058, 1188, '印尼这个行为，直接把日企架在了火上'],
];

/* ---------- 报纸数据（正文为通用示意文案） ---------- */
type PaperDef = {
  name: string;
  dateLine: string;
  section: string;
  headline: [string, string];
  subhead: string;
  subhead2: string;
  dateline: string;
  byline: string;
  body: string[];
  photo: string;
  photoCaption: string;
  infoBox: string[];
  highlightLine: number;
};

const PAPER_1: PaperDef = {
  name: '环球经济导报',
  dateLine: '2026年8月10日 星期一',
  section: '财经新闻 · A03',
  headline: ['印尼财长喊话丰田', '将生产基地从泰国迁至印尼'],
  subhead: '承诺提供政策优惠',
  subhead2: '吸引丰田加码投资',
  dateline: '雅加达，8月9日',
  byline: '本报特派记者 · 亚太汽车组',
  body: [
    '在第32届印尼国际汽车展开幕式上，印尼财政部长公开表示，希望日本主要汽车制造商把核心制造基地迁至印尼，并承诺提供土地、税收与供应链配套在内的一揽子优惠政策。',
    '分析人士认为，若该计划落地，东南亚汽车产业格局将被改写，区域内的投资竞争也将进入新的阶段。',
  ],
  photo: 'asian-businessman.jpg',
  photoCaption: '印尼财长在国际汽车展上公开发声',
  infoBox: ['整车制造 · 供应链 · 电池配套', '东盟市场关税与本地化率要求'],
  highlightLine: 1,
};

const PAPER_2: PaperDef = {
  name: '环球经济导报',
  dateLine: '2026年8月23日 星期日',
  section: '财经新闻 · A05',
  headline: ['阿努廷：泰国优先发展汽车产业', '日本投资依然强劲'],
  subhead: '重申与日资紧密合作',
  subhead2: '汽车产业仍是优先方向',
  dateline: '曼谷，8月22日',
  byline: '本报特派记者 · 东南亚组',
  body: [
    '泰国总理府方面表示，泰国致力于与日本投资者保持长期紧密合作，这一承诺从未改变，汽车产业仍是泰国优先发展的方向。',
    '泰国拥有三十余年整车制造积累与完整供应链，任何迁移都意味着高昂的重建成本，日方对此持谨慎态度。',
  ],
  photo: 'city-skyline-bg.jpg',
  photoCaption: '泰国重申对日本投资者的开放态度',
  infoBox: ['三十余年整车制造积累', '完整零部件供应链配套'],
  highlightLine: -1,
};

/* ---------- 胶片颗粒 / 噪点 data-uri ---------- */
const NOISE_URI = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='220' height='220' filter='url(%23n)' opacity='0.55'/></svg>")`;

const DOTS = (size: number, ink: string) =>
  `radial-gradient(circle, ${ink} 1.05px, transparent 1.3px)`;

/* ---------- 全局质感层 ---------- */
const GrainOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const j = Math.floor(frame / 3); // 20fps 颗粒跳动
  return (
    <AbsoluteFill
      style={{
        zIndex: 97,
        pointerEvents: 'none',
        opacity: 0.09,
        mixBlendMode: 'overlay',
        backgroundImage: NOISE_URI,
        backgroundSize: '220px 220px',
        transform: `translate(${(rand(j) - 0.5) * 7}px, ${(rand(j + 99) - 0.5) * 7}px)`,
      }}
    />
  );
};

const ScanlinesOverlay: React.FC = () => (
  <AbsoluteFill
    style={{
      zIndex: 95,
      pointerEvents: 'none',
      opacity: 0.5,
      background:
        'repeating-linear-gradient(0deg, rgba(255,255,255,0.026) 0px, rgba(255,255,255,0.026) 1px, transparent 1px, transparent 4px)',
    }}
  />
);

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      zIndex: 96,
      pointerEvents: 'none',
      background:
        'radial-gradient(120% 105% at 50% 46%, transparent 56%, rgba(0,0,0,0.44) 100%)',
    }}
  />
);

const PaperOverlay: React.FC = () => (
  <AbsoluteFill
    style={{
      zIndex: 94,
      pointerEvents: 'none',
      mixBlendMode: 'multiply',
      opacity: 0.09,
      background: `
        radial-gradient(circle at 14% 18%, rgba(255,255,255,0.5), transparent 30%),
        radial-gradient(circle at 86% 20%, rgba(160,120,40,0.1), transparent 28%),
        repeating-linear-gradient(0deg, rgba(76,58,24,0.05) 0 1px, transparent 1px 58px),
        repeating-linear-gradient(90deg, rgba(76,58,24,0.04) 0 1px, transparent 1px 72px),
        radial-gradient(circle at 1px 1px, rgba(35,24,7,0.07) 1px, transparent 1.1px)
      `,
      backgroundSize: '100% 100%, 100% 100%, 58px 58px, 72px 72px, 9px 9px',
    }}
  />
);

/* ---------- 报纸半调配图 ---------- */
const HalftonePhoto: React.FC<{
  src: string;
  caption?: string;
  height?: number;
  saturate?: number;
  dotOpacity?: number;
}> = ({src, caption, height = 430, saturate = 0, dotOpacity = 0.5}) => (
  <div style={{width: '100%'}}>
    <div
      style={{
        position: 'relative',
        height,
        overflow: 'hidden',
        border: '2px solid #17130c',
        backgroundColor: '#dcd6c8',
      }}
    >
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: `grayscale(${saturate > 0 ? 0 : 1}) contrast(1.14) brightness(1.05) saturate(${saturate})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: DOTS(5, 'rgba(18,14,8,0.62)'),
          backgroundSize: '5px 5px',
          mixBlendMode: 'multiply',
          opacity: dotOpacity,
        }}
      />
    </div>
    {caption ? (
      <div
        style={{
          marginTop: 10,
          fontFamily: F_BODY,
          fontSize: 23,
          fontWeight: 700,
          color: '#241d12',
          textAlign: 'center',
          letterSpacing: 1,
        }}
      >
        ▲ {caption}
      </div>
    ) : null}
  </div>
);

/* ---------- 报纸整版（设计稿 1780×1160，按 w 等比缩放） ---------- */
const NEWS_W = 1780;
const NEWS_H = 1160;

const HighlightBar: React.FC<{progress: number}> = ({progress}) => {
  const frame = useCurrentFrame();
  const jy = (rand(Math.floor(frame / 8)) - 0.5) * 2.4;
  return (
    <div
      style={{
        position: 'absolute',
        left: -10,
        top: '9%',
        height: '86%',
        width: `${progress * 101}%`,
        background:
          'linear-gradient(90deg, #7c1e26 0%, #7c1e26 96%, rgba(124,30,38,0)) 100%',
        opacity: 0.85,
        mixBlendMode: 'multiply',
        transform: `translateY(${jy}px) skewX(-0.6deg)`,
      }}
    />
  );
};

const Newspaper: React.FC<{
  paper: PaperDef;
  w?: number;
  highlightProgress?: number;
}> = ({paper, w = NEWS_W, highlightProgress = 0}) => {
  const s = w / NEWS_W;
  return (
    <div
      style={{
        width: NEWS_W * s,
        height: NEWS_H * s,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: NEWS_W,
          height: NEWS_H,
          transform: `scale(${s})`,
          transformOrigin: 'top left',
          backgroundColor: '#f6f2e9',
          padding: '42px 64px',
          boxSizing: 'border-box',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* 报头 */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
          }}
        >
          <div
            style={{
              fontFamily: F_HEAD,
              fontSize: 50,
              fontWeight: 700,
              letterSpacing: 10,
              color: '#17130c',
            }}
          >
            {paper.name}
          </div>
          <div
            style={{
              fontFamily: F_BODY,
              fontSize: 24,
              color: '#3a3226',
              letterSpacing: 3,
            }}
          >
            {paper.dateLine}　{paper.section}
          </div>
        </div>
        <div style={{marginTop: 14, borderTop: '3px solid #17130c', borderBottom: '1px solid #17130c', height: 6}} />

        {/* 主标题（可带高亮行） */}
        <div style={{marginTop: 24}}>
          {paper.headline.map((line, i) => (
            <div key={i}>
              <div
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  fontFamily: F_HEAD,
                  fontSize: 98,
                  lineHeight: 1.26,
                  fontWeight: 700,
                  letterSpacing: 4,
                  color: '#14100a',
                  whiteSpace: 'nowrap',
                }}
              >
                {i === paper.highlightLine ? (
                  <HighlightBar progress={highlightProgress} />
                ) : null}
                <span style={{position: 'relative'}}>{line}</span>
              </div>
            </div>
          ))}
        </div>

        {/* 副题 */}
        <div
          style={{
            marginTop: 14,
            display: 'flex',
            gap: 36,
            fontFamily: F_HEAD,
            fontSize: 38,
            fontWeight: 700,
            letterSpacing: 3,
            color: '#1d1810',
          }}
        >
          <span>{paper.subhead}</span>
          <span style={{color: '#8a8070'}}>｜</span>
          <span>{paper.subhead2}</span>
        </div>

        <div style={{marginTop: 18, borderTop: '1px solid #4a4234'}} />

        {/* 正文 + 配图 */}
        <div style={{marginTop: 24, display: 'flex', gap: 42}}>
          <div style={{flex: 1.15}}>
            <div style={{display: 'flex', gap: 26, alignItems: 'baseline'}}>
              <span style={{fontFamily: F_BODY, fontSize: 27, fontWeight: 700, color: '#17130c'}}>
                {paper.dateline}
              </span>
              <span style={{fontFamily: F_BODY, fontSize: 24, color: '#4a4234'}}>
                {paper.byline}
              </span>
            </div>
            {paper.body.map((p, i) => (
              <p
                key={i}
                style={{
                  marginTop: 14,
                  fontFamily: F_BODY,
                  fontSize: 25,
                  lineHeight: 1.95,
                  textAlign: 'justify',
                  textIndent: '2em',
                  color: '#1c1710',
                  margin: `${i === 0 ? 16 : 10}px 0 0`,
                }}
              >
                {p}
              </p>
            ))}
          </div>
          <div style={{flex: 1}}>
            <HalftonePhoto src={paper.photo} caption={paper.photoCaption} height={410} />
            <div
              style={{
                marginTop: 20,
                backgroundColor: '#eae5d8',
                border: '1px solid #b9b09c',
                padding: '14px 20px',
              }}
            >
              {paper.infoBox.map((row, i) => (
                <div
                  key={i}
                  style={{
                    fontFamily: F_BODY,
                    fontSize: 23,
                    color: '#2a2318',
                    letterSpacing: 1,
                    marginTop: i === 0 ? 0 : 8,
                  }}
                >
                  ■ {row}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 报纸折痕 + 纸面噪点 */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'linear-gradient(90deg, transparent 49.55%, rgba(0,0,0,0.055) 50%, transparent 50.45%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            mixBlendMode: 'multiply',
            backgroundImage: NOISE_URI,
            backgroundSize: '180px 180px',
            opacity: 0.06,
          }}
        />
      </div>
    </div>
  );
};

/* ---------- 空白垫纸（堆叠用） ---------- */
const BlankSheet: React.FC<{variant?: number; w: number}> = ({variant = 0, w}) => {
  const h = Math.round((w * 980) / 1500);
  return (
    <div
      style={{
        width: w,
        height: h,
        backgroundColor: variant === 0 ? '#efece2' : '#e9e5d8',
        boxShadow: '0 22px 60px rgba(0,0,0,0.42)',
        padding: Math.round(w * 0.05),
        boxSizing: 'border-box',
      }}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          style={{
            height: Math.round(w * 0.016),
            marginBottom: Math.round(w * 0.022),
            width: `${88 - ((i * 13 + variant * 7) % 30)}%`,
            backgroundColor: 'rgba(60,52,38,0.16)',
          }}
        />
      ))}
    </div>
  );
};

/* ---------- 像素风对话气泡 ---------- */
const pixRect = (w: number, h: number, S: number): string => {
  const pts: string[] = [];
  const nx = Math.max(2, Math.round(w / S));
  const ny = Math.max(2, Math.round(h / S));
  for (let i = 0; i <= nx; i++) pts.push(`${(i * w) / nx}px ${i % 2 === 0 ? 0 : S}px`);
  for (let j = 1; j <= ny; j++) pts.push(`${j % 2 === 0 ? w : w - S}px ${(j * h) / ny}px`);
  for (let i = nx - 1; i >= 0; i--) pts.push(`${(i * w) / nx}px ${i % 2 === 0 ? h : h - S}px`);
  for (let j = ny - 1; j >= 1; j--) pts.push(`${j % 2 === 0 ? 0 : S}px ${(j * h) / ny}px`);
  return `polygon(${pts.join(', ')})`;
};

const pixTriangle = (w: number, h: number, S: number): string => {
  const pts: string[] = ['0px 0px', `${w}px 0px`];
  const M = Math.max(2, Math.round(h / S));
  for (let j = 1; j <= M; j++) {
    const x = Math.round((w - (j / M) * (w / 2)) / S) * S;
    const y = Math.round(((j * h) / M) / S) * S;
    pts.push(`${x}px ${y}px`);
  }
  for (let j = M - 1; j >= 0; j--) {
    const x = Math.round(((j / M) * (w / 2)) / S) * S;
    const y = Math.round(((j * h) / M) / S) * S;
    pts.push(`${x}px ${y}px`);
  }
  return `polygon(${pts.join(', ')})`;
};

const PixelBubble: React.FC<{
  text: string;
  pop: number; // 0..1（已含回弹）
  tail: 'left' | 'right';
  rotate?: number;
  jitter?: number;
  style?: React.CSSProperties;
}> = ({text, pop, tail, rotate = 0, jitter = 0, style}) => {
  if (pop <= 0) return null;
  const scale = 0.45 + 0.55 * pop;
  return (
    <div
      style={{
        position: 'absolute',
        zIndex: 30,
        opacity: clamp01(pop * 2.4),
        transform: `scale(${scale}) rotate(${rotate}deg) translateX(${jitter}px)`,
        transformOrigin: tail === 'left' ? '20% 100%' : '80% 100%',
        ...style,
      }}
    >
      <div style={{position: 'relative'}}>
        {/* 气泡主体：黑色像素描边 + 白色内芯 */}
        <div style={{position: 'relative'}}>
          <div
            style={{
              padding: '20px 42px',
              backgroundColor: '#111',
              clipPath: pixRect(text.length * 54 + 84, 104, 12),
            }}
          >
            <div
              style={{
                backgroundColor: '#fdfdfb',
                clipPath: pixRect(text.length * 54 + 84 - 20, 104 - 20, 10),
                padding: '10px',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  fontFamily: F_BUB,
                  fontSize: 54,
                  fontWeight: 700,
                  color: '#0d0d0d',
                  letterSpacing: 4,
                  WebkitTextStroke: '1.2px #000',
                  whiteSpace: 'nowrap',
                  textAlign: 'center',
                  lineHeight: '64px',
                }}
              >
                {text}
              </div>
            </div>
          </div>
        </div>
        {/* 像素尾巴 */}
        <div
          style={{
            position: 'absolute',
            top: 96,
            [tail]: 64,
            width: 74,
            height: 62,
            backgroundColor: '#111',
            clipPath: pixTriangle(74, 62, 9),
          } as React.CSSProperties}
        >
          <div
            style={{
              position: 'absolute',
              inset: '0 9px',
              top: 0,
              backgroundColor: '#fdfdfb',
              clipPath: pixTriangle(56, 52, 8),
            }}
          />
        </div>
      </div>
    </div>
  );
};

/* ---------- 黑白半调抠图人物 ---------- */
const CutoutFigure: React.FC<{
  src: string;
  w: number;
  h: number;
  x: number; // 入场水平位移起点（负=从左）
  ready: number; // 0..1 spring
  exitP: number; // 0..1 退场进度
  dotMask?: boolean;
  multiply?: boolean;
  style?: React.CSSProperties;
}> = ({src, w, h, x, ready, exitP, dotMask, multiply, style}) => {
  const entryX = (1 - ready) * x;
  const exitX = exitP * (x > 0 ? 340 : -340);
  const breath = Math.sin(useCurrentFrame() / 34) * 3;
  const opacity = clamp01(ready * 1.6) * (1 - clamp01(exitP * 1.25));
  return (
    <div
      style={{
        position: 'absolute',
        zIndex: 20,
        width: w,
        height: h,
        opacity,
        transform: `translate(${entryX + exitX}px, ${breath - exitP * 40}px)`,
        filter: 'drop-shadow(0 18px 34px rgba(0,0,0,0.5))',
        ...style,
      }}
    >
      <div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden'}}>
        <Img
          src={staticFile(src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'grayscale(1) contrast(1.22) brightness(1.04)',
            mixBlendMode: multiply ? 'multiply' : undefined,
          }}
        />
        {dotMask ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: DOTS(4, 'rgba(14,12,8,0.55)'),
              backgroundSize: '4px 4px',
              mixBlendMode: 'multiply',
              maskImage: `url(${staticFile(src)})`,
              WebkitMaskImage: `url(${staticFile(src)})`,
              maskSize: 'cover',
              WebkitMaskSize: 'cover',
            }}
          />
        ) : null}
      </div>
    </div>
  );
};

/* ---------- 新闻 footage 背景（开场暗色舞台） ---------- */
const StageFootage: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 240], [1, 1.07], {extrapolateRight: 'extend'});
  const drift = interpolate(frame, [0, 240], [0, -26], {extrapolateRight: 'extend'});
  const flicker = 0.96 + rand(Math.floor(frame / 2)) * 0.04;
  return (
    <AbsoluteFill style={{backgroundColor: '#04070b', overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          transform: `scale(${zoom}) translateX(${drift}px)`,
          opacity: flicker,
          background:
            'linear-gradient(105deg, #05090d 0%, #0a1620 42%, #0d2230 68%, #071019 100%)',
        }}
      >
        {/* 青色光带（漂移） */}
        {[0, 1].map((i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              width: 2400,
              height: 240,
              left: -200 + i * 260 - drift * 1.4,
              top: 330 + i * 260,
              transform: 'rotate(-16deg)',
              background:
                'linear-gradient(90deg, transparent, rgba(110,200,235,0.15), transparent)',
              filter: 'blur(26px)',
              mixBlendMode: 'screen',
            }}
          />
        ))}
        {/* 舞台剪影 */}
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{position: 'absolute', inset: 0}}
        >
          <defs>
            <radialGradient id="stageGlow" cx="50%" cy="42%" r="55%">
              <stop offset="0%" stopColor="rgba(80,150,180,0.22)" />
              <stop offset="100%" stopColor="rgba(80,150,180,0)" />
            </radialGradient>
            <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0a1118" />
              <stop offset="100%" stopColor="#04070a" />
            </linearGradient>
          </defs>
          <rect width="1920" height="1080" fill="url(#stageGlow)" />
          {/* 讲台 */}
          <g transform="translate(1030, 560)">
            <polygon points="40,30 330,30 296,340 76,340" fill="#0b1015" />
            <polygon points="40,30 330,30 318,58 52,58" fill="#141c24" />
            <line x1="150" y1="30" x2="118" y2="-84" stroke="#1d2830" strokeWidth="7" strokeLinecap="round" />
            <circle cx="116" cy="-92" r="12" fill="#22303a" />
          </g>
          {/* 演讲者剪影（背光轮廓） */}
          <g transform="translate(1190, 380)">
            <path d="M -170 480 L -150 120 C -130 -10 130 -10 150 120 L 170 480 Z" fill="#0d1319" />
            <ellipse cx="0" cy="-66" rx="52" ry="62" fill="#10161c" />
            <path d="M -70 -40 C -40 -108 40 -108 70 -40" fill="none" stroke="rgba(150,215,240,0.3)" strokeWidth="3" />
            <path d="M -150 120 C -130 -10 130 -10 150 120" fill="none" stroke="rgba(150,215,240,0.26)" strokeWidth="3" />
            <ellipse cx="0" cy="-66" rx="52" ry="62" fill="none" stroke="rgba(150,215,240,0.22)" strokeWidth="3" />
          </g>
          <rect y="890" width="1920" height="190" fill="url(#floor)" />
          <rect y="888" width="1920" height="3" fill="rgba(120,190,220,0.12)" />
        </svg>
        {/* 暗部压暗 */}
        <AbsoluteFill style={{background: 'rgba(2,5,8,0.18)'}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- 底部字幕条 ---------- */
const SubtitleTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const active = SUBS.find(([t0, t1]) => frame >= t0 && frame < t1);
  if (!active) return null;
  const [t0, t1, text] = active;
  const enter = voxEase((gfx(frame) - t0) / 9);
  const exit = clamp01((t1 - frame) / 8);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 40,
        zIndex: 80,
        display: 'flex',
        justifyContent: 'center',
        opacity: Math.min(enter < 1 ? enter : 1, exit),
        transform: `translateY(${(1 - enter) * 16}px)`,
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(8,8,10,0.52)',
          padding: '9px 32px',
          borderRadius: 6,
          fontFamily: F_SUB,
          fontSize: 45,
          fontWeight: 700,
          color: '#fff',
          letterSpacing: 2.5,
          textShadow: '0 0 7px rgba(0,0,0,0.9), 0 2px 2px #000',
          WebkitTextStroke: '0.8px #000',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </div>
  );
};

/* ---------- 故障横条纹 ---------- */
const GlitchBands: React.FC<{start: number; end: number}> = ({start, end}) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= end) return null;
  const env = Math.sin(((frame - start) / (end - start)) * Math.PI);
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const seed = Math.floor((frame - start) / 7) * 7 + i * 13;
        const y = 60 + rand(seed) * 900;
        const hgt = 4 + rand(seed + 1) * 24;
        const xj = (rand(seed + 2) - 0.5) * 70;
        const op = (0.06 + rand(seed + 3) * 0.17) * env;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: y,
              height: hgt,
              background: i % 2 === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(8,10,14,0.85)',
              opacity: op,
              transform: `translateX(${xj}px)`,
              mixBlendMode: 'overlay',
              zIndex: 60,
            }}
          />
        );
      })}
    </>
  );
};

/* ============================================================
   主场景
   ============================================================ */
export const NewsCommentaryDoc: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  /* --- 报纸1 入场 + Ken Burns --- */
  const paperIn = spring({
    frame: frame - T.paperIn,
    fps,
    config: {damping: 15, stiffness: 105, mass: 1.05},
  });
  const paperOpacity = clamp01((frame - T.paperIn) / 12);
  const paperScale = interpolate(paperIn, [0, 1], [1.15, 1]);
  const paperRot = interpolate(paperIn, [0, 1], [-2.6, -0.55]);
  const kenburns = interpolate(frame, [96, 700], [0, 1], {
    extrapolateRight: 'clamp',
  });

  /* --- 红色高亮 --- */
  const hlProgress =
    frame >= T.hlStart ? stepped(voxEase((frame - T.hlStart) / T.hlDur), 7) : 0;

  /* --- 背景报纸切换（1 → 2，故障条纹） --- */
  const swapP1 = stepped(clamp01((frame - (T.swapStart + 4)) / 26), 3);
  const swapP2 = stepped(clamp01((frame - (T.swapStart + 24)) / 30), 3);
  const p2YOff = (1 - swapP2) * 14;

  /* --- 人物 --- */
  const p1 = spring({frame: frame - T.p1In, fps, config: {damping: 15, stiffness: 110}});
  const p2 = spring({frame: frame - T.p2In, fps, config: {damping: 15, stiffness: 110}});
  const outP = clamp01((frame - T.outStart) / 56);

  /* --- 气泡 --- */
  const b1 = spring({
    frame: gfx(frame - T.bub1In),
    fps,
    config: {damping: 12, stiffness: 160, mass: 0.7},
  });
  const b2 = spring({
    frame: gfx(frame - T.bub2In),
    fps,
    config: {damping: 12, stiffness: 160, mass: 0.7},
  });
  const bub1Text = frame < T.bub1Swap ? '只要你愿意搬' : '条件随便开！';
  const bub1Jitter = frame >= T.bub1Swap && frame < T.bub1Swap + 8 ? (rand(frame) - 0.5) * 9 : 0;

  /* --- 半调照片背景 + 报纸堆叠 --- */
  const photoIn = clamp01((frame - T.photoIn) / 30);
  const sheetDrop = (d: number) =>
    spring({frame: frame - (T.stackStart + d), fps, config: {damping: 13, stiffness: 120, mass: 1.2}});
  const stackZoom = interpolate(frame, [965, 1080], [1, 1.035], {extrapolateLeft: 'clamp'});

  /* --- 彩色半调终卡 --- */
  const fp = stepped(voxEase((frame - T.finalIn) / 54), 6);
  const finalZoom = 1 + interpolate(frame, [1134, 1200], [0, 0.05], {extrapolateLeft: 'clamp'});
  const fadeOut = clamp01((frame - T.fadeStart) / 18);

  /* --- 背景压暗（报纸登场后 footage 退后，照片背景登场后撤掉） --- */
  const dim = 0.62 * clamp01((frame - T.paperIn) / 24) * (1 - photoIn);

  return (
    <AbsoluteFill style={{backgroundColor: '#000', overflow: 'hidden'}}>
      {/* ── 1. 新闻 footage 层 ── */}
      <StageFootage />

      {/* ── 2. 半调照片背景（第 15s 起） ── */}
      <AbsoluteFill style={{opacity: photoIn, zIndex: 2}}>
        <Img
          src={staticFile('city-skyline-bg.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'grayscale(1) contrast(1.15) brightness(0.9)',
          }}
        />
        <AbsoluteFill
          style={{
            backgroundImage: DOTS(6, 'rgba(10,8,5,0.6)'),
            backgroundSize: '6px 6px',
            mixBlendMode: 'multiply',
            opacity: 0.55,
          }}
        />
        <AbsoluteFill style={{background: 'rgba(0,0,0,0.42)'}} />
      </AbsoluteFill>

      {/* footage 压暗 */}
      <AbsoluteFill style={{background: `rgba(0,0,0,${dim})`, zIndex: 3}} />

      {/* ── 3. 背景报纸层（版面 1 → 2 交叉切换） ── */}
      <AbsoluteFill
        style={{
          zIndex: 4,
          opacity: photoIn > 0 ? (1 - photoIn) * paperOpacity * (1 - swapP1) : paperOpacity * (1 - swapP1),
          transform: `rotate(${paperRot}deg) scale(${paperScale * (1 + kenburns * 0.045)})`,
        }}
      >
        <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{transform: 'scale(1.09) translateY(-14px)'}}>
            <Newspaper paper={PAPER_1} highlightProgress={hlProgress} />
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          zIndex: 5,
          opacity: paperOpacity * swapP2 * (1 - photoIn),
          transform: `rotate(${paperRot + 0.3}deg) scale(${paperScale * (1 + kenburns * 0.05)}) translateY(${p2YOff}px)`,
        }}
      >
        <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{transform: 'scale(1.09) translateY(-10px)'}}>
            <Newspaper paper={PAPER_2} />
          </div>
        </AbsoluteFill>
      </AbsoluteFill>

      {/* ── 4. 抠图人物 ── */}
      {frame >= T.p1In && outP < 1 ? (
        <CutoutFigure
          src="person-cutout.png"
          w={470}
          h={705}
          x={-620}
          ready={p1}
          exitP={outP}
          dotMask
          style={{left: 122, bottom: -46}}
        />
      ) : null}
      {frame >= T.p2In && outP < 1 ? (
        <CutoutFigure
          src="newsdoc-pm-cutout.png"
          w={414}
          h={620}
          x={640}
          ready={p2}
          exitP={outP}
          dotMask
          style={{right: 150, bottom: -40}}
        />
      ) : null}

      {/* ── 5. 像素对话气泡 ── */}
      {frame >= T.bub1In && outP < 1 ? (
        <PixelBubble
          text={bub1Text}
          pop={b1 * (1 - outP)}
          tail="left"
          rotate={-2}
          jitter={bub1Jitter}
          style={{left: 196, top: 190}}
        />
      ) : null}
      {frame >= T.bub2In && outP < 1 ? (
        <PixelBubble
          text="尼奏凯！"
          pop={b2 * (1 - outP)}
          tail="right"
          rotate={2}
          style={{right: 380, top: 395}}
        />
      ) : null}

      {/* ── 6. 故障横条纹（报纸切换期） ── */}
      <GlitchBands start={T.swapStart} end={T.swapStart + 70} />

      {/* ── 7. 实体报纸堆叠落下（第 15s 起） ── */}
      {frame >= T.stackStart ? (
        <AbsoluteFill
          style={{
            zIndex: 10,
            opacity: clamp01((frame - T.stackStart) / 8) * (1 - fp),
            transform: `scale(${stackZoom})`,
          }}
        >
          <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <div style={{position: 'relative', width: 1500, height: 980}}>
              {[
                {d: 0, rot: 2.6, dx: -26, dy: 12, v: 0},
                {d: 6, rot: -1.8, dx: 22, dy: -8, v: 1},
                {d: 12, rot: 0.5, dx: 0, dy: 0, v: -1},
              ].map((sht, i) => {
                const dp = sheetDrop(sht.d);
                return (
                  <div
                    key={i}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      opacity: clamp01(dp * 2),
                      transform: `translate(${(1 - dp) * -60 + sht.dx}px, ${(1 - dp) * -1150 + sht.dy}px) rotate(${(1 - dp) * sht.rot * 3 + sht.rot}deg)`,
                    }}
                  >
                    {i < 2 ? (
                      <BlankSheet variant={sht.v === -1 ? 1 : sht.v} w={1500} />
                    ) : (
                      <div style={{boxShadow: '0 34px 90px rgba(0,0,0,0.6)'}}>
                        <Newspaper paper={PAPER_2} w={1500} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}

      {/* ── 8. 彩色半调终卡 ── */}
      <AbsoluteFill
        style={{
          zIndex: 40,
          clipPath: `inset(0 0 ${(1 - fp) * 100}% 0)`,
        }}
      >
        <AbsoluteFill style={{transform: `scale(${finalZoom})`}}>
          <Img
            src={staticFile('BYD_headquarters_building_1_pexels.jpeg')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'saturate(1.4) contrast(1.12) brightness(1.02)',
            }}
          />
          <AbsoluteFill
            style={{
              backgroundImage: DOTS(6, 'rgba(20,16,10,0.5)'),
              backgroundSize: '6px 6px',
              mixBlendMode: 'multiply',
              opacity: 0.5,
            }}
          />
          <AbsoluteFill
            style={{
              background:
                'linear-gradient(0deg, rgba(0,0,0,0.62) 0%, transparent 34%), linear-gradient(180deg, rgba(0,0,0,0.34) 0%, transparent 22%)',
            }}
          />
          {/* kicker + caption */}
          <div
            style={{
              position: 'absolute',
              left: 70,
              top: 58,
              fontFamily: F_SUB,
              fontSize: 30,
              fontWeight: 700,
              color: '#fff',
              letterSpacing: 5,
              textShadow: '0 2px 8px rgba(0,0,0,0.8)',
            }}
          >
            ■ 现场追踪
          </div>
          <div
            style={{
              position: 'absolute',
              left: 70,
              bottom: 96,
              fontFamily: F_SUB,
              fontSize: 46,
              fontWeight: 700,
              color: '#fff',
              letterSpacing: 3,
              textShadow: '0 2px 10px rgba(0,0,0,0.85)',
            }}
          >
            东南亚，正在成为全球汽车产业的新战场
          </div>
        </AbsoluteFill>
      </AbsoluteFill>

      {/* ── 9. 字幕 / 全局质感层 ── */}
      <SubtitleTrack />
      <PaperOverlay />
      <ScanlinesOverlay />
      <Vignette />
      <GrainOverlay />
      <AbsoluteFill style={{zIndex: 99, background: '#000', opacity: fadeOut, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};

export const NEWS_DOC_DURATION = DURATION;
