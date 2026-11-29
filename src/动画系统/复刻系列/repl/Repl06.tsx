import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Bg, F_BODY, F_HEAD, F_HEI, F_YH, FilmLook, LightSweep, MaskRise, RevealText, Sub, Stage, clamp01, easeOutQuint, kf, nz, ss, snz} from './kit';

/* 复刻06 v3：三星营收 / GDP 占比（14.9s）
   一条连续相机：园景缓推 → 章节卡穿越 → 文章卡推近 →
   GDP 图（石板墨色柱体依次生长）→ 镜头持续 dolly 进 2021 柱（丝滑变焦）。
   相机无呼吸抖动；柱体高度生长 + 数值平滑浮现 */

const DUR = 894;
const FULL = [239.26, 257.1, 281.35, 310.11, 334.37, 346.62, 366.47, 413.45, 433.86, 476.39];
const YEARS = ['2014', '2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024'];
const SHOW_YEAR = [0, 2, 4, 6, 7, 8, 10];

export const Repl06: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const artHL = ss((f - 220) / 44);
  const barP = (i: number) => easeOutQuint(ss((f - 350 - i * 7) / 32));
  const circleDraw = ss((f - 452) / 36);
  const yellowP = ss((f - 652) / 44);
  const pctPop = spring({frame: f - 706, fps, config: {damping: 12, stiffness: 150, mass: 0.75}});

  const CH_H = 430, MAX = 500, MIN = 200;
  const vH = (v: number) => ((v - MIN) / (MAX - MIN)) * CH_H;

  return (
    <AbsoluteFill style={{backgroundColor: '#0d0f0c', overflow: 'hidden', fontFamily: F_BODY}}>
      {/* ── 幕1：园景 + 章节卡（同一舞台，相机推进穿越） ── */}
      <Stage from={-30} to={176} z={1} pad={34}
        cam={[[-30, 1.24, -70, -40], [50, 1.2, -55, -32], [176, 1.2, -55, -32]]}
        enterPush={0.07} exitPush={0.12}>
        <Bg base="#aebfae" blobs={[
          ['rgba(220,235,210,0.5)', 26, 22, 46, 2],
          ['rgba(120,150,110,0.4)', 72, 55, 52, 6],
        ]} dark={0.04} />
        {Array.from({length: 10}).map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            left: `${nz(i * 3) * 92}%`,
            top: `${16 + nz(i * 5) * 70}%`,
            width: 220 + nz(i) * 420, height: 130 + nz(i + 3) * 280,
            background: `linear-gradient(150deg, hsl(${100 + nz(i * 7) * 40}, 24%, ${60 + nz(i) * 18}%), hsl(${100 + nz(i * 7) * 40}, 20%, ${44 + nz(i) * 14}%))`,
            filter: 'blur(26px)', borderRadius: 40,
            transform: `translate(${snz(f / 240, i) * 26}px, ${snz(f / 280, i + 5) * 20}px)`,
            opacity: 0.7,
          }} />
        ))}
        {/* 章节卡 */}
        <AbsoluteFill style={{
          backgroundColor: 'rgba(16,16,16,0.94)',
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)',
          backgroundSize: '46px 46px',
          opacity: ss((f - 64) / 22) * (1 - ss((f - 148) / 26)),
        }}>
          <MaskRise at={70} y={40}>
            <div style={{position: 'absolute', left: 30, top: 24, fontFamily: F_YH, fontStyle: 'italic', fontSize: 58, fontWeight: 700, color: '#f2f2ee'}}>
              chapter 3
            </div>
          </MaskRise>
          <div style={{position: 'absolute', left: 0, right: 0, top: '42%', overflow: 'hidden'}}>
            <RevealText
              text="东南亚的韩国财阀"
              at={92} stagger={5} dur={24} from={90}
              style={{justifyContent: 'center', fontFamily: F_HEI, fontSize: 108, fontWeight: 700, color: '#f5f5f0', letterSpacing: 16}}
            />
            <MaskRise at={122} y={20}>
              <div style={{width: 260, height: 5, backgroundColor: '#b8e63c', margin: '26px auto 0'}} />
            </MaskRise>
          </div>
          <LightSweep opacity={0.08} period={300} z={2} />
        </AbsoluteFill>
      </Stage>

      {/* ── 幕2：文章卡（推近 + 粉色高亮扫过） ── */}
      <Stage from={168} to={352} z={3} pad={30}
        cam={[[168, 1.16, 60, -30], [212, 1.1, 45, -22], [352, 1.1, 45, -22]]} enterPush={0.08} exitPush={0.06}>
        <Bg base="#3a3a38" blobs={[
          ['rgba(120,120,115,0.3)', 30, 25, 44, 4],
          ['rgba(200,195,180,0.18)', 76, 70, 48, 8],
        ]} dark={0.14} />
        <div style={{
          position: 'absolute', left: '50%', top: '50%',
          transform: `translate(-50%,-50%) scale(${kf(f, [[168, 0.94], [352, 1.02]])})`,
          width: 1560, backgroundColor: '#fbfaf7', borderRadius: 12,
          boxShadow: '0 50px 120px rgba(0,0,0,0.5)',
          padding: '58px 74px',
        }}>
          <div style={{fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 60, fontWeight: 700, color: '#181818', lineHeight: 1.32}}>
            Vietnam plant reports revenue of US$74.2 billion in 2021
          </div>
          <div style={{position: 'relative', display: 'inline-block', marginTop: 32}}>
            <div style={{
              position: 'absolute', left: -14, right: -14, top: 4, bottom: 4,
              background: 'linear-gradient(90deg, #f2b8c0, #f2c9ce)', borderRadius: 8,
              transform: `scaleX(${artHL})`, transformOrigin: 'left',
              boxShadow: '0 6px 18px rgba(210,120,135,0.35)',
            }} />
            <div style={{position: 'relative', fontFamily: F_HEAD, fontSize: 42, fontWeight: 700, color: '#241d12', letterSpacing: 2}}>
              三星越南 2021 年营收达 742 亿美元
            </div>
          </div>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 46, opacity: ss((f - 200) / 20)}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
              <div style={{width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(160deg,#4aa3d4,#2a7aa8)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 700}}>H</div>
              <span style={{fontSize: 30, color: '#333', fontWeight: 700}}>Hai Yen 海燕</span>
            </div>
            <div style={{fontSize: 25, color: '#8a8a8a', textAlign: 'right', lineHeight: 1.5}}>
              JAN 20, 2022 / 01:57 PM<br />2022 年 1 月 20 日
            </div>
          </div>
          {[
            'Vietnam has exceeded its role as a global production hub and would soon become a key R&D center in the future.',
            'Despite the severe impacts, the Vietnam plant posted revenue of US$74.2 billion, up 14% year-on-year.',
          ].map((p, i) => (
            <p key={i} style={{fontFamily: 'Georgia, serif', fontSize: 33, color: '#1c1c1c', lineHeight: 1.62, marginTop: 32, marginBottom: 0, opacity: ss((f - 216 - i * 14) / 20)}}>
              {p}
            </p>
          ))}
        </div>
      </Stage>

      {/* ── 幕3：GDP 图（柱体波浪生长 → 镜头持续推近 2021 → 黄色占比 + 20%） ── */}
      <Stage from={342} to={DUR + 40} z={4} pad={28}
        cam={[[342, 1.1, 0, -20], [430, 1.04, 0, 0], [560, 1.04, 0, 0], [740, 2.15, -430, 130], [894, 2.15, -430, 130]]}
        enterPush={0.05}>
        <Bg base="#b8c0b2" blobs={[
          ['rgba(235,240,228,0.5)', 25, 20, 44, 2],
          ['rgba(110,130,110,0.4)', 78, 75, 50, 7],
        ]} dark={0.06} />
        <div style={{
          position: 'absolute', left: 30, right: 30, top: 42, bottom: 140,
          backgroundColor: 'rgba(252,251,248,0.97)', borderRadius: 20,
          boxShadow: '0 40px 100px rgba(0,0,0,0.3)',
          padding: '54px 74px 40px',
        }}>
          <div style={{display: 'flex', height: CH_H + 60}}>
            <div style={{flex: 1, position: 'relative'}}>
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end'}}>
                {FULL.map((v, i) => {
                  const p = barP(i);
                  const isMark = i === 7;
                  const labelP = ss((f - 350 - i * 7 - 24) / 14);
                  return (
                    <div key={i} style={{flex: 1, position: 'relative', height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center'}}>
                      {isMark ? (
                        <svg width={112} height={vH(v) + 112} viewBox={`0 0 112 ${vH(v) + 112}`} style={{position: 'absolute', bottom: -60, left: '50%', transform: 'translateX(-50%)'}}>
                          <rect x={3} y={3} width={106} height={vH(v) + 106} rx={22} fill="none"
                            stroke="#c0392b" strokeWidth={5}
                            strokeDasharray={700} strokeDashoffset={700 * (1 - circleDraw)}
                            style={{filter: 'drop-shadow(0 0 10px rgba(192,57,43,0.4))'}} />
                        </svg>
                      ) : null}
                      {/* 黄色占比段（仅 2021，平滑生长） */}
                      {isMark ? (
                        <div style={{
                          position: 'absolute', bottom: 0, width: '46%', zIndex: 3,
                          height: vH(v) * 0.2 * yellowP,
                          background: 'linear-gradient(180deg, #f0f86a, #d8e42a)',
                          boxShadow: '0 0 18px rgba(230,240,80,0.55)',
                          borderRadius: '6px 6px 0 0',
                        }} />
                      ) : null}
                      {/* 石板墨色柱体：高度生长，圆角顶 + 顶部高光 */}
                      <div style={{
                        position: 'relative', width: '46%', zIndex: 2,
                        height: `${vH(v) * p}px`,
                        borderRadius: '6px 6px 0 0',
                        background: isMark
                          ? 'linear-gradient(180deg, #5c656f 0%, #3c444d 60%, #2d343c 100%)'
                          : 'linear-gradient(180deg, #4a515a 0%, #333941 60%, #262c33 100%)',
                        boxShadow: 'inset 0 3px 0 rgba(255,255,255,0.16), 0 6px 22px rgba(25,30,38,0.2)',
                      }} />
                      <div style={{
                        position: 'absolute', bottom: vH(v) * p + 10, fontSize: 23, color: '#6b757f',
                        whiteSpace: 'nowrap', fontFamily: F_BODY,
                        opacity: labelP, transform: `translateY(${(1 - labelP) * 8}px)`,
                      }}>
                        {v.toFixed(2)}
                      </div>
                      {isMark ? (
                        <div style={{
                          position: 'absolute', bottom: vH(v) * 0.2 * yellowP + 14, zIndex: 4,
                          fontFamily: F_HEI, fontSize: 60, fontWeight: 700,
                          background: 'linear-gradient(180deg,#ffffff,#dfe8ea)',
                          WebkitBackgroundClip: 'text', color: 'transparent',
                          transform: `scale(${0.4 + 0.6 * pctPop})`,
                          opacity: clamp01(pctPop * 2),
                          filter: 'drop-shadow(0 4px 14px rgba(0,0,0,0.5))',
                        }}>
                          20%
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: CH_H, fontSize: 22, color: '#5a626a', paddingLeft: 16, textAlign: 'right', fontFamily: F_BODY}}>
              {[500, 450, 400, 350, 300, 250, 200].map((t) => <span key={t}>{t}</span>)}
            </div>
          </div>
          <div style={{display: 'flex', marginTop: 18, borderTop: '2px solid #33393f', paddingTop: 12}}>
            {YEARS.map((y, i) => (
              <div key={y} style={{
                flex: 1, textAlign: 'center', fontSize: 25, color: '#2a3138',
                fontWeight: SHOW_YEAR.includes(i) ? 700 : 400,
                opacity: ss((f - 360 - i * 7) / 16),
              }}>
                {SHOW_YEAR.includes(i) ? y : ''}
              </div>
            ))}
          </div>
          <div style={{textAlign: 'right', fontSize: 21, color: '#9aa2aa', letterSpacing: 2, marginTop: 12, fontFamily: F_BODY}}>
            TRADINGECONOMICS.COM | WORLD BANK
          </div>
        </div>
      </Stage>

      <Sub size={43} subs={[
        [4, 60, '几乎改变了越南的国运'],
        [168, 248, '2021年'],
        [256, 330, '三星越南的营收是742亿美元'],
        [340, 462, '这一年三星越南的营收是742亿美元'],
        [468, 560, '而这一年越南的GDP为3650亿美元'],
        [568, 638, '这意味着'],
        [646, 718, '三星越南的营收'],
        [726, 890, '占到了这个国家总GDP的20%'],
      ]} />
      <FilmLook grain={0.06} vig={0.3} />
    </AbsoluteFill>
  );
};

export const REPL06_DURATION = DUR;
