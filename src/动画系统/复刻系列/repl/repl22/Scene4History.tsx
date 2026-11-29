/**
 * Repl22 场景4 —— 暗网格人像科普（890 帧）
 * 人物（科尔贝/施密特/海登）、明信片、实验室照片全部为网络公开图库照片，
 * 代码内撕纸白边卡处理（TornPaperImage，白辉光 + 撕边 + 投影）；
 * 节点图、标题、连线全部代码绘制。结尾烧杯改为药碗照片 Ken Burns 推镜（代码调色）。
 *  0-1.9s    科尔贝居中，「为了验证自己对水杨酸结构的判断」→「德国化学家科尔贝」
 *  2.0-3.0s  人像右移缩小；煤焦油/苯酚/氢氧化钠依次弹入，「先将从煤焦油中获得的苯酚与氢氧化钠反应」
 *  3.0-3.9s  苯酚钠汇成，「制成干燥的苯酚钠」
 *  3.9-4.9s  二氧化碳接入、水杨酸钠出现，「再让苯酚钠与二氧化碳反应生成水杨酸钠」
 *  4.9-7.0s  水杨酸淡入（硫酸酸化），「最后用硫酸酸化得到水杨酸」
 *  7.0-8.0s  整图缩小 + 标题「人工合成水杨酸」，「在科尔贝的技术支持下」
 *  8.0-11.0s 硬切海登 + 明信片滑入 → 实验室照片切换
 *  12.0-14.0s 硬切施密特居中缓推
 *  14.0s-    硬切药碗照片推镜
 */
import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  DriftBlobs,
  DrawEdge,
  GridLines,
  KenImage,
  NodePill,
  Subtitles,
  TornPaperImage,
  ProgressBar,
} from './kit22';

export const SCENE4_DURATION = 890;

const NODES_AT = 115;
const HEYDEN_CUT = 480;
const LAB_SWAP = 660;
const SCHMIDT_CUT = 720;
const SHRINK_AT = 420;
const FLASK_CUT = 840;

export const Scene4History: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const kolbeIn = spring({frame: f - 4, fps, config: {damping: 11, stiffness: 105, mass: 0.7}});
  const moveP = spring({frame: f - NODES_AT, fps, config: {damping: 15, stiffness: 85, mass: 0.8}});
  const kx = interpolate(moveP, [0, 1], [548, 1273]);
  const kw = interpolate(moveP, [0, 1], [778, 637]);
  const kzoom = 1 + f * 0.0004;

  // 整图缩小（7s 处）
  const shrink = spring({frame: f - SHRINK_AT, fps, config: {damping: 15, stiffness: 90, mass: 0.8}});
  const shrinkS = interpolate(shrink, [0, 1], [1, 0.8]);

  const haydenIn = spring({frame: f - (HEYDEN_CUT + 4), fps, config: {damping: 11, stiffness: 105, mass: 0.7}});
  const cardIn = spring({frame: f - (HEYDEN_CUT + 44), fps, config: {damping: 13, stiffness: 80, mass: 0.8}});
  const cardX = interpolate(cardIn, [0, 1], [1980, 893]);
  const cardRot = interpolate(cardIn, [0, 1], [7, 1.2]);

  const schmidtIn = spring({frame: f - (SCHMIDT_CUT + 4), fps, config: {damping: 11, stiffness: 105, mass: 0.7}});
  const schmidtZoom = interpolate(f, [SCHMIDT_CUT, FLASK_CUT], [1, 1.1], {extrapolateRight: 'clamp'});

  const labO = interpolate(f, [LAB_SWAP, LAB_SWAP + 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{background: '#060606', overflow: 'hidden'}}>
      {f < FLASK_CUT && (
        <AbsoluteFill>
          <DriftBlobs
            blobs={[
              {color: 'rgba(34,32,26,0.9)', cx: 500, cy: 400, rx: 640, ry: 520, seed: 1, amp: 44, speed: 0.007},
              {color: 'rgba(46,36,28,0.8)', cx: 1450, cy: 700, rx: 700, ry: 520, seed: 2, amp: 50, speed: 0.006},
              {color: 'rgba(24,24,26,0.9)', cx: 1000, cy: 200, rx: 480, ry: 380, seed: 3, amp: 38, speed: 0.008},
            ]}
          />
          <GridLines cell={100} opacity={0.13} />

          {/* —— 相位一~三：科尔贝 + 节点图（7s 整体缩小） —— */}
          {f < HEYDEN_CUT && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transform: `scale(${shrinkS})`,
                transformOrigin: '700px 420px',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: kx - kw / 2,
                  top: interpolate(moveP, [0, 1], [97, 53]),
                  transform: `scale(${kolbeIn * kzoom})`,
                }}
              >
                <TornPaperImage
                  src="repl22/net/kolbe.jpg"
                  x={0}
                  y={0}
                  w={kw}
                  h={kw * 0.9}
                  imgPos="center 25%"
                  float={0}
                  seed={11}
                />
              </div>

              {/* 标题 */}
              <div
                style={{
                  position: 'absolute',
                  left: 211,
                  top: 118,
                  fontFamily: '"Microsoft YaHei", sans-serif',
                  fontWeight: 900,
                  fontSize: 60,
                  color: '#fff',
                  letterSpacing: 6,
                  opacity: interpolate(f, [SHRINK_AT + 6, SHRINK_AT + 18], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                }}
              >
                人工合成水杨酸
              </div>

              {/* 连线 */}
              <DrawEdge at={NODES_AT + 12} x1={170} y1={192} x2={155} y2={308} />
              <DrawEdge at={NODES_AT + 44} x1={212} y1={398} x2={326} y2={446} />
              <DrawEdge at={NODES_AT + 52} x1={262} y1={548} x2={336} y2={478} />
              <DrawEdge at={252} x1={452} y1={506} x2={486} y2={628} />
              <DrawEdge at={258} x1={626} y1={506} x2={532} y2={634} />
              <DrawEdge at={288} x1={588} y1={682} x2={668} y2={682} />

              {/* 节点 */}
              <NodePill at={NODES_AT + 8} x={170} y={152} label="煤焦油" size={38} color="#e8912e" />
              <NodePill at={NODES_AT + 20} x={150} y={352} label="苯酚" size={46} />
              <NodePill at={NODES_AT + 36} x={190} y={570} label="氢氧化钠" size={38} />
              <NodePill at={NODES_AT + 56} x={420} y={460} label="苯酚钠" size={46} />
              <NodePill at={240} x={660} y={460} label="二氧化碳" size={38} />
              <NodePill at={268} x={500} y={682} label="水杨酸钠" size={42} />
              <NodePill at={294} x={770} y={682} label="水杨酸" size={42} />
              {/* 硫酸酸化标签 */}
              <div
                style={{
                  position: 'absolute',
                  left: 628,
                  top: 634,
                  transform: 'translate(-50%,-50%) rotate(-2deg)',
                  fontFamily: '"Microsoft YaHei", sans-serif',
                  fontStyle: 'italic',
                  fontWeight: 700,
                  fontSize: 24,
                  color: 'rgba(255,255,255,0.92)',
                  opacity: interpolate(f, [290, 300], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                }}
              >
                硫酸酸化
              </div>
            </div>
          )}

          {/* —— 海登 + 明信片/实验室照片（撕纸卡 + 交叉淡化） —— */}
          {f >= HEYDEN_CUT && f < SCHMIDT_CUT && (
            <AbsoluteFill>
              <div style={{transform: `scale(${haydenIn}) translateY(${Math.sin(f * 0.045) * 7}px)`}}>
                <TornPaperImage
                  src="repl22/net/heyden.jpg"
                  x={19}
                  y={21}
                  w={672}
                  h={955}
                  imgPos="center 18%"
                  seed={23}
                />
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: cardX,
                  top: 168,
                  width: 769,
                  height: 522,
                  transform: `rotate(${cardRot}deg)`,
                  opacity: cardIn,
                }}
              >
                <TornPaperImage
                  src="repl22/net/factory.jpg"
                  x={0}
                  y={0}
                  w={769}
                  h={522}
                  imgPos="center 55%"
                  float={0}
                  seed={31}
                />
                <div style={{position: 'absolute', inset: 0, opacity: labO}}>
                  <TornPaperImage
                    src="repl22/net/beaker.jpg"
                    x={0}
                    y={0}
                    w={769}
                    h={522}
                    grade="grayscale(1) contrast(1.12)"
                    float={0}
                    seed={31}
                  />
                </div>
              </div>
            </AbsoluteFill>
          )}

          {/* —— 施密特 —— */}
          {f >= SCHMIDT_CUT && f < FLASK_CUT && (
            <div style={{transform: `scale(${schmidtIn * schmidtZoom}) translateY(${Math.sin(f * 0.05) * 8}px)`}}>
              <TornPaperImage
                src="repl22/net/schmitt.jpg"
                x={628}
                y={88}
                w={752}
                h={831}
                imgPos="center 20%"
                seed={41}
              />
            </div>
          )}

        </AbsoluteFill>
      )}

      {/* —— 药碗特写推镜（照片 + 代码调色，替代原视频片段） —— */}
      {f >= FLASK_CUT && (
        <AbsoluteFill>
          <KenImage
            src="repl22/net/beaker.jpg"
            zoomFrom={1.05}
            zoomTo={1.18}
            grade="saturate(0.75) brightness(0.85) hue-rotate(10deg)"
            darken={0.2}
            vig={0.55}
          />
        </AbsoluteFill>
      )}

      <Subtitles
        subs={[
          [0, 54, '为了验证自己对水杨酸结构的判断'],
          [58, 112, '德国化学家科尔贝'],
          [120, 168, '先将从煤焦油中获得的苯酚与氢氧化钠反应'],
          [174, 226, '制成干燥的苯酚钠'],
          [232, 286, '再让苯酚钠与二氧化碳反应生成水杨酸钠'],
          [292, 414, '最后用硫酸酸化得到水杨酸'],
          [420, 474, '在科尔贝的技术支持下'],
          [486, 558, '弗里德里希·冯·海登在德累斯顿附近'],
          [564, 654, '建立了第一家工业级水杨酸合成工厂'],
          [660, 714, '合成水杨酸的售价相较柳树提取物降低了10倍'],
          [726, 778, '科尔贝的另一个学生鲁道夫·施密特'],
          [782, FLASK_CUT - 2, '后来进一步改进反应'],
          [FLASK_CUT + 4, SCENE4_DURATION, '使用高压二氧化碳在较低温度下'],
        ]}
      />
      <ProgressBar />
    </AbsoluteFill>
  );
};
