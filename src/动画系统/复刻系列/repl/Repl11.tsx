import React, {useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, Img, interpolate, prefetch, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {F_BODY, F_HEAD, F_HEI, FilmLook, LightSweep, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, lerp, nz, ss} from './kit';

/* 复刻11 v3：人生进度条拼贴（25.7s）
   修复：
   ① 并列元素（红✕圆头像圈）等距一行排开，绝不重叠，内容舒展可读
   ② 图片全部走 预取(prefetch) + delayRender/pauseWhenLoading 预载管线，
      并改用压缩副本（person 3267×4900 → 700w），加载即显、回看不闪
   ③ 布局：圆圈行在上、人物居右、拼贴在下，三层互不遮挡 */

const DUR = 1542;

/* ---------- 资源预载管线 ---------- */
const ASSETS = [
  'repl11/person-md.png',
  'repl11/city-md.jpg',
  'repl11/building-md.jpg',
  'repl11/byd1-md.jpg',
  'repl11/byd3-md.jpg',
  'repl11/buildings-md.jpg',
  'repl11/news-md.jpg',
  'asian-businessman-cutout.jpg',
].map((a) => staticFile(a));

let assetsRequested = false;
const requestAssets = () => {
  if (assetsRequested) return;
  assetsRequested = true;
  ASSETS.forEach((a) => prefetch(a));
};

// 预载图：加载完成前整帧挂起（Studio 显示加载而非空白），onLoad 后释放
const PreloadedImg: React.FC<{src: string; style?: React.CSSProperties}> = ({src, style}) => {
  const [handle] = useState(() => delayRender(`repl11-${src}`));
  return <Img src={src} pauseWhenLoading onLoad={() => continueRender(handle)} style={style} />;
};

/* ---------- 人生进度条 ---------- */
const LifeBar: React.FC<{age: number; cx: number; cy: number; w: number; labelTop: boolean; pop: number}> = ({age, cx, cy, w, labelTop, pop}) => {
  const h = Math.max(26, w * 0.072);
  const fill = clamp01(age / 50);
  return (
    <div style={{
      position: 'absolute', left: cx - w / 2, top: cy - (labelTop ? h * 2.7 : h / 2),
      width: w, opacity: clamp01(pop * 2),
      transform: `scale(${0.86 + 0.14 * pop})`, transformOrigin: 'left bottom',
    }}>
      {labelTop ? (
        <div style={{borderLeft: '3px solid #ddd', paddingLeft: 12, marginBottom: 10, fontFamily: F_HEAD, fontSize: w * 0.05, color: '#e8e8e8', whiteSpace: 'nowrap'}}>
          人类预期寿命：50岁
        </div>
      ) : null}
      <div style={{width: w, height: h, backgroundColor: '#3a3a3a', boxShadow: '0 10px 30px rgba(0,0,0,0.5)'}}>
        <div style={{
          width: `${fill * 100}%`, height: '100%',
          background: 'linear-gradient(90deg, #6ab81c, #8ed81c)',
          boxShadow: '0 0 18px rgba(142,216,28,0.4)',
        }} />
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 6, fontFamily: F_HEAD, fontSize: w * 0.046}}>
        <span style={{color: '#cfcfcf'}}>0</span>
        <span style={{color: '#8ed81c'}}>{Math.round(age)}</span>
        <span style={{color: '#e8e8e8'}}>50</span>
      </div>
    </div>
  );
};

/* ---------- 红✕圆头像圈（等距排开，互不重叠） ---------- */
const XCircle: React.FC<{label: string; x: number; y: number; size: number; pop: number; cropY: string}> = ({label, x, y, size, pop, cropY}) => {
  const drawX = ss((pop * 26 - 8) / 16);
  if (pop <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: size, height: size + 74, opacity: clamp01(pop * 2.2)}}>
      <div style={{
        position: 'absolute', left: 0, top: 74, width: size, height: size,
        borderRadius: '50%', overflow: 'hidden', backgroundColor: '#8a8a86',
        transform: `scale(${0.62 + 0.38 * pop})`,
        boxShadow: '0 18px 44px rgba(0,0,0,0.55)',
      }}>
        <PreloadedImg src={staticFile('repl11/person-md.png')} style={{
          position: 'absolute', left: '50%', top: cropY, width: '260%',
          transform: 'translateX(-50%)',
          filter: 'grayscale(1) contrast(1.1) brightness(0.92)',
        }} />
        <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle, transparent 50%, rgba(18,18,18,0.6) 100%)'}} />
      </div>
      <svg width={size} height={size} style={{position: 'absolute', left: 0, top: 74}}>
        <line x1={size * 0.18} y1={size * 0.18} x2={size * 0.82} y2={size * 0.82}
          stroke="#e03030" strokeWidth={11} strokeLinecap="round"
          strokeDasharray={size} strokeDashoffset={size * (1 - drawX)}
          style={{filter: 'drop-shadow(0 0 8px rgba(224,48,48,0.5))'}} />
        <line x1={size * 0.82} y1={size * 0.18} x2={size * 0.18} y2={size * 0.82}
          stroke="#e03030" strokeWidth={11} strokeLinecap="round"
          strokeDasharray={size} strokeDashoffset={size * (1 - drawX)} />
      </svg>
      <div style={{
        position: 'absolute', left: '50%', top: 0, transform: `translateX(-50%) scale(${0.62 + 0.38 * pop})`,
        fontFamily: F_HEI, fontSize: size * 0.34, fontWeight: 700, letterSpacing: 5,
        color: 'rgba(230,90,30,0.12)', WebkitTextStroke: '3px #e05a20', whiteSpace: 'nowrap',
      }}>
        {label}
      </div>
    </div>
  );
};

/* ---------- 灰度拼贴块 ---------- */
const Strip: React.FC<{src: string; x: number; y: number; w: number; h: number; p: number; seed: number}> = ({src, x, y, w, h, p, seed}) => (
  <div style={{
    position: 'absolute', left: x, top: y, width: w, height: h,
    overflow: 'hidden', opacity: p * 0.92,
    transform: `translateY(${(1 - p) * 44}px) rotate(${(nz(seed) - 0.5) * 2}deg)`,
    filter: 'grayscale(1) contrast(1.15) brightness(0.85)',
    boxShadow: '0 18px 44px rgba(0,0,0,0.65)',
  }}>
    <PreloadedImg src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
  </div>
);

export const Repl11: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  requestAssets(); // 进入合成即开始预取全部图片

  /* 进度条 HUD */
  const barPop1 = spring({frame: f - 4, fps, config: {damping: 13, stiffness: 130}});
  const cornerT = ss((f - 62) / 34);
  const bar1Age = kf(f, [[4, 0], [60, 47]]);
  const bar2Pop = spring({frame: f - 600, fps, config: {damping: 13, stiffness: 130}});
  const bar2Out = 1 - ss((f - 1030) / 22);
  const bar2Age = kf(f, [[602, 0], [648, 27]]);
  const bar3Pop = spring({frame: f - 1052, fps, config: {damping: 13, stiffness: 130}});
  const bar3Age = kf(f, [[1054, 0], [1100, 17]]);
  const cx = lerp(960, 128, easeOut(cornerT));
  const cy = lerp(700, 968, easeOut(cornerT));
  const bw = lerp(900, 195, easeOut(cornerT));

  /* 场景 */
  const s1In = ss((f - 66) / 32);
  const s2In = ss((f - 388) / 30);
  const s3In = ss((f - 648) / 32);
  const s4In = ss((f - 1148) / 32);
  const sceneOut = (a: number, b: number) => 1 - ss((f - a) / (b - a));
  const greenPop = (at: number) => spring({frame: f - at, fps, config: {damping: 13, stiffness: 110}});
  const xPop = (at: number) => spring({frame: f - at, fps, config: {damping: 11, stiffness: 140, mass: 0.78}});

  return (
    <AbsoluteFill style={{backgroundColor: '#111111', overflow: 'hidden', fontFamily: F_BODY}}>
      {/* ═══ 场景1：老年（47岁 / 剩3年） ═══ */}
      <Stage from={62} to={396} z={2} pad={26}
        cam={[[62, 1.14, -50, -20], [240, 1.04, 40, 20], [396, 1.12, -30, -10]]}
        enterPush={0.06} exitPush={0.06}>
        <AbsoluteFill style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }} />
        {/* 下层拼贴（底部，避开圆圈行） */}
        <Strip src="repl11/building-md.jpg" x={130} y={480} w={560} h={380} p={s1In} seed={3} />
        <Strip src="repl11/city-md.jpg" x={750} y={510} w={560} h={360} p={ss((f - 80) / 28)} seed={7} />
        <Strip src="repl11/news-md.jpg" x={330} y={520} w={640} h={310} p={s2In} seed={11} />
        {/* 人物居右 */}
        <div style={{
          position: 'absolute', left: 1310, top: 240, opacity: clamp01(greenPop(392)) * 0 + s1In, zIndex: 1,
        }}>
          <div style={{
            position: 'absolute', left: -20, top: -30, width: 430, height: 430, borderRadius: '50%',
            background: 'radial-gradient(circle, #a8e83c 0%, #8ed81c 70%)',
            opacity: clamp01(greenPop(392)), transform: `scale(${greenPop(392)})`,
            boxShadow: '0 0 90px rgba(142,216,28,0.3)',
          }} />
          <PreloadedImg src={staticFile('repl11/person-md.png')} style={{
            position: 'relative', width: 390,
            filter: 'grayscale(0.9) sepia(0.25) contrast(1.05) brightness(0.92)',
            opacity: s1In,
            transform: `translateY(${(1 - s1In) * -70}px)`,
          }} />
        </div>
      </Stage>
      {/* 三个✕圈等距一行（y=96；间距 465 > 直径 235，无重叠） */}
      {f >= 185 && f < 400 ? (
        <>
          <XCircle label="秃顶" x={130} y={96} size={235} pop={xPop(185)} cropY="6%" />
          <XCircle label="男科病" x={595} y={96} size={235} pop={xPop(245)} cropY="6%" />
          <XCircle label="三高" x={1060} y={96} size={235} pop={xPop(300)} cropY="6%" />
        </>
      ) : null}

      {/* ═══ 场景2：中年（27岁） ═══ */}
      <Stage from={642} to={1136} z={3} pad={26}
        cam={[[642, 1.12, 50, -20], [900, 1.04, -30, 20], [1136, 1.1, 30, -10]]}
        enterPush={0.06} exitPush={0.06}>
        <AbsoluteFill style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }} />
        <Strip src="repl11/city-md.jpg" x={170} y={460} w={560} h={440} p={s3In} seed={13} />
        <Strip src="repl11/byd1-md.jpg" x={790} y={500} w={500} h={400} p={ss((f - 660) / 28)} seed={17} />
        <div style={{position: 'absolute', left: 1315, top: 240, zIndex: 1}}>
          <div style={{
            position: 'absolute', left: -20, top: -30, width: 440, height: 440, borderRadius: '50%',
            background: 'radial-gradient(circle, #a8e83c 0%, #8ed81c 70%)',
            opacity: clamp01(greenPop(952)), transform: `scale(${greenPop(952)})`,
            boxShadow: '0 0 90px rgba(142,216,28,0.3)',
          }} />
          <PreloadedImg src={staticFile('repl11/person-md.png')} style={{
            position: 'relative', width: 400,
            filter: 'grayscale(0.5) contrast(1.08)',
            opacity: s3In,
            transform: `translateY(${(1 - s3In) * -70}px)`,
          }} />
        </div>
      </Stage>
      {f >= 716 && f < 1136 ? (
        <>
          <XCircle label="裸辞" x={330} y={100} size={240} pop={xPop(716)} cropY="6%" />
          <XCircle label="自媒体" x={880} y={100} size={240} pop={xPop(838)} cropY="6%" />
        </>
      ) : null}

      {/* ═══ 场景3：高中（17岁） ═══ */}
      <Stage from={1146} to={DUR + 40} z={4} pad={26}
        cam={[[1146, 1.12, -40, -20], [1350, 1.04, 30, 20], [1542, 1.1, -20, -10]]}
        enterPush={0.06} breath={0}>
        <AbsoluteFill style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }} />
        <Strip src="repl11/buildings-md.jpg" x={180} y={470} w={600} h={350} p={s4In} seed={19} />
        <Strip src="repl11/byd3-md.jpg" x={610} y={180} w={340} h={400} p={ss((f - 1162) / 28)} seed={23} />
        <div style={{position: 'absolute', left: 1290, top: 300, zIndex: 1}}>
          <div style={{
            position: 'absolute', left: -16, top: -26, width: 420, height: 420, borderRadius: '50%',
            background: 'radial-gradient(circle, #a8e83c 0%, #8ed81c 70%)',
            opacity: clamp01(greenPop(1400)), transform: `scale(${greenPop(1400)})`,
            boxShadow: '0 0 90px rgba(142,216,28,0.3)',
          }} />
          <PreloadedImg src={staticFile('asian-businessman-cutout.jpg')} style={{
            position: 'relative', width: 385,
            filter: 'grayscale(0.3) contrast(1.1) brightness(0.95)',
            opacity: s4In,
            transform: `translateY(${(1 - s4In) * 70}px)`,
          }} />
        </div>
      </Stage>
      {f >= 1226 && f < DUR ? (
        <>
          <XCircle label="考研" x={330} y={100} size={240} pop={xPop(1226)} cropY="6%" />
          <XCircle label="硕博连读" x={880} y={100} size={240} pop={xPop(1298)} cropY="6%" />
        </>
      ) : null}

      {/* ═══ HUD 进度条 ═══ */}
      <AbsoluteFill style={{zIndex: 20, pointerEvents: 'none'}}>
        {f < 622 ? <LifeBar age={bar1Age} cx={cx} cy={cy} w={bw} labelTop={cornerT < 0.6} pop={barPop1} /> : null}
        {f >= 596 && f < 1056 ? <LifeBar age={bar2Age} cx={960} cy={700} w={900} labelTop pop={bar2Pop * bar2Out} /> : null}
        {f >= 1048 ? <LifeBar age={bar3Age} cx={960} cy={700} w={900} labelTop pop={bar3Pop} /> : null}
      </AbsoluteFill>

      <Sub size={42} subs={[
        [0, 56, '而假设哈我现在47岁了'],
        [62, 122, '人生只剩3年'],
        [90, 170, '是老泰了 完了'],
        [186, 242, '什么秃顶啊我根本没有秃顶'],
        [248, 302, '什么男科疾病尿频尿急'],
        [308, 372, '我也不会焦虑体脂三高了'],
        [390, 452, '就享受呗 无所谓'],
        [458, 522, '当然要享受能享受的一切了'],
        [528, 588, '这时就要享受能享受的一切了'],
        [598, 644, '如果是27岁呢'],
        [654, 716, '这时候呢应该算是中年'],
        [722, 782, '我可能也不会裸辞'],
        [788, 850, '不会放弃在金融行业的沉淀'],
        [856, 920, '也不会瞎折腾搞什么视频了'],
        [926, 980, '搞什么自媒体啊'],
        [986, 1032, '毕竟人生已经过半'],
        [1040, 1090, '好 那再假设一下呢'],
        [1094, 1142, '如果17岁的我呢'],
        [1154, 1230, '读高中的小泰 一觉醒来'],
        [1236, 1300, '此时人生还剩33年'],
        [1306, 1372, '我可能不会走考研这条路'],
        [1378, 1442, '而硕博连读更是天方夜谭'],
        [1448, 1540, '那人生直接步入黄昏阶段'],
      ]} />
      <FilmLook grain={0.08} vig={0.42} />
    </AbsoluteFill>
  );
};

export const REPL11_DURATION = DUR;
