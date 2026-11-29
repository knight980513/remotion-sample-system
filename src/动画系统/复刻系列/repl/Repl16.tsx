import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {Bg, F_BODY, F_HEAD, F_HEI, F_KAI, FilmLook, LightSweep, MaskRise, RevealText, SmoothLine, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻16 v2：金价逻辑（30s）
   六幕相机：金价全览→微推→突破区特写 → 新闻卡推近 →
   避险平移 → 跷跷板摇镜 → 地球升起 → 研报 zoom 到高亮行 + 红圈 */

const DUR = 1800;
const GREEN = '#b8e63c';

const GOLD_PTS = (() => {
  const pts: number[] = [];
  let v = 2620;
  for (let i = 0; i <= 120; i++) {
    v += (nz(i * 7) - 0.42) * 60 + 8;
    pts.push(v);
  }
  return pts;
})();

/* 真实素材元素（不再用图画） */
// 金币堆实拍照：黑底 → screen 混合在暗场景隐去底色
const RealGold: React.FC<{p: number; width?: number; style?: React.CSSProperties}> = ({p, width = 240, style}) => (
  <Img
    src={staticFile('coin-stack.png')}
    style={{
      width,
      opacity: clamp01(p * 2),
      transform: `translateY(${(1 - easeOut(p)) * -44}px)`,
      mixBlendMode: 'screen',
      filter: 'saturate(1.12) contrast(1.06)',
      ...style,
    }}
  />
);
// 美钞实拍照：白底 → 贴在浅色卡片上用 multiply 融底
const DollarCard: React.FC<{p: number; width?: number; style?: React.CSSProperties}> = ({p, width = 216, style}) => (
  <div style={{
    width,
    backgroundColor: '#f6f3ec',
    borderRadius: 8,
    padding: '9px 11px 5px',
    boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
    opacity: clamp01(p * 2),
    transform: `translateY(${(1 - backOut(p, 1.5)) * 30}px)`,
    ...style,
  }}>
    <Img
      src={staticFile('dollar-1.png')}
      style={{width: '100%', display: 'block', mixBlendMode: 'multiply', filter: 'contrast(1.06)'}}
    />
  </div>
);
// 美元元素标签
const TagChip: React.FC<{text: string}> = ({text}) => (
  <div style={{marginTop: -14, marginLeft: 20, backgroundColor: 'rgba(20,20,16,0.88)', border: `1.5px solid ${GREEN}`, color: GREEN, fontFamily: F_HEI, fontSize: 21, fontWeight: 700, padding: '3px 13px', display: 'inline-block'}}>
    {text}
  </div>
);

const GoldChart: React.FC<{draw: number; dot1: number; dot2: number; bars: number; showBars: boolean}> = ({draw, dot1, dot2, bars, showBars}) => {
  const W = 1560, H = 640, L = 130, T = 60;
  const yOf = (v: number) => T + H - ((v - 2400) / 2000) * H;
  const xOf = (i: number) => L + (i / (GOLD_PTS.length - 1)) * W;
  const d = GOLD_PTS.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(v).toFixed(1)}`).join(' ');
  let len = 0;
  for (let i = 1; i < GOLD_PTS.length; i++) len += Math.hypot(xOf(i) - xOf(i - 1), yOf(GOLD_PTS[i]) - yOf(GOLD_PTS[i - 1]));
  const hi = Math.min(GOLD_PTS.length - 1, Math.floor(draw * (GOLD_PTS.length - 1) + 0.5));
  return (
    <div style={{position: 'relative'}}>
      <div style={{fontFamily: F_HEAD, fontSize: 62, fontWeight: 700, color: '#e8e6dc', letterSpacing: 8, textAlign: 'center', marginBottom: 20}}>
        2025金价走势图
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 16, opacity: 0.85}}>
        <div style={{display: 'flex', gap: 10}}>
          {['1天', '7天', '3个月', '6个月', '1年', '3年', '10年', '最大'].map((t, i) => (
            <span key={t} style={{backgroundColor: i === 4 ? '#3a3a34' : 'transparent', color: i === 4 ? GREEN : '#8a887e', fontFamily: F_BODY, fontSize: 22, padding: '4px 14px', borderRadius: 4}}>{t}</span>
          ))}
        </div>
        <div style={{display: 'flex', gap: 10}}>
          {['盎司', '克', '千克', '吨', '两'].map((t, i) => (
            <span key={t} style={{backgroundColor: i === 0 ? '#3a3a34' : 'transparent', color: i === 0 ? GREEN : '#8a887e', fontFamily: F_BODY, fontSize: 22, padding: '4px 14px', borderRadius: 4}}>{t}</span>
          ))}
        </div>
      </div>
      <svg width={W + L + 60} height={H + 100} viewBox={`0 0 ${W + L + 60} ${H + 100}`}>
        {[2500, 3000, 3500, 4000].map((v) => (
          <g key={v}>
            <line x1={L} y1={yOf(v)} x2={L + W} y2={yOf(v)} stroke="rgba(200,200,190,0.14)" strokeWidth={1.5} />
            <text x={L - 12} y={yOf(v) + 8} fontSize={24} fill="#8a887e" textAnchor="end" fontFamily={F_BODY}>{v.toLocaleString()}</text>
          </g>
        ))}
        {['2025年1月', '2025年3月', '2025年5月', '2025年7月', '2025年9月', '2025年11月'].map((m, i) => (
          <text key={m} x={L + (i / 5) * W} y={T + H + 46} fontSize={22} fill="#8a887e" textAnchor="middle" fontFamily={F_BODY}>{m}</text>
        ))}
        <SmoothLine d={d} color={GREEN} width={5} draw={draw} len={len * 1.01}
          dotAt={draw < 0.99 ? {x: xOf(hi), y: yOf(GOLD_PTS[hi])} : undefined} />
        {[{p: dot1, i: 24}, {p: dot2, i: 96}].map((o, k) => o.p > 0 ? (
          <g key={k} opacity={clamp01(o.p * 2)}>
            <circle cx={xOf(o.i)} cy={yOf(GOLD_PTS[o.i])} r={30 + snz(k * 9, 3) * 4} fill={GREEN} opacity={0.25} />
            <circle cx={xOf(o.i)} cy={yOf(GOLD_PTS[o.i])} r={14} fill={GREEN} />
          </g>
        ) : null)}
      </svg>
      <div style={{position: 'absolute', left: 250, top: 296, fontFamily: 'Georgia, serif', fontSize: 60, fontWeight: 700, opacity: dot1, textShadow: '0 0 24px rgba(184,230,60,0.4)', color: GREEN}}>
        3000美元/盎司
      </div>
      <div style={{position: 'absolute', right: 110, top: 116, fontFamily: 'Georgia, serif', fontSize: 60, fontWeight: 700, opacity: dot2, textShadow: '0 0 24px rgba(184,230,60,0.4)', color: GREEN}}>
        4000美元/盎司
      </div>
      {showBars ? (
        <div style={{position: 'absolute', left: 140, top: 400, opacity: clamp01(bars * 2), transform: `translateY(${(1 - easeOut(bars)) * -44}px)`}}>
          <RealGold p={1} width={230} />
          <TagChip text="避险属性" />
        </div>
      ) : null}
    </div>
  );
};

export const Repl16: React.FC = () => {
  const f = useCurrentFrame();
  const drawA = ss((f - 10) / 146);
  const d1 = ss((f - 120) / 22);
  const d2 = ss((f - 222) / 24);
  const aOut = 1 - ss((f - 292) / 28);
  const bIn = ss((f - 318) / 28);
  const bOut = 1 - ss((f - 484) / 26);
  const marker = ss((f - 352) / 48);
  const cIn = ss((f - 508) / 28);
  const cOut = 1 - ss((f - 684) / 26);
  const barsC = ss((f - 532) / 28);
  const dIn = ss((f - 708) / 24);
  const dOut = 1 - ss((f - 1064) / 26);
  const tiltAng = Math.sin((f / 90) * Math.PI * 2) * 7 * ss((f - 760) / 44);
  const arrowP = ss((f - 880) / 64);
  const eIn = ss((f - 1088) / 26);
  const globeRise = ss((f - 1090) / 54);
  const headP = (i: number) => ss((f - 1120 - i * 46) / 28);
  const HEADS = [
    'Fed Cuts Rates for First Time This Year',
    'Bank of Canada lowers policy rate 2¾%',
    'New Zealand central bank cuts rates again in a row',
    'Israel central bank announces 25 points cut',
  ];
  const eOut = 1 - ss((f - 1290) / 26);
  const fIn = ss((f - 1314) / 26);
  const trustIn = ss((f - 1340) / 34);
  const fOut = 1 - ss((f - 1462) / 26);
  const gIn = ss((f - 1486) / 30);
  const zoomG = ss((f - 1600) / 72);
  const gScale = kf(zoomG * 100, [[0, 1], [100, 2.6]]) as number;
  const gX = kf(zoomG * 100, [[0, 0], [100, -640]]) as number;
  const gY = kf(zoomG * 100, [[0, 0], [100, 130]]) as number;
  const hlG = ss((f - 1620) / 40);
  const circleDraw = ss((f - 1682) / 46);
  const presenterIn = ss((f - 1740) / 24);
  const goldB = useBreath(3, 200, 9);

  return (
    <AbsoluteFill style={{backgroundColor: '#121210', overflow: 'hidden', fontFamily: F_BODY}}>
      {/* ── A：金价全览（微推 + 突破区特写） ── */}
      <Stage from={-30} to={322} z={1} pad={28}
        cam={[[-30, 1.12, 40, -30], [200, 1.02, 0, 0], [322, 1.16, -180, 60]]}
        enterPush={0.06} exitPush={0.07} breath={4}>
        <Bg base="#171715" blobs={[
          ['rgba(184,230,60,0.07)', 30, 25, 44, 2],
          ['rgba(90,80,40,0.25)', 75, 75, 50, 6],
        ]} dark={0.1} />
        <div style={{position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%,-50%) translateY(${goldB.y * 0.5}px)`, opacity: ss((f - 2) / 22) * aOut}}>
          <GoldChart draw={drawA} dot1={d1} dot2={d2} bars={0} showBars={false} />
        </div>
      </Stage>

      {/* ── B：新闻标题卡 + 绿笔扫过 ── */}
      <Stage from={314} to={514} z={3} pad={26}
        cam={[[314, 1.14, 60, -20], [514, 1.04, -30, 10]]} enterPush={0.06} exitPush={0.06} breath={3}>
        <Bg base="#1c1c1a" blobs={[['rgba(160,160,150,0.1)', 60, 40, 50, 4]]} dark={0.15} />
        <div style={{width: 1500, padding: '0 40px', margin: '120px auto 0'}}>
          <div style={{position: 'relative', display: 'inline-block'}}>
            <span style={{position: 'absolute', left: -14, top: 8, bottom: 8, width: `${marker * 103}%`, background: `linear-gradient(90deg, #c9ef5e, ${GREEN})`, borderRadius: 4, opacity: 0.92}} />
            <span style={{position: 'relative', fontFamily: F_HEI, fontSize: 66, fontWeight: 700, color: '#c8d4ea', lineHeight: 1.55}}>
              Trump delivers fresh tariff threats against EU and China
            </span>
          </div>
          <MaskRise at={370} y={20}>
            <div style={{fontFamily: F_BODY, fontSize: 26, color: '#9a988e', marginTop: 22}}>
              By David Lawder and Andrea Shalal · January 22, 2025
            </div>
          </MaskRise>
          <MaskRise at={392} y={20}>
            <div style={{marginTop: 40, borderTop: '2px solid #6a6860', width: 220, paddingBottom: 8, fontFamily: F_HEI, fontSize: 30, fontWeight: 700, color: '#cfcdc4'}}>
              Summary
            </div>
          </MaskRise>
          {[
            'Slower approach to tariffs a slight relief to markets, industry',
            'China, Mexico, Canada likely to be targeted first',
            'Trade memo calls for April 1 reports on deficits',
          ].map((s, i) => (
            <MaskRise key={i} at={404 + i * 14} y={18}>
              <div style={{display: 'flex', gap: 14, marginTop: 20, fontFamily: F_BODY, fontSize: 27, color: '#b8b6ac'}}>
                <span style={{color: '#8a887e'}}>•</span>{s}
              </div>
            </MaskRise>
          ))}
        </div>
      </Stage>

      {/* ── C：避险平移（镜头移向金条） ── */}
      <Stage from={506} to={712} z={4} pad={26}
        cam={[[506, 1.1, 120, 0], [712, 1.04, -260, 60]]} enterPush={0.05} exitPush={0.05} breath={3}>
        <Bg base="#171715" blobs={[['rgba(120,100,40,0.18)', 40, 60, 52, 3]]} dark={0.12} />
        <div style={{position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', opacity: cIn * cOut}}>
          <GoldChart draw={1} dot1={0} dot2={0} bars={barsC} showBars />
        </div>
      </Stage>

      {/* ── D：跷跷板（摇镜 + 往复倾斜） ── */}
      <Stage from={706} to={1090} z={5} pad={26}
        cam={[[706, 1.14, -40, 30], [900, 1.04, 30, -20], [1090, 1.1, -20, 10]]}
        enterPush={0.06} exitPush={0.05} breath={4}>
        <Bg base="#15181a" blobs={[['rgba(184,230,60,0.06)', 50, 50, 50, 5]]} dark={0.2} />
        <div style={{position: 'absolute', left: '50%', top: 620, transform: 'translateX(-50%)'}}>
          <div style={{
            width: 0, height: 0, margin: '0 auto',
            borderLeft: '48px solid transparent', borderRight: '48px solid transparent',
            borderBottom: `92px solid ${GREEN}`, borderRadius: 10,
            filter: 'drop-shadow(0 14px 30px rgba(0,0,0,0.4))',
          }} />
          <div style={{
            position: 'absolute', left: -580, top: -22, width: 1160, height: 14,
            background: `linear-gradient(180deg, #d2f05a, #9ac028)`, borderRadius: 7,
            transform: `rotate(${tiltAng}deg)`,
            boxShadow: '0 10px 26px rgba(0,0,0,0.4)',
          }} />
          <div style={{position: 'absolute', left: 30, top: -216, transform: `rotate(${-tiltAng}deg)`}}>
            <RealGold p={ss((f - 716) / 24)} width={220} />
            <div style={{marginTop: -10, marginLeft: 30, backgroundColor: 'rgba(20,20,16,0.88)', border: `1.5px solid ${GREEN}`, color: GREEN, fontFamily: F_HEI, fontSize: 25, fontWeight: 700, padding: '5px 16px', display: 'inline-block'}}>
              "跷跷板"效应
            </div>
          </div>
          <div style={{position: 'absolute', right: 56, top: -150, transform: `rotate(${-tiltAng}deg)`}}>
            <DollarCard p={ss((f - 730) / 20)} width={212} />
          </div>
          <svg width={1200} height={430} viewBox="0 0 1200 430" style={{position: 'absolute', left: -600 + 580, top: -330, opacity: arrowP}}>
            <path d="M 150 300 Q 600 60 1050 300" fill="none" stroke={GREEN} strokeWidth={7}
              strokeDasharray={1100} strokeDashoffset={1100 * (1 - arrowP)} strokeLinecap="round" />
            <polygon points="1050,300 1004,266 1014,308" fill={GREEN} />
            <path d="M 150 350 Q 600 580 1050 350" fill="none" stroke={GREEN} strokeWidth={7}
              strokeDasharray={1100} strokeDashoffset={1100 * (1 - arrowP)} strokeLinecap="round" />
            <polygon points="150,350 196,316 186,358" fill={GREEN} />
          </svg>
        </div>
      </Stage>

      {/* ── E：钞票地球 + 降息标题 ── */}
      <Stage from={1082} to={1316} z={6} pad={26}
        cam={[[1082, 1.12, 40, -30], [1316, 1.04, -30, 20]]} enterPush={0.06} exitPush={0.05} breath={4}>
        <Bg base="#101418" blobs={[['rgba(80,110,150,0.2)', 60, 80, 50, 4]]} dark={0.15} />
        <div style={{position: 'absolute', left: '50%', bottom: -640 * (1 - globeRise), transform: 'translateX(-50%)'}}>
          <div style={{
            width: 1400, height: 1400, borderRadius: '50%', overflow: 'hidden',
            backgroundColor: '#2a3a6a', position: 'relative',
            boxShadow: '0 -24px 90px rgba(0,0,0,0.65)',
          }}>
            {[
              {x: 180, y: 260, w: 380, h: 260, c: '#4a7a42'},
              {x: 700, y: 150, w: 460, h: 320, c: '#8a7a4a'},
              {x: 420, y: 620, w: 520, h: 340, c: '#4a7a42'},
              {x: 950, y: 700, w: 380, h: 260, c: '#8a7a4a'},
            ].map((b, i) => (
              <div key={i} style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, background: `linear-gradient(150deg, ${b.c}, ${b.c}aa)`, borderRadius: '46% 54% 58% 42%'}} />
            ))}
            {Array.from({length: 12}).map((_, i) => (
              <Img key={i} src={staticFile('dollar-1.png')} style={{
                position: 'absolute', left: `${nz(i) * 82}%`, top: `${5 + i * 7.4}%`,
                width: 110 + nz(i + 5) * 110,
                borderRadius: 3,
                transform: `rotate(${(nz(i + 9) - 0.5) * 30}deg)`,
                opacity: 0.42,
                mixBlendMode: 'screen',
              }} />
            ))}
            <div style={{position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: 'inset -120px -80px 160px rgba(0,0,0,0.7)'}} />
          </div>
        </div>
        <div style={{position: 'absolute', left: 110, top: 70, width: 1300}}>
          {HEADS.map((h, i) => {
            const p = headP(i);
            const active = p > 0.55 && p < 0.98;
            return (
              <div key={i} style={{
                position: 'absolute', left: 0, top: i * 10,
                opacity: p * (active || i === HEADS.length - 1 ? 1 : 0.5),
                transform: `translateY(${(1 - easeOut(p)) * -46}px)`,
                fontFamily: 'Georgia, serif', fontSize: 54, fontWeight: 700, color: '#e8e6dc',
                lineHeight: 1.4, whiteSpace: 'nowrap',
                textShadow: '0 4px 16px rgba(0,0,0,0.7)',
              }}>
                {h}
              </div>
            );
          })}
        </div>
      </Stage>

      {/* ── F：信任 + 半调人物 ── */}
      <Stage from={1308} to={1488} z={7} pad={26}
        cam={[[1308, 1.12, -40, -20], [1488, 1.04, 30, 10]]} enterPush={0.06} exitPush={0.05} breath={4}>
        <Bg base="#181816" blobs={[['rgba(184,230,60,0.05)', 50, 40, 46, 7]]} dark={0.15} />
        <div style={{
          position: 'absolute', left: '50%', top: 120, transform: `translateX(-50%) translateY(${(1 - trustIn) * 50}px)`,
          fontFamily: F_KAI, fontSize: 240, fontWeight: 700, color: GREEN, letterSpacing: 140,
          opacity: trustIn, whiteSpace: 'nowrap',
          textShadow: '0 0 40px rgba(184,230,60,0.3)',
        }}>
          信任
        </div>
        <div style={{position: 'absolute', left: 240, bottom: 0, opacity: ss((f - 1320) / 30)}}>
          <div style={{position: 'relative', width: 700, height: 620, overflow: 'hidden'}}>
            <Img src={staticFile('person-cutout.png')} style={{
              position: 'absolute', left: 60, bottom: -60, width: 520,
              filter: 'grayscale(1) contrast(1.5) brightness(1.05)',
            }} />
            <div style={{
              position: 'absolute', inset: 0,
              backgroundImage: 'radial-gradient(circle, rgba(10,10,8,0.5) 1px, transparent 1.2px)',
              backgroundSize: '4px 4px',
              maskImage: `url(${staticFile('person-cutout.png')})`,
              WebkitMaskImage: `url(${staticFile('person-cutout.png')})`,
              maskSize: '620px auto', maskRepeat: 'no-repeat', maskPosition: '60px bottom',
            }} />
          </div>
          <div style={{position: 'absolute', left: 420, top: -80}}>
            <RealGold p={ss((f - 1348) / 24)} width={185} />
          </div>
        </div>
      </Stage>

      {/* ── G：研报 zoom + 高亮 + 红圈 ── */}
      <Stage from={1480} to={DUR + 40} z={8} pad={26}
        cam={[[1480, 1.08, 0, -20], [1600, 1.02, 0, 0], [1800, 1.1, 20, 10]]}
        enterPush={0.06} breath={2}>
        <AbsoluteFill style={{backgroundColor: '#fbfaf6'}} />
        <div style={{
          position: 'absolute', left: '50%', top: '50%',
          transform: `translate(-50%,-50%) scale(${gScale}) translate(${gX}px, ${gY}px)`,
          width: 1680, padding: '50px 90px',
        }}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: 'Georgia, serif', fontSize: 40, fontWeight: 700, color: '#1a1a1a', borderBottom: '2px solid #ccc', paddingBottom: 16}}>
            <span>Goldman Sachs Research</span>
            <span style={{fontSize: 26, fontWeight: 400, color: '#666'}}>6 October 2025</span>
          </div>
          <MaskRise at={1502} y={24}>
            <div style={{fontFamily: 'Georgia, serif', fontSize: 44, fontWeight: 700, color: '#222', marginTop: 30}}>
              Precious Comment: Raising Our Gold Price Forecast on Sticky Inflows
            </div>
          </MaskRise>
          {[
            'We raise our Dec2026 gold price forecast to $4,900/toz (vs. $4,300 prior)',
            'because the inflows driving the 17% rally since August 26th – Western ETF',
            'inflows and likely central bank buying – are sticky in our pricing framework.',
          ].map((line, i) => (
            <div key={i} style={{position: 'relative', fontFamily: F_BODY, fontSize: 34, color: '#2a2a2a', marginTop: 22, whiteSpace: 'nowrap'}}>
              {i === 0 ? (
                <span style={{position: 'absolute', left: -8, top: 2, bottom: 2, width: `${hlG * 102}%`, backgroundColor: GREEN, opacity: 0.9}} />
              ) : null}
              <span style={{position: 'relative'}}>{line}</span>
            </div>
          ))}
          {['Despite the higher starting point, our forecasted 23% price increase by',
            'end-2026 remains roughly unchanged. We still expect:',
            'Central bank buying to average 80/70 tonnes in 2025/2026',
            'Western ETF holdings to rise as the Fed cuts the funds rate by 100bp',
          ].map((line, i) => (
            <div key={i} style={{fontFamily: F_BODY, fontSize: 32, color: '#3a3a3a', marginTop: 18, paddingLeft: i >= 2 ? 40 : 0, whiteSpace: 'nowrap', opacity: ss((f - 1560 + i * 12) / 18)}}>
              {i >= 2 ? `□ ${line}` : line}
            </div>
          ))}
        </div>
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <ellipse cx={880} cy={468} rx={282} ry={74} fill="none" stroke="#d0342c" strokeWidth={9}
            strokeDasharray={1820} strokeDashoffset={1820 * (1 - circleDraw)}
            transform="rotate(-4 880 468)"
            style={{filter: 'drop-shadow(0 0 12px rgba(208,52,44,0.4))'}} />
        </svg>
        <div style={{
          position: 'absolute', left: 44, bottom: 60, width: 202, height: 262,
          backgroundColor: '#5a6a72', border: '4px solid #fff', borderRadius: 14,
          opacity: presenterIn, transform: `translateY(${(1 - presenterIn) * 70}px)`,
          overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
        }}>
          <div style={{position: 'absolute', left: '50%', top: 40, transform: 'translateX(-50%)', width: 86, height: 86, borderRadius: '50%', backgroundColor: '#d8c0a4'}} />
          <div style={{position: 'absolute', left: '50%', top: 128, transform: 'translateX(-50%)', width: 152, height: 134, borderRadius: '36px 36px 0 0', backgroundColor: '#8ab0c8'}} />
        </div>
      </Stage>

      <Sub size={42} subs={[
        [4, 60, '黄金价格突破了3000美元每盎司大关'],
        [66, 130, '半年后黄金更是直接突破了'],
        [136, 190, '4000美元每盎司大关'],
        [196, 262, '黄金有两种属性'],
        [268, 330, '世界乱不乱 黄金说了算'],
        [336, 420, '一月特朗普就说要给全球加关税'],
        [428, 496, '让全球贸易面临更大的不确定性'],
        [502, 570, '而再看俄乌冲突 中东局势'],
        [576, 640, '也是全世界范围内认可度最高的资产'],
        [646, 706, '全球资金到黄金中寻求庇护'],
        [712, 774, '金价就会被推高'],
        [780, 846, '再者它与美元存在"跷跷板"效应'],
        [852, 918, '美元是黄金之后的世界货币'],
        [924, 986, '二者存在替代关系'],
        [992, 1052, '美元强则黄金弱'],
        [1058, 1118, '美元弱则黄金强'],
        [1124, 1190, '再加上进入降息周期'],
        [1196, 1258, '全世界都在进入降息周期'],
        [1264, 1320, '那和可以随便开印的美元相比'],
        [1326, 1392, '更为稀缺而且更不会受到单边制裁的黄金'],
        [1398, 1462, '大家还是更愿意相信'],
        [1468, 1540, '高盛等机构也长期看好黄金'],
        [1546, 1612, '认为央行购金趋势将持续'],
        [1618, 1684, '金价可能在26年冲上4900美元'],
        [1690, 1756, '咱们明年再来看高盛说的对不对'],
      ]} />
      <FilmLook grain={0.06} vig={0.26} />
    </AbsoluteFill>
  );
};

export const REPL16_DURATION = DUR;
