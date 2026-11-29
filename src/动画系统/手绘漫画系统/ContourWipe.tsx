import React from 'react';

/**
 * 轮廓感知上色（contour-wipe）。
 *
 * 无灰度基底：直接将彩色图经 mask 逐像素阈值揭示。
 *   mask 由 delay 阻力场灰度图驱动：暗 = 先揭示，亮 = 后揭示。
 *   feColorMatrix 先把 delay 亮度搬进 alpha，再 feComponentTransfer 对 alpha 阈值：
 *   a' = slope*(p - delay) → delay < p 透明、delay > p 全不透明（经 clamp），
 *   前沿随 progress 推进、沿阻力场起伏。
 *
 * 输入 delay 图由 scripts/build_contour_delay.py 离线生成。
 */
export const ContourWipe: React.FC<{
  colorSrc: string;
  delaySrc: string;
  reveal: number;
  width: number;
  height: number;
}> = ({ colorSrc, delaySrc, reveal, width, height }) => {
  const uid = React.useId().replace(/:/g, '');
  const thresh = `cw-thresh-${uid}`;
  const mask = `cw-mask-${uid}`;
  const p = Math.min(1, Math.max(0, reveal));

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <filter id={thresh} x="0%" y="0%" width="100%" height="100%">
          {/* out = 300*(p - delay)：delay<p 显白（揭示）、delay>p 显黑（遮蔽）。
              delay 增加=延后揭示；p 为推进进度。 */}
          <feComponentTransfer>
            <feFuncR type="linear" slope={-300} intercept={300 * p} />
            <feFuncG type="linear" slope={-300} intercept={300 * p} />
            <feFuncB type="linear" slope={-300} intercept={300 * p} />
          </feComponentTransfer>
        </filter>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
          <image
            href={delaySrc}
            x="0"
            y="0"
            width={width}
            height={height}
            preserveAspectRatio="none"
            filter={`url(#${thresh})`}
          />
        </mask>
      </defs>
      {/* 彩色随轮廓揭示（无灰度基底） */}
      <image href={colorSrc} x="0" y="0" width={width} height={height} preserveAspectRatio="none" mask={`url(#${mask})`} />
    </svg>
  );
};