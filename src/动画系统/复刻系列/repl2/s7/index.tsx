import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {FontInjector} from '../kit2';
import {Grain, MorphDot} from './shared';
import {S01} from './S01';
import {S02} from './S02';
import {S03} from './S03';
import {S04} from './S04';
import {S05} from './S05';
import {S06} from './S06';
import {S07} from './S07';
import {S08} from './S08';
import {S09} from './S09';
import {S10} from './S10';

/* ============================================================
   《万象》——PPT 双核动画复刻秀（165s / 9900f / 60fps）
   平滑切换（推镜/视差/变形/巡游/揭示）＋ 路径动画（路线/跟拍/
   循环/圈画/组合）＋ morph 过桥 9 处（多变少/少变多/位置姿态转换）
   ============================================================ */

export const WANXIANG_DURATION = 9900;

/* 幕间过桥：上幕核心飞入下幕（位置姿态平滑转换的基本单元） */
const BRIDGES: Array<[number, number, number, number, number, number, number, string]> = [
  // b, x0, y0, r0, x1, y1, r1, color
  [960, 960, 459, 13, 960, 480, 22, '#ffd34d'], // S1 标题 → S2 星核
  [1920, 960, 480, 22, 960, 540, 70, '#5aa7ff'], // S2 扫光 → S3 中心格光晕
  [2940, 960, 540, 40, 590, 530, 60, '#35d9a4'], // S3 焦点格 → S4 变形体
  [3900, 1480, 530, 40, 960, 500, 30, '#5aa7ff'], // S4 翻面卡 → S5 圆环心
  [4920, 960, 500, 25, 1240, 300, 14, '#ffd34d'], // S5 当令卡 → S6 路线起点
  [5940, 1150, 820, 14, 960, 540, 30, '#ffd34d'], // S6 终点 → S7 长卷心
  [6900, 960, 900, 30, 1240, 500, 16, '#35d9a4'], // S7 抽拉条 → S8 修复笔
  [7860, 1240, 500, 16, 700, 600, 20, '#ffd34d'], // S8 鹿眼光斑 → S9 活字盘
  [8880, 960, 500, 40, 960, 430, 60, '#35d9a4'], // S9 大印 → S10 圆环心
];

export const Repl2S7: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#0b0e14', overflow: 'hidden'}}>
      <FontInjector />
      <S01 />
      <S02 />
      <S03 />
      <S04 />
      <S05 />
      <S06 />
      <S07 />
      <S08 />
      <S09 />
      <S10 />
      {BRIDGES.map(([b, x0, y0, r0, x1, y1, r1, color], i) => (
        <MorphDot key={i} f={f} a={b - 40} b={b + 40} x0={x0} y0={y0} r0={r0} x1={x1} y1={y1} r1={r1} color={color} />
      ))}
      <Grain />
    </AbsoluteFill>
  );
};
