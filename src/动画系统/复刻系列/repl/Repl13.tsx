import React from 'react';
import {AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {F_BODY, F_HEAD, F_HEI, FilmLook, LightSweep, MaskRise, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, nz, ss, snz} from './kit';

/* 复刻13 v2：胶带档案拼贴（3.4s）
   相机从卡1横移到卡2再推进 NYT 卡（一镜到底的摇移）；
   卡片带惯性入画（弹簧+微旋），条形图平滑生长 */

const DUR = 204;

const Chyron: React.FC<{text: string; sub?: string}> = ({text, sub}) => (
  <div style={{position: 'absolute', left: 0, right: 0, bottom: 0}}>
    <div style={{background: 'linear-gradient(90deg, #123c86, #1a4aa6)', color: '#fff', fontFamily: F_HEI, fontSize: 30, fontWeight: 700, padding: '9px 18px', letterSpacing: 1}}>
      {text}
    </div>
    {sub ? (
      <div style={{backgroundColor: '#e8e4da', color: '#1a1a1a', fontFamily: F_HEI, fontSize: 19, fontWeight: 700, padding: '5px 18px'}}>
        {sub}
      </div>
    ) : null}
  </div>
);

const Tape: React.FC<{x: number; y: number; w?: number; rot?: number}> = ({x, y, w = 190, rot = -4}) => (
  <div style={{
    position: 'absolute', left: x, top: y, width: w, height: 44,
    background: 'linear-gradient(180deg, rgba(25,25,25,0.92), rgba(10,10,10,0.88))',
    transform: `rotate(${rot}deg)`,
    clipPath: 'polygon(2% 12%, 98% 0%, 100% 82%, 0% 100%)',
    boxShadow: '0 6px 16px rgba(0,0,0,0.5)',
  }} />
);

const BARS = [
  {n: 'BRAZIL', v: 40}, {n: 'U.S.', v: 28}, {n: 'ARGENTINA', v: 12},
  {n: 'CHINA', v: 5}, {n: 'INDIA', v: 3},
];

export const Repl13: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const c1P = spring({frame: f - 0, fps, config: {damping: 14, stiffness: 90}});
  const c2P = spring({frame: f - 50, fps, config: {damping: 14, stiffness: 90}});
  const nytP = ss((f - 146) / 40);
  const c12Fade = 1 - ss((f - 148) / 34);
  const fieldIn = ss((f - 156) / 40);
  const barP = (i: number) => easeOutQuint(ss((f - 84 - i * 8) / 22));

  return (
    <AbsoluteFill style={{backgroundColor: '#131313', overflow: 'hidden', fontFamily: F_BODY}}>
      {/* 一镜到底相机：卡1 → 横移卡2 → 推进 NYT */}
      <Stage from={-20} to={DUR + 30} z={1} pad={12}
        cam={[[-20, 1.16, -90, -30], [80, 1.08, 0, 0], [160, 1.02, 60, 20], [204, 1.16, 0, -30]]}
        enterPush={0.06} exitPush={0.12} breath={4}>
        {/* 豆田背景（后期浮现） */}
        <AbsoluteFill style={{opacity: fieldIn, zIndex: 0}}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #4a6a3a 0%, #5d7d44 40%, #33502c 100%)'}} />
          {Array.from({length: 26}).map((_, i) => (
            <div key={i} style={{
              position: 'absolute', left: `${nz(i * 3) * 96}%`, bottom: -20,
              width: 26, height: 320 + nz(i) * 380,
              background: 'linear-gradient(180deg, #7a9a58, #456038)',
              transform: `rotate(${(nz(i * 7) - 0.5) * 16}deg)`,
              borderRadius: 12,
            }} />
          ))}
          <AbsoluteFill style={{background: 'rgba(0,0,0,0.3)'}} />
        </AbsoluteFill>

        {/* 卡1：农户采访 */}
        <div style={{
          position: 'absolute', left: 30, top: 70, zIndex: 4,
          opacity: clamp01(c1P * 2) * c12Fade,
          transform: `translate(${(1 - c1P) * -640}px, 0px) rotate(${-3.5 - (1 - c1P) * 6}deg)`,
        }}>
          <div style={{position: 'relative', background: 'linear-gradient(150deg, #d2bc92, #c0a878)', padding: '72px 92px 62px', boxShadow: '0 40px 90px rgba(0,0,0,0.65)'}}>
            <Tape x={140} y={-16} w={210} rot={-5} />
            <div style={{position: 'relative', backgroundColor: '#0b2f6b', border: '4px solid #123c86', overflow: 'hidden'}}>
              <div style={{position: 'relative', width: 770, height: 470, backgroundColor: '#5a7a46'}}>
                <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #6d8a50 0%, #4a6338 70%)'}} />
                {Array.from({length: 14}).map((_, i) => (
                  <div key={i} style={{
                    position: 'absolute', left: 30 + i * 54, bottom: 40,
                    width: 18, height: 180 + nz(i) * 120,
                    background: 'linear-gradient(180deg, #8aa868, #557040)',
                    borderRadius: 8, transform: `rotate(${(nz(i * 3) - 0.5) * 14}deg)`,
                  }} />
                ))}
                <div style={{position: 'absolute', right: 14, top: 14, width: 260, height: 310, backgroundColor: '#7a6a52', border: '3px solid #123c86', overflow: 'hidden'}}>
                  <Img src={staticFile('newsdoc-pm-cutout.png')} style={{
                    position: 'absolute', left: '50%', top: 12, width: 235,
                    filter: 'saturate(0.85)',
                    transform: `translateX(-50%) scale(${1 + ss((f - 10) / 190) * 0.06})`, transformOrigin: 'top center',
                  }} />
                </div>
                <div style={{position: 'absolute', left: 14, bottom: 100, backgroundColor: 'rgba(215,55,45,0.92)', color: '#fff', fontFamily: F_HEI, fontSize: 17, fontWeight: 700, padding: '3px 11px'}}>
                  GOVERNMENT SHUTDOWN
                </div>
                <Chyron text="TARIFFS SPARK CRISIS FOR SOYBEAN FARMERS" sub="NEWS NATION" />
              </div>
              <div style={{position: 'absolute', right: 12, top: 12, backgroundColor: '#d8261f', color: '#fff', fontFamily: F_HEI, fontSize: 20, fontWeight: 700, padding: '3px 13px', borderRadius: 3, letterSpacing: 2}}>LIVE</div>
            </div>
          </div>
        </div>

        {/* 卡2：条形图 + 电视画面 */}
        <div style={{
          position: 'absolute', right: 20, top: 34, zIndex: 5,
          opacity: clamp01(c2P * 2) * c12Fade,
          transform: `translate(${(1 - c2P) * 700}px, 0) rotate(${2.5 + (1 - c2P) * 5}deg)`,
        }}>
          <div style={{position: 'relative', background: 'linear-gradient(150deg, #d2bc92, #c0a878)', padding: '62px 74px 54px', boxShadow: '0 40px 90px rgba(0,0,0,0.65)'}}>
            <Tape x={250} y={-18} w={220} rot={4} />
            <div style={{width: 640, background: 'linear-gradient(160deg,#f2f4ee,#e2e6de)', border: '4px solid #123c86', padding: '26px 32px'}}>
              <div style={{fontFamily: F_HEI, fontSize: 30, fontWeight: 700, color: '#0b2f6b', borderBottom: '3px solid #123c86', paddingBottom: 10}}>
                TOP SOYBEAN PRODUCING COUNTRIES
                <span style={{float: 'right', fontSize: 16, color: '#888', fontWeight: 400}}>Source: USDA</span>
              </div>
              {BARS.map((b, i) => (
                <div key={b.n} style={{display: 'flex', alignItems: 'center', marginTop: 17}}>
                  <span style={{width: 132, fontFamily: F_HEI, fontSize: 21, color: '#0b2f6b', fontWeight: 700}}>{b.n}</span>
                  <div style={{position: 'relative', flex: 1, height: 31, backgroundColor: '#d8ddd5'}}>
                    <div style={{
                      position: 'absolute', left: 0, top: 0, bottom: 0,
                      width: `${(b.v / 45) * 100 * barP(i)}%`,
                      background: 'linear-gradient(180deg, #2a86a4, #1a6f8a)',
                      boxShadow: '0 4px 10px rgba(26,111,138,0.35)',
                    }} />
                    <span style={{
                      position: 'absolute', left: `calc(${(b.v / 45) * 100 * barP(i)}% + 10px)`, top: 3,
                      fontFamily: F_HEI, fontSize: 19, color: '#0b2f6b', fontWeight: 700,
                      opacity: barP(i) > 0.9 ? 1 : 0,
                    }}>{b.v}%</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{marginTop: 26, position: 'relative', backgroundColor: '#0b2f6b', border: '4px solid #123c86', overflow: 'hidden'}}>
              <div style={{position: 'relative', width: 640, height: 250, backgroundColor: '#33415a'}}>
                <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: '52%', background: 'linear-gradient(180deg, #8a94a8, #5a6680)'}} />
                <div style={{position: 'absolute', left: 180, top: 40, width: 120, height: 120, borderRadius: '50%', backgroundColor: '#c8a888'}} />
                <Chyron text="FARM ECONOMY IN A SIGNIFICANT CHALLENGE" sub="MSNBC REPORTS" />
              </div>
            </div>
          </div>
        </div>

        {/* 卡3：NYT 报头（推进焦点） */}
        <div style={{
          position: 'absolute', left: '50%', top: '50%', zIndex: 6,
          transform: `translate(-50%,-50%) scale(${0.94 + nytP * 0.06}) rotate(0.4deg)`,
          opacity: nytP,
        }}>
          <div style={{position: 'relative', backgroundColor: '#f6f3ec', padding: '66px 94px', boxShadow: '0 50px 110px rgba(0,0,0,0.7)'}}>
            <Tape x={430} y={-18} w={230} rot={-3} />
            <div style={{fontFamily: 'Georgia, serif', fontSize: 44, fontWeight: 700, textAlign: 'center', letterSpacing: 3, color: '#111', borderBottom: '3px double #111', paddingBottom: 14}}>
              The New York Times
              <span style={{float: 'right', fontSize: 18, fontWeight: 400, color: '#666'}}>LOG IN</span>
            </div>
            <MaskRise at={162} y={30}>
              <div style={{fontFamily: 'Georgia, serif', fontSize: 62, fontWeight: 700, fontStyle: 'italic', color: '#161616', lineHeight: 1.35, marginTop: 38, width: 1010}}>
                In Tariff Standoff With Trump, China Boycotts American Soybeans
              </div>
            </MaskRise>
            <p style={{fontFamily: 'Georgia, serif', fontSize: 30, color: '#2a2a2a', lineHeight: 1.7, marginTop: 32, width: 1010, opacity: ss((f - 176) / 24)}}>
              U.S. farmers need to sell their incoming crop, and China needs to buy it. But their trade war prevents a deal.
            </p>
          </div>
        </div>
        <LightSweep opacity={0.05} period={260} z={8} />
      </Stage>

      <Sub size={43} subs={[
        [0, 90, '这是我从业以来见过最严重的一次'],
        [96, 204, '他们说的危机还是大规模爆炸'],
      ]} />
      <FilmLook grain={0.07} vig={0.34} />
    </AbsoluteFill>
  );
};

export const REPL13_DURATION = DUR;
