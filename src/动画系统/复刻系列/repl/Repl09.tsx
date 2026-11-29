import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {F_BODY, F_HEAD, F_KAI, FilmLook, LightSweep, MaskRise, SmoothLine, Sub, Stage, clamp01, easeOut, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻09 v2：世界预期寿命折线（5.4s）
   相机：开场轻推入图表 → 高亮带出现时微下移 → 水印浮现时缓慢拉远 */

const DUR = 324;
const DATA = [46, 50, 48, 54, 56, 58, 60, 62, 64, 65, 66, 68, 70, 72, 73, 74, 75];
const XL = ['1950', '1955', '1960', '1965', '1970', '1975', '1980', '1985', '1990', '1995', '2000', '2005', '2010', '2015', '2020', '2025', '2026'];

export const Repl09: React.FC = () => {
  const f = useCurrentFrame();
  const chartIn = ss((f - 34) / 34);
  const drawP = ss((f - 54) / 122);
  const bandP = ss((f - 184) / 36);
  const wmIn = ss((f - 236) / 44);
  const breath = useBreath(2.5, 170, 3);

  const W = 1500, H = 520, L = 210, T = 60;
  const yOf = (v: number) => T + H - (v / 80) * H;
  const xOf = (i: number) => L + (i / (DATA.length - 1)) * W;
  const d = DATA.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(v).toFixed(1)}`).join(' ');
  let len = 0;
  for (let i = 1; i < DATA.length; i++) len += Math.hypot(xOf(i) - xOf(i - 1), yOf(DATA[i]) - yOf(DATA[i - 1]));
  // 光点跟随描边头部
  const headI = Math.min(DATA.length - 1, Math.floor(drawP * (DATA.length - 1) + 0.5));

  return (
    <AbsoluteFill style={{backgroundColor: '#d8d4c8', overflow: 'hidden'}}>
      <Stage from={-30} to={DUR + 40} z={1} pad={16}
        cam={[[-30, 1.18, 50, -30], [180, 1.04, 0, 0], [324, 1.12, -30, 20]]}
        enterPush={0.07} breath={3.5}>
        <AbsoluteFill style={{backgroundColor: '#e9e6de'}} />
        {Array.from({length: 34}).map((_, i) => (
          <div key={i} style={{
            position: 'absolute', left: `${nz(i * 3) * 99}%`, top: `${nz(i * 3 + 1) * 99}%`,
            width: 3 + nz(i + 5) * 6, height: 3 + nz(i + 5) * 6,
            borderRadius: '50%', backgroundColor: 'rgba(90,80,60,0.13)',
          }} />
        ))}
        <div style={{
          position: 'absolute', left: 120, top: 40,
          transform: `translate(${breath.x}px, ${breath.y}px)`,
          opacity: chartIn,
        }}>
          <MaskRise at={36} y={26}>
            <div style={{fontFamily: F_HEAD, fontSize: 56, fontWeight: 700, color: '#22201a', letterSpacing: 6, textAlign: 'center', width: W + L}}>
              1950-2026年世界预期寿命
            </div>
          </MaskRise>
          <svg width={W + L + 60} height={H + 150} viewBox={`0 0 ${W + L + 60} ${H + 150}`}>
            {/* 荧光绿 50-80 带（柔性扫入 + 微呼吸） */}
            <rect
              x={L} y={yOf(80)} width={W * bandP * 1} height={yOf(50) - yOf(80)}
              fill="#b8e63c" opacity={0.8} rx={4}
              style={{filter: 'drop-shadow(0 0 22px rgba(184,230,60,0.35))'}}
            />
            {[0, 20, 40, 60, 80].map((v) => (
              <line key={v} x1={L} y1={yOf(v)} x2={L + W} y2={yOf(v)} stroke="rgba(60,50,40,0.22)" strokeWidth={1.5} />
            ))}
            {[0, 20, 40, 60, 80].map((v) => (
              <text key={v} x={L - 14} y={yOf(v) + 6} fontSize={22} fill="#4a4438" textAnchor="end" fontFamily={F_BODY}>{v}</text>
            ))}
            <text x={30} y={T + H / 2} fontSize={24} fill="#3a342a" fontFamily={F_BODY} transform={`rotate(-90 30 ${T + H / 2})`} textAnchor="middle">
              人类预期寿命（年）
            </text>
            <SmoothLine d={d} color="#a01f2e" width={5} draw={drawP} len={len * 1.02}
              dotAt={{x: xOf(headI), y: yOf(DATA[headI]), glow: true}} />
            {/* 圆点拖尾（随线出现） */}
            {DATA.map((v, i) => {
              const on = drawP >= i / (DATA.length - 1) - 0.02;
              return on ? (
                <circle key={i} cx={xOf(i)} cy={yOf(v)} r={6.5} fill="#8e1a28" stroke="#e9e6de" strokeWidth={2}
                  opacity={clamp01((drawP - i / (DATA.length - 1)) * 12 + 1)} />
              ) : null;
            })}
            {XL.map((y, i) => (
              <text key={y} x={xOf(i)} y={T + H + 44} fontSize={21} fill="#4a4438" textAnchor="middle" fontFamily={F_BODY}
                opacity={clamp01((drawP - i / (DATA.length - 1)) * 10 + 0.4)}>
                {y}
              </text>
            ))}
            <line x1={L} y1={T + H} x2={L + W} y2={T + H} stroke="#3a342a" strokeWidth={3} />
          </svg>
        </div>

        {/* 「老年时光」水印（柔性浮入 + 慢漂） */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: 410,
          textAlign: 'center',
          fontFamily: F_KAI, fontSize: 152, fontWeight: 700, letterSpacing: 30,
          color: 'rgba(115,115,115,0.24)',
          textShadow: '7px 7px 0 rgba(0,0,0,0.07)',
          opacity: wmIn,
          transform: `translateY(${(1 - easeOut(wmIn)) * 40}px)`,
        }}>
          老年时光
        </div>
        <LightSweep opacity={0.05} period={420} />
      </Stage>

      <Sub size={43} subs={[
        [0, 50, '也产生了新的问题'],
        [56, 140, '人类在过去几十年间的生命虽然延长了'],
        [150, 230, '但延长的是从50岁到80岁的时间'],
        [240, 320, '是的　你没听错'],
      ]} />
      <FilmLook grain={0.06} vig={0.22} />
    </AbsoluteFill>
  );
};

export const REPL09_DURATION = DUR;
