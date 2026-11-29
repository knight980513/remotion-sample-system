/**
 * 地图舞台：把一个 1000×1000 的投影平面「装进」1920×1080 画面，
 * 并提供统一的相机（缩放 / 平移 / 旋转）。
 *
 * 为什么要这样分层：
 *  多边形只投影一次得到平面坐标，之后所有镜头运动都只是对这个 <g> 做
 *  transform —— 每帧不需要重算上万个点，30 多个镜头才能都跑得动。
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {Plane} from './geo';
import {H, W} from './theme';

/** 平面 → 屏幕的缩放系数；需要把文字放进 <g> 里时用它反向缩放字号 */
export const stageK = (plane: Plane, base = 940, scale = 1) => (base * scale) / plane.plane;

export const MapStage: React.FC<{
  plane: Plane;
  /** 平面 1000 单位对应的像素边长（相机缩放前的基准） */
  base?: number;
  scale?: number;
  /** 屏幕像素位移 */
  dx?: number;
  dy?: number;
  /** 绕画面中心旋转（度） */
  rotate?: number;
  opacity?: number;
  /** CSS 滤镜，皮肤组用来做去色 / 反相 / 像素化 */
  filter?: string;
  children: React.ReactNode;
}> = ({plane, base = 940, scale = 1, dx = 0, dy = 0, rotate = 0, opacity = 1, filter, children}) => {
  const k = stageK(plane, base, scale);
  return (
    <AbsoluteFill style={{opacity, filter}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <g
          transform={`translate(${W / 2 + dx} ${H / 2 + dy}) rotate(${rotate}) scale(${k}) translate(${-plane.plane / 2} ${-plane.plane / 2})`}
        >
          {children}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/** 把 CSS 像素长度换算成平面单位（描边宽度用） */
export const pxToPlane = (px: number, plane: Plane, base = 940, scale = 1) =>
  px / stageK(plane, base, scale);
