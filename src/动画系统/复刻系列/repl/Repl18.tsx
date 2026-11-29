import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Bg, CHALK, F_BODY, F_HEAD, F_HEI, F_KAI, FilmLook, LightSweep, MaskRise, SmoothLine, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻18 v2：雅江水电（19.8s）
   相机：图标链横移 → 新闻推近 → 三环对比（微缩拉开）→
   文档缓推 → 地形（河流描边 + 落差标注 + 下游大字） */

const DUR = 1188;
const GREEN = '#b8e63c';
const YELLOW = '#e8d81c';

const halftone: React.CSSProperties = {
  backgroundImage: 'repeating-linear-gradient(45deg, rgba(230,230,225,0.85) 0 2px, transparent 2px 6px)',
  filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.6))',
};

const ChainIcon: React.FC<{kind: string; label: string; p: number}> = ({kind, label, p}) => (
  <div style={{textAlign: 'center', width: 420, opacity: clamp01(p * 2), transform: `translateY(${(1 - backOut(p, 1.4)) * 50}px)`}}>
    <svg width={340} height={220} viewBox="0 0 340 220" style={halftone}>
      {kind === 'cars' ? (
        <g fill="#d8d8d4">
          {[0, 1, 2].map((k) => (
            <g key={k} transform={`translate(${20 + k * 104}, ${50 + (k % 2) * 26})`}>
              <path d="M 0 60 L 8 36 Q 14 22 34 20 L 92 17 Q 112 19 122 34 L 128 52 Q 134 56 134 62 L 130 72 L 94 73 A 14 14 0 1 0 66 73 L 34 73 A 14 14 0 1 0 6 73 Z" />
            </g>
          ))}
        </g>
      ) : kind === 'robot' ? (
        <g fill="#d8d8d4">
          <rect x={130} y={190} width={84} height={20} rx={5} />
          <rect x={160} y={104} width={22} height={92} rx={8} transform="rotate(10 171 104)" />
          <rect x={142} y={30} width={20} height={86} rx={8} transform="rotate(-32 152 116)" />
          <path d="M 112 26 L 82 4 M 112 44 L 80 60" stroke="#d8d8d4" strokeWidth={10} strokeLinecap="round" />
          <text x={128} y={176} fontSize={24} fontWeight={700} fontFamily="monospace">ERROR</text>
        </g>
      ) : kind === 'risk' ? (
        <g fill="#d8d8d4">
          <circle cx={120} cy={90} r={46} />
          <circle cx={210} cy={130} r={28} />
        </g>
      ) : kind === 'crash' ? (
        <g fill="#d8d8d4">
          <path d="M 60 160 L 82 110 L 152 88 L 220 102 L 268 140 L 272 164 Z" />
          <rect x={40} y={166} width={248} height={10} />
        </g>
      ) : (
        <g fill="#d8d8d4">
          <path d="M 50 164 L 62 124 Q 70 106 94 104 L 158 100 Q 182 102 194 120 L 204 142 Q 210 146 210 152 L 206 164 Z" />
        </g>
      )}
      {kind === 'risk' ? <text x={82} y={116} fontSize={66} fontWeight={700} fill="#1b1b19" fontFamily={F_HEI}>✕✕</text> : null}
      {kind === 'bad' ? <text x={110} y={84} fontSize={76} fontWeight={700} fill="#d8d8d4" fontFamily={F_HEI}>✕</text> : null}
    </svg>
    <div style={{fontFamily: F_HEI, fontSize: 60, fontWeight: 700, color: '#d8d8d4', letterSpacing: 5, marginTop: 12}}>{label}</div>
  </div>
);

export const Repl18: React.FC = () => {
  const f = useCurrentFrame();

  /* A 图标链 */
  const chainIn = ss((f - 0) / 22);
  const chainDraw = ss((f - 14) / 200);
  const orangeDraw = ss((f - 200) / 84);
  const chainOut = 1 - ss((f - 296) / 26);
  /* B 新闻 */
  const bIn = ss((f - 320) / 30);
  const bOut = 1 - ss((f - 462) / 26);
  const hlP = ss((f - 388) / 40);
  const headIn = ss((f - 424) / 24);
  /* C 三环 */
  const cIn = ss((f - 488) / 28);
  const cOut = 1 - ss((f - 706) / 26);
  const donut = (d: number) => ss((f - d) / 44);
  /* D 文档 */
  const dIn = ss((f - 730) / 26);
  const dOut = 1 - ss((f - 944) / 26);
  const scroll = ss((f - 744) / 60);
  const hlD = ss((f - 774) / 40);
  /* E 地形 */
  const eIn = ss((f - 966) / 28);
  const riverDraw = ss((f - 990) / 78);
  const pinPop = ss((f - 1050) / 26);
  const bracketP = ss((f - 1090) / 32);
  const brushIn = ss((f - 1100) / 30);
  const mapB = useBreath(4, 220, 13);

  return (
    <AbsoluteFill style={{backgroundColor: '#171715', overflow: 'hidden'}}>
      {/* ── A：图标链（横移相机） ── */}
      <Stage from={-30} to={324} z={1} pad={26}
        cam={[[-30, 1.16, 80, -30], [300, 1.0, -560, 20], [324, 1.06, -600, 30]]}
        enterPush={0.06} exitPush={0.08} breath={4}>
        <Bg base="#1b1b19" blobs={[['rgba(90,95,105,0.12)', 60, 40, 50, 3]]} dark={0.1} />
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: 0.3}}>
          {[0, 1, 2, 3].map((i) => (
            <g key={i} stroke="#606570" strokeWidth={1.2} fill="none">
              <circle cx={300 + i * 420} cy={160 + (i % 2) * 240} r={130 - (i % 3) * 30} />
              <rect x={220 + i * 430} y={620 + (i % 3) * 90} width={240} height={150} />
            </g>
          ))}
        </svg>
        <MaskRise at={310} y={24}>
          <div style={{position: 'absolute', right: 60, top: 44, fontFamily: F_KAI, fontStyle: 'italic', fontSize: 42, fontWeight: 700, color: YELLOW, letterSpacing: 4}}>
            七月：人类最大基建开工
          </div>
        </MaskRise>
        <svg width={3200} height={1080} style={{position: 'absolute', left: 0, top: 0}}>
          <path d="M 100 420 Q 350 400 600 420 T 1100 420 T 1600 420 T 2100 420 T 2600 420 T 3100 420"
            fill="none" stroke={GREEN} strokeWidth={7} strokeLinecap="round"
            strokeDasharray={3400} strokeDashoffset={3400 * (1 - chainDraw)}
            style={{filter: 'drop-shadow(0 0 10px rgba(184,230,60,0.35))'}} />
          <path d="M 1900 420 Q 2200 480 2500 560 T 2950 660"
            fill="none" stroke="#d07830" strokeWidth={7} strokeLinecap="round"
            strokeDasharray={1400} strokeDashoffset={1400 * (1 - orangeDraw)} />
        </svg>
        {[
          {kind: 'cars', x: 30, label: '价格战', at: 10, top: 150},
          {kind: 'robot', x: 760, label: '挤压研发', at: 70, top: 150},
          {kind: 'risk', x: 1490, label: '质量风险', at: 130, top: 150},
          {kind: 'crash', x: 1300, label: '行业亏损', at: 190, top: 430},
          {kind: 'bad', x: 2200, label: '造不出好车', at: 240, top: 430},
        ].map((c, i) => (
          <div key={i} style={{position: 'absolute', left: c.x, top: c.top}}>
            <ChainIcon kind={c.kind} label={c.label} p={ss((f - c.at) / 24)} />
          </div>
        ))}
      </Stage>

      {/* ── B：新闻文章（推近） ── */}
      <Stage from={316} to={490} z={3} pad={24}
        cam={[[316, 1.16, 50, -30], [490, 1.04, -20, 10]]} enterPush={0.06} exitPush={0.06} breath={3}>
        <AbsoluteFill style={{backgroundColor: '#efede8'}} />
        <div style={{width: 1580, margin: '56px auto 0', opacity: bIn * bOut, transform: `translateY(${(1 - easeOut(bIn)) * 50}px)`}}>
          <div style={{textAlign: 'center', fontFamily: F_HEAD, fontSize: 42, fontWeight: 700, color: '#1a1a1a', letterSpacing: 2}}>
            李强出席雅鲁藏布江下游水电工程开工仪式 并宣布工程开工
          </div>
          <div style={{textAlign: 'center', fontFamily: F_BODY, fontSize: 20, color: '#9a988e', marginTop: 10}}>
            2025年07月19日 21:51　来源：新华社
          </div>
          <div style={{display: 'flex', gap: 34, marginTop: 32}}>
            <div style={{width: 770, height: 390, position: 'relative', overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.25)'}}>
              <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #a8241c 0%, #7a140f 70%)'}} />
              {Array.from({length: 8}).map((_, i) => (
                <div key={i} style={{position: 'absolute', left: 120 + i * 66, bottom: 70, width: 26, height: 90, backgroundColor: '#1c1c22', borderRadius: '10px 10px 0 0'}} />
              ))}
              <div style={{position: 'absolute', left: 0, right: 0, top: 40, textAlign: 'center', color: '#f2d878', fontFamily: F_HEAD, fontSize: 34, fontWeight: 700, letterSpacing: 6}}>
                雅鲁藏布江下游水电工程开工仪式
              </div>
            </div>
            <div style={{flex: 1, fontFamily: F_BODY, fontSize: 30, color: '#2a2a2a', lineHeight: 2.1}}>
              <p style={{margin: 0, textIndent: '2em'}}>7月19日上午，雅鲁藏布江下游水电工程开工仪式在西藏自治区林芝市举行，工程正式开工。</p>
              <div style={{position: 'relative', display: 'inline-block', marginTop: 16}}>
                <span style={{position: 'absolute', left: -10, top: 4, bottom: 4, width: `${hlP * 104}%`, background: `linear-gradient(90deg, #c9ef5e, ${GREEN})`}} />
                <span style={{position: 'relative', fontWeight: 700}}>总投资约1.2万亿元。</span>
              </div>
              <p style={{margin: '16px 0 0', textIndent: '2em'}}>工程主要采取截弯取直、隧洞引水的开发方式，建设5座梯级电站。</p>
            </div>
          </div>
        </div>
        <div style={{
          position: 'absolute', left: '50%', bottom: 120, transform: `translateX(-50%) translateY(${(1 - easeOut(headIn)) * 60}px)`,
          opacity: headIn, fontFamily: F_HEAD, fontSize: 76, fontWeight: 700, color: '#cfd8ce',
          letterSpacing: 8, whiteSpace: 'nowrap', textShadow: '0 6px 24px rgba(0,0,0,0.85)',
        }}>
          雅鲁藏布江下游水电工程正式开工
        </div>
      </Stage>

      {/* ── C：三环对比 ── */}
      <Stage from={482} to={732} z={4} pad={26}
        cam={[[482, 1.14, 40, -20], [732, 1.04, -30, 10]]} enterPush={0.06} exitPush={0.05} breath={3.5}>
        <Bg base="#16161a" blobs={[['rgba(120,140,90,0.1)', 60, 60, 50, 5]]} dark={0.12} />
        <svg width={900} height={800} viewBox="0 0 900 800" style={{position: 'absolute', left: 500, top: 140, opacity: cIn * cOut}}>
          <path d="M 150 620 L 100 500 L 180 380 L 300 300 L 420 260 L 560 280 L 680 240 L 800 300 L 820 420 L 740 560 L 600 660 L 440 700 L 280 690 Z"
            fill="none" stroke="rgba(220,218,208,0.5)" strokeWidth={3} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M ${200 + i * 110} ${640 - i * 40} l 30 -50 l 30 50`} fill="none" stroke="rgba(220,218,208,0.3)" strokeWidth={2} />
          ))}
        </svg>
        {[
          {label: '雅江水电站', pct: 1.0, at: 520, x: 110},
          {label: '国际空间站', pct: 0.65, at: 588, x: 510},
          {label: '三峡工程', pct: 0.47, at: 656, x: 910},
        ].map((d, i) => {
          const sw = donut(d.at);
          const b = 0;
          return (
            <div key={d.label} style={{position: 'absolute', left: d.x, top: 300, width: 310, textAlign: 'center'}}>
              <div style={{
                position: 'relative', width: 290, height: 290, margin: '0 auto',
                transform: `scale(${0.6 + 0.4 * sw}) translateY(${b * 3}px)`,
              }}>
                <div style={{
                  position: 'absolute', inset: 38, borderRadius: '50%',
                  background: i === 1
                    ? 'radial-gradient(circle at 35% 30%, #4a5a72, #2a3a5a)'
                    : 'radial-gradient(circle at 35% 30%, #7a9a68, #3a5a42)',
                  boxShadow: 'inset 0 -12px 30px rgba(0,0,0,0.4)',
                }} />
                <svg width={290} height={290} viewBox="0 0 290 290" style={{position: 'absolute', inset: 0}}>
                  <circle cx={145} cy={145} r={132} fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth={26} />
                  <circle cx={145} cy={145} r={132} fill="none" stroke={GREEN} strokeWidth={26}
                    strokeDasharray={830} strokeDashoffset={830 * (1 - sw * d.pct)}
                    transform="rotate(-90 145 145)"
                    style={{filter: 'drop-shadow(0 0 12px rgba(184,230,60,0.35))'}} />
                </svg>
              </div>
              <div style={{fontFamily: F_HEAD, fontSize: 44, fontWeight: 700, color: GREEN, marginTop: 22, opacity: ss((f - d.at - 26) / 20), letterSpacing: 3, textShadow: '0 2px 10px rgba(0,0,0,0.5)'}}>
                {d.label}
              </div>
            </div>
          );
        })}
      </Stage>

      {/* ── D：文档 + 讲解员 ── */}
      <Stage from={724} to={972} z={5} pad={26}
        cam={[[724, 1.14, 40, -30], [972, 1.04, -20, 10]]} enterPush={0.06} exitPush={0.05} breath={3}>
        <AbsoluteFill style={{backgroundColor: '#f2f0ea'}} />
        <div style={{padding: '80px 100px', fontFamily: F_BODY, fontSize: 33, color: '#222', lineHeight: 2.05, overflow: 'hidden', height: 1080, opacity: dIn * dOut}}>
          <div style={{transform: `translateY(${kf(f, [[744, 0], [800, -130]])}px)`}}>
            {[
              '而水能调查组只是其中一个小组。当时，雅鲁藏布江流域许多地区，在西藏和平解放前有一些外国人进入过。这是一片空白的领域，谁也不知道雅鲁藏布江到底蕴藏着多大的水能资源，更谈不上规划开发。',
              '这次科考最早可追溯到1956年，为此，周恩来主抓了"十二年科学规划"。',
            ].map((p, i) => (
              <p key={i} style={{margin: i === 0 ? 0 : '30px 0 0', textIndent: '2em'}}>{p}</p>
            ))}
            <div style={{position: 'relative', display: 'inline-block', marginTop: 8}}>
              <span style={{position: 'absolute', left: -8, top: 4, bottom: 4, width: `${hlD * 103}%`, background: `linear-gradient(90deg, #c9ef5e, ${GREEN})`}} />
              <span style={{position: 'relative'}}>1961年秋，中科院派出袁子功、陈传友等4人，来到米林县派镇，准备沿江而下考察雅鲁藏布江中游的水电情况。</span>
            </div>
            <p style={{margin: '30px 0 0', textIndent: '2em'}}>袁子功毕业于哈尔滨工业大学，他查阅国外文献得知，从派村到墨脱县背崩，拐了一个大弯，两地海拔落差2000多米，可建一座世界级水电站。</p>
          </div>
        </div>
        <div style={{position: 'absolute', right: 70, top: 30, width: 232, height: 232, borderRadius: '50%', overflow: 'hidden', border: '4px solid #fff', opacity: ss((f - 760) / 24), background: 'linear-gradient(180deg, #6a7a82, #4a5a62)', boxShadow: '0 20px 50px rgba(0,0,0,0.3)'}}>
          <div style={{position: 'absolute', left: '50%', top: 46, transform: 'translateX(-50%)', width: 80, height: 80, borderRadius: '50%', backgroundColor: '#d8c0a4'}} />
          <div style={{position: 'absolute', left: '50%', top: 124, transform: 'translateX(-50%)', width: 154, height: 124, borderRadius: '34px 34px 0 0', backgroundColor: '#8aa8c4'}} />
        </div>
      </Stage>

      {/* ── E：地形（河流 + 落差 + 下游） ── */}
      <Stage from={962} to={DUR + 40} z={6} pad={24}
        cam={[[962, 1.18, -50, -30], [1100, 1.06, 20, 20], [1188, 1.1, -20, 0]]}
        enterPush={0.06} breath={4}>
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(160deg, #26301e 0%, #1a2216 50%, #2a3424 100%)'}} />
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: 0.7, transform: `translate(${mapB.x}px, ${mapB.y}px)`}}>
          {Array.from({length: 26}).map((_, i) => {
            const x = nz(i * 3) * 1900;
            const y = nz(i * 3 + 1) * 1000;
            const s = 60 + nz(i + 5) * 160;
            return (
              <path key={i} d={`M ${x} ${y} l ${s * 0.5} ${-s * 0.6} l ${s * 0.5} ${s * 0.6} Z`} fill="none" stroke={`rgba(${140 + nz(i) * 60}, ${150 + nz(i + 3) * 60}, 130, 0.25)`} strokeWidth={2} />
            );
          })}
          {Array.from({length: 8}).map((_, i) => (
            <path key={`s${i}`} d={`M ${nz(i * 7) * 1700} ${120 + nz(i * 5) * 700} q 60 -30 120 0`} fill="none" stroke="rgba(230,235,240,0.4)" strokeWidth={3} />
          ))}
        </svg>
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          <path d="M 700 -40 C 720 140 660 260 700 400 C 740 540 640 660 700 820 C 740 940 700 1020 720 1120"
            fill="none" stroke="#7ab0d8" strokeWidth={26} strokeLinecap="round" opacity={0.88}
            strokeDasharray={1500} strokeDashoffset={1500 * (1 - riverDraw)}
            style={{filter: 'drop-shadow(0 0 14px rgba(122,176,216,0.4))'}} />
          <line x1={560} y1={220} x2={560} y2={760} stroke={YELLOW} strokeWidth={4} strokeDasharray="12 10" opacity={bracketP} />
          <line x1={540} y1={220} x2={640} y2={220} stroke={YELLOW} strokeWidth={4} opacity={bracketP} />
          <line x1={540} y1={760} x2={640} y2={760} stroke={YELLOW} strokeWidth={4} opacity={bracketP} />
        </svg>
        <div style={{
          position: 'absolute', left: 320, top: 410, fontFamily: F_KAI, fontStyle: 'italic',
          fontSize: 98, fontWeight: 700, color: YELLOW,
          transform: `rotate(-8deg) scale(${0.6 + 0.4 * bracketP})`,
          opacity: bracketP, textShadow: '0 6px 20px rgba(0,0,0,0.6)',
        }}>
          2000米
        </div>
        {pinPop > 0 ? (
          <div style={{position: 'absolute', left: 730, top: 600, opacity: clamp01(pinPop * 2), transform: `translateY(${(1 - backOut(pinPop, 1.8)) * -50}px)`}}>
            <svg width={92} height={112} viewBox="0 0 90 110" style={{filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.5))'}}>
              <path d="M 45 0 C 20 0 4 18 4 40 C 4 68 45 108 45 108 C 45 108 86 68 86 40 C 86 18 70 0 45 0 Z" fill={YELLOW} />
              <circle cx={45} cy={40} r={20} fill="#2a3220" />
            </svg>
            <div style={{position: 'absolute', left: 102, top: 24, fontFamily: F_KAI, fontSize: 58, fontWeight: 700, color: YELLOW, whiteSpace: 'nowrap'}}>
              西託村
            </div>
          </div>
        ) : null}
        <div style={{
          position: 'absolute', right: 110, top: 120, fontFamily: F_KAI, fontSize: 265, fontWeight: 700,
          color: YELLOW, letterSpacing: 20,
          opacity: brushIn,
          transform: `rotate(4deg) scale(${0.8 + 0.2 * brushIn})`,
          textShadow: '0 10px 34px rgba(0,0,0,0.55)',
        }}>
          下游
        </div>
      </Stage>

      <Sub size={42} subs={[
        [0, 62, '会因价格战研发投入不足'],
        [68, 122, '资历尚浅的车企'],
        [128, 192, '甚至可能引发产品质量风险'],
        [198, 254, '最终行业亏损扩大'],
        [260, 322, '车企也造不出好车'],
        [328, 392, '雅鲁藏布江下游水电工程正式开工'],
        [398, 458, '总投资约1.2万亿元'],
        [478, 538, '是三峡工程的5倍'],
        [544, 608, '也超过国际空间站的1500亿美元'],
        [614, 692, '成为人类史上最大基建项目'],
        [706, 792, '而雅下工程从上世纪六十年代纳入设想'],
        [798, 882, '到如今有望迎来开工'],
        [968, 1032, '一方面在海拔4000米以上'],
        [1038, 1098, '一方面在最后近百米的陡坡'],
        [1104, 1164, '修一个落差2000米的水电工程'],
        [1168, 1188, '难度堪称人类之最'],
      ]} />
      <FilmLook grain={0.06} vig={0.3} />
    </AbsoluteFill>
  );
};

export const REPL18_DURATION = DUR;
