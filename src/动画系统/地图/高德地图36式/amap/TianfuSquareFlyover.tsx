/**
 * 天府广场 · 高德地图三维飞行（AMap 3D City Flyover）
 * =============================================================================
 * 需求：
 *   1. 调用高德开发者 API（Web 端 JS API 2.0，WebGL 三维渲染）
 *   2. 从一个很高的角度缓慢放下（高空 → 贴地，zoom 10.4 → 18.5，pitch 2° → 64°）
 *   3. 接近地面的时候出现地面上的「三维建筑」（高德 3D 建筑生长动画 + 橙色高亮点名）
 *   4. 然后缓慢围绕着中心旋转（中心 = 天府广场，rotation 0° → -215°）
 *
 * 高德 API 使用方式：
 *   - 载入 https://webapi.amap.com/maps?v=2.0&key=<WEB JS KEY>
 *   - 载入前注入 window._AMapSecurityConfig = {securityJsCode: <安全密钥>}
 *   - new AMap.Map(container, {viewMode:'3D', showBuildingBlock:true,
 *                              buildingAnimation:true, WebGLParams:{...}})
 *   - 每帧由 Remotion 的 useCurrentFrame 驱动相机：
 *       map.setZoom(zoom, true) / setPitch(pitch, true) / setRotation(rot, true)
 *     setRotation 是绕地图中心旋转，中心固定在天府广场 → 即“围绕中心旋转”。
 *   - WebGLParams.preserveDrawingBuffer = true 保证无头截图不会丢帧（黑屏）。
 *
 * 渲染说明：
 *   - 真正的渲染（remotion render）每一帧用 delayRender 等地图重绘完成后才截图，
 *     保证帧与帧之间相机位置绝对准确。
 *   - Studio 预览里不挂 delayRender，避免预览时每帧闪 loading。
 * =============================================================================
 */

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  getRemotionEnvironment,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {AMAP_CENTER, AMAP_SCRIPT_URL, AMAP_SECURITY_CODE} from './amap-config';

/* ------------------------------------------------------------------ 全局声明 */

declare global {
  interface Window {
    AMap?: any;
    _AMapSecurityConfig?: {securityJsCode: string};
  }
}

/* -------------------------------------------------------------------- 时间轴 */

/** 60fps 下的时间轴（帧） */
export const FLYOVER = {
  /** 总时长 14s */
  duration: 840,
  /** 黑场淡入结束 */
  fadeInEnd: 30,
  /** 高空缓降结束（6.5s）—— 此时已接近地面 */
  descentEnd: 390,
  /** 贴地稳住、三维建筑完全浮现（8s） */
  settleEnd: 480,
  /** 结尾黑场淡出起点 */
  fadeOutStart: 810,
};

/* ------------------------------------------------------------------ 相机轨道 */

/**
 * 相机关键帧（密集取点，曲线本身即缓动，避免逐段 ease 造成顿挫）
 *  - zoom     ：高度，越小越高（10.4 约等于 130km 视高，18.5 约 0.5km）
 *  - pitch    ：俯仰角，0° = 垂直俯瞰，越大越贴近地面平视
 *  - rotation ：绕中心（天府广场）旋转角，负值 = 逆时针环绕
 */
const CAM = {
  frames: [0, 60, 120, 180, 240, 300, 345, 390, 435, 480, 520, 600, 700, 780, 840],
  zoom: [10.4, 10.9, 11.7, 12.8, 14.3, 15.8, 16.8, 17.5, 17.8, 18.0, 18.06, 18.18, 18.3, 18.42, 18.5],
  pitch: [2, 7, 12, 20, 30, 42, 48, 54, 57, 60, 60.6, 61.6, 62.6, 63.4, 64],
  rotation: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -2, -28, -92, -160, -215],
};

type Camera = {zoom: number; pitch: number; rotation: number};

const getCamera = (frame: number): Camera => ({
  zoom: interpolate(frame, CAM.frames, CAM.zoom),
  pitch: interpolate(frame, CAM.frames, CAM.pitch),
  rotation: interpolate(frame, CAM.frames, CAM.rotation),
});

/**
 * 由 zoom 反推「飞行高度」（米）—— 仅用于 HUD 读数，让下降过程可被看见。
 * 1080p 视高 ≈ 1080 × (156543.03 × cos(lat) / 2^zoom)，再按 ~45° 视场角换算眼高。
 */
const getAltitudeMeters = (zoom: number) => 1.757e8 / Math.pow(2, zoom);

const formatAltitude = (meters: number) =>
  meters >= 10000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;

/* -------------------------------------------------------------- 高德 API 加载 */

/** 全局单例：高德 JS API 只加载一次（Studio 里切 Composition 不会重复注入） */
let amapLoader: Promise<any> | null = null;

const loadAMapApi = (): Promise<any> => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('当前环境没有 window，无法加载高德地图'));
  }
  if (window.AMap) return Promise.resolve(window.AMap);
  if (amapLoader) return amapLoader;

  amapLoader = new Promise((resolve, reject) => {
    // 安全密钥必须在脚本加载之前注入
    window._AMapSecurityConfig = {securityJsCode: AMAP_SECURITY_CODE};

    const script = document.createElement('script');
    script.src = AMAP_SCRIPT_URL;
    script.async = true;

    const timer = window.setTimeout(() => {
      amapLoader = null;
      reject(new Error('高德 JS API 加载超时（20s）'));
    }, 20000);

    script.onload = () => {
      window.clearTimeout(timer);
      if (window.AMap) resolve(window.AMap);
      else reject(new Error('高德 JS API 脚本已加载，但未挂载 window.AMap'));
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      amapLoader = null;
      reject(new Error('高德 JS API 脚本加载失败，请检查网络或 Key 白名单'));
    };

    document.head.appendChild(script);
  });

  return amapLoader;
};

/* ------------------------------------------------------------------ 相机驱动 */

const applyCamera = (map: any, cam: Camera) => {
  try {
    // 高德 2.0：第二个参数 true = 立即生效（不做过渡动画），因为帧本身在驱动动画
    map.setZoomAndCenter(cam.zoom, AMAP_CENTER, true);
    map.setPitch(cam.pitch, true);
    map.setRotation(cam.rotation, true);
  } catch {
    map.setZoom?.(cam.zoom, true);
    map.setCenter?.(AMAP_CENTER, true);
    map.setPitch?.(cam.pitch, true);
    map.setRotation?.(cam.rotation, true);
  }
};

/**
 * 等这张图把这个相机位置画完。
 *
 * 高德的 'complete' = 地图图块加载完成，是官方语义下「画完了」的信号；
 * 但相机一变就立刻触发的情况也可能出现（瓦片已命中缓存），
 * 所以再加一个 minMs 下限，保证合成器至少有一次完整重绘，不会截到空瓦片。
 */
const waitForMapPaint = (map: any, opts: {minMs: number; maxMs: number}) =>
  new Promise<void>((resolve) => {
    const started = Date.now();
    let settled = false;
    let timer = 0;

    const onComplete = () => finish();

    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try {
        map.off?.('complete', onComplete);
      } catch {
        /* noop */
      }
      const rest = Math.max(0, opts.minMs - (Date.now() - started));
      window.setTimeout(
        () => requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        rest,
      );
    };

    timer = window.setTimeout(finish, opts.maxMs);
    try {
      map.on?.('complete', onComplete);
    } catch {
      finish();
    }
  });

/* -------------------------------------------------------------------- 视觉常量 */

const SANS = '"PingFang SC","HarmonyOS Sans SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';
const MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace';
const AMAP_ORANGE = '#F06A00';
const AMAP_ORANGE_BRIGHT = '#FF7A11';
const BAR_BG = 'rgba(9,11,16,0.86)';

const TOP_BAR = 44;
const BOTTOM_BAR = 124;

/* ------------------------------------------------------------------- 主组件 */

export const TianfuSquareFlyover: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const cam = useMemo(() => getCamera(frame), [frame]);
  const {isRendering} = getRemotionEnvironment();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const paintedRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadHandle] = useState(() => delayRender('加载高德地图 JS API 2.0'));

  /** 天府广场在画面里的像素位置（由地图自己换算，俯仰/旋转下也能精确对齐） */
  const [centerPx, setCenterPx] = useState<{x: number; y: number} | null>(null);

  const syncCenterPixel = (map: any) => {
    try {
      const AMap = window.AMap;
      if (!AMap?.LngLat) return;
      const px = map.lngLatToContainer(new AMap.LngLat(AMAP_CENTER[0], AMAP_CENTER[1]));
      const x = typeof px?.getX === 'function' ? px.getX() : px?.x;
      const y = typeof px?.getY === 'function' ? px.getY() : px?.y;
      if (typeof x === 'number' && typeof y === 'number') setCenterPx({x, y});
    } catch {
      /* 换算失败就退回画面正中 */
    }
  };

  /* 初始化地图（只做一次） */
  useEffect(() => {
    let disposed = false;

    loadAMapApi()
      .then((AMap) => {
        if (disposed || !containerRef.current) return;

        const map = new AMap.Map(containerRef.current, {
          viewMode: '3D', // 三维视图：≥16 级自动渲染三维建筑
          center: AMAP_CENTER, // 天府广场
          zoom: getCamera(0).zoom,
          pitch: getCamera(0).pitch,
          rotation: 0,
          zooms: [9, 20],
          features: ['bg', 'road', 'building', 'point'],
          showBuildingBlock: true, // 显示三维建筑体块
          buildingAnimation: true, // 建筑生长动画 —— “出现地面的三维建筑”
          mapStyle: 'amap://styles/normal',
          resizeEnable: true,
          animateEnable: false,
          showIndoorMap: false,
          WebGLParams: {preserveDrawingBuffer: true, antialias: true, alpha: false},
        });

        mapRef.current = map;
        syncCenterPixel(map);

        // 首帧：等瓦片真正加载完（'complete'）再放行，避免开场白屏；
        // minMs 额外给建筑数据解码留点时间，冷启动时三维建筑不会缺一截。
        // maxMs 控制在 Remotion 的 28s delayRender 超时之内，任何情况都不会卡死渲染。
        waitForMapPaint(map, {minMs: 900, maxMs: 12000}).then(() => {
          if (disposed) return;
          paintedRef.current = true;
          setReady(true);
          continueRender(loadHandle);
        });
      })
      .catch((e: unknown) => {
        if (disposed) return;
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        continueRender(loadHandle);
      });

    return () => {
      disposed = true;
      try {
        mapRef.current?.destroy?.();
      } catch {
        /* noop */
      }
      mapRef.current = null;
    };
  }, [loadHandle]);

  /* 每帧把 Remotion 的帧推给高德相机 */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    applyCamera(map, cam);
    syncCenterPixel(map);

    // 只在真正出片时逐帧卡同步；Studio 预览实时播放，不挂门控以免闪 loading
    if (!isRendering) return;

    const handle = delayRender(`高德相机同步 @ frame ${frame}`);
    waitForMapPaint(map, {minMs: 220, maxMs: 1600}).then(() => continueRender(handle));
  }, [cam, frame, ready, isRendering]);

  /* ------------------------------------------------------------ 叠加视觉层 */

  const altitude = formatAltitude(getAltitudeMeters(cam.zoom));
  const progress = interpolate(frame, [0, durationInFrames - 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 开场黑场淡入 / 结尾淡出
  const blackout = Math.max(
    interpolate(frame, [0, FLYOVER.fadeInEnd], [1, 0], {extrapolateRight: 'clamp'}),
    interpolate(frame, [FLYOVER.fadeOutStart, durationInFrames - 1], [0, 1], {extrapolateLeft: 'clamp'}),
  );

  // 标题：下降途中浮现
  const titleIn = interpolate(frame, [70, 150], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 「三维建筑」点名：接近地面时出现，旋转开始后淡出
  const buildingIn = interpolate(frame, [330, 400], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const buildingOut = interpolate(frame, [640, 720], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const buildingCaption = Math.min(buildingIn, buildingOut);

  // 中心锁定环：贴地时收拢，旋转时保持不动 → 说明“绕中心旋转”
  const ringIn = interpolate(frame, [375, 480], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ringScale = interpolate(frame, [375, 480], [1.28, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // 环心始终咬住天府广场（用地图自己换算的像素坐标，俯仰/旋转下不跑偏）
  const ringX = centerPx?.x ?? width / 2;
  const ringY = centerPx?.y ?? height / 2;

  return (
    <AbsoluteFill style={{backgroundColor: '#05070B', fontFamily: SANS}}>
      {/* 高德地图画布 */}
      <AbsoluteFill>
        <div ref={containerRef} style={{position: 'absolute', inset: 0}} />
      </AbsoluteFill>

      {/* 暗角：把视线压回中心 */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(120% 92% at 50% 54%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.32) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* 中心锁定环（旋转中心 = 天府广场） */}
      <AbsoluteFill style={{pointerEvents: 'none', opacity: ringIn}}>
        <div
          style={{
            position: 'absolute',
            left: ringX - 84,
            top: ringY - 84,
            width: 168,
            height: 168,
            transform: `scale(${ringScale})`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              border: `1.5px solid rgba(255,122,17,0.92)`,
              boxShadow: '0 0 0 1px rgba(255,255,255,0.28), 0 0 22px rgba(255,122,17,0.35)',
            }}
          />
          {/* 四向刻度 */}
          {[
            {left: '50%', top: -9, width: 1.5, height: 12, marginLeft: -0.75},
            {left: '50%', bottom: -9, width: 1.5, height: 12, marginLeft: -0.75},
            {top: '50%', left: -9, height: 1.5, width: 12, marginTop: -0.75},
            {top: '50%', right: -9, height: 1.5, width: 12, marginTop: -0.75},
          ].map((pos, i) => (
            <div key={i} style={{position: 'absolute', background: AMAP_ORANGE_BRIGHT, ...pos}} />
          ))}
          {/* 中心点 */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 6,
              height: 6,
              marginLeft: -3,
              marginTop: -3,
              borderRadius: '50%',
              background: AMAP_ORANGE_BRIGHT,
              boxShadow: '0 0 10px rgba(255,122,17,0.9)',
            }}
          />
          {/* 环下标签 */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '100%',
              transform: 'translate(-50%, 10px)',
              whiteSpace: 'nowrap',
              fontFamily: MONO,
              fontSize: 12,
              letterSpacing: 2,
              color: AMAP_ORANGE_BRIGHT,
              textShadow: '0 0 6px rgba(0,0,0,0.85), 0 1px 3px rgba(0,0,0,0.9)',
            }}
          >
            旋转中心 · 天府广场
          </div>
        </div>
      </AbsoluteFill>

      {/* 顶部信息条 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: TOP_BAR,
          background: BAR_BG,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 40px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          boxSizing: 'border-box',
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
          <div style={{width: 7, height: 7, background: AMAP_ORANGE_BRIGHT, borderRadius: 1}} />
          <span style={{fontSize: 16, letterSpacing: 3, color: 'rgba(255,255,255,0.92)'}}>
            高德地图 · 三维城市飞行
          </span>
          <span style={{fontSize: 13, letterSpacing: 1.5, color: 'rgba(255,255,255,0.38)', fontFamily: MONO}}>
            AMAP JS API 2.0
          </span>
        </div>
        <div style={{fontFamily: MONO, fontSize: 13, letterSpacing: 1, color: 'rgba(255,255,255,0.62)'}}>
          <span style={{color: AMAP_ORANGE_BRIGHT}}>高度 {altitude}</span>
          <span style={{margin: '0 10px', color: 'rgba(255,255,255,0.22)'}}>|</span>
          ZOOM {cam.zoom.toFixed(2)}
          <span style={{margin: '0 10px', color: 'rgba(255,255,255,0.22)'}}>|</span>
          俯仰 {cam.pitch.toFixed(1)}°
          <span style={{margin: '0 10px', color: 'rgba(255,255,255,0.22)'}}>|</span>
          旋转 {cam.rotation.toFixed(1)}°
        </div>
      </div>

      {/* 三维建筑点名（橙色高亮） */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          bottom: BOTTOM_BAR + 54,
          opacity: buildingCaption,
          transform: `translateX(${interpolate(buildingCaption, [0, 1], [-26, 0])}px)`,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '11px 22px 12px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.95)',
            border: `1.5px solid ${AMAP_ORANGE}`,
            boxShadow: '0 6px 24px rgba(0,0,0,0.28)',
          }}
        >
          <div
            style={{
              width: 9,
              height: 9,
              borderRadius: 2,
              background: AMAP_ORANGE_BRIGHT,
              boxShadow: '0 0 8px rgba(255,122,17,0.75)',
            }}
          />
          <span style={{fontSize: 22, fontWeight: 700, letterSpacing: 2, color: AMAP_ORANGE}}>
            三维建筑
          </span>
        </div>
        <span
          style={{
            fontFamily: MONO,
            fontSize: 13,
            letterSpacing: 2,
            color: 'rgba(255,255,255,0.9)',
            textShadow: '0 1px 4px rgba(0,0,0,0.95)',
          }}
        >
          BUILDING RENDER ON
        </span>
      </div>

      {/* 底部字幕条 */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: BOTTOM_BAR,
          background: BAR_BG,
          borderTop: '1px solid rgba(255,255,255,0.08)',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: `${progress * 100}%`,
            height: 3,
            background: `linear-gradient(90deg, ${AMAP_ORANGE}, ${AMAP_ORANGE_BRIGHT})`,
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '100%',
            padding: '0 40px',
            boxSizing: 'border-box',
            opacity: titleIn,
            transform: `translateY(${interpolate(titleIn, [0, 1], [16, 0])}px)`,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 22}}>
            <div
              style={{
                width: 5,
                height: 52,
                background: `linear-gradient(180deg, ${AMAP_ORANGE_BRIGHT}, ${AMAP_ORANGE})`,
                borderRadius: 2,
              }}
            />
            <div>
              <div style={{fontSize: 40, fontWeight: 700, letterSpacing: 6, color: '#FFFFFF', lineHeight: 1.1}}>
                天府广场
              </div>
              <div style={{fontFamily: MONO, fontSize: 13, letterSpacing: 1.5, color: 'rgba(255,255,255,0.5)', marginTop: 6}}>
                四川省成都市青羊区 · 30.6574°N, 104.0659°E · GCJ-02
              </div>
            </div>
          </div>
          <div style={{textAlign: 'right', fontFamily: MONO, fontSize: 13, lineHeight: 1.7, color: 'rgba(255,255,255,0.62)'}}>
            <div style={{color: 'rgba(255,255,255,0.86)'}}>高德地图 AMap · 三维建筑实时渲染</div>
            <div style={{color: 'rgba(255,255,255,0.42)'}}>
              {fps}fps · {Math.round((frame / durationInFrames) * 100)}%
            </div>
          </div>
        </div>
      </div>

      {/* 加载失败兜底：保证 Composition 依旧可渲染，不整体报错 */}
      {error ? (
        <AbsoluteFill
          style={{
            background: 'rgba(9,11,16,0.94)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 80,
            boxSizing: 'border-box',
          }}
        >
          <div style={{textAlign: 'center'}}>
            <div style={{fontSize: 30, color: '#FFFFFF', fontWeight: 700, letterSpacing: 2}}>
              高德地图加载失败
            </div>
            <div style={{fontFamily: MONO, fontSize: 15, color: 'rgba(255,255,255,0.6)', marginTop: 18, maxWidth: 900}}>
              {error}
            </div>
            <div style={{fontFamily: MONO, fontSize: 14, color: AMAP_ORANGE_BRIGHT, marginTop: 26}}>
              请检查 D:\ceshi\gaode.env 中的 WEB JS KEY / 安全密钥，以及 Key 的域名白名单
            </div>
          </div>
        </AbsoluteFill>
      ) : null}

      {/* 黑场 */}
      {blackout > 0 ? (
        <AbsoluteFill style={{background: '#000000', opacity: blackout, pointerEvents: 'none'}} />
      ) : null}
    </AbsoluteFill>
  );
};

/* 供 Root.tsx 使用的时长常量 */
export const TIANFU_SQUARE_FLYOVER_DURATION = FLYOVER.duration;
