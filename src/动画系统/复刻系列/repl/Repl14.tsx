import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {F_BODY, F_HEAD, F_HEI, FilmLook, LightSweep, MaskRise, RevealText, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻14 v2：关税原因手绘科普（15.7s）
   五幕相机：标题网格拉远 → 国会钞票推进 → 减税示意横摇 →
   桌面扑克（翻牌 spring）→ 老电视（微弱闪烁呼吸） */

const DUR = 942;

const Capitol: React.FC<{p: number}> = ({p}) => (
  <svg width={780} height={540} viewBox="0 0 760 520" style={{opacity: clamp01(p * 2), filter: 'drop-shadow(0 24px 50px rgba(0,0,0,0.3))'}}>
    <g fill="#2a2a2a">
      <path d="M 380 20 C 440 60 460 120 455 180 L 305 180 C 300 120 320 60 380 20 Z" />
      <rect x={330} y={0} width={12} height={30} />
      <ellipse cx={380} cy={190} rx={110} ry={22} />
      <rect x={280} y={205} width={200} height={46} />
      <rect x={200} y={260} width={360} height={120} />
      <rect x={140} y={310} width={480} height={90} />
      <rect x={90} y={370} width={580} height={120} />
      {Array.from({length: 9}).map((_, i) => <rect key={i} x={225 + i * 36} y={268} width={16} height={104} fill="#f4f3ef" />)}
      {Array.from({length: 13}).map((_, i) => <rect key={`b${i}`} x={110 + i * 44} y={382} width={18} height={100} fill="#f4f3ef" />)}
      <rect x={90} y={478} width={580} height={22} />
    </g>
  </svg>
);

const Bill: React.FC<{p: number; rot: number; jx: number}> = ({p, rot, jx}) => (
  <div style={{
    width: 224, height: 98, position: 'relative', overflow: 'hidden',
    background: 'linear-gradient(160deg, #e6eedd, #d2ddc6)',
    border: '2px dashed #666', borderRadius: 6,
    transform: `translate(${jx}px, 0) rotate(${rot}deg) scale(${0.5 + 0.5 * p})`,
    opacity: clamp01(p * 2),
    boxShadow: '0 8px 20px rgba(0,0,0,0.18)',
  }}>
    <div style={{position: 'absolute', left: 12, top: 8, fontSize: 15, fontFamily: F_BODY, color: '#3a4a34'}}>100</div>
    <div style={{position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 54, height: 64, borderRadius: '50%', border: '2px solid #5a6a50', backgroundColor: '#d6e2cc'}} />
    <div style={{position: 'absolute', right: 14, bottom: 8, fontSize: 15, fontFamily: F_BODY, color: '#3a4a34'}}>100</div>
  </div>
);

const DashBox: React.FC<{x: number; y: number; w: number; h: number; p: number}> = ({x, y, w, h, p}) => (
  <div style={{
    position: 'absolute', left: x, top: y, width: w, height: h,
    border: '2px dashed #9a9a9a', opacity: p * 0.8, borderRadius: 4,
    transform: `scale(${0.9 + p * 0.1})`,
  }} />
);

const PlayCard: React.FC<{flip: number; tag: string; lines: string[]; x: number; y: number}> = ({flip, tag, lines, x, y}) => (
  <div style={{
    position: 'absolute', left: x, top: y, width: 152, height: 214,
    transform: `perspective(900px) rotateY(${(1 - flip) * 94}deg) rotateZ(${(1 - flip) * 4}deg)`,
    transformOrigin: 'left center',
  }}>
    <div style={{
      width: '100%', height: '100%', borderRadius: 10, position: 'relative',
      background: 'linear-gradient(160deg, #fbf9f4, #ece9e0)',
      border: '2px solid #333',
      boxShadow: '4px 6px 0 rgba(0,0,0,0.35)',
      padding: '10px 8px', boxSizing: 'border-box',
    }}>
      <div style={{fontFamily: F_BODY, fontSize: 26, fontWeight: 700, color: '#1a1a1a'}}>A♠</div>
      <div style={{
        position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
        writingMode: 'vertical-rl', fontFamily: F_HEAD, fontSize: 27, fontWeight: 700,
        color: '#111', letterSpacing: 5, lineHeight: 1.5,
      }}>
        {lines.join('')}
      </div>
      <div style={{position: 'absolute', right: 8, bottom: 6, fontFamily: F_BODY, fontSize: 26, fontWeight: 700, color: '#1a1a1a', transform: 'rotate(180deg)'}}>A♠</div>
    </div>
    <div style={{
      position: 'absolute', left: '50%', top: -26, transform: 'translateX(-50%) rotate(-3deg)',
      backgroundColor: '#5a7ba6', color: '#fff', fontFamily: F_HEI, fontSize: 22, fontWeight: 700,
      padding: '4px 18px', letterSpacing: 4, whiteSpace: 'nowrap', boxShadow: '0 8px 18px rgba(0,0,0,0.3)',
    }}>
      {tag}
    </div>
  </div>
);

const HEADLINES = [
  {t: 'Fact Sheet: New Tariffs Imposed on Imports from Canada, Mexico and China', s: '官方说明 · 2月', x: 90, y: 90, w: 380, it: true},
  {t: 'Trade war triggers price hikes with tariffs on three regions', s: 'N. Sherman 等 · 3月', x: 560, y: 150, w: 420, it: false},
  {t: 'China imposes 34% reciprocal tariffs on US goods in retaliation', s: '经济观察 · 4月', x: 100, y: 330, w: 430, it: false},
  {t: 'Threatens to impose additional 100% tariff', s: '商业报道 · 10月', x: 650, y: 380, w: 380, it: false},
  {t: 'Officials clarify: 145% total tariff this year', s: '白宫简报 · 4月', x: 390, y: 560, w: 400, it: false},
  {t: 'Fact Sheet: Section 232 Tariffs Restored', s: '官方说明 · 2月', x: 860, y: 560, w: 330, it: false},
];

export const Repl14: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const aIn = ss((f - 0) / 22);
  const aOut = 1 - ss((f - 146) / 24);
  const billP = (i: number) => ss((f - 170 - i * 9) / 26);
  const bIn = ss((f - 152) / 28);
  const bOut = 1 - ss((f - 268) / 24);
  const cIn = ss((f - 268) / 22);
  const crowdIn = ss((f - 276) / 28);
  const trumpIn = ss((f - 284) / 26);
  const arrowIn = ss((f - 302) / 26);
  const boxP = (i: number) => ss((f - 302 + i * 7) / 18);
  const cOut = 1 - ss((f - 538) / 24);
  const dIn = ss((f - 556) / 22);
  const card1 = spring({frame: f - 592, fps, config: {damping: 14, stiffness: 110}});
  const card2 = spring({frame: f - 652, fps, config: {damping: 14, stiffness: 110}});
  const mapIn = ss((f - 726) / 34);
  const arrow2 = ss((f - 706) / 26);
  const dOut = 1 - ss((f - 862) / 24);
  const eIn = ss((f - 866) / 26);
  const deskB = useBreath(3, 200, 7);

  const billPos = [
    {x: 250, y: 200, r: -3}, {x: 620, y: 180, r: 2},
    {x: 180, y: 330, r: 1.5}, {x: 700, y: 320, r: -2},
    {x: 230, y: 450, r: -1}, {x: 660, y: 440, r: 3},
  ];
  const dashC = [
    {x: 90, y: 70, w: 200, h: 120}, {x: 1300, y: 60, w: 220, h: 130},
    {x: 60, y: 500, w: 180, h: 130}, {x: 1360, y: 480, w: 200, h: 140},
    {x: 420, y: 40, w: 190, h: 110}, {x: 1060, y: 30, w: 190, h: 120},
    {x: 300, y: 700, w: 210, h: 120}, {x: 1180, y: 720, w: 220, h: 130},
  ];

  return (
    <AbsoluteFill style={{backgroundColor: '#efeeea', overflow: 'hidden'}}>
      {/* ── 幕A：标题卡网格（拉远 + 相机缓移） ── */}
      <Stage from={-20} to={172} z={1} pad={24}
        cam={[[-20, 2.0, 200, 260], [70, 1.12, -40, -30], [172, 1.2, 60, 40]]}
        enterPush={0.05} exitPush={0.08}>
        <AbsoluteFill style={{backgroundColor: '#fbfaf8'}}>
          <AbsoluteFill style={{
            backgroundImage: 'linear-gradient(rgba(120,120,130,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(120,120,130,0.1) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }} />
        </AbsoluteFill>
        <div style={{width: 1420, margin: '0 auto', paddingTop: 44, opacity: aIn * aOut}}>
          {HEADLINES.map((h, i) => {
            const p = i === 0 ? 1 : ss((f - 56 - i * 14) / 22);
            return (
              <div key={i} style={{
                position: 'absolute', left: h.x, top: h.y, width: h.w,
                opacity: p, transform: `translateY(${(1 - p) * 24}px)`,
              }}>
                <div style={{
                  fontFamily: 'Georgia, serif', fontSize: 30, fontWeight: 700,
                  fontStyle: h.it ? 'italic' : 'normal',
                  color: h.it ? '#444' : '#222', lineHeight: 1.42,
                }}>
                  {h.t}
                </div>
                <div style={{fontFamily: F_BODY, fontSize: 17, color: '#999', marginTop: 8}}>{h.s}</div>
              </div>
            );
          })}
        </div>
      </Stage>

      {/* ── 幕B：国会 + 钞票飞入（推进 + 抖动落位） ── */}
      <Stage from={150} to={294} z={2} pad={22}
        cam={[[150, 1.16, -60, -30], [294, 1.04, 30, 20]]} enterPush={0.06} exitPush={0.06} breath={3}>
        <AbsoluteFill style={{backgroundColor: '#f2f1ec'}} />
        <div style={{position: 'absolute', left: 570, top: 230}}>
          <Capitol p={bIn} />
        </div>
        {billPos.map((bp, i) => (
          <div key={i} style={{position: 'absolute', left: bp.x, top: bp.y}}>
            <Bill p={billP(i)} rot={bp.r} jx={(snz(f / 6, i) ) * 3 * (1 - billP(i))} />
          </div>
        ))}
      </Stage>

      {/* ── 幕C：减税示意（横摇 + 虚线框渐次扩散） ── */}
      <Stage from={266} to={564} z={3} pad={22}
        cam={[[266, 1.14, 70, -20], [400, 1.04, -40, 10], [564, 1.12, 40, -20]]}
        enterPush={0.05} exitPush={0.06} breath={3.5}>
        <AbsoluteFill style={{backgroundColor: '#f7f6f3'}} />
        {dashC.map((d, i) => <DashBox key={i} x={d.x} y={d.y} w={d.w} h={d.h} p={boxP(i)} />)}
        <div style={{position: 'absolute', left: 160, bottom: 90, opacity: crowdIn}}>
          <svg width={580} height={350} viewBox="0 0 560 340">
            {[[70, 120, 0.9], [160, 90, 1], [250, 105, 0.95], [340, 88, 1], [430, 112, 0.92], [500, 140, 0.8]].map(([cx, cy, s], i) => (
              <g key={i} transform={`translate(${cx},${cy}) scale(${s})`} opacity={ss((f - 280 - i * 5) / 16)}>
                <circle cx={0} cy={-52} r={26} fill={i % 2 ? '#222' : '#333'} />
                <rect x={-16} y={-70} width={32} height={12} rx={4} fill="#111" />
                <path d="M -30 -24 L 30 -24 L 40 90 L -40 90 Z" fill={i % 3 === 0 ? '#2e2e2e' : '#262626'} />
              </g>
            ))}
          </svg>
        </div>
        <div style={{position: 'absolute', left: 700, bottom: 200, opacity: arrowIn, display: 'flex', alignItems: 'center', gap: 20, transform: `translateX(${(1 - arrowIn) * -40}px)`}}>
          <svg width={135} height={62} viewBox="0 0 130 60">
            <polygon points="130,18 40,18 40,2 0,30 40,58 40,42 130,42" fill="#1a1a1a" />
          </svg>
          <span style={{fontFamily: F_HEAD, fontSize: 88, fontWeight: 700, color: '#1a1a1a', letterSpacing: 12}}>减税</span>
        </div>
        <div style={{position: 'absolute', right: 150, bottom: 90, opacity: trumpIn, transform: `translateY(${(1 - trumpIn) * 40}px)`}}>
          <svg width={250} height={310} viewBox="0 0 240 300">
            <path d="M 120 20 C 170 20 200 55 202 100 C 204 140 190 165 178 185 L 230 300 L 10 300 L 62 185 C 50 165 36 140 38 100 C 40 55 70 20 120 20 Z" fill="#141414" />
            <text x={100} y={150} fill="#fff" fontFamily={F_HEI} fontSize={30} fontWeight={700}>Trump</text>
          </svg>
        </div>
      </Stage>

      {/* ── 幕D：桌面扑克（花线 + 翻牌 spring） ── */}
      <Stage from={554} to={884} z={4} pad={22}
        cam={[[554, 1.12, 50, -20], [700, 1.04, -30, 10], [884, 1.1, 20, -14]]}
        enterPush={0.05} exitPush={0.06} breath={3}>
        <AbsoluteFill style={{background: 'linear-gradient(165deg, #e8e2da 0%, #ded6cc 55%, #d2c8bc 100%)'}} />
        <div style={{position: 'absolute', left: 260, top: 30, width: 430, height: 18, backgroundColor: '#e8a33c', borderRadius: 9, transform: 'rotate(-4deg)', boxShadow: '0 6px 14px rgba(0,0,0,0.2)'}} />
        <div style={{position: 'absolute', left: 700, top: 36, width: 390, height: 14, backgroundColor: '#9aa2ac', borderRadius: 7, transform: 'rotate(-3deg)'}} />
        <div style={{position: 'absolute', right: 120, top: 50, width: 96, height: 96, borderRadius: '50%', border: '14px solid #b8b4ac', opacity: 0.9}} />
        <svg width={240} height={700} viewBox="0 0 240 700" style={{position: 'absolute', left: 20, top: 120, opacity: 0.5}}>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(120, ${140 + i * 220})`}>
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <ellipse key={a} cx={0} cy={-52} rx={22} ry={44} fill="none" stroke="#555" strokeWidth={2.5} transform={`rotate(${a})`} />
              ))}
              <circle r={16} fill="none" stroke="#555" strokeWidth={2.5} />
            </g>
          ))}
        </svg>
        <div style={{
          position: 'absolute', left: 250, top: 130, width: 1430, height: 820,
          background: 'linear-gradient(160deg, #22201e, #16140f)',
          boxShadow: '0 44px 100px rgba(0,0,0,0.45)',
          padding: 60, boxSizing: 'border-box',
          transform: `translate(${deskB.x}px, ${deskB.y}px)`,
        }}>
          <div style={{fontFamily: F_HEI, fontSize: 40, fontWeight: 700, color: '#eee'}}>
            阿<span style={{fontSize: 22}}>Test</span>
            <div style={{fontSize: 18, fontWeight: 400, opacity: 0.7}}>正经比比</div>
          </div>
          <PlayCard flip={card1} tag="对外" lines={['加关税', '保护本土制造业']} x={140} y={110} />
          <PlayCard flip={card2} tag="对内" lines={['给制造企业减税', '承诺制造业回归']} x={420} y={110} />
          <svg width={140} height={90} viewBox="0 0 140 90" style={{position: 'absolute', left: 660, top: 240, opacity: arrow2, transform: `translateX(${(1 - arrow2) * -30}px)`}}>
            <polygon points="0,30 90,30 90,8 140,45 90,82 90,60 0,60" fill="#e8e4da" />
          </svg>
          <div style={{
            position: 'absolute', left: 830 + (1 - mapIn) * 90, top: 110, width: 380, height: 250,
            background: 'linear-gradient(160deg, #d6cbae, #c6b998)',
            border: '3px solid #8a8068', opacity: mapIn,
            boxShadow: '5px 6px 0 rgba(0,0,0,0.35)',
          }}>
            <div style={{position: 'absolute', left: -14, top: -20, backgroundColor: '#5a7ba6', color: '#fff', fontFamily: F_HEI, fontSize: 20, fontWeight: 700, padding: '4px 15px', transform: 'rotate(-4deg)'}}>目标</div>
            <svg width={380} height={250} viewBox="0 0 380 250">
              <path d="M 40 200 C 120 120 220 160 340 60" fill="none" stroke="#c0392b" strokeWidth={7} strokeDasharray={400} strokeDashoffset={400 * (1 - mapIn)} opacity={0.85} />
              <path d="M 60 220 C 160 180 240 200 340 130" fill="none" stroke="#3a6ea8" strokeWidth={7} strokeDasharray={400} strokeDashoffset={400 * (1 - mapIn)} opacity={0.85} />
            </svg>
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 30, textAlign: 'center', fontFamily: F_HEI, fontSize: 34, fontWeight: 700, color: '#ddd', letterSpacing: 6}}>
            {f < 700 ? '不难看出竞选的经济牌' : '改善铁锈地带就业问题的政策'}
          </div>
        </div>
      </Stage>

      {/* ── 幕E：老电视（开机闪烁 + 呼吸） ── */}
      <Stage from={864} to={DUR + 40} z={5} pad={22}
        cam={[[864, 1.16, -40, -20], [942, 1.04, 20, 10]]} enterPush={0.07} breath={3}>
        <AbsoluteFill style={{backgroundColor: '#101010'}} />
        <div style={{
          position: 'absolute', left: '50%', top: '50%',
          transform: `translate(-50%,-50%) translate(${deskB.x * 0.5}px, ${deskB.y * 0.5}px)`,
          width: 1160, height: 810, background: 'linear-gradient(160deg, #1c1c1c, #101010)',
          borderRadius: 28, padding: 42, boxSizing: 'border-box',
          boxShadow: '0 50px 110px rgba(0,0,0,0.6)',
          opacity: eIn,
        }}>
          <div style={{
            width: '100%', height: 560, overflow: 'hidden', borderRadius: 8, position: 'relative',
            opacity: 0.9 + snz(f / 3, 3) * 0.06,
          }}>
            <div style={{display: 'flex', height: '100%'}}>
              {['#d8d8d8', '#d8c828', '#28a8d8', '#28b848', '#c838b8', '#c83838', '#2838c8'].map((c) => (
                <div key={c} style={{flex: 1, backgroundColor: c, opacity: 0.85}} />
              ))}
            </div>
            <div style={{
              position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
              width: 132, height: 92, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.55)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{width: 0, height: 0, borderLeft: '40px solid #fff', borderTop: '24px solid transparent', borderBottom: '24px solid transparent', marginLeft: 10}} />
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: (f * 7) % 560, height: 30, backgroundColor: 'rgba(255,255,255,0.12)'}} />
          </div>
          <div style={{display: 'flex', gap: 16, marginTop: 28, alignItems: 'center'}}>
            <div style={{width: 92, height: 92, borderRadius: '50%', backgroundColor: '#2a2a2a', border: '3px solid #444'}} />
            <div style={{width: 60, height: 60, borderRadius: '50%', backgroundColor: '#2a2a2a', border: '3px solid #444'}} />
            <div style={{flex: 1, height: 10, backgroundColor: '#333', borderRadius: 5}} />
          </div>
        </div>
      </Stage>

      <Sub size={42} subs={[
        [0, 80, '而且这也是贯穿2025一整年的大动作'],
        [86, 148, '具体政策原因很多整篇讲不完'],
        [152, 202, '那加关税的原因很多人都讲过'],
        [206, 268, '美国政府的赤字现在都飞上天了'],
        [272, 342, '而且特朗普上任前承诺给企业减税'],
        [348, 402, '这税一减就更缺钱了'],
        [408, 472, '既然自己兜里掏不出钱了'],
        [478, 540, '那就只有加关税了'],
        [560, 636, '不难看出竞选的经济牌'],
        [642, 702, '对内给制造企业减税 承诺制造业回归'],
        [708, 792, '改善铁锈地带就业问题的政策'],
        [798, 862, '这我在之前的经济视频里也讲过'],
        [868, 940, '最后还有很重要的一点'],
      ]} />
      <FilmLook grain={0.05} vig={0.16} />
    </AbsoluteFill>
  );
};

export const REPL14_DURATION = DUR;
