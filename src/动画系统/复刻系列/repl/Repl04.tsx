import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Bg, F_HEAD, F_HEI, F_YH, FilmLook, kf, LightSweep, MaskRise, Stage, Sub, clamp01, easeOut, nz, snz, ss} from './kit';
import {S_CURVE, S_LEN, PROVINCE_SHAPES, VNM_PATH, WORLD_PATHS} from './repl04-worlddata';

/* 复刻04 v7：越南地理（18.5s）
   开场 = 完整世界地图（米黄国界图，北至 84°N 含格陵兰/北欧；无省界；台湾与大陆同色）
   → 出现省名文字时镜头才移动：聚焦华东三省到画面正中（中心落在陆地上，不是太平洋）
   → 拉回东南亚战区：越南红显 + S 海岸线描边 → 括号/帆船/3200KM
   → 变灰 + 航线生长 → 下移新加坡（地图系标注，随相机天然同步）→ 故障穿越
   镜头只在事件发生时运动，事件之间完全静止。
   相机位移按「CSS transform 默认原点=元素中心」推算：t = 画面中心 − 目标点屏幕位置。
   底图必须内联渲染——<img> 形式的 SVG 在高倍缩放下会超出浏览器光栅上限而整张消失 */

const DUR = 1110;

/* 世界底图：viewBox -180 -84 360 144 → 1920×768，垂直居中放置（top 156） */
const SVG_TOP = 156;

/* 相机关键帧（t 已按中心原点推算）：世界全景 → 聚焦华东 → 拉回 → 新加坡，事件间静止 */
const CAM: [number, number, number, number][] = [
  [0, 1, 0, 0], [24, 1, 0, 0],              // 世界全景（静止）
  [84, 12, -620, 88],                        // 事件：省名文字将出现 → 聚焦华东三省（中心=内陆）
  [150, 12, -620, 88],                       // 静止
  [210, 4.5, -653, -5],                      // 事件：拉回东南亚战区
  [640, 4.5, -653, -5],                      // 静止：越南红显 / S线 / 括号 / 变灰 / 航线
  [780, 14.4, -554, -57],                    // 事件：下移新加坡
  [1060, 14.4, -554, -57],                   // 静止
];

/* 锚点（世界坐标，5.333px/度，viewBox -180 -84 360 144） */
const PROVINCES: [string, string, number, number, number][] = [
  ['江苏', '#3f8f8b', 1597.3, 272.0, 124],
  ['浙江', '#b8352c', 1601.1, 292.3, 136],
  ['广东', '#b9c94e', 1565.3, 323.7, 148],
];
const VN_SOUTH: [number, number] = [1523.2, 404.8];
const SGP: [number, number] = [1513.9, 440.8];
const MALACCA: [number, number] = [1496.0, 430.9];
const VN_ROUTE_HUB: [number, number] = [1528, 360];

const ROUTES = [
  'M 1528 370 Q 1449 329 1357 340',
  'M 1528 370 Q 1438 368 1345 391',
  'M 1528 370 Q 1477 303 1440 253',
  'M 1528 370 Q 1556 313 1588 257',
  'M 1528 370 Q 1607 331 1669 345',
  'M 1528 370 Q 1602 382 1667 414',
  'M 1528 370 Q 1570 433 1607 484',
  'M 1528 370 Q 1500 447 1486 514',
  'M 1528 370 Q 1542 456 1560 525',
];

export const Repl04: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const camScale = kf(f, CAM.map((k) => [k[0], k[1]] as [number, number]));
  // 国界描边恒定 0.8 屏幕像素：viewBox 与 CSS 尺寸 1:1，用户单位宽 = 0.8 / 镜头倍率
  const borderW = 0.8 / camScale;

  const provP = (d: number) => easeOut(ss((f - d) / 26));
  const provFade = 1 - ss((f - 210) / 26);
  const vnIn = easeOut(ss((f - 232) / 30));
  const drawP = ss((f - 272) / 128);
  const bracketP = easeOut(ss((f - 414) / 28));
  const kmPop = spring({frame: f - 446, fps, config: {damping: 12, stiffness: 150, mass: 0.75}});
  const grayP = ss((f - 482) / 30);
  const routeDraw = (i: number) => ss((f - 498 - i * 20) / 52);
  const routesOut = 1 - ss((f - 700) / 26);
  const sgpIn = easeOut(ss((f - 724) / 28));
  const arrowDraw = ss((f - 760) / 64);
  const circleDraw = ss((f - 822) / 40);
  const straitP = easeOut(ss((f - 858) / 28));
  const glitch = f >= 1048;
  const gj = Math.floor(f / 2);

  return (
    <AbsoluteFill style={{backgroundColor: '#12222f', overflow: 'hidden'}}>
      {/* ══ 主地图舞台（世界全景 → 聚焦 → 拉回 → 新加坡，事件间静止） ══ */}
      <Stage from={-30} to={1060} z={1} pad={30} cam={CAM}
        enterPush={0.04} exitPush={0.1}>
        <Bg base="#274a68" blobs={[
          ['rgba(90,150,190,0.28)', 24, 24, 46, 2],
          ['rgba(20,40,60,0.5)', 80, 80, 52, 6],
        ]} dark={0.05} />
        <div style={{position: 'absolute', inset: 0, filter: `grayscale(${grayP}) brightness(${1 - grayP * 0.1})`}}>
          {/* 全球国界底图（内联 SVG 矢量渲染：米黄陆地、细国界；台湾与大陆同色） */}
          <svg width={1920} height={768} viewBox="0 0 1920 768" style={{position: 'absolute', left: 0, top: SVG_TOP}}>
            <rect x={0} y={0} width={1920} height={768} fill="#28496b" />
            <g dangerouslySetInnerHTML={{__html: WORLD_PATHS}}
              fill="#ede0bc" stroke="#a98d5f" strokeWidth={borderW} strokeLinejoin="round" />
          </svg>
          {/* 地图坐标叠加层（像素系）：省界形状 / 省名标注 / 越南红显 / S 海岸线 */}
          <svg width={1920} height={768} viewBox="0 0 1920 768" style={{position: 'absolute', left: 0, top: SVG_TOP}}>
            {/* 苏浙粤省界形状（讲到时逐个显形） */}
            {PROVINCE_SHAPES.map((p, i) => {
              const t = provP(124 + i * 12);
              return (
                <path key={p.name} d={p.d} fill={p.color} fillOpacity={0.3 * t * provFade}
                  stroke={p.color} strokeOpacity={0.9 * t * provFade} strokeWidth={0.3} />
              );
            })}
            {PROVINCES.map(([n, c, x, y, at]) => {
              const p = provP(at);
              return (
                <g key={n} opacity={p * provFade}>
                  <circle cx={x} cy={y} r={2} fill={c} />
                  <text x={x + 4.5} y={y + 1.5} fontSize={4} fontWeight={700} fill="#3a2f1a" fontFamily={F_HEI}>{n}</text>
                </g>
              );
            })}
            {/* 越南红显（随 vnIn 淡入） */}
            <path d={VNM_PATH} fill="#c0392b" fillOpacity={0.92 * vnIn} stroke="#8e2418"
              strokeWidth={0.4} strokeOpacity={vnIn} />
            {/* 白色 S 形海岸线（沿真实海岸走向） */}
            <path d={S_CURVE} fill="none" stroke="rgba(248,250,246,0.96)" strokeWidth={3.7}
              strokeLinecap="round" strokeDasharray={S_LEN} strokeDashoffset={S_LEN * (1 - drawP)}
              opacity={vnIn}
              style={{filter: 'drop-shadow(0 0 3px rgba(255,255,255,0.4))'}} />
          </svg>
        </div>
        {/* 彩色标注层（地图坐标，随相机天然同步）：航线 */}
        <svg width={1920} height={768} viewBox="0 0 1920 768" style={{position: 'absolute', left: 0, top: SVG_TOP, opacity: routesOut}}>
          {ROUTES.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#54b4e8" strokeWidth={0.9} strokeLinecap="round"
              strokeDasharray={347} strokeDashoffset={347 * (1 - routeDraw(i))}
              opacity={0.85} style={{filter: 'drop-shadow(0 0 3px rgba(84,180,232,0.5))'}} />
          ))}
          <circle cx={VN_ROUTE_HUB[0]} cy={VN_ROUTE_HUB[1]} r={2.2 * grayP} fill="#54b4e8" />
        </svg>
        {/* 彩色标注层：新加坡 + 马六甲（淡入时相机已就位，之后静止） */}
        <svg width={1920} height={768} viewBox="0 0 1920 768" style={{position: 'absolute', left: 0, top: SVG_TOP, opacity: sgpIn}}>
          <path d={`M ${VN_SOUTH[0] + 3} ${VN_SOUTH[1] + 6} Q ${VN_SOUTH[0] + 15} ${VN_SOUTH[1] + 30} ${SGP[0] + 4} ${SGP[1] - 3}`}
            fill="none" stroke="#fff" strokeWidth={1.5} strokeLinecap="round"
            strokeDasharray={42} strokeDashoffset={42 * (1 - arrowDraw)}
            style={{filter: 'drop-shadow(0 0 3px rgba(255,255,255,0.4))'}} />
          <polygon
            points={`${SGP[0] - 1.5},${SGP[1] - 1} ${SGP[0] + 3.5},${SGP[1] - 6.5} ${SGP[0] + 5.5},${SGP[1] + 1.5}`}
            fill="#fff" opacity={ss((f - 812) / 12)} />
          <ellipse cx={SGP[0]} cy={SGP[1]} rx={4.4} ry={2.9} fill="none" stroke="#e03b2f" strokeWidth={0.42}
            strokeDasharray={24} strokeDashoffset={24 * (1 - circleDraw)}
            transform={`rotate(-6 ${SGP[0]} ${SGP[1]})`} style={{filter: 'drop-shadow(0 0 3px rgba(224,59,47,0.5))'}} />
          <text x={SGP[0]} y={SGP[1] + 8.6} fontSize={2.9} fontWeight={700} fill="#fff" fontFamily={F_YH}
            textAnchor="middle" style={{textShadow: '0 1px 4px rgba(0,0,0,0.85)'}}>新加坡</text>
          <text x={SGP[0]} y={SGP[1] + 12.6} fontSize={2.1} fill="rgba(255,255,255,0.85)" fontFamily="Georgia"
            textAnchor="middle" style={{textShadow: '0 1px 4px rgba(0,0,0,0.85)'}}>Singapore</text>
          <g opacity={straitP}>
            <text x={MALACCA[0] - 1.2} y={MALACCA[1] - 2.6} fontSize={2.1} fontWeight={700} fill="rgba(255,215,106,0.95)"
              fontFamily={F_YH} textAnchor="end" style={{textShadow: '0 1px 4px rgba(0,0,0,0.9)'}}>◆ 马六甲海峡</text>
          </g>
        </svg>
        <LightSweep opacity={0.05} period={560} z={2} />
      </Stage>

      {/* 括号 + 帆船 + 3200KM（屏幕坐标；此阶段相机静止于战区视角，位置稳定） */}
      <Stage from={410} to={700} z={4} pad={26}>
        <div style={{position: 'absolute', left: 700, top: 330, height: 380}}>
          <div style={{
            width: 16, height: '100%', background: 'linear-gradient(180deg, #eef3f7, #cfdce6)',
            clipPath: 'polygon(0 0, 100% 0, 100% 6%, 40% 6%, 40% 94%, 100% 94%, 100% 100%, 0 100%)',
            transform: `scaleY(${bracketP})`, transformOrigin: 'top',
            boxShadow: '0 8px 30px rgba(0,0,0,0.35)', borderRadius: 3,
          }} />
          <div style={{
            position: 'absolute', left: -48, top: '38%', width: 112, height: 100,
            background: 'linear-gradient(160deg, #8ec4e2, #5a94b8)', borderRadius: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transform: `scale(${bracketP})`,
            boxShadow: '0 16px 40px rgba(0,0,0,0.4)',
          }}>
            <svg width={64} height={56} viewBox="0 0 62 54">
              <polygon points="30,2 30,30 8,30" fill="#f2f7fa" />
              <polygon points="36,10 36,30 52,30" fill="#f2f7fa" />
              <path d="M 2 38 Q 31 30 60 38 L 52 50 L 10 50 Z" fill="#f2f7fa" />
            </svg>
          </div>
          <div style={{
            position: 'absolute', left: 132, top: '35%', whiteSpace: 'nowrap',
            fontFamily: F_HEI, fontSize: 88, fontWeight: 700,
            background: 'linear-gradient(180deg, #ffffff, #b8cede)',
            WebkitBackgroundClip: 'text', color: 'transparent',
            transform: `scale(${0.5 + 0.5 * kmPop})`, transformOrigin: 'left center',
            opacity: clamp01(kmPop * 2),
            filter: 'drop-shadow(0 6px 18px rgba(0,0,0,0.45))',
          }}>
            3200KM
          </div>
        </div>
      </Stage>

      {/* 马六甲海峡 · 章节大标题（屏幕坐标） */}
      <Stage from={700} to={1060} z={5} pad={24}>
        <MaskRise at={858} y={36}>
          <div style={{
            position: 'absolute', left: 92, bottom: 230,
            fontFamily: F_HEAD, fontSize: 64, fontWeight: 700, letterSpacing: 6,
            background: 'linear-gradient(180deg, #ffd76a, #e8931c)',
            WebkitBackgroundClip: 'text', color: 'transparent',
            filter: 'drop-shadow(0 4px 16px rgba(0,0,0,0.6))',
          }}>
            马六甲海峡
          </div>
        </MaskRise>
      </Stage>

      {/* RGB 分离故障穿越 */}
      {glitch ? (
        <AbsoluteFill style={{zIndex: 40}}>
          <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.4, transform: `translate(${snz(gj, 1) * 26}px, ${snz(gj, 2) * 12}px)`, background: 'rgba(255,50,50,0.3)'}} />
          <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.4, transform: `translate(${snz(gj, 3) * -26}px, ${snz(gj, 4) * 12}px)`, background: 'rgba(50,220,255,0.3)'}} />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{
              position: 'absolute', left: 0, right: 0,
              top: nz(gj + i * 9) * 1000, height: 6 + nz(gj + i) * 34,
              backgroundColor: 'rgba(255,255,255,0.5)', mixBlendMode: 'overlay',
              transform: `translateX(${(nz(gj + i * 3) - 0.5) * 70}px)`,
            }} />
          ))}
        </AbsoluteFill>
      ) : null}

      <Sub size={43} subs={[
        [124, 198, '像我们国家的浙江、江苏、广东几个省份'],
        [204, 268, '而越南整个国家都是沿海'],
        [276, 342, '越南是一个狭长的S型'],
        [348, 408, '刚好把中南半岛挤了出来'],
        [414, 476, '3200公里的海岸线'],
        [482, 542, '坐落全球最繁忙的航线上'],
        [548, 620, '面向太平洋和印度洋'],
        [626, 700, '这样优越的地理位置'],
        [706, 780, '很多人会拿越南跟新加坡来对标'],
        [786, 852, '新加坡就在越南下方不远处'],
        [858, 920, '靠着马六甲海峡的位置优势'],
        [926, 988, '成为了亚洲四小龙'],
        [994, 1056, '越南的故事和它们必然不同'],
      ]} />
      <FilmLook grain={0.07} vig={0.34} />
    </AbsoluteFill>
  );
};

export const REPL04_DURATION = DUR;
