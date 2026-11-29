/**
 * Repl22 场景6 —— 金鸡纳章节 + Part.3 远征队（1354 帧）
 * 人像/古籍/发热树/大幅雕版/椭圆肖像全部为网络公开图库图片（Wikimedia Commons），
 * 代码内处理：撕纸白边卡 / 撕边版画连切缓推 / 圆形辉光章牌徽章 / 老照片做旧 / Ken Burns 实景；
 * 动效重建：人像滑移 + 古籍弹入 + 交叠淡变 + 红白强调句逐词盖章 +
 * Part.3 章节卡弹入 + 大幅版画硬切连播（缓推）+ 椭圆肖像滑入；
 * 19.3s 起为雾谷 → 棕榈日落照片 Ken Burns（替代原视频实景段）。
 */
import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  CircleGlow,
  DriftBlobs,
  F_SANS,
  GridLines,
  KenImage,
  TornPaperImage,
  Subtitles,
  ProgressBar,
  seg,
} from './kit22';

export const SCENE6_DURATION = 1354;

const BOOK_AT = 60;
const QUOTE_AT = 165;
const TREE_AT = 348;
const PART_AT = 540;
const CROWD_CUT = 600;
const COMET_CUT = 678;
const ARTS_CUT = 780;
const LAND_CUT = 888;
const EXPED_CUT = 984;
const OVAL1_AT = 1048;
const OVAL2_AT = 1102;
const MIST_CUT = 1158;
const PALM_XFADE: [number, number] = [1240, 1262];
const PALM_CUT = 1251; // 棕榈段中点（字幕切换参考）

/** 大幅版画连切：柔和暗边矩形裁切 + 缓推 + 轻浮动 */
const Print: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  drift: number;
  imgPos?: string;
  grade?: string;
}> = ({src, x, y, w, h, drift, imgPos = 'center', grade}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      transform: `scale(${1.015 + drift * 0.00004}) translateY(${Math.sin(drift * 0.03) * 5}px)`,
      filter: 'drop-shadow(0 26px 60px rgba(0,0,0,0.65))',
      WebkitMaskImage: 'radial-gradient(ellipse 105% 105% at center, black 88%, transparent 100%)',
      maskImage: 'radial-gradient(ellipse 105% 105% at center, black 88%, transparent 100%)',
    }}
  >
    <Img
      src={staticFile(src)}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: imgPos,
        ...(grade ? {filter: grade} : {}),
      }}
    />
  </div>
);

/** 椭圆肖像（圆形辉光章牌徽章，滑入） */
const OvalPortrait: React.FC<{src: string; at: number; fx: number; tx: number; y: number; w: number; imgPos?: string}> = ({
  src,
  at,
  fx,
  tx,
  y,
  w,
  imgPos,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f - at, fps, config: {damping: 14, stiffness: 85, mass: 0.8}});
  const x = interpolate(pop, [0, 1], [tx + fx, tx]);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        opacity: pop,
      }}
    >
      <CircleGlow src={src} x={0} y={0} w={w} h={w} imgPos={imgPos} />
    </div>
  );
};

/** Part.3 章节卡 */
const PartCard: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f - PART_AT, fps, config: {damping: 13, stiffness: 90, mass: 0.8}});
  const x = interpolate(pop, [0, 1], [-420, 64]);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        bottom: 120,
        transform: `scale(${0.9 + pop * 0.1})`,
        opacity: pop,
        fontFamily: F_SANS,
        fontWeight: 900,
        color: '#fff',
        lineHeight: 1.16,
        WebkitTextStrokeWidth: 12,
        WebkitTextStrokeColor: '#000',
        paintOrder: 'stroke fill',
      }}
    >
      <div style={{fontSize: 78, fontStyle: 'italic', letterSpacing: 2}}>Part.3</div>
      <div style={{fontSize: 66, letterSpacing: 4}}>法国赤道大地</div>
      <div style={{fontSize: 66, letterSpacing: 4}}>测量远征队</div>
    </div>
  );
};

export const Scene6Chapters: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const slide = spring({frame: f - BOOK_AT, fps, config: {damping: 15, stiffness: 85, mass: 0.8}});
  const px = interpolate(slide, [0, 1], [585, 106]);
  const bookIn = spring({frame: f - (BOOK_AT + 8), fps, config: {damping: 12, stiffness: 90, mass: 0.75}});
  const bookX = interpolate(bookIn, [0, 1], [1720, 1082]);

  const introO = f < TREE_AT ? 1 - seg(f, 150, 205) : 0;
  const line1P = spring({frame: f - QUOTE_AT, fps, config: {damping: 12, stiffness: 120, mass: 0.6}});
  const words = [
    {t: '而是对', red: false},
    {t: '间歇性发热', red: true},
    {t: '（疟疾）', red: true},
    {t: '有效', red: false},
  ];
  const quoteO = f < TREE_AT + 30 ? 1 - seg(f, TREE_AT, TREE_AT + 30) : 0;
  const treeO = seg(f, TREE_AT, TREE_AT + 24);
  const palmO = interpolate(f, PALM_XFADE, [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: '#0b0d09', overflow: 'hidden'}}>
      <DriftBlobs
        blobs={[
          {color: 'rgba(30,44,24,0.9)', cx: 420, cy: 320, rx: 660, ry: 520, seed: 1, amp: 48, speed: 0.007},
          {color: 'rgba(60,26,30,0.75)', cx: 1520, cy: 700, rx: 640, ry: 520, seed: 2, amp: 42, speed: 0.006},
          {color: 'rgba(16,24,14,0.95)', cx: 980, cy: 220, rx: 480, ry: 380, seed: 3, amp: 36, speed: 0.008},
        ]}
      />
      <GridLines cell={100} color="#f4f0e0" opacity={0.16} />

      {/* —— 人像 + 古籍（交叠淡出） —— */}
      {introO > 0 && (
        <AbsoluteFill style={{opacity: introO}}>
          <div
            style={{
              position: 'absolute',
              left: px,
              top: interpolate(slide, [0, 1], [53, 71]),
              transform: `translateY(${Math.sin(f * 0.05) * 8}px)`,
            }}
          >
            <TornPaperImage src="repl22/net/torti.jpg" x={0} y={0} w={726} h={779} imgPos="center 12%" seed={51} />
          </div>
          {bookIn > 0 && (
            <div
              style={{
                position: 'absolute',
                left: bookX,
                top: 100,
                width: 560,
                height: 856,
                transform: `scale(${0.9 + bookIn * 0.1}) rotate(${interpolate(bookIn, [0, 1], [5, 0])}deg)`,
                opacity: bookIn,
              }}
            >
              <TornPaperImage
                src="repl22/net/tortibook.jpg"
                x={0}
                y={0}
                w={560}
                h={856}
                fit="contain"
                pad={18}
                float={0}
                seed={57}
              />
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* —— 红白强调句 —— */}
      {quoteO > 0 && (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: F_SANS,
            fontWeight: 900,
            fontStyle: 'italic',
            opacity: quoteO,
          }}
        >
          <div style={{textAlign: 'center', lineHeight: 1.5}}>
            <div
              style={{
                fontSize: 74,
                color: '#fff',
                letterSpacing: 6,
                transform: `scale(${0.9 + line1P * 0.1})`,
                textShadow: '0 4px 14px rgba(0,0,0,0.8), 0 0 2px #000',
                WebkitTextStrokeWidth: 3,
                WebkitTextStrokeColor: 'rgba(0,0,0,0.6)',
                paintOrder: 'stroke fill',
              }}
            >
              金鸡纳并非对所有发热都有效
            </div>
            <div style={{fontSize: 74, letterSpacing: 6, marginTop: 30}}>
              {words.map((w, i) => {
                const p = spring({
                  frame: f - (QUOTE_AT + 50 + i * 17),
                  fps,
                  config: {damping: 10, stiffness: 150, mass: 0.55},
                });
                return (
                  <span
                    key={i}
                    style={{
                      display: 'inline-block',
                      color: w.red ? '#d8342a' : '#fff',
                      transform: `scale(${0.6 + p * 0.4})`,
                      opacity: p,
                      marginRight: 6,
                      filter: p < 0.85 ? `blur(${(1 - p) * 6}px)` : 'none',
                      textShadow: '0 4px 14px rgba(0,0,0,0.8)',
                    }}
                  >
                    {w.t}
                  </span>
                );
              })}
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* —— 发热树版画 + Part.3（交叠淡入） —— */}
      {treeO > 0 && f < CROWD_CUT && (
        <AbsoluteFill style={{opacity: treeO}}>
          <div
            style={{
              position: 'absolute',
              left: 647,
              top: 53,
              width: 638,
              height: 864,
              transform: `scale(${1.015 + (f - TREE_AT) * 0.00004}) translateY(${Math.sin(f * 0.03) * 5}px)`,
            }}
          >
            <TornPaperImage
              src="repl22/net/fevertree.jpg"
              x={0}
              y={0}
              w={638}
              h={864}
              imgPos="center 22%"
              seed={61}
            />
          </div>
          {f >= PART_AT && <PartCard />}
        </AbsoluteFill>
      )}

      {/* —— 大幅雕版硬切连播 —— */}
      {f >= CROWD_CUT && f < COMET_CUT && (
        <Print src="repl22/net/academy.jpg" x={168} y={14} w={1629} h={880} drift={f - CROWD_CUT} imgPos="center 32%" />
      )}
      {f >= COMET_CUT && f < ARTS_CUT && (
        <Print src="repl22/net/comet.jpg" x={266} y={18} w={1417} h={925} drift={f - COMET_CUT} imgPos="center 38%" />
      )}
      {f >= ARTS_CUT && f < LAND_CUT && (
        <Print src="repl22/net/arts.jpg" x={177} y={27} w={1576} h={917} drift={f - ARTS_CUT} imgPos="center 40%" />
      )}
      {f >= LAND_CUT && f < EXPED_CUT && (
        <Print src="repl22/net/landscape.jpg" x={177} y={18} w={1576} h={829} drift={f - LAND_CUT} imgPos="center 45%" />
      )}
      {f >= EXPED_CUT && f < MIST_CUT && (
        <AbsoluteFill>
          <div
            style={{
              position: 'absolute',
              left: 177,
              top: 18,
              width: 1576,
              height: 864,
              transform: `scale(${1.015 + (f - EXPED_CUT) * 0.00004}) translateY(${Math.sin(f * 0.03) * 5}px)`,
              WebkitMaskImage: 'radial-gradient(ellipse 105% 105% at center, black 88%, transparent 100%)',
              maskImage: 'radial-gradient(ellipse 105% 105% at center, black 88%, transparent 100%)',
            }}
          >
            {/* 远征队纪念照片，代码做旧成老照片 */}
            <Img
              src={staticFile('repl22/net/expedition.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'sepia(0.5) contrast(1.18) brightness(0.85) saturate(0.7)',
              }}
            />
            {/* 老照片颗粒 */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: 'radial-gradient(circle, rgba(30,24,16,0.55) 0.8px, transparent 1.2px)',
                backgroundSize: '3px 3px',
                mixBlendMode: 'multiply',
                opacity: 0.35,
              }}
            />
          </div>
          <OvalPortrait src="repl22/net/lacondamine.jpg" at={OVAL1_AT} fx={700} tx={1284} y={250} w={500} />
          <OvalPortrait src="repl22/net/jussieu.jpg" at={OVAL2_AT} fx={-700} tx={97} y={260} w={560} imgPos="center 40%" />
        </AbsoluteFill>
      )}

      {/* —— 实景段：雾谷 → 棕榈日落（照片 Ken Burns，代码调色） —— */}
      {f >= MIST_CUT && (
        <AbsoluteFill>
          <KenImage
            src="repl22/net/mist.jpg"
            zoomFrom={1.0}
            zoomTo={1.12}
            grade="saturate(0.72) brightness(0.9)"
            darken={0.08}
            vig={0.45}
          />
          <AbsoluteFill style={{opacity: palmO}}>
            <KenImage
              src="repl22/net/palm.jpg"
              zoomFrom={1.12}
              zoomTo={1.0}
              grade="saturate(0.9) brightness(0.95)"
              darken={0.08}
              vig={0.45}
            />
          </AbsoluteFill>
        </AbsoluteFill>
      )}

      <Subtitles
        subs={[
          [0, 54, '意大利医生托尔蒂在对金鸡纳树皮'],
          [58, 86, '进行了长达20多年的系统研究后'],
          [92, 146, '通过对大量真实病例的临床观察'],
          [156, 252, '他得出结论'],
          [258, 342, '即我们今天所说的疟疾有优异的疗效'],
          [352, 540, '并手绘出医学史上最著名的插图之一'],
          [606, 672, '1735年：法国皇家科学院'],
          [684, 738, '因为地球到底更像压扁的橘子还是拉长的柠檬'],
          [744, 772, '吵的不可开交'],
          [786, 838, '为了终结这场由牛顿掀起的争论'],
          [844, 884, '科学院派出赤道大地测量远征队'],
          [892, 918, '一支往北极走'],
          [924, 980, '另一支的目的地是西班牙殖民地秘鲁'],
          [990, 1040, '前往秘鲁的队伍于5月出发'],
          [1052, 1098, '成员包括地理学家拉孔达明'],
          [1106, MIST_CUT - 4, '和博物学家朱西厄等人'],
          [MIST_CUT + 10, PALM_CUT - 4, '1737年2月14日'],
          [PALM_CUT + 10, SCENE6_DURATION, '拉孔达明便带着朱西厄提供的植物笔记'],
        ]}
      />
      <ProgressBar />
    </AbsoluteFill>
  );
};
