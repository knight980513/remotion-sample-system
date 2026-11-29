import React from 'react';
import {AbsoluteFill, Img, Video, staticFile, useCurrentFrame} from 'remotion';
import {F_BODY, F_HEAD, F_HEI, F_YH, FilmLook, LightSweep, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, lerp, nz, ss, snz, useBreath} from './kit';

/* 复刻01 v7：矿产资源讲解（10.2s）
   幕布撕边对齐参考图2：大起伏有机撕口（像山地轮廓）+ 小撕裂细节，
   无羽化、无遮罩、无底部压暗带 → 不再出现"分层/透明边框"。
   内容演化跟文案：绶带章（全球第一/二/五）+ 深色大字计数 +
   工业金属排名盖章 + 出口组扫光 */

const DUR = 612;
const GREEN = '#b8e63c';

/* ---------- 撕边轮廓：大起伏 + 小撕裂（双层噪声，仅顶部直边） ---------- */
const CW = 1676;
const CH = 950;

// 右缘：顶部贴紧角点（y=0 时内收为 0），向下撕开
const rightPts = (() => {
  const pts: [number, number][] = [];
  for (let y = 0; y <= CH * 0.88; y += 24) {
    const big = 42 + 34 * snz(y / 130, 53);
    const tiny = 7 * nz(y * 1.9);
    const inset = (big + tiny) * ss(y / 140); // 角点平滑：靠顶时贴边
    pts.push([CW - Math.max(3, inset), y + 5 * nz(y + 3)]);
  }
  return pts;
})();
// 左缘：底部贴紧角点，向上撕开
const leftPts = (() => {
  const pts: [number, number][] = [];
  for (let y = CH * 0.84; y >= 0; y -= 24) {
    const big = 40 + 34 * snz(y / 140, 71);
    const tiny = 7 * nz(y * 2.1);
    const inset = (big + tiny) * ss((CH - y) / 140); // 靠顶时贴边
    pts.push([Math.max(3, inset), y + 5 * nz(y + 5)]);
  }
  return pts;
})();
// 底缘：从【右缘终点】出发，到【左缘起点】收束 —— 角落无缝，无楔形
const bottomPts = (() => {
  const pts: [number, number][] = [];
  const [xR, yR] = rightPts[rightPts.length - 1];
  const [xL, yL] = leftPts[0];
  const span = Math.max(1, xR - xL);
  for (let x = xR; x >= xL; x -= 22) {
    const w = ss(Math.min(xR - x, x - xL) / 150); // 距两角越近越贴合角点高度
    const yCorner = lerp(yR, yL, (xR - x) / span);
    const big = 105 + 70 * snz(x / 230, 31);
    const mid = 30 * snz(x / 90, 47);
    const tiny = 9 * nz(x * 1.7);
    const yTorn = CH - 46 - Math.max(12, big + mid + tiny);
    pts.push([x, lerp(yCorner, yTorn, w)]);
  }
  return pts;
})();

const tornPath = (() => {
  let d = `M 0 0`;
  for (const [x, y] of rightPts) d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  for (const [x, y] of bottomPts) d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  for (const [x, y] of leftPts) d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  return d + ' Z';
})();
const CLIP_CSS = `path('${tornPath.replace(/"/g, '')}')`;

/* ---------- 数据 ---------- */
type Bar = {name: string; v: number; rank: number; hl?: string; hlDark?: string; pct?: number; ribbon?: string};
const GROUPS: {label: string; bars: Bar[]}[] = [
  {label: '储量占全球份额', bars: [
    {name: '镍', v: 22.5, rank: 1, hl: '#e0566a', hlDark: '#a82743', pct: 22.5, ribbon: '全球第一'},
    {name: '锡', v: 17, rank: 2, hl: '#dcc22e', hlDark: '#8f7d0e', pct: 17, ribbon: '全球第二'},
    {name: '金', v: 5, rank: 5, hl: '#e08bb0', hlDark: '#a84878', pct: 5, ribbon: '全球第五'},
    {name: '铝土矿', v: 4, rank: 6},
    {name: '铜', v: 3, rank: 10},
  ]},
  {label: '出口占全球份额', bars: [
    {name: '锡', v: 34, rank: 1},
    {name: '铁合金', v: 18, rank: 1},
    {name: '煤炭', v: 16.5, rank: 2},
    {name: '铝土矿', v: 6.5, rank: 5},
    {name: '石油气', v: 3, rank: 10},
  ]},
];

/* 大字滚动计数（深色，奶油纸上清晰） */
const Counter: React.FC<{value: number; p: number; color: string}> = ({value, p, color}) => (
  <div style={{
    fontFamily: 'Georgia, serif', fontSize: 46, fontWeight: 700, color,
    opacity: clamp01(p * 2.2),
    transform: `translateY(${(1 - backOut(p, 1.6)) * 18}px) scale(${0.7 + backOut(p, 1.6) * 0.3})`,
    whiteSpace: 'nowrap',
  }}>
    {(value * easeOut(p)).toFixed(1)}%
  </div>
);

/* 燕尾绶带章 */
const Ribbon: React.FC<{text: string; color: string; p: number}> = ({text, color, p}) => {
  if (p <= 0) return null;
  const e = backOut(p, 1.7);
  return (
    <div style={{
      width: 200, height: 60, position: 'relative',
      transform: `scaleX(${e}) rotate(${(1 - p) * -4}deg)`,
      filter: 'drop-shadow(0 10px 22px rgba(40,20,10,0.35))',
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: `linear-gradient(180deg, ${color} 0%, ${color}c8 100%)`,
        clipPath: 'polygon(0px 0px, 200px 0px, 184px 30px, 200px 60px, 0px 60px, 16px 30px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{
          fontFamily: F_HEI, fontSize: 36, fontWeight: 700, color: '#fff',
          letterSpacing: 3, textShadow: '0 2px 3px rgba(0,0,0,0.3)',
        }}>{text}</span>
      </div>
      <div style={{
        position: 'absolute', left: '50%', bottom: -9, width: 0, height: 0,
        transform: 'translateX(-50%)',
        borderLeft: '11px solid transparent', borderRight: '11px solid transparent',
        borderTop: `10px solid ${color}99`,
      }} />
    </div>
  );
};

/* ---------- 档案化色彩抠图（移植 KoreaBubbleVox ArchiveGate / Vox 精髓） ----------
   整张先全灰 → SVG feColorMatrix 色相门控：仅目标色相区域"啪"地亮出彩色
   → 半调网点（按抠图形状遮罩）→ 档案暗角 */
const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const hueOf = ([r, g, b]: [number, number, number]): number => {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const d = max - min;
  if (d === 0) return 0;
  let h = 0;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
};

const ArchiveGateCutout: React.FC<{f: number; src: string; preserveColor: string; gateStart: number}> = ({f, src, preserveColor, gateStart}) => {
  const url = staticFile(src);
  const targetHue = hueOf(hexToRgb(preserveColor));
  const rotateDeg = (360 - targetHue) % 360;
  const gateMatrix = ['1 0 0 0 0', '0 1 0 0 0', '0 0 1 0 0', '1 -0.5 -0.5 0 0'].join(' ');
  const gateP = easeOut(ss((f - gateStart) / 28));
  const dotP = ss((f - (gateStart - 4)) / 22) * 0.38;
  const filterId = `repl01-gate-${targetHue.toFixed(0)}`;
  const shapeMask = {
    maskImage: `url(${url})`,
    WebkitMaskImage: `url(${url})`,
    maskSize: 'auto 100%',
    WebkitMaskSize: 'auto 100%' as const,
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat' as const,
    maskPosition: 'left top',
    WebkitMaskPosition: 'left top',
  };
  return (
    <div style={{position: 'relative'}}>
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values={`${rotateDeg.toFixed(2)}`} result="rotated" />
            <feColorMatrix type="matrix" values={gateMatrix} in="rotated" result="mask" />
            <feComposite operator="in" in="SourceGraphic" in2="mask" />
          </filter>
        </defs>
      </svg>
      {/* 底层：全灰（文档流内，撑起容器宽度） */}
      <Img src={url} style={{display: 'block', height: '100%', width: 'auto', filter: 'grayscale(1) contrast(1.18) brightness(0.95)'}} />
      {/* 门控层：目标色相亮出 */}
      <div style={{position: 'absolute', inset: 0, opacity: gateP}}>
        <Img src={url} style={{display: 'block', height: '100%', width: 'auto', filter: `url(#${filterId}) contrast(1.18) brightness(0.95)`}} />
      </div>
      {/* 半调网点（裁进抠图形状） */}
      <div style={{
        position: 'absolute', inset: 0, opacity: dotP, pointerEvents: 'none',
        backgroundImage: 'radial-gradient(circle, rgba(30,22,15,0.9) 1.5px, transparent 2px)',
        backgroundSize: '9px 9px',
        mixBlendMode: 'multiply',
        ...shapeMask,
      }} />
      {/* 档案暗角（裁进抠图形状） */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        boxShadow: 'inset 0 0 90px rgba(20,15,10,0.5)',
        ...shapeMask,
      }} />
    </div>
  );
};

export const Repl01: React.FC = () => {
  const f = useCurrentFrame();

  const dropT = ss((f - 58) / 78);
  const liftT = ss((f - 545) / 58);
  const dropH = easeOutQuint(dropT) * (1 - easeOutQuint(liftT));
  const sway = Math.sin(dropT * 9) * (1 - dropT) * 0.8;

  const landed = ss((f - 130) / 12);
  const titleReveal = ss((f - 136) / 30);
  const underline = ss((f - 154) / 24);
  const gridDraw = (i: number) => ss((f - 146 - i * 3) / 20);
  const barP = (i: number) => landed * backOut(ss((f - 150 - i * 5) / 34), 1.4);
  const niP = ss((f - 142) / 36);
  const xiP = ss((f - 202) / 36);
  const jinP = ss((f - 280) / 36);
  const othersP = (idx: number) => ss((f - 372 + idx * 9) / 24);
  const exportSweep = ss((f - 458) / 70);
  const sourceP = ss((f - 210) / 30);
  const chartB = useBreath(2, 220, 4);

  const hlOf = (idx: number) => (idx === 0 ? niP : idx === 1 ? xiP : idx === 2 ? jinP : 0);
  const CH_H = 300;

  return (
    <AbsoluteFill style={{backgroundColor: '#0c0b09', overflow: 'hidden', fontFamily: F_YH}}>
      {/* ══ 背景实拍视频 ══ */}
      <Stage from={-30} to={DUR + 40} z={1} pad={20}
        cam={[[-30, 1.06, 20, -30], [300, 1.02, 0, 0], [612, 1.1, -20, 20]]}
        enterPush={0.04} breath={4}>
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <div style={{position: 'absolute', inset: '-4%', transform: `scale(${lerp(1.04, 1.16, ss(f / (DUR + 40)))})`}}>
            <Video
              src={staticFile('market_street_crowd_1_pexels.mp4')}
              style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(0.82) contrast(1.1) brightness(0.9) sepia(0.12)'}}
            />
          </div>
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(30,20,10,0.18) 0%, transparent 35%, rgba(15,10,5,0.42) 88%)'}} />
          <AbsoluteFill style={{background: 'rgba(120,90,50,0.06)', mixBlendMode: 'overlay'}} />
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 200, background: 'linear-gradient(180deg, transparent, rgba(12,8,4,0.5) 75%)'}} />
          <div style={{
            position: 'absolute', left: 40, bottom: 112,
            opacity: ss((f - 18) / 22) * (1 - liftT),
            transform: `translateY(${(1 - ss((f - 18) / 26)) * 18}px)`,
          }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 10,
              backgroundColor: 'rgba(14,10,6,0.62)', borderRadius: 6, padding: '6px 14px',
              border: '1px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(4px)',
            }}>
              <span style={{
                width: 8, height: 8, borderRadius: '50%', backgroundColor: '#e0483a',
                boxShadow: '0 0 10px rgba(224,72,58,0.8)',
                opacity: 0.55 + 0.45 * Math.sin(f / 9),
              }} />
              <span style={{fontFamily: F_HEI, fontSize: 19, fontWeight: 700, color: 'rgba(255,255,255,0.94)', letterSpacing: 3}}>
                实拍素材 · 东南亚市集（示意画面）
              </span>
            </div>
          </div>
          <LightSweep opacity={0.06} period={420} />
        </AbsoluteFill>
      </Stage>

      {/* ══ 右侧楼宇抠图（档案化色彩处理：全灰 → 蓝色玻璃门控亮出 + 半调网点） ══ */}
      <AbsoluteFill style={{zIndex: 6, pointerEvents: 'none'}}>
        <div style={{
          position: 'absolute', right: -80, top: '4%', height: '104%',
          opacity: ss((f - 140) / 32) * (1 - liftT * 0.4),
          transform: `translateY(${(1 - backOut(ss((f - 140) / 40), 1.4)) * 170}px) translateX(${kf(f, [[138, 40], [612, -30]])}px)`,
          maskImage: 'linear-gradient(to right, transparent 0%, black 24%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 24%)',
        }}>
          <ArchiveGateCutout f={f} src="collage-skyline-cutout.png" preserveColor="#3A7CA5" gateStart={152} />
        </div>
      </AbsoluteFill>

      {/* ══ 撕边纸幕布（无羽化，边缘即轮廓） ══ */}
      <AbsoluteFill style={{zIndex: 4, pointerEvents: 'none'}}>
        <div style={{
          position: 'absolute', left: 30, top: 0, width: CW, height: CH,
          transform: `translateY(${-CH * (1 - dropH)}px) rotate(${sway}deg)`,
          transformOrigin: 'top center',
        }}>
          <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{
            position: 'absolute', inset: 0,
            filter: 'drop-shadow(0 14px 24px rgba(8,6,3,0.3))',
          }}>
            <defs>
              <pattern id="paperGrid" width="46" height="46" patternUnits="userSpaceOnUse">
                <path d="M 46 0 L 0 0 0 46" fill="none" stroke="rgba(70,60,40,0.05)" strokeWidth="1" />
              </pattern>
              <linearGradient id="paperTop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.5)" />
                <stop offset="10%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>
            </defs>
            <path d={tornPath} fill="#f4f0e6" />
            <path d={tornPath} fill="url(#paperGrid)" />
            <path d={tornPath} fill="url(#paperTop)" />
            {/* 撕口内侧的细微阴影线（贴边，非分层带） */}
            <path d={tornPath} fill="none" stroke="rgba(120,95,55,0.28)" strokeWidth={2.5} strokeLinejoin="round" />
          </svg>

          {/* 内容层（同形裁剪） */}
          <div style={{
            position: 'absolute', inset: 0,
            clipPath: CLIP_CSS,
            WebkitClipPath: CLIP_CSS,
          }}>
            <div style={{position: 'absolute', left: 0, top: 0, width: CW, height: CH, transform: `translate(${chartB.x}px, ${chartB.y}px)`}}>
              {/* 标题 */}
              <div style={{
                position: 'absolute', left: 76, top: 40, right: 76,
                display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
                clipPath: `inset(0 ${(1 - titleReveal) * 100}% 0 0)`,
              }}>
                <span style={{fontFamily: F_HEAD, fontSize: 34, fontWeight: 700, color: '#17130c', letterSpacing: 2, whiteSpace: 'nowrap'}}>
                  资源档案 VOL.01｜印尼主要矿产资源全球份额及排名
                </span>
                <span style={{fontFamily: F_BODY, fontSize: 19, color: '#6a6152', whiteSpace: 'nowrap'}}>2025 · 环球资源观察</span>
              </div>
              <div style={{
                position: 'absolute', left: 76, top: 90, width: 1250, height: 3.5,
                background: 'linear-gradient(90deg, #8a2029, #c8a03a)',
                transform: `scaleX(${underline})`, transformOrigin: 'left',
              }} />

              {/* 图表 */}
              <div style={{position: 'absolute', left: 76, top: 150, right: 76, display: 'flex'}}>
                <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: CH_H, paddingRight: 12, textAlign: 'right', fontFamily: F_BODY}}>
                  {[40, 35, 30, 25, 20, 15, 10, 5, 0].map((t, i) => (
                    <span key={t} style={{
                      fontSize: 18, color: '#5a5244',
                      opacity: ss((f - 148 - i * 2.4) / 14),
                      transform: `translateX(${(1 - ss((f - 148 - i * 2.4) / 14)) * -10}px)`,
                    }}>{t}%</span>
                  ))}
                </div>
                <div style={{flex: 1}}>
                  <div style={{position: 'relative', height: CH_H, borderLeft: '2px solid #241c10'}}>
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                      <div key={i} style={{
                        position: 'absolute', left: 0, top: `${(i / 8) * 100}%`, right: 0,
                        borderTop: '1px solid rgba(40,30,15,0.13)',
                        transform: `scaleX(${gridDraw(i)})`, transformOrigin: 'left',
                      }} />
                    ))}
                    <div style={{position: 'absolute', inset: 0, display: 'flex'}}>
                      {GROUPS.map((g, gi) => (
                        <div key={gi} style={{flex: 1, display: 'flex'}}>
                          {g.bars.map((b, bi) => {
                            const idx = gi * 5 + bi;
                            const p = clamp01(barP(idx));
                            const hPct = (b.v / 40) * 100;
                            const hlV = gi === 0 ? hlOf(bi) : 0;
                            const rankPop = idx < 3
                              ? backOut(ss((f - (idx === 0 ? 168 : idx === 1 ? 228 : 306)) / 22), 2.2)
                              : backOut(othersP(idx - 3), 2.2);
                            return (
                              <div key={bi} style={{flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', height: '100%'}}>
                                {b.hl ? (
                                  <div style={{
                                    position: 'absolute', bottom: -4, width: '94%', height: `${hPct + 6}%`,
                                    background: `radial-gradient(85% 92% at 50% 100%, ${b.hl} 0%, ${b.hl}bb 52%, transparent 100%)`,
                                    opacity: hlV * (0.42 + 0.1 * Math.sin(f / 14 + idx)),
                                    transform: `scaleY(${0.72 + hlV * 0.28}) skewX(${(1 - hlV) * -7}deg)`,
                                    transformOrigin: 'bottom', borderRadius: 6,
                                  }} />
                                ) : null}
                                {/* 柱体：白色瓷面按钮（渐变柱面 + 顶光内高光 + 内底阴影 + 左缘反光 + 外投影 + 上扫釉光） */}
                                <div style={{position: 'relative', width: '38%', height: `${hPct}%`, zIndex: 2}}>
                                  <div style={{
                                    position: 'absolute', inset: 0,
                                    borderRadius: '9px 9px 2px 2px',
                                    background: `linear-gradient(180deg, #ffffff 0%, #f2f0ea 46%, #dcd9d0 100%)`,
                                    transform: `scaleY(${p})`, transformOrigin: 'bottom',
                                    border: '1.5px solid rgba(255,255,255,0.85)',
                                    boxShadow: `
                                      0 16px 32px rgba(75,65,45,0.38),
                                      inset 0 3px 6px rgba(255,255,255,0.95),
                                      inset 0 -10px 18px rgba(125,115,92,0.4),
                                      inset 3px 0 6px rgba(255,255,255,0.75),
                                      inset -3px 0 8px rgba(125,115,92,0.3)
                                    `,
                                    overflow: 'hidden',
                                  }}>
                                    {/* 顶部釉面高光 */}
                                    <div style={{
                                      position: 'absolute', left: 0, right: 0, top: 0, height: 9,
                                      background: 'linear-gradient(180deg, rgba(255,255,255,0.95), transparent)',
                                      borderRadius: '9px 9px 0 0',
                                    }} />
                                    {/* 左缘反光条（圆柱曲率） */}
                                    <div style={{
                                      position: 'absolute', left: 2, top: '4%', bottom: 0, width: '20%',
                                      background: 'linear-gradient(90deg, rgba(255,255,255,0.85), transparent)',
                                      filter: 'blur(1px)',
                                    }} />
                                    {/* 右缘背光（圆柱暗部） */}
                                    <div style={{
                                      position: 'absolute', right: 0, top: 0, bottom: 0, width: '16%',
                                      background: 'linear-gradient(270deg, rgba(125,115,92,0.28), transparent)',
                                    }} />
                                    {/* 周期性上扫光泽（各柱错峰） */}
                                    {(() => {
                                      const t = ((f + idx * 37) % 260) / 260;
                                      return (
                                        <div style={{
                                          position: 'absolute', left: 0, right: 0, height: '34%',
                                          bottom: `${t * 128 - 18}%`,
                                          background: 'linear-gradient(180deg, transparent, rgba(255,255,255,0.9), transparent)',
                                          opacity: Math.sin(Math.PI * t) * (p > 0.98 ? 1 : 0),
                                        }} />
                                      );
                                    })()}
                                  </div>
                                </div>
                                {b.ribbon ? (
                                  <div style={{position: 'absolute', bottom: `${hPct + 21}%`, zIndex: 5}}>
                                    <Ribbon text={b.ribbon} color={b.hl ?? '#8a2029'} p={hlV} />
                                  </div>
                                ) : (
                                  <div style={{
                                    position: 'absolute', bottom: `${hPct + 2.5}%`,
                                    fontFamily: F_HEI, fontSize: 22, fontWeight: 700, color: '#17130c',
                                    opacity: clamp01(rankPop * 1.5),
                                    transform: `translateY(${(1 - rankPop) * 14}px) rotate(${(1 - rankPop) * -10}deg) scale(${0.7 + rankPop * 0.3})`,
                                  }}>{b.rank}</div>
                                )}
                                {b.pct !== undefined && b.hlDark ? (
                                  <div style={{position: 'absolute', bottom: `${hPct + 3.5}%`, zIndex: 5}}>
                                    <Counter value={b.pct} p={hlV} color={b.hlDark ?? '#333'} />
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                    {/* 出口组扫光 */}
                    <div style={{position: 'absolute', left: '50%', top: 0, bottom: 0, width: '50%', overflow: 'hidden', pointerEvents: 'none'}}>
                      <div style={{
                        position: 'absolute', top: 0, bottom: 0, width: 130,
                        background: 'linear-gradient(90deg, transparent, rgba(184,230,60,0.4), transparent)',
                        transform: `translateX(${lerp(-140, 620, easeOut(exportSweep))}px)`,
                        opacity: exportSweep > 0.02 && exportSweep < 0.98 ? 1 : 0,
                        mixBlendMode: 'multiply',
                      }} />
                    </div>
                  </div>
                  <div style={{display: 'flex', borderTop: '2px solid #241c10'}}>
                    {GROUPS.map((g, gi) => (
                      <div key={gi} style={{flex: 1, display: 'flex'}}>
                        {g.bars.map((b, bi) => (
                          <div key={bi} style={{
                            flex: 1, textAlign: 'center', fontSize: 21, color: '#241c10', paddingTop: 9, fontFamily: F_BODY,
                            opacity: ss((f - 168 - bi * 3) / 16),
                            transform: `translateY(${(1 - ss((f - 168 - bi * 3) / 16)) * 10}px)`,
                          }}>{b.name}</div>
                        ))}
                      </div>
                    ))}
                  </div>
                  <div style={{display: 'flex', borderTop: '1px solid #8a8172', marginTop: 11, paddingTop: 7}}>
                    {GROUPS.map((g, gi) => {
                      const gp = ss((f - 176 + gi * 8) / 22);
                      return (
                        <div key={gi} style={{
                          flex: 1, textAlign: 'center', fontSize: 21, color: '#4a4234', letterSpacing: 2,
                          opacity: gp, transform: `translateY(${(1 - gp) * 12}px)`,
                        }}>{g.label}</div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 来源行 */}
              <div style={{
                position: 'absolute', left: 76, top: 620,
                fontSize: 21, color: '#3a3226', fontFamily: F_BODY,
                clipPath: `inset(0 ${(1 - landed * sourceP) * 100}% 0 0)`,
                whiteSpace: 'nowrap',
              }}>
                数据来源：公开资料整理 · 数值仅为示意<span style={{opacity: sourceP > 0.9 && f % 16 < 8 ? 1 : 0}}>▌</span>
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>

      <Sub size={44} subs={[
        [10, 74, '印尼的矿产资源非常丰富'],
        [78, 190, '印尼的镍矿储量全球第一'],
        [196, 266, '锡储量全球第二'],
        [272, 358, '黄金储量全球第五'],
        [366, 448, '钢铁铝这些工业金属的'],
        [452, 540, '储量同样位于世界前列'],
        [552, 612, '家门口的宝藏根本挖不完'],
      ]} />
      <FilmLook grain={0.07} vig={0.32} />
    </AbsoluteFill>
  );
};

export const REPL01_DURATION = DUR;
