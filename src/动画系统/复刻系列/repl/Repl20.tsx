import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Bg, CHALK, F_BODY, F_HEAD, F_HEI, F_KAI, FilmLook, LightSweep, MaskRise, RevealText, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻20 v2：2025三条线（30.4s）
   相机：星座图推近聚焦国际线 → 剪报区横移+微推 → 金价/道指/新闻连续推近
   → 地球升起 → 文件夹收拢 → 国内线横移（天际线→港口→反内卷→倡议书） */

const DUR = 1824;
const GREEN = '#b8e63c';

const CircleWindow: React.FC<{x: number; y: number; r: number; kind: string; p: number}> = ({x, y, r, kind, p}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity: clamp01(p * 2)}}>
    <svg width={r * 2} height={r * 2} viewBox={`0 0 ${r * 2} ${r * 2}`}>
      <circle cx={r} cy={r} r={r - 6} fill="none" stroke={CHALK} strokeWidth={2.5} />
      {kind === 'city' ? (
        <g fill={CHALK}>
          {[0.2, 0.35, 0.5, 0.65, 0.8].map((t, i) => (
            <rect key={i} x={r * (0.25 + i * 0.13)} y={r * (1.55 - [0.5, 0.85, 0.7, 1.0, 0.6][i])} width={r * 0.1} height={r * [0.5, 0.85, 0.7, 1.0, 0.6][i]} />
          ))}
          <rect x={r * 0.2} y={r * 1.55} width={r * 1.6} height={r * 0.12} />
        </g>
      ) : kind === 'pc' ? (
        <g fill={CHALK}>
          <rect x={r * 0.5} y={r * 0.7} width={r} height={r * 0.7} rx={r * 0.06} />
          <rect x={r * 0.58} y={r * 0.78} width={r * 0.84} height={r * 0.5} fill="#1b1b19" />
          <rect x={r * 0.82} y={r * 1.42} width={r * 0.36} height={r * 0.1} />
        </g>
      ) : (
        <g fill={CHALK}>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={r * (0.3 + i * 0.12)} y={r * (1.3 - [0.9, 0.5, 1.1, 0.7][i])} width={r * 0.09} height={r * [0.9, 0.5, 1.1, 0.7][i]} />
          ))}
          <circle cx={r * 0.9} cy={r * 0.35} r={r * 0.06} />
          <rect x={r * 0.25} y={r * 1.32} width={r * 1.5} height={r * 0.1} />
        </g>
      )}
    </svg>
  </div>
);

const Clipping: React.FC<{x: number; y: number; rot: number; w: number; title: string; body: string; p: number; z: number}> = ({x, y, rot, w, title, body, p, z}) => (
  <div style={{
    position: 'absolute', left: x, top: y, width: w, zIndex: z,
    opacity: clamp01(p * 2),
    transform: `rotate(${rot}deg) translateY(${(1 - backOut(p, 1.4)) * -130}px)`,
    background: 'linear-gradient(160deg, #dccfa8, #c8b888)',
    boxShadow: '0 22px 50px rgba(0,0,0,0.55)',
    padding: '26px 30px',
  }}>
    <div style={{fontFamily: F_KAI, fontSize: 20, color: '#6a5a3a', borderBottom: '2px solid #6a5a3a', paddingBottom: 8}}>经济日报</div>
    <div style={{fontFamily: F_HEAD, fontSize: 30, fontWeight: 700, color: '#241f14', marginTop: 12, lineHeight: 1.5}}>{title}</div>
    <div style={{fontFamily: F_BODY, fontSize: 16, color: '#3a342a', marginTop: 12, lineHeight: 1.8}}>{body}</div>
    <div style={{position: 'absolute', left: '50%', top: -14, width: 120, height: 30, background: 'linear-gradient(180deg, rgba(25,25,25,0.9), rgba(12,12,12,0.85))', transform: 'translateX(-50%) rotate(-3deg)', clipPath: 'polygon(3% 15%, 97% 0%, 100% 80%, 0% 100%)'}} />
  </div>
);

const TvBox: React.FC<{x: number; y: number; w: number; h: number; banner: string; sub?: string; p: number; children?: React.ReactNode}> = ({x, y, w, h, banner, sub, p, children}) => (
  <div style={{
    position: 'absolute', left: x, top: y, width: w, height: h,
    opacity: clamp01(p * 2),
    transform: `scale(${0.93 + 0.07 * p}) translateY(${(1 - p) * 40}px)`,
    border: '5px solid #262626', borderRadius: 12, overflow: 'hidden',
    boxShadow: '0 30px 80px rgba(0,0,0,0.65)', backgroundColor: '#0d2c66',
  }}>
    <div style={{position: 'absolute', inset: 0}}>{children}</div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0}}>
      <div style={{background: 'linear-gradient(90deg, rgba(200,50,40,0.95), rgba(170,35,30,0.95))', color: '#fff', fontFamily: F_HEI, fontSize: w * 0.052, fontWeight: 700, padding: `${h * 0.022}px ${w * 0.03}px`, letterSpacing: 2}}>
        {banner}
      </div>
      {sub ? (
        <div style={{backgroundColor: 'rgba(236,233,226,0.95)', color: '#1a1a1a', fontFamily: F_HEI, fontSize: w * 0.03, fontWeight: 700, padding: `${h * 0.014}px ${w * 0.03}px`}}>
          {sub}
        </div>
      ) : null}
    </div>
  </div>
);

const ChapterTitle: React.FC<{text: string; p: number; style?: React.CSSProperties}> = ({text, p, style}) => (
  <div style={{
    transform: `scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -6}deg)`,
    opacity: clamp01(p * 2),
    fontFamily: F_HEI, fontSize: 132, fontWeight: 700, color: GREEN, letterSpacing: 16,
    textShadow: '9px 11px 0 rgba(40,60,10,0.6)',
    whiteSpace: 'nowrap',
    ...style,
  }}>
    {text}
  </div>
);

const OvalBadge: React.FC<{text: string; p: number; x: number; y: number}> = ({text, p, x, y}) => (
  <div style={{position: 'absolute', left: x, top: y, opacity: p, transform: `translateX(${(1 - easeOut(p)) * 44}px)`}}>
    <div style={{
      background: 'linear-gradient(160deg, #eee9da, #d6d0be)',
      border: '3px solid #2a2a26', borderRadius: '50%',
      padding: '13px 36px', fontFamily: F_KAI, fontSize: 40, fontWeight: 700, color: '#1c1c18',
      whiteSpace: 'nowrap', boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
    }}>
      {text}
    </div>
    <div style={{width: 5, height: 46, background: 'linear-gradient(180deg, #e2ddd0, #b8b2a0)', margin: '0 auto'}} />
  </div>
);

export const Repl20: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  /* A 星座图 */
  const starIn = ss((f - 0) / 24);
  const chalkA = ss((f - 10) / 84);
  const aOut = 1 - ss((f - 126) / 24);
  /* B 国际线 */
  const bIn = ss((f - 148) / 26);
  const titleIn = spring({frame: f - 152, fps, config: {damping: 12, stiffness: 120}});
  const badgeIn = ss((f - 202) / 26);
  const chalkLine = ss((f - 222) / 84);
  const y2018 = ss((f - 302) / 22);
  const clip1 = spring({frame: f - 330, fps, config: {damping: 14, stiffness: 100}});
  const clip2 = spring({frame: f - 392, fps, config: {damping: 14, stiffness: 100}});
  const ghostIn = ss((f - 380) / 34);
  const ghostOut = 1 - ss((f - 468) / 24);
  const y2025 = ss((f - 462) / 26);
  const bOut = 1 - ss((f - 524) / 24);
  /* C 金价卡 */
  const cIn = ss((f - 548) / 26);
  const goldLine = ss((f - 560) / 52);
  const cOut = 1 - ss((f - 614) / 22);
  /* D 道指电视框 */
  const dIn = ss((f - 636) / 26);
  const dowLine = ss((f - 648) / 56);
  const dOut = 1 - ss((f - 886) / 24);
  /* E 黑五卡 + 通胀 */
  const eIn = ss((f - 902) / 28);
  const eOut = 1 - ss((f - 1104) / 24);
  const bigTextIn = ss((f - 1040) / 32);
  const bigZoom = 1 + kf(f, [[1040, 0], [1120, 0.5]]);
  /* F 衰退电视框 */
  const fIn = ss((f - 1128) / 24);
  const fOut = 1 - ss((f - 1186) / 22);
  /* G 稀土 */
  const gIn = ss((f - 1208) / 28);
  const gOut = 1 - ss((f - 1364) / 24);
  /* H 东升西落 */
  const hIn = ss((f - 1388) / 28);
  const folderPop = spring({frame: f - 1396, fps, config: {damping: 12, stiffness: 120}});
  const hOut = 1 - ss((f - 1466) / 24);
  /* I 国内线 */
  const iIn = ss((f - 1490) / 26);
  const titleI = spring({frame: f - 1494, fps, config: {damping: 12, stiffness: 120}});
  const badgeI = ss((f - 1542) / 26);
  const chalkI = ss((f - 1558) / 66);
  const portIn = ss((f - 1620) / 28);
  const tvIn = spring({frame: f - 1656, fps, config: {damping: 12, stiffness: 120}});
  const docP = (d: number) => spring({frame: f - d, fps, config: {damping: 13, stiffness: 110}});
  const bigT1 = ss((f - 1770) / 24);
  const bigT2 = ss((f - 1798) / 24);
  const lineB = useBreath(3, 210, 8);

  return (
    <AbsoluteFill style={{backgroundColor: '#121212', overflow: 'hidden', fontFamily: F_BODY}}>
      {/* ── A：粉笔星座图（推近聚焦） ── */}
      <Stage from={-30} to={150} z={1} pad={22}
        cam={[[-30, 1.08, 0, 0], [80, 1.14, -80, -40], [170, 1.5, -360, -110]]}
        enterPush={0.05} exitPush={0.1} breath={4}>
        <Bg base="#141414" blobs={[['rgba(200,200,190,0.05)', 60, 40, 50, 3]]} dark={0.1} />
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
          {['M 340 620 L 900 340 L 1420 480', 'M 900 340 L 1150 760', 'M 340 620 L 1150 760'].map((d, i) => (
            <path key={i} d={d} fill="none" stroke={CHALK} strokeWidth={4}
              strokeDasharray={`${1420 * chalkA} ${1420 * chalkA + 10}`}
              strokeLinecap="round" opacity={0.7}
              style={{filter: 'drop-shadow(0 0 6px rgba(230,230,220,0.25))'}} />
          ))}
        </svg>
        <CircleWindow x={200} y={420} r={190} kind="pc" p={starIn} />
        <CircleWindow x={700} y={120} r={230} kind="city" p={ss((f - 6) / 22)} />
        <CircleWindow x={1240} y={280} r={200} kind="landmark" p={ss((f - 12) / 22)} />
        <CircleWindow x={980} y={560} r={190} kind="city" p={ss((f - 18) / 22)} />
      </Stage>

      {/* ── B：国际线（横移 + 剪报 + 幽灵字） ── */}
      <Stage from={142} to={548} z={3} pad={24}
        cam={[[142, 1.16, -60, -40], [300, 1.06, 0, 0], [548, 1.14, 60, -30]]}
        enterPush={0.06} exitPush={0.07} breath={4}>
        <Bg base="#141416" blobs={[['rgba(142,216,28,0.05)', 40, 30, 44, 2]]} dark={0.12} />
        {/* 地标剪影（半调） */}
        <div style={{
          position: 'absolute', left: 610, top: 270, opacity: ss((f - 150) / 28) * bOut,
          filter: 'grayscale(1) contrast(1.3)',
          backgroundImage: 'radial-gradient(circle, rgba(220,220,214,0.5) 1px, transparent 1.3px)',
          backgroundSize: '5px 5px',
          transform: `translateY(${lineB.y}px)`,
        }}>
          <svg width={570} height={310} viewBox="0 0 560 300">
            <g fill="#c8c8c2">
              <path d="M 60 300 L 60 180 L 80 120 L 100 180 L 100 300 Z" />
              <rect x={110} y={210} width={40} height={90} />
              <path d="M 170 300 L 190 60 L 210 300 Z" />
              <path d="M 230 300 L 230 190 L 250 150 L 270 190 L 270 300 Z" />
              <rect x={290} y={170} width={34} height={130} />
              <path d="M 340 300 L 356 130 L 372 300 Z" />
              <rect x={400} y={200} width={44} height={100} />
              <path d="M 470 300 L 486 100 L 502 300 Z" />
              <rect x={30} y={286} width={510} height={14} />
            </g>
          </svg>
        </div>
        <div style={{position: 'absolute', left: 690, top: 128}}>
          <ChapterTitle text="国际线" p={titleIn} />
        </div>
        <svg width={580} height={580} viewBox="0 0 560 560" style={{position: 'absolute', left: 615, top: 55, opacity: clamp01(titleIn * 2) * bOut}}>
          <circle cx={280} cy={280} r={250} fill="none" stroke={CHALK} strokeWidth={3} />
        </svg>
        <OvalBadge text="脱钩与反制" p={badgeIn * bOut} x={985} y={415} />
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <line x1={1030} y1={545} x2={1920} y2={545} stroke={CHALK} strokeWidth={5}
            strokeDasharray={`${920 * chalkLine} ${920 * chalkLine + 10}`} opacity={0.8}
            style={{filter: 'drop-shadow(0 0 5px rgba(230,230,220,0.3))'}} />
          <text x={1240} y={628} fontSize={64} fontStyle="italic" fill="#cfcdc4" fontFamily="Georgia" opacity={y2018}>2018</text>
          <text x={1030} y={912} fontSize={112} fontStyle="italic" fill="#cfcdc4" fontFamily="Georgia" opacity={y2025}>2025</text>
        </svg>
        <Clipping x={1130} y={430} rot={-4} w={520} title="中国经济将持续健康发展" body="当时的高杆和风险管理，实 行和各大监管机构的协调在进一步推进，坚持改革与稳定的平衡。" p={clip1 * bOut} z={10} />
        <Clipping x={1250} y={520} rot={3} w={560} title={'"竞合"才是中美经贸关系发展方向'} body="中国国际经济交流中心分析称，中美经贸关系的本质是互利共赢，合作与竞争并行。" p={clip2 * bOut} z={11} />
        <div style={{position: 'absolute', right: 60, top: 100, textAlign: 'right', opacity: ghostIn * ghostOut}}>
          <div style={{fontFamily: F_KAI, fontSize: 112, fontWeight: 700, color: 'rgba(200,198,190,0.4)', lineHeight: 1.4}}>
            去风险<br />竞争性合作
          </div>
        </div>
        {/* 金价小卡 */}
        {y2025 > 0.4 ? (
          <div style={{
            position: 'absolute', left: 190, top: 560, width: 570,
            backgroundColor: '#f5f3ec', boxShadow: '0 26px 60px rgba(0,0,0,0.55)',
            padding: '24px 32px', opacity: y2025 * bOut,
            transform: `rotate(-2deg) translateY(${(1 - easeOut(y2025)) * 40}px)`,
          }}>
            <div style={{fontFamily: F_BODY, fontSize: 20, color: '#8a887e'}}>现货黄金（XAUUSD）</div>
            <div style={{fontFamily: F_HEI, fontSize: 44, fontWeight: 700, color: '#c0281e'}}>4002.08 <span style={{fontSize: 22}}>+17.74 (+0.45%)</span></div>
            <svg width={506} height={140} viewBox="0 0 500 140">
              <rect x={0} y={10} width={500} height={34} fill={GREEN} opacity={0.25} />
              <path d="M 0 110 L 40 118 L 80 96 L 120 104 L 160 88 L 200 96 L 240 78 L 280 84 L 320 62 L 360 70 L 400 44 L 440 38 L 470 24 L 500 14"
                fill="none" stroke="#5a6a72" strokeWidth={3}
                strokeDasharray={760} strokeDashoffset={760 * (1 - ss((f - 470) / 40))} />
            </svg>
            <div style={{textAlign: 'center', fontFamily: F_HEI, fontSize: 30, fontWeight: 700, color: '#33302a', opacity: ss((f - 500) / 16)}}>
              黄金后涨至 4000 美元
            </div>
          </div>
        ) : null}
      </Stage>

      {/* ── C：金价大卡（推近） ── */}
      <Stage from={540} to={638} z={5} pad={20}
        cam={[[540, 1.14, 40, -20], [638, 1.02, -20, 10]]} enterPush={0.07} exitPush={0.07} breath={3}>
        <AbsoluteFill style={{backgroundColor: '#fbfaf7'}} />
        <div style={{width: 1520, margin: '60px auto 0', opacity: cIn * cOut, transform: `translateY(${(1 - easeOut(cIn)) * 40}px)`}}>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 30}}>
            <span style={{fontFamily: F_BODY, fontSize: 30, color: '#444'}}>现货黄金（XAUUSD）</span>
            <span style={{fontFamily: F_HEI, fontSize: 64, fontWeight: 700, color: '#c0281e'}}>4002.08</span>
            <span style={{fontFamily: F_HEI, fontSize: 30, fontWeight: 700, color: '#c0281e'}}>+17.74 (+0.45%)</span>
          </div>
          <svg width={1500} height={560} viewBox="0 0 1500 560">
            <rect x={0} y={30} width={1500} height={90} fill={GREEN} opacity={0.2} />
            {[0, 1, 2, 3].map((i) => (
              <line key={i} x1={0} y1={130 + i * 110} x2={1500} y2={130 + i * 110} stroke="rgba(60,60,60,0.12)" strokeWidth={1.5} />
            ))}
            <path d="M 0 440 L 60 460 L 120 400 L 180 430 L 240 380 L 300 410 L 360 350 L 420 380 L 480 330 L 540 350 L 600 300 L 660 330 L 720 270 L 780 300 L 840 240 L 900 270 L 960 200 L 1020 230 L 1080 160 L 1140 190 L 1200 110 L 1260 140 L 1320 70 L 1380 90 L 1440 40 L 1500 20"
              fill="none" stroke="#6a7a82" strokeWidth={3.5}
              strokeDasharray={2450} strokeDashoffset={2450 * (1 - goldLine)} />
            <text x={20} y={56} fontSize={26} fill="#5a7a3a" fontFamily={F_BODY}>4000.00</text>
          </svg>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: F_BODY, fontSize: 24, color: '#555', marginTop: 12}}>
            <span>昨收：3984.34</span><span>最高：4002.37</span><span>52周最高：3990.77</span>
          </div>
        </div>
      </Stage>

      {/* ── D：道指电视框 ── */}
      <Stage from={630} to={912} z={6} pad={22}
        cam={[[630, 1.14, 50, -20], [912, 1.04, -30, 10]]} enterPush={0.06} exitPush={0.06} breath={3}>
        <Bg base="#0e1524" blobs={[['rgba(60,110,190,0.12)', 40, 40, 46, 4]]} dark={0.1} />
        <TvBox x={50} y={60} w={1500} h={760} banner="STOCKS PARE GAINS AFTER FED RATE DECISION" sub="美国经济数据直播" p={dIn * dOut}>
          <div style={{position: 'absolute', inset: 0, backgroundColor: '#0d2c66'}}>
            <div style={{position: 'absolute', left: 20, top: 16, fontFamily: F_HEI, fontSize: 44, fontWeight: 700, color: '#e8e6dc'}}>
              DOW JONES INDUSTRIALS (.DJI)
            </div>
            <div style={{position: 'absolute', left: 20, top: 72, fontFamily: F_HEI, fontSize: 36, fontWeight: 700, color: '#3ab54a'}}>
              47,606.24 <span style={{fontSize: 24, color: '#8a8a8a'}}>▼ 100.13 (0.21%)</span>
            </div>
            <svg width={1020} height={520} viewBox="0 0 1020 520" style={{position: 'absolute', left: 16, top: 140}}>
              {[480100, 479200, 477400, 475600, 473800].map((v, i) => (
                <g key={v}>
                  <text x={950} y={40 + i * 110} fontSize={24} fill="#9ab0c8" fontFamily="monospace">{v.toLocaleString()}</text>
                  <line x1={0} y1={48 + i * 110} x2={940} y2={48 + i * 110} stroke="rgba(140,170,200,0.3)" strokeWidth={1.5} />
                </g>
              ))}
              <path d="M 0 60 L 60 40 L 140 70 L 220 56 L 320 84 L 420 70 L 520 100 L 620 88 L 720 130 L 800 120 L 880 220 L 940 260"
                fill="none" stroke="#3ab54a" strokeWidth={4}
                strokeDasharray={1320} strokeDashoffset={1320 * (1 - dowLine)} />
              <path d="M 880 220 L 940 260 L 900 340 L 870 290 Z" fill="#b8232a" opacity={dowLine > 0.92 ? 0.7 : 0} />
            </svg>
            <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 380, background: 'linear-gradient(180deg, #2a7a8a, #1c5560)'}}>
              <div style={{position: 'absolute', left: '50%', top: 90, transform: 'translateX(-50%)', width: 112, height: 112, borderRadius: '50%', backgroundColor: '#c8b49a'}} />
              <div style={{position: 'absolute', left: '50%', top: 200, transform: 'translateX(-50%)', width: 224, height: 420, borderRadius: '52px 52px 0 0', backgroundColor: '#3a3a42'}} />
              <div style={{position: 'absolute', left: '50%', top: 232, transform: 'translateX(-50%)', width: 26, height: 130, backgroundColor: '#c0283a'}} />
            </div>
          </div>
        </TvBox>
      </Stage>

      {/* ── E：黑五卡 + 通胀大字 ── */}
      <Stage from={894} to={1128} z={7} pad={22}
        cam={[[894, 1.14, 40, -20], [1128, 1.06, -30, 20]]} enterPush={0.06} exitPush={0.06} breath={3}>
        <AbsoluteFill style={{backgroundColor: '#eceae4'}} />
        <div style={{padding: '70px 90px', opacity: eIn * eOut}}>
          <div style={{fontFamily: F_HEAD, fontSize: 56, fontWeight: 700, color: '#161616', letterSpacing: 2}}>
            美国关税导致物价上涨　"黑五"消费者支出降温
          </div>
          {[
            '年末的"黑色星期五"本是美国一年一度的购物狂欢日，然而今年却呈现出人潮汹涌、消费降温的矛盾景象。',
            '分析认为，通胀压力、就业增长疲弱，让更多美国人选择"只看不买"。',
            '数据显示，消费者人均预计支出从去年的902美元下降至890美元。专家认为，关税政策是商品价格上涨的重要原因。',
          ].map((p, i) => (
            <p key={i} style={{fontFamily: F_BODY, fontSize: 31, color: '#2a2a2a', lineHeight: 1.9, marginTop: 28, textIndent: '2em', opacity: ss((f - 920 - i * 14) / 20)}}>{p}</p>
          ))}
        </div>
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: bigTextIn * (1 - bigTextIn * 0.2), pointerEvents: 'none',
        }}>
          <div style={{
            fontFamily: F_KAI, fontSize: 205, fontWeight: 700, color: 'rgba(35,35,35,0.6)',
            letterSpacing: 60, transform: `scale(${bigZoom})`,
          }}>
            通胀高企
          </div>
        </div>
      </Stage>

      {/* ── F：衰退电视框 ── */}
      <Stage from={1120} to={1210} z={8} pad={18}
        cam={[[1120, 1.12, 30, -14], [1210, 1.04, -20, 8]]} enterPush={0.06} exitPush={0.06} breath={3}>
        <Bg base="#10161e" blobs={[['rgba(60,110,170,0.14)', 50, 45, 46, 6]]} dark={0.15} />
        <TvBox x={250} y={140} w={1440} h={700} banner="美国经济处于衰退边缘" sub="央视财经 · 经济信息联播" p={fIn * fOut}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #2a5a8a 0%, #1a3a5a 100%)'}} />
          <div style={{position: 'absolute', left: '50%', top: 105, transform: 'translateX(-50%)', width: 132, height: 132, borderRadius: '50%', backgroundColor: '#d8c0a4'}} />
          <div style={{position: 'absolute', left: '50%', top: 238, transform: 'translateX(-50%)', width: 305, height: 330, borderRadius: '62px 62px 0 0', backgroundColor: '#3a7ab8'}} />
        </TvBox>
      </Stage>

      {/* ── G：稀土卡（推进） ── */}
      <Stage from={1202} to={1390} z={9} pad={20}
        cam={[[1202, 1.14, 40, -20], [1390, 1.04, -30, 10]]} enterPush={0.06} exitPush={0.06} breath={3}>
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(160deg, #3a4238 0%, #565e50 45%, #2e342c 100%)'}} />
        <div style={{position: 'absolute', left: 110, top: 100, width: 1160, opacity: gIn * gOut}}>
          <div style={{fontFamily: F_HEAD, fontSize: 54, fontWeight: 700, color: '#e8e6dc', textShadow: '0 4px 16px rgba(0,0,0,0.75)', lineHeight: 1.5}}>
            报告显示：中国对美稀土出口占美国稀土进口 78%
          </div>
          {[
            '参考消息5月28日刊登新加坡《联合早报》网站报道称，中国对美稀土出口占美国稀土进口高达78%。',
            '随着全球高科技产业的发展，稀土正在成为全球科技竞争的战略资源。',
            '报告指出，过去30年中国企业开发和生产了大部分最关键的矿产。',
          ].map((p, i) => (
            <p key={i} style={{fontFamily: F_BODY, fontSize: 27, color: 'rgba(232,230,220,0.78)', lineHeight: 1.9, marginTop: 24, textIndent: '2em', opacity: ss((f - 1230 - i * 12) / 18)}}>{p}</p>
          ))}
        </div>
        <div style={{
          position: 'absolute', right: 120, bottom: 140, width: 390, height: 310,
          background: 'linear-gradient(160deg, #1a1d22, #101216)', borderRadius: 14,
          boxShadow: '0 26px 60px rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: ss((f - 1260) / 24),
          transform: `translateY(${(1 - ss((f - 1260) / 28)) * 50}px) rotate(${(1 - ss((f - 1260) / 28)) * 3}deg)`,
        }}>
          <svg width={300} height={230} viewBox="0 0 300 230">
            <rect x={70} y={40} width={160} height={150} fill="#3a3f4a" stroke="#8a92a0" strokeWidth={3} rx={8} />
            <rect x={110} y={75} width={80} height={80} fill="#565e70" stroke="#a8b0be" strokeWidth={2} />
            {Array.from({length: 8}).map((_, i) => (
              <line key={i} x1={40} y1={58 + i * 16} x2={70} y2={58 + i * 16} stroke="#8a92a0" strokeWidth={3} />
            ))}
            {Array.from({length: 8}).map((_, i) => (
              <line key={`r${i}`} x1={230} y1={58 + i * 16} x2={260} y2={58 + i * 16} stroke="#8a92a0" strokeWidth={3} />
            ))}
          </svg>
        </div>
      </Stage>

      {/* ── H：东升西落文件夹 ── */}
      <Stage from={1382} to={1492} z={10} pad={18}
        cam={[[1382, 1.14, 30, -14], [1492, 1.04, -20, 8]]} enterPush={0.06} exitPush={0.08} breath={3}>
        <Bg base="#141414" blobs={[['rgba(200,200,190,0.05)', 50, 45, 46, 8]]} dark={0.12} />
        <div style={{position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)'}}>
          <div style={{
            width: 470, height: 340, borderRadius: 10,
            background: 'linear-gradient(160deg, #e0dac8, #c8c0aa)',
            boxShadow: '0 40px 100px rgba(0,0,0,0.65)',
            transform: `scale(${0.7 + 0.3 * folderPop})`,
          }}>
            <div style={{position: 'absolute', left: 0, top: -28, width: 205, height: 34, background: 'linear-gradient(180deg, #d2ccb8, #beb69e)', borderRadius: '8px 8px 0 0'}} />
            <div style={{position: 'absolute', inset: '26px 32px', backgroundColor: '#f6f4ee', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <span style={{fontFamily: F_HEAD, fontSize: 86, fontWeight: 700, color: '#1a1a1a', letterSpacing: 12}}>
                东升西落
              </span>
            </div>
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{
              position: 'absolute', left: 300 + i * 40, top: -84 + i * 10,
              width: 300, height: 170,
              background: i === 1 ? 'linear-gradient(160deg, #1a4aa6, #0d2c66)' : 'linear-gradient(160deg, #f6f4ee, #e2e0d8)',
              transform: `rotate(${(i - 1) * 14}deg) translateY(${(1 - folderPop) * -170}px)`,
              opacity: clamp01(folderPop * 2) * 0.92,
              boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
            }} />
          ))}
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 56, textAlign: 'center'}}>
          <span style={{fontFamily: 'Georgia', fontStyle: 'italic', fontSize: 112, color: '#cfcdc4', opacity: ss((f - 1432) / 22), textShadow: '0 4px 16px rgba(0,0,0,0.6)'}}>2025</span>
        </div>
      </Stage>

      {/* ── I：国内线（横移长镜头：天际线→徽章→港口→电视→倡议书→绿大字） ── */}
      <Stage from={1484} to={DUR + 40} z={11} pad={22}
        cam={[[1484, 1.16, 60, -30], [1650, 1.05, -30, 10], [1824, 1.1, 30, -16]]}
        enterPush={0.06} breath={4}>
        <Bg base="#121212" blobs={[['rgba(142,216,28,0.05)', 35, 30, 46, 9]]} dark={0.12} />
        {/* 上海天际线（半调剪影 + 呼吸） */}
        <div style={{
          position: 'absolute', left: 110, top: 250,
          filter: 'grayscale(1) contrast(1.35) brightness(0.9)',
          backgroundImage: 'radial-gradient(circle, rgba(220,220,214,0.4) 1px, transparent 1.3px)',
          backgroundSize: '5px 5px',
          transform: `translateY(${lineB.y}px)`,
          opacity: iIn,
        }}>
          <svg width={570} height={430} viewBox="0 0 560 420">
            <g fill="#c8c8c2">
              <rect x={20} y={220} width={60} height={180} />
              <rect x={90} y={160} width={50} height={240} />
              <rect x={150} y={100} width={56} height={300} />
              <rect x={170} y={40} width={16} height={70} />
              <rect x={220} y={190} width={64} height={210} />
              <circle cx={310} cy={130} r={26} />
              <rect x={304} y={150} width={12} height={250} />
              <rect x={340} y={80} width={54} height={320} />
              <path d="M 410 400 L 410 140 L 430 100 L 450 140 L 450 400 Z" />
              <rect x={470} y={200} width={60} height={180} />
              <rect x={0} y={392} width={560} height={28} />
            </g>
          </svg>
        </div>
        <div style={{position: 'absolute', left: 180, top: 58}}>
          <ChapterTitle text="国内线" p={titleI} />
        </div>
        <svg width={640} height={640} viewBox="0 0 620 620" style={{position: 'absolute', left: 85, top: 5, opacity: clamp01(titleI * 2) * iIn}}>
          <circle cx={310} cy={310} r={280} fill="none" stroke={CHALK} strokeWidth={3} />
        </svg>
        <OvalBadge text="换挡修内功" p={badgeI * iIn} x={680} y={378} />
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <line x1={120} y1={682} x2={1900} y2={682} stroke={CHALK} strokeWidth={5}
            strokeDasharray={`${1820 * chalkI} ${1820 * chalkI + 10}`} opacity={0.8}
            style={{filter: 'drop-shadow(0 0 5px rgba(230,230,220,0.3))'}} />
        </svg>
        {/* 港口照片卡 */}
        <div style={{
          position: 'absolute', right: 90, top: 110, width: 570, height: 410,
          borderRadius: 8, overflow: 'hidden',
          opacity: portIn * iIn,
          transform: `translateY(${(1 - easeOut(portIn)) * 60}px)`,
          boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
        }}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #8aa8b8 0%, #5a7a8a 45%, #3a4a54 100%)'}} />
          {[0, 1, 2].map((i) => (
            <svg key={i} width={175} height={145} viewBox="0 0 170 140" style={{position: 'absolute', left: 30 + i * 185, top: 55}}>
              <rect x={80} y={10} width={12} height={100} fill="#c04a28" />
              <line x1={20} y1={30} x2={86} y2={30} stroke="#c04a28" strokeWidth={9} />
              <line x1={86} y1={30} x2={150} y2={30} stroke="#c04a28" strokeWidth={5} />
              <rect x={0} y={110} width={170} height={10} fill="#3a4448" />
              <rect x={30 + i * 14} y={92} width={30} height={18} fill={i === 1 ? '#d8842a' : '#2a6ab8'} />
            </svg>
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{position: 'absolute', left: 60 + i * 96, bottom: 58, width: 70, height: 34, backgroundColor: i % 2 ? '#c04a28' : '#2a6ab8'}} />
          ))}
        </div>
        {/* 反内卷电视框 */}
        <TvBox x={565} y={415} w={810} h={430} banner={'多行业"反内卷"，持续推进中！'} sub="新闻直播间" p={tvIn}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #2a7ab8 0%, #1a4a78 100%)'}} />
          <div style={{position: 'absolute', left: '50%', top: 58, transform: 'translateX(-50%)', width: 112, height: 112, borderRadius: '50%', backgroundColor: '#d8c0a4'}} />
          <div style={{position: 'absolute', left: '50%', top: 168, transform: 'translateX(-50%)', width: 254, height: 210, borderRadius: '52px 52px 0 0', backgroundColor: '#4a3a58'}} />
          <RevealText
            text="反内卷"
            at={1690} stagger={4}
            style={{
              position: 'absolute', left: 0, right: 0, top: '40%', justifyContent: 'center',
              fontFamily: F_HEI, fontSize: 118, fontWeight: 700, color: GREEN, letterSpacing: 10,
              textShadow: '6px 7px 0 rgba(10,30,10,0.6)',
            }}
          />
        </TvBox>
        {/* 两份倡议书（斜向滑入） */}
        {[
          {x: -80, y: 618, rot: -7, org: '东莞市餐饮行业协会', d: 1700},
          {x: 1250, y: 598, rot: 6, org: '山东省烹饪协会', d: 1740},
        ].map((doc) => {
          const p = docP(doc.d);
          return (
            <div key={doc.org} style={{
              position: 'absolute', left: doc.x, top: doc.y, width: 770,
              opacity: clamp01(p * 2),
              transform: `rotate(${doc.rot}deg) translateY(${(1 - backOut(p, 1.4)) * 150}px)`,
              background: 'linear-gradient(160deg, #f8f6f0, #eceae2)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
              padding: '40px 52px',
            }}>
              <div style={{fontFamily: F_HEAD, fontSize: 44, fontWeight: 700, color: '#b8282a', textAlign: 'center', textDecoration: 'underline', textUnderlineOffset: 8}}>
                {doc.org}
              </div>
              <div style={{fontFamily: F_HEAD, fontSize: 32, fontWeight: 700, color: '#2a2a26', textAlign: 'center', marginTop: 20, lineHeight: 1.7}}>
                关于呼吁外卖平台停止"内卷式"竞争的倡议书
              </div>
              <div style={{fontFamily: F_BODY, fontSize: 21, color: '#55524a', marginTop: 16, lineHeight: 1.8}}>
                当前，数字化浪潮推动外卖行业快速发展。为维护公平竞争秩序，促进行业健康发展，我们倡议：规范竞争行为，保障劳动者权益，推动行业可持续发展。
              </div>
            </div>
          );
        })}
        {/* 绿大字（企业盈利 / 员工涨薪） */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center',
          fontFamily: F_HEI, fontSize: 152, fontWeight: 700, color: GREEN, letterSpacing: 26,
          opacity: bigT1, whiteSpace: 'nowrap',
          textShadow: '7px 9px 0 rgba(20,40,8,0.7)',
          transform: `translateY(${(1 - backOut(bigT1, 1.4)) * 50}px)`,
        }}>
          企业盈利
        </div>
        <div style={{
          position: 'absolute', left: 0, right: 0, top: 350, textAlign: 'center',
          fontFamily: F_HEI, fontSize: 152, fontWeight: 700, color: GREEN, letterSpacing: 26,
          opacity: bigT2, whiteSpace: 'nowrap',
          textShadow: '7px 9px 0 rgba(20,40,8,0.7)',
          transform: `translateY(${(1 - backOut(bigT2, 1.4)) * 50}px)`,
        }}>
          员工涨薪
        </div>
        <LightSweep opacity={0.04} period={460} />
      </Stage>

      <Sub size={42} subs={[
        [4, 66, '其实只有三条主线在疯狂交织'],
        [72, 138, '第一条线：国际线'],
        [144, 210, '这条线的主题就是"脱钩"与"反制"'],
        [216, 282, '这事儿从2018年甚至更早就发生了'],
        [288, 356, '"去风险""竞争性合作"'],
        [362, 430, '而2025年则截然不同'],
        [436, 502, '彻底 也就是二字 硬刚'],
        [508, 574, '黄金为什么要疯涨到4000美元'],
        [580, 646, '那是全世界资金的应激反应'],
        [652, 718, '美联储为什么要"带胀式降息"'],
        [724, 792, '美国宣布对中国追加100%关税'],
        [798, 864, '那是因为关税虽然看似打在咱们身上'],
        [870, 936, '其实回旋镖扎在了美国经济的大腿上'],
        [942, 1010, '通胀高企 消费萎靡'],
        [1016, 1082, '它不降息这戏就演不下去了'],
        [1088, 1154, '我们为什么要搞稀土反制'],
        [1160, 1228, '点在高科技产业链的七寸上'],
        [1234, 1300, '总结这条线那就是"东升西落"'],
        [1306, 1372, '第二条线：国内线'],
        [1378, 1444, '这条线的主题是："换挡"和"修内功"'],
        [1450, 1516, '既然出口这驾马车被人家设了路障'],
        [1522, 1588, '咱们把自家院子里的路修修好'],
        [1594, 1660, '这为什么要"反内卷"'],
        [1666, 1732, '更是为了让企业有利润'],
        [1738, 1820, '员工才能有涨薪'],
      ]} />
      <FilmLook grain={0.07} vig={0.28} />
    </AbsoluteFill>
  );
};

export const REPL20_DURATION = DUR;
