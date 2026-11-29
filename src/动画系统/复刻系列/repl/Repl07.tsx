import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {F_BODY, F_HEAD, F_HEI, FilmLook, LightSweep, MaskRise, Sub, Stage, clamp01, easeOut, ss} from './kit';

/* 复刻07 v3：中越对美出口 + 中美越转口贸易逻辑（7.6s）
   上半：牛皮纸折线图「中国 vs 越南 对美出口十年对比（2014–2023，美国普查局口径）」
   下半：中国 →(原材料·零部件，越方逆差)→ 越南 →(组装·成品，越方顺差)→ 美国
   旗帜严格按规格绘制（美国 50 星九排、中/越五角星），流程线方向与贸易事实一致。
   相机单摇镜，无呼吸抖动 */

const DUR = 456;
const PAPER_W = 1920;
const PAPER_H = 1560;

/* ---------- 数据：美国普查局（U.S. Census Bureau）美国自两国进口额，亿美元 ---------- */
const YEARS = ['2014', '2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023'];
const CN_US = [3963, 3831, 3626, 4262, 5385, 4509, 4347, 5049, 5363, 4272]; // 中国对美出口
const VN_US = [306, 332, 355, 416, 493, 667, 796, 1015, 1275, 1145];        // 越南对美出口

/* ---------- 图表几何（纸面坐标） ---------- */
const CH_X0 = 120, CH_PLOT_W = 1460, CH_Y0 = 250, CH_PLOT_H = 480, V_MAX = 6000;
const cx = (i: number) => CH_X0 + (i * CH_PLOT_W) / (YEARS.length - 1);
const cy = (v: number) => CH_Y0 + CH_PLOT_H - (v / V_MAX) * CH_PLOT_H;
const toPts = (arr: number[]) => arr.map((v, i) => [cx(i), cy(v)] as [number, number]);

/** Catmull-Rom 平滑曲线 */
const smoothPath = (pts: [number, number][]): string => {
  const p = [pts[0], ...pts, pts[pts.length - 1]];
  const out = [`M ${pts[0][0].toFixed(0)} ${pts[0][1].toFixed(0)}`];
  for (let i = 1; i < p.length - 2; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i], [x2, y2] = p[i + 1], [x3, y3] = p[i + 2];
    const c1x = x1 + (x2 - x0) / 6, c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6, c2y = y2 - (y3 - y1) / 6;
    out.push(`C ${c1x.toFixed(0)} ${c1y.toFixed(0)} ${c2x.toFixed(0)} ${c2y.toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)}`);
  }
  return out.join(' ');
};
const polyLen = (pts: [number, number][]) => {
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return s;
};

const CN_PTS = toPts(CN_US);
const VN_PTS = toPts(VN_US);
const CN_D = smoothPath(CN_PTS);
const VN_D = smoothPath(VN_PTS);
const CN_LEN = Math.round(polyLen(CN_PTS) * 1.1);
const VN_LEN = Math.round(polyLen(VN_PTS) * 1.1);

/* ---------- 旗帜（严格规格） ---------- */
/** 五角星顶点串，rotDeg 为顶点朝向（-90 = 正上） */
const star = (cx0: number, cy0: number, r: number, rotDeg = -90): string => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.382;
    const a = ((rotDeg + i * 36) * Math.PI) / 180;
    pts.push(`${(cx0 + rr * Math.cos(a)).toFixed(3)},${(cy0 + rr * Math.sin(a)).toFixed(3)}`);
  }
  return pts.join(' ');
};

const Flag: React.FC<{kind: 'cn' | 'vn' | 'us'; w: number}> = ({kind, w}) => {
  const h = (w * 2) / 3;
  return (
    <svg width={w} height={h} viewBox="0 0 30 20" style={{borderRadius: 8, boxShadow: '0 14px 34px rgba(60,40,20,0.4)', display: 'block'}}>
      {kind === 'cn' ? (
        <>
          <rect width="30" height="20" fill="#de2910" />
          <polygon points={star(5, 5, 3)} fill="#ffde00" />
          {/* 四颗小星，各以一点指向大星中心 */}
          {[[10, 2], [12, 5], [12, 8], [10, 10]].map(([x, y], i) => {
            const rot = (Math.atan2(5 - y, 5 - x) * 180) / Math.PI;
            return <polygon key={i} points={star(x, y, 1, rot)} fill="#ffde00" />;
          })}
        </>
      ) : kind === 'vn' ? (
        <>
          <rect width="30" height="20" fill="#da251d" />
          <polygon points={star(15, 10, 6)} fill="#ffde00" />
        </>
      ) : (
        <>
          <rect width="30" height="20" fill="#fff" />
          {Array.from({length: 13}).map((_, i) => (
            <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill={i % 2 === 0 ? '#b22234' : '#fff'} />
          ))}
          <rect width="12" height={(20 / 13) * 7} fill="#3c3b6e" />
          {/* 50 星：9 排，6/5 交替 */}
          {Array.from({length: 9}).map((_, r) =>
            Array.from({length: r % 2 === 0 ? 6 : 5}).map((_, c) => {
              const x = 1 + c * 2 + (r % 2) * 1;
              const y = 1.1 + r * 1.08;
              return <polygon key={`${r}-${c}`} points={star(x, y, 0.46)} fill="#fff" />;
            }),
          )}
        </>
      )}
    </svg>
  );
};

/* ---------- 流程箭头 ---------- */
const FlowArrow: React.FC<{x: number; y: number; w: number; p: number; color: string}> = ({x, y, w, p, color}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: 26}}>
    <div style={{
      position: 'absolute', left: 0, top: 5, height: 16, width: w * p,
      background: color,
      clipPath: 'polygon(0 30%, 88% 30%, 88% 0, 100% 50%, 88% 100%, 88% 70%, 0 70%)',
      filter: 'drop-shadow(0 4px 10px rgba(90,55,20,0.35))',
    }} />
  </div>
);

export const Repl07: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const gridIn = ss((f - 6) / 18);
  const cnDraw = ss((f - 16) / 62);
  const vnDraw = ss((f - 72) / 64);
  const pop = (d: number) => spring({frame: f - d, fps, config: {damping: 11, stiffness: 140, mass: 0.78}});
  const warP = ss((f - 182) / 20);
  const a1 = ss((f - 288) / 30);
  const a2 = ss((f - 330) / 30);

  return (
    <AbsoluteFill style={{backgroundColor: '#241c10', overflow: 'hidden', fontFamily: F_BODY}}>
      <Stage from={-30} to={DUR + 40} z={1} pad={16}
        cam={[[-30, 1.14, 20, -160], [60, 1.1, 10, -145], [150, 1.1, 10, -145], [230, 1.0, 0, -450], [456, 1.0, 0, -450]]}
        enterPush={0.06}>
        {/* 纸面 */}
        <div style={{
          position: 'absolute', left: 0, top: -180, width: PAPER_W, height: PAPER_H + 400,
          background: `
            radial-gradient(circle at 18% 12%, rgba(255,250,235,0.6), transparent 42%),
            radial-gradient(circle at 80% 40%, rgba(170,130,80,0.16), transparent 40%),
            radial-gradient(circle at 45% 85%, rgba(140,100,55,0.14), transparent 45%),
            linear-gradient(180deg, #ece5d2 0%, #e6ddc6 55%, #ded2b8 100%)`,
          boxShadow: '0 40px 120px rgba(10,6,2,0.7)',
        }}>
          {/* ══ 上半：对美出口折线图 ══ */}
          <div style={{position: 'absolute', left: 0, top: 130, width: PAPER_W}}>
            <MaskRise at={8} y={30}>
              <div style={{textAlign: 'center', fontFamily: F_HEAD, fontSize: 46, fontWeight: 700, color: '#3a3126', letterSpacing: 5}}>
                对美出口十年对比 <span style={{fontSize: 30, color: '#7a6a4e'}}>（2014–2023 · 亿美元）</span>
              </div>
            </MaskRise>
            <svg width={PAPER_W} height={800} viewBox={`0 0 ${PAPER_W} 800`} style={{display: 'block'}}>
              <g opacity={gridIn}>
                {/* 网格 + 纵轴刻度 */}
                {Array.from({length: 7}).map((_, i) => {
                  const v = i * 1000;
                  const y = cy(v);
                  return (
                    <g key={v}>
                      <line x1={CH_X0 - 10} y1={y} x2={CH_X0 + CH_PLOT_W + 20} y2={y} stroke="rgba(90,74,48,0.28)" strokeWidth={i === 0 ? 2.5 : 1.2} />
                      <text x={CH_X0 - 22} y={y + 8} fontSize={22} fill="#6a5c40" fontFamily={F_BODY} textAnchor="end">{v}</text>
                    </g>
                  );
                })}
                {/* 横轴年份 */}
                {YEARS.map((y, i) => (
                  <text key={y} x={cx(i)} y={CH_Y0 + CH_PLOT_H + 46} fontSize={24} fill="#4a4234" fontFamily={F_BODY} textAnchor="middle">{y}</text>
                ))}
                {/* 2018 贸易战虚线 */}
                <line x1={cx(4)} y1={CH_Y0 - 36} x2={cx(4)} y2={CH_Y0 + CH_PLOT_H}
                  stroke="#8a6a3a" strokeWidth={2.4} strokeDasharray="10 8"
                  opacity={warP} strokeDashoffset={warP * 40} />
              </g>

              {/* 贸易战标注 */}
              <g opacity={warP}>
                <rect x={cx(4) - 74} y={CH_Y0 - 78} width={148} height={42} rx={8} fill="#8a6a3a" opacity={0.92} />
                <text x={cx(4)} y={CH_Y0 - 48} fontSize={26} fontWeight={700} fill="#f5efe0" fontFamily={F_HEI} textAnchor="middle">美中贸易战</text>
              </g>

              {/* 中国对美出口（深红） */}
              <path d={CN_D} fill="none" stroke="#a83226" strokeWidth={7} strokeLinecap="round"
                strokeDasharray={CN_LEN} strokeDashoffset={CN_LEN * (1 - cnDraw)}
                style={{filter: 'drop-shadow(0 0 7px rgba(150,40,32,0.4))'}} />
              {/* 越南对美出口（琥珀金） */}
              <path d={VN_D} fill="none" stroke="#d98e2b" strokeWidth={7} strokeLinecap="round"
                strokeDasharray={VN_LEN} strokeDashoffset={VN_LEN * (1 - vnDraw)}
                style={{filter: 'drop-shadow(0 0 7px rgba(190,120,40,0.45))'}} />

              {/* 线尾标签 */}
              <g opacity={clamp01(pop(78) * 1.6)}>
                <circle cx={cx(9)} cy={cy(CN_US[9])} r={10} fill="#a83226" />
                <text x={cx(9) + 22} y={cy(CN_US[9]) + 2} fontSize={32} fontWeight={700} fill="#6a2018" fontFamily={F_HEI}>中国大陆</text>
              </g>
              <g opacity={clamp01(pop(140) * 1.6)}>
                <circle cx={cx(9)} cy={cy(VN_US[9])} r={10} fill="#d98e2b" />
                <text x={cx(9) + 22} y={cy(VN_US[9]) + 4} fontSize={32} fontWeight={700} fill="#8a5a14" fontFamily={F_HEI}>越南</text>
              </g>

              {/* 终点数值 + 关键峰值 */}
              <g opacity={clamp01(pop(152) * 1.6)}>
                <text x={cx(9) - 60} y={cy(CN_US[9]) + 46} fontSize={34} fontWeight={700} fill="#a83226" fontFamily={F_HEI} textAnchor="middle">4272</text>
              </g>
              <g opacity={clamp01(pop(166) * 1.6)}>
                <text x={cx(9) - 60} y={cy(VN_US[9]) + 48} fontSize={34} fontWeight={700} fill="#c07818" fontFamily={F_HEI} textAnchor="middle">1145</text>
              </g>
              <g opacity={clamp01(pop(178) * 1.6)}>
                <circle cx={cx(4)} cy={cy(5385)} r={9} fill="#a83226" />
                <text x={cx(4) + 16} y={cy(5385) - 16} fontSize={27} fontWeight={700} fill="#6a2018" fontFamily={F_HEI}>峰值 5385（2018）</text>
              </g>
              <g opacity={clamp01(pop(190) * 1.6)}>
                <circle cx={cx(8)} cy={cy(1275)} r={9} fill="#d98e2b" />
                <text x={cx(8) - 20} y={cy(1275) - 20} fontSize={27} fontWeight={700} fill="#8a5a14" fontFamily={F_HEI} textAnchor="end">峰值 1275（2022）</text>
              </g>

              {/* 数据源 */}
              <text x={CH_X0 + CH_PLOT_W + 20} y={CH_Y0 + CH_PLOT_H + 92} fontSize={21} fill="#8a7a5a" fontFamily={F_BODY} textAnchor="end">
                数据：美国普查局（U.S. Census Bureau，货物进口口径）
              </text>
            </svg>
          </div>

          {/* ══ 下半：中美越转口贸易逻辑 ══ */}
          <div style={{position: 'absolute', left: 0, top: 1120, width: PAPER_W, height: 640}}>
            {/* 转口贸易徽章 */}
            <div style={{
              position: 'absolute', left: '50%', top: -34, transform: `translateX(-50%) scale(${0.4 + 0.6 * pop(216)}) rotate(${(1 - pop(216)) * -6}deg)`,
              opacity: clamp01(pop(216) * 2),
              background: 'linear-gradient(160deg, #9a7a46, #7a5c30)',
              color: '#f5efe2', borderRadius: 14, padding: '12px 48px',
              fontFamily: F_HEAD, fontSize: 50, fontWeight: 700, letterSpacing: 10,
              boxShadow: '0 18px 44px rgba(80,55,25,0.5), inset 0 2px 0 rgba(255,255,255,0.2)',
            }}>
              转口贸易
            </div>

            {/* 国旗链：中国 → 越南 → 美国 */}
            {[
              {kind: 'cn' as const, x: 240, at: 232, name: '中国'},
              {kind: 'vn' as const, x: 840, at: 248, name: '越南'},
              {kind: 'us' as const, x: 1440, at: 264, name: '美国'},
            ].map((fl) => {
              const p = pop(fl.at);
              return (
                <div key={fl.kind} style={{
                  position: 'absolute', left: fl.x, top: 96,
                  transform: `scale(${0.4 + 0.6 * p}) rotate(${(1 - p) * -7}deg)`,
                  opacity: clamp01(p * 2),
                }}>
                  <Flag kind={fl.kind} w={240} />
                  <div style={{
                    marginTop: 14, textAlign: 'center',
                    fontFamily: F_HEI, fontSize: 34, fontWeight: 700, color: '#4a3d28', letterSpacing: 6,
                  }}>
                    {fl.name}
                  </div>
                </div>
              );
            })}

            {/* 流程箭头（方向即贸易方向） */}
            <FlowArrow x={510} y={150} w={300} p={a1} color="linear-gradient(90deg, #c05a40, #d4694f)" />
            <FlowArrow x={1110} y={150} w={300} p={a2} color="linear-gradient(90deg, #c05a40, #d4694f)" />

            {/* 箭头标注：货物类型 + 贸易差额事实 */}
            {[
              {x: 510, d: 300, main: '原材料 · 零部件', tag: '越南对华：逆差', p: a1, tagAt: 302},
              {x: 1110, d: 330, main: '组装 · 成品出口', tag: '越南对美：顺差', p: a2, tagAt: 344},
            ].map((l) => (
              <React.Fragment key={l.main}>
                <div style={{
                  position: 'absolute', left: l.x, top: 66, width: 300, textAlign: 'center',
                  fontFamily: F_HEI, fontSize: 30, fontWeight: 700, color: '#5a4630',
                  opacity: clamp01((l.p - 0.4) * 3),
                }}>
                  {l.main}
                </div>
                <div style={{
                  position: 'absolute', left: l.x + 24, top: 208,
                  backgroundColor: '#fbf8f0', border: '2px solid #d4694f', color: '#c05a40',
                  borderRadius: 10, padding: '7px 20px',
                  fontFamily: F_BODY, fontSize: 28, fontWeight: 700, whiteSpace: 'nowrap',
                  transform: `scale(${0.5 + 0.5 * pop(l.tagAt)})`, opacity: clamp01(pop(l.tagAt) * 2),
                  boxShadow: '0 10px 24px rgba(120,60,40,0.2)',
                }}>
                  {l.tag}
                </div>
              </React.Fragment>
            ))}

            {/* 底部港口剪影 */}
            <svg width={2100} height={200} viewBox="0 0 2200 260" style={{position: 'absolute', bottom: -240, left: -60, opacity: ss((f - 380) / 40) * 0.9}}>
              <polygon points="0,140 160,80 300,130 470,60 640,140 820,70 1000,150 1200,80 1400,150 1600,90 1800,150 2000,100 2200,140 2200,260 0,260" fill="#3a3430" />
              <polygon points="0,190 220,150 420,195 660,150 900,200 1150,155 1400,205 1650,160 1900,210 2200,170 2200,260 0,260" fill="#23201d" />
              {[380, 560, 760, 980].map((x, i) => (
                <g key={i} opacity={0.85}>
                  <rect x={x} y={120 - i * 6} width={10} height={80} fill="#181614" />
                  <rect x={x - 6} y={110 - i * 6} width={90} height={7} fill="#181614" />
                </g>
              ))}
            </svg>
          </div>

          {/* 纸张折痕 + 材质网点 */}
          <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(90deg, transparent 49.55%, rgba(0,0,0,0.05) 50%, transparent 50.45%)'}} />
          <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'radial-gradient(circle, rgba(60,45,20,0.06) 1px, transparent 1.2px)', backgroundSize: '7px 7px'}} />
        </div>
        <LightSweep opacity={0.05} period={480} z={2} />
      </Stage>

      <Sub size={43} subs={[
        [0, 72, '中国商品占了越南进口份额的35%'],
        [78, 148, '越南一边对中国是贸易逆差'],
        [152, 218, '一边对美国是贸易顺差'],
        [222, 286, '越南在做转口贸易'],
        [290, 352, '从中国进口原材料和零部件'],
        [356, 448, '组装加工之后卖到美国'],
      ]} />
      <FilmLook grain={0.07} vig={0.3} />
    </AbsoluteFill>
  );
};

export const REPL07_DURATION = DUR;
