import React, {useEffect, useState, useCallback} from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  staticFile,
  delayRender,
  continueRender,
} from 'remotion';

/** 音效辅助：在指定全局帧播放音效库中的一个音效（不参与布局，不影响画面） */
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

/** 与 public/china-with-taiwan.svg 一致（原始资源为近正方形画布） */
const MAP_W = 800;
const MAP_H = 772;
const MAP_CENTER = {x: MAP_W / 2, y: MAP_H / 2};

/**
 * 东西向拉伸：SVG 未做纬度校正，公鸡轮廓会偏「瘦高」；
 * 乘以约 1/cos(35°) 后更接近教材/媒体常见中国地图比例。
 */
const MAP_LNG_STRETCH = 1.22;
const stretchMapX = (x: number) =>
  MAP_CENTER.x + (x - MAP_CENTER.x) * MAP_LNG_STRETCH;

const MAP_TRANSFORM = `translate(${MAP_CENTER.x} ${MAP_CENTER.y}) scale(${MAP_LNG_STRETCH} 1) translate(${-MAP_CENTER.x} ${-MAP_CENTER.y})`;

/** 镜头取景框宽高比（横版，接近常见全国示意图） */
const CAMERA_ASPECT = 4 / 3;

/**
 * 经纬度 → SVG 像素（与 public/china-with-taiwan.svg 的 800×772 坐标系对齐）。
 * 推导过程见 docs/map-highlight-city-localization.md
 */
const lngLatToSvg = (lng: number, lat: number) => {
  const x = 1.3816 * lng + 500.34;
  const y = -4.726 * lat + 400.6;
  return {x, y};
};

/** 数值越大镜头越近（viewBox 宽 = 800 / zoom） */
const CITY_ZOOM = 7.5;
const CLUSTER_ZOOM = 3.2;

/** 每个城市停留约 2.8s（30fps × 85 帧），城市间平移约 0.8s */
const TIMELINE = {
  overviewEnd: 35,
  shanghai: {arrive: 55, holdEnd: 140, pinStart: 40},
  hangzhou: {arrive: 160, holdEnd: 245, pinStart: 145},
  nanjing: {arrive: 265, holdEnd: 350, pinStart: 250},
  cluster: {arrive: 375, end: 450},
} as const;

type MapEvent = {
  id: string;
  name: string;
  regionName: string;
  startFrame: number;
  provinceId: string;
  /** Pin & camera target in SVG space */
  position: {x: number; y: number};
};

const HIGHLIGHT_EVENTS: MapEvent[] = [
  {
    id: 'shanghai',
    name: '上海市',
    regionName: '上海市',
    startFrame: TIMELINE.shanghai.pinStart,
    provinceId: '上海市',
    position: lngLatToSvg(121.4737, 31.2304),
  },
  {
    id: 'hangzhou',
    name: '杭州市',
    regionName: '浙江省',
    startFrame: TIMELINE.hangzhou.pinStart,
    provinceId: '浙江省',
    position: lngLatToSvg(120.1551, 30.2741),
  },
  {
    id: 'nanjing',
    name: '南京市',
    regionName: '江苏省',
    startFrame: TIMELINE.nanjing.pinStart,
    provinceId: '江苏省',
    position: lngLatToSvg(118.7969, 32.0603),
  },
];

const getCentroid = (d: string) => {
  const matches = d.match(/[-+]?[0-9]*\.?[0-9]+/g);
  if (!matches) return {x: 400, y: 386};
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < matches.length; i += 2) {
    const x = parseFloat(matches[i]);
    const y = parseFloat(matches[i + 1]);
    if (isNaN(x) || isNaN(y)) continue;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  };
};

export const MapHighlightScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [paths, setPaths] = useState<{id: string; d: string}[]>([]);
  const [handle] = useState(() => delayRender('Loading SVG map'));

  const parseSvg = useCallback(
    (svgText: string) => {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgText, 'image/svg+xml');
      const result: {id: string; d: string}[] = [];
      doc.querySelectorAll('path').forEach((p) => {
        if (p.id) {
          result.push({id: p.id, d: p.getAttribute('d') || ''});
        }
      });
      setPaths(result);
      continueRender(handle);
    },
    [handle],
  );

  useEffect(() => {
    fetch(staticFile('china-with-taiwan.svg'))
      .then((res) => res.text())
      .then((text) => parseSvg(text))
      .catch((err) => {
        console.error('Failed to load SVG:', err);
        continueRender(handle);
      });
  }, [handle, parseSvg]);

  const centroids = React.useMemo(() => {
    const map: Record<string, {x: number; y: number}> = {};
    paths.forEach((p) => {
      map[p.id] = getCentroid(p.d);
    });
    return map;
  }, [paths]);

  const highlightMap = React.useMemo(() => {
    const map: Record<string, number> = {};
    HIGHLIGHT_EVENTS.forEach((e) => {
      map[e.provinceId] = interpolate(frame, [e.startFrame, e.startFrame + 15], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
    });
    return map;
  }, [frame]);

  const cityPositions = React.useMemo(
    () =>
      HIGHLIGHT_EVENTS.map((e) => {
        const fromProvince = centroids[e.provinceId];
        if (e.provinceId === '上海市' && fromProvince) {
          return {...e, position: fromProvince};
        }
        return e;
      }),
    [centroids],
  );

  // Interpolate camera values from KEYFRAMES（cx 用拉伸后的显示坐标）
  const {cx, cy, zoom} = React.useMemo(() => {
    const [sh, hz, nj] = cityPositions.map((e) => e.position);
    const clusterCx = stretchMapX((sh.x + hz.x + nj.x) / 3);
    const clusterCy = (sh.y + hz.y + nj.y) / 3;

    const {shanghai, hangzhou, nanjing, cluster, overviewEnd} = TIMELINE;

    const KEYFRAMES = [
      {frame: 0, cx: MAP_CENTER.x, cy: MAP_CENTER.y, zoom: 1.0},
      {frame: overviewEnd, cx: MAP_CENTER.x, cy: MAP_CENTER.y, zoom: 1.0},

      {frame: shanghai.arrive, cx: stretchMapX(sh.x), cy: sh.y, zoom: CITY_ZOOM},
      {frame: shanghai.holdEnd, cx: stretchMapX(sh.x), cy: sh.y, zoom: CITY_ZOOM},

      {frame: hangzhou.arrive, cx: stretchMapX(hz.x), cy: hz.y, zoom: CITY_ZOOM},
      {frame: hangzhou.holdEnd, cx: stretchMapX(hz.x), cy: hz.y, zoom: CITY_ZOOM},

      {frame: nanjing.arrive, cx: stretchMapX(nj.x), cy: nj.y, zoom: CITY_ZOOM},
      {frame: nanjing.holdEnd, cx: stretchMapX(nj.x), cy: nj.y, zoom: CITY_ZOOM},

      {frame: cluster.arrive, cx: clusterCx, cy: clusterCy, zoom: CLUSTER_ZOOM},
      {frame: cluster.end, cx: clusterCx, cy: clusterCy, zoom: CLUSTER_ZOOM},
    ];

    const frames = KEYFRAMES.map((k) => k.frame);
    const cxs = KEYFRAMES.map((k) => k.cx);
    const cys = KEYFRAMES.map((k) => k.cy);
    const zooms = KEYFRAMES.map((k) => k.zoom);

    const currentCx = interpolate(frame, frames, cxs, {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    const currentCy = interpolate(frame, frames, cys, {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    const currentZoom = interpolate(frame, frames, zooms, {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

    return {cx: currentCx, cy: currentCy, zoom: currentZoom};
  }, [frame, cityPositions]);

  const glowStdDev = React.useMemo(() => {
    const maxProg = Math.max(0, ...Object.values(highlightMap));
    return maxProg > 0 ? (maxProg * 15) / zoom / 3 : 0;
  }, [highlightMap, zoom]);

  const viewBoxString = React.useMemo(() => {
    const h = MAP_H / zoom;
    const w = h * CAMERA_ASPECT;
    const minX = cx - w / 2;
    const minY = cy - h / 2;
    return `${minX} ${minY} ${w} ${h}`;
  }, [cx, cy, zoom]);

  return (
    <AbsoluteFill style={{backgroundColor: '#0f172a'}}>
      <svg
        width={width}
        height={height}
        viewBox={viewBoxString}
        preserveAspectRatio="xMidYMid meet"
        style={{filter: 'drop-shadow(0 0 20px rgba(0,0,0,0.5))'}}
      >
        <defs>
          <filter id="glow" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1200" height="1200">
            <feGaussianBlur in="SourceAlpha" stdDeviation={glowStdDev} result="blur"/>
            <feFlood flood-color="#38bdf8" result="color"/>
            <feComposite in="color" in2="blur" operator="in" result="shadow"/>
            <feMerge>
              <feMergeNode in="shadow"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        <g transform={MAP_TRANSFORM}>
        {/* Draw map paths */}
        {paths.map((path) => {
          const progress = highlightMap[path.id] ?? 0;
          const fillOpacity = interpolate(progress, [0, 1], [0.2, 1]);
          return (
            <path
              key={path.id}
              d={path.d}
              fill={`rgba(56, 189, 248, ${fillOpacity * 0.3})`}
              stroke={progress > 0 ? '#38bdf8' : '#334155'}
              strokeWidth={progress > 0 ? 3 / zoom : 1 / zoom}
              filter={progress > 0 ? 'url(#glow)' : undefined}
            />
          );
        })}

        {/* Draw Highlight Pins & Labels inside SVG so they zoom/pan correctly */}
        {cityPositions.map((event) => {
          const px = event.position.x;
          const py = event.position.y;

          const active = frame >= event.startFrame;
          if (!active) return null;

          const opacity = interpolate(
            frame,
            [event.startFrame, event.startFrame + 10],
            [0, 1],
          );

          // Continuous pulsing ripple animation
          const pulseProgress = ((frame - event.startFrame) % 30) / 30;
          const pulseRadius = interpolate(pulseProgress, [0, 1], [4, 20]) / zoom;
          const pulseOpacity = interpolate(pulseProgress, [0, 1], [0.8, 0]);

          return (
            <g
              key={event.id}
              transform={`translate(${px}, ${py})`}
              style={{opacity}}
            >
              {/* Pulsing ripple ring */}
              <circle
                r={pulseRadius}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={1.5 / zoom}
                style={{opacity: pulseOpacity}}
              />

              {/* Pin dot */}
              <circle
                r={6 / zoom}
                fill="#38bdf8"
                stroke="white"
                strokeWidth={1.5 / zoom}
              />

              {/* Connecting line */}
              <line
                x1={0}
                y1={0}
                x2={20 / zoom}
                y2={-40 / zoom}
                stroke="#38bdf8"
                strokeWidth={2 / zoom}
              />

              {/* Card Label */}
              <foreignObject
                x={20 / zoom}
                y={-100 / zoom}
                width={180 / zoom}
                height={60 / zoom}
                style={{overflow: 'visible'}}
              >
                <div
                  style={{
                    background: 'rgba(15, 23, 42, 0.92)',
                    border: '1px solid #38bdf8',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    color: 'white',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                    transform: `scale(${1 / zoom})`,
                    transformOrigin: 'top left',
                    fontFamily: 'system-ui, sans-serif',
                  }}
                >
                  <div style={{fontSize: 10, color: '#38bdf8', marginBottom: 1}}>
                    {event.regionName}
                  </div>
                  <div style={{fontSize: 16, fontWeight: 'bold'}}>{event.name}</div>
                </div>
              </foreignObject>
            </g>
          );
        })}
        </g>
      </svg>

      {/* —— 音效层（只对应明确物理事件） —— */}
      {/* 镜头从全国全景急速推近上海（zoom 1→7.5 大幅变焦俯冲） */}
      <音效 文件="01转场/whoosh-05.wav" 帧={35} 音量={0.35} />
      {/* 镜头推近到位：上海市定位钉与省份高亮落定（首次钉，后续两城不重复配） */}
      <音效 文件="02冲击/impact-01.wav" 帧={56} 音量={0.55} />
      {/* 镜头平移至杭州（第一次城际平移） */}
      <音效 文件="01转场/whoosh-01.wav" 帧={140} 音量={0.25} />
      {/* 镜头平移至南京（第二次城际平移） */}
      <音效 文件="01转场/whoosh-01.wav" 帧={245} 音量={0.25} />
      {/* 镜头拉远收束至长三角城市群全景 */}
      <音效 文件="01转场/whoosh-04.wav" 帧={350} 音量={0.3} />
    </AbsoluteFill>
  );
};