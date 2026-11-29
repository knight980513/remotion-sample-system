/**
 * Repl22 —— 复刻视频3：「阿Test 拼贴科普 + 医学边界医学史科普」6 连段（68.5s / 4112 帧）
 *
 * 素材策略：全部内容素材来自网络公开图库（public/repl22/net/，Wikimedia Commons 等），
 * 零视频提取；抠像 / 键控 / 撕纸 / 半调 / 做旧 / 颗粒等所有图像处理与全部动效在代码内完成。
 *
 *  场景1（592帧）阿Test 拼贴剪报风：程序化纸纹画布 / 盖章大字 / 铁塔剪影 /
 *    荧光绿 64% / 半调网点工厂 / 黑胶带等号 / 勒索信 1.5× / 问号卡片
 *  场景2（382帧）白光实物徽章弹入 + 蓝色引号词打字机 + 程序化油彩分子场景
 *  场景3（250帧）三段微距照片背景 + 蓝色节点图 draw-on 生长
 *  场景4（890帧）暗网格 + 撕纸人像三段轮换 + 反应节点图 + 明信片滑入
 *  场景5（644帧）文献页黄高亮逐行扫描 + 推镜 + 青色译文浮现 + 老胶片做旧
 *  场景6（1354帧）人像古籍 + 红白强调句 + 发热树版画 + Part.3 章节卡 +
 *    彗星/学院雕版卡轮播 + 雾谷/棕榈实景 Ken Burns
 *
 * 全程公共元素：底部黑描边字幕、底部蓝色分段进度条（品牌水印已按要求移除）。
 */
import React from 'react';
import {AbsoluteFill, Sequence, staticFile} from 'remotion';
import {preloadImage} from '@remotion/preload';
import {Scene1Collage, SCENE1_DURATION} from './Scene1Collage';
import {Scene2Glow, SCENE2_DURATION} from './Scene2Glow';
import {Scene3Nodes, SCENE3_DURATION} from './Scene3Nodes';
import {Scene4History, SCENE4_DURATION} from './Scene4History';
import {Scene5Paper, SCENE5_DURATION} from './Scene5Paper';
import {Scene6Chapters, SCENE6_DURATION} from './Scene6Chapters';

export const REPL22_DURATION =
  SCENE1_DURATION +
  SCENE2_DURATION +
  SCENE3_DURATION +
  SCENE4_DURATION +
  SCENE5_DURATION +
  SCENE6_DURATION;

/* 预览秒开的关键：Studio 一打开就并行拉取全部 28 张在用图，而不是等每个
 * Sequence 进入时间线、<Img> 挂载时才开始加载（那会每个场景都白屏等一轮）。
 * 注意：cinchona.jpg 无任何引用，不预加载。 */
const REPL22_IMAGES = [
  'tower.jpg',
  'factory.jpg',
  'speaker.jpg',
  'stream.jpg',
  'apothecary2.jpg',
  'willowbark.jpg',
  'bowl.jpg',
  'droplet.jpg',
  'oilbubbles.jpg',
  'milk.jpg',
  'kolbe.jpg',
  'heyden.jpg',
  'beaker.jpg',
  'schmitt.jpg',
  'academy.jpg',
  'paper.jpg',
  'torti.jpg',
  'tortibook.jpg',
  'fevertree.jpg',
  'comet.jpg',
  'arts.jpg',
  'landscape.jpg',
  'expedition.jpg',
  'lacondamine.jpg',
  'jussieu.jpg',
  'mist.jpg',
  'palm.jpg',
];
REPL22_IMAGES.forEach((n) => preloadImage(staticFile(`repl22/net/${n}`)));

export const Repl22: React.FC = () => {
  const starts = {
    s1: 0,
    s2: SCENE1_DURATION,
    s3: SCENE1_DURATION + SCENE2_DURATION,
    s4: SCENE1_DURATION + SCENE2_DURATION + SCENE3_DURATION,
    s5: SCENE1_DURATION + SCENE2_DURATION + SCENE3_DURATION + SCENE4_DURATION,
    s6:
      SCENE1_DURATION +
      SCENE2_DURATION +
      SCENE3_DURATION +
      SCENE4_DURATION +
      SCENE5_DURATION,
  };
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence from={starts.s1} durationInFrames={SCENE1_DURATION}>
        <Scene1Collage />
      </Sequence>
      <Sequence from={starts.s2} durationInFrames={SCENE2_DURATION}>
        <Scene2Glow />
      </Sequence>
      <Sequence from={starts.s3} durationInFrames={SCENE3_DURATION}>
        <Scene3Nodes />
      </Sequence>
      <Sequence from={starts.s4} durationInFrames={SCENE4_DURATION}>
        <Scene4History />
      </Sequence>
      <Sequence from={starts.s5} durationInFrames={SCENE5_DURATION}>
        <Scene5Paper />
      </Sequence>
      <Sequence from={starts.s6} durationInFrames={SCENE6_DURATION}>
        <Scene6Chapters />
      </Sequence>
    </AbsoluteFill>
  );
};
