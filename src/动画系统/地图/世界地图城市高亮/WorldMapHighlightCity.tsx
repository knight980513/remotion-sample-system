import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig, delayRender, continueRender } from "remotion";

import { staticFile } from 'remotion';
const worldMapUrl = staticFile('world.svg');

/** 音效辅助：在指定全局帧播放音效库中的一个音效（不参与布局，不影响画面） */
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

interface CityConfig {
  name: string;
  title: string;
  desc: string;
  cx: number;
  cy: number;
  dwellStart: number;
  dwellEnd: number;
}

const CITIES: CityConfig[] = [
  {
    name: "Singapore",
    title: "Southeast Asia Hub",
    desc: "Global financial center & maritime gateway",
    cx: 103.8, cy: -1.3,
    dwellStart: 60, dwellEnd: 100,
  },
  {
    name: "South Tibet",
    title: "Zangnan \u00b7 China's Territory",
    desc: "Located south of the Himalayas, historically part of China's Tibet region. Covers approx 90,000 sq km.",
    cx: 93.0, cy: -27.0,
    dwellStart: 125, dwellEnd: 165,
  },
  {
    name: "Aksai Chin",
    title: "Aksayqin \u00b7 China's Territory",
    desc: "High-altitude cold desert in the Kunlun Mountains. Under Chinese administration since 1950, part of Xinjiang/Tibet.",
    cx: 79.0, cy: -35.0,
    dwellStart: 190, dwellEnd: 230,
  },
  {
    name: "Dubai",
    title: "Middle East Metropolis",
    desc: "Business hub & city of innovation",
    cx: 55.3, cy: -25.2,
    dwellStart: 255, dwellEnd: 305,
  },
  {
    name: "London",
    title: "European Financial Capital",
    desc: "Global city & cultural melting pot",
    cx: -0.1, cy: -51.5,
    dwellStart: 325, dwellEnd: 375,
  },
  {
    name: "New York",
    title: "The Big Apple",
    desc: "Global economic & cultural powerhouse",
    cx: -74.0, cy: -40.7,
    dwellStart: 395, dwellEnd: 445,
  },
  {
    name: "Tokyo",
    title: "East Asian Powerhouse",
    desc: "Technology & innovation leader",
    cx: 139.7, cy: -35.7,
    dwellStart: 465, dwellEnd: 515,
  },
  {
    name: "Sydney",
    title: "Oceania Gateway",
    desc: "Harbour city & cultural melting pot",
    cx: 151.2, cy: 33.9,
    dwellStart: 535, dwellEnd: 585,
  },
];

const ASPECT = 360 / 143.106039;

const CAM_FRAMES = [0, 35, 45, 60, 100, 110, 125, 165, 175, 190, 230, 240, 255, 305, 310, 325, 375, 380, 395, 445, 450, 465, 515, 520, 535, 585, 595, 630, 660];
const CAM_CX =     [0, 0, 103.8, 103.8, 103.8, 93.0, 93.0, 93.0, 79.0, 79.0, 79.0, 55.3, 55.3, 55.3, -0.1, -0.1, -0.1, -74.0, -74.0, -74.0, 139.7, 139.7, 139.7, 151.2, 151.2, 151.2, 75, 0, 0];
const CAM_CY =     [-12, -12, -1.3, -1.3, -1.3, -27.0, -27.0, -27.0, -35.0, -35.0, -35.0, -25.2, -25.2, -25.2, -51.5, -51.5, -51.5, -40.7, -40.7, -40.7, -35.7, -35.7, -35.7, 33.9, 33.9, 33.9, -10, -12, -12];
const CAM_ZOOM =   [143, 143, 20, 8, 8, 20, 8, 8, 20, 8, 8, 20, 8, 8, 20, 8, 8, 20, 8, 8, 20, 8, 8, 20, 8, 8, 30, 143, 143];

const CARD_WIDTH = 340;
const CARD_HEIGHT = 160;
const ARROW_H = 18;
const DOT_R = 6;

export const WorldMapHighlightCity: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const [svgContent, setSvgContent] = useState("");

  useEffect(() => {
    const handle = delayRender();
    fetch(worldMapUrl).then(r => r.text()).then(setSvgContent).then(() => continueRender(handle)).catch(() => continueRender(handle));
  }, []);

  const svgInner = useMemo(() => {
    if (!svgContent) return "";
    const doc = new DOMParser().parseFromString(svgContent, "image/svg+xml");
    const root = doc.querySelector("svg");
    return root ? root.innerHTML : "";
  }, [svgContent]);

  const cx = interpolate(frame, CAM_FRAMES, CAM_CX, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cy = interpolate(frame, CAM_FRAMES, CAM_CY, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoom = interpolate(frame, CAM_FRAMES, CAM_ZOOM, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const vw = zoom * ASPECT;
  const vh = zoom;
  const vx = cx - vw / 2;
  const vy = cy - vh / 2;
  const viewBox = `${vx} ${vy} ${vw} ${vh}`;

  const activeCity = CITIES.reduce<CityConfig | null>((found, c) => {
    if (frame >= c.dwellStart - 8 && frame <= c.dwellEnd + 8) return c;
    return found;
  }, null);

  const activeIdx = activeCity ? CITIES.indexOf(activeCity) : -1;

  const cityScreenPositions = useMemo(() => {
    return CITIES.map(c => ({
      sx: ((c.cx - vx) / vw) * width,
      sy: ((c.cy - vy) / vh) * height,
    }));
  }, [vx, vy, vw, vh, width, height]);

  const activeScreen = activeIdx >= 0 ? cityScreenPositions[activeIdx] : null;

  const fadeIn = 5;
  const fadeOut = 5;
  const cardOpacity = activeCity
    ? interpolate(frame, [activeCity.dwellStart - fadeIn, activeCity.dwellStart + 8, activeCity.dwellEnd - 8, activeCity.dwellEnd + fadeOut], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  const cardSlide = activeCity
    ? interpolate(frame, [activeCity.dwellStart - fadeIn, activeCity.dwellStart + 12, activeCity.dwellEnd], [30, 0, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 30;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0f172a" }}>
      <div style={{ position: "relative", width, height, overflow: "hidden" }}>
        {/* Depth shadow layer */}
        <div style={{
          position: "absolute", inset: 0, zIndex: 2,
          background: "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.7) 100%)",
          pointerEvents: "none",
        }} />

        {/* Map with 3D perspective */}
        <div style={{
          position: "relative", width, height,
          perspective: "1000px",
        }}>
          <div style={{
            transform: "rotateX(6deg) scale(1.02)",
            transformOrigin: "center center",
          }}>
            <svg width={width} height={height} viewBox={viewBox} style={{ display: "block" }}>
              <g dangerouslySetInnerHTML={{ __html: svgInner }} />
            </svg>

            {/* City glow dots on map */}
            {CITIES.map((city, i) => {
              const isActive = activeCity === city;
              const dp = isActive ? cardOpacity : 0;
              return (
                <div
                  key={city.name}
                  style={{
                    position: "absolute",
                    left: cityScreenPositions[i].sx - DOT_R,
                    top: cityScreenPositions[i].sy - DOT_R,
                    width: DOT_R * 2, height: DOT_R * 2,
                    pointerEvents: "none",
                    opacity: dp > 0.01 ? dp : 0,
                  }}
                >
                  <div style={{
                    position: "absolute",
                    left: -8, top: -8, width: 28, height: 28,
                    borderRadius: "50%",
                    border: "2px solid rgba(56,189,248,0.6)",
                    boxShadow: "0 0 20px rgba(56,189,248,0.4)",
                    transform: `scale(${1 + 0.3 * (1 - dp)})`,
                  }} />
                  <div style={{
                    position: "absolute",
                    left: 2, top: 2, width: 8, height: 8,
                    borderRadius: "50%",
                    backgroundColor: "#38bdf8",
                    boxShadow: "0 0 12px rgba(56,189,248,0.9)",
                  }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* City info card (screen space) */}
        {activeCity && activeScreen && (
          <div style={{
            position: "absolute",
            left: activeScreen.sx,
            top: activeScreen.sy - CARD_HEIGHT - ARROW_H - 24 - cardSlide,
            transform: "translateX(-50%)",
            opacity: cardOpacity,
            pointerEvents: "none",
            zIndex: 3,
          }}>
            <div style={{
              width: CARD_WIDTH,
              padding: "20px 24px 16px",
              borderRadius: 14,
              background: "linear-gradient(135deg, rgba(30,41,59,0.96), rgba(15,23,42,0.96))",
              border: "1px solid rgba(56,189,248,0.25)",
              boxShadow: `0 0 40px rgba(56,189,248,0.08), 0 20px 60px rgba(0,0,0,0.6)`,
              backdropFilter: "blur(16px)",
              transform: "perspective(600px) rotateX(-2deg)",
              transformOrigin: "bottom center",
            }}>
              <div style={{
                fontSize: 36, fontWeight: 700, color: "#ffffff",
                textShadow: "0 0 20px rgba(56,189,248,0.5)",
                letterSpacing: 3, marginBottom: 2,
              }}>
                {activeCity.name}
              </div>
              <div style={{
                fontSize: 17, color: "#38bdf8", letterSpacing: 1.5,
                fontWeight: 500, marginBottom: 8,
              }}>
                {activeCity.title}
              </div>
              <div style={{
                width: "60%", height: 1,
                background: "linear-gradient(90deg, rgba(56,189,248,0.6), transparent)",
                marginBottom: 8,
              }} />
              <div style={{
                fontSize: 13, color: "#94a3b8", lineHeight: 1.5,
                letterSpacing: 0.5,
              }}>
                {activeCity.desc}
              </div>
            </div>

            <div style={{
              width: 0, height: 0,
              margin: "0 auto",
              borderLeft: "10px solid transparent",
              borderRight: "10px solid transparent",
              borderTop: `${ARROW_H}px solid rgba(56,189,248,0.5)`,
              filter: "drop-shadow(0 2px 4px rgba(56,189,248,0.3))",
            }} />
          </div>
        )}

        {/* —— 音效层（只对应明确物理事件） —— */}
        {/* 镜头从全球俯瞰推近新加坡（首次 zoom 143→8 大幅变焦俯冲） */}
        <音效 文件="01转场/whoosh-05.wav" 帧={35} 音量={0.3} />
        {/* 抵达新加坡：定位点亮 + 信息卡滑入落定（首次，后续七城不重复配） */}
        <音效 文件="02冲击/impact-01.wav" 帧={60} 音量={0.5} />
        {/* 首次城际转场：镜头拉起再俯冲藏南（推开-拉回双段运动，其余城际转场不重复配） */}
        <音效 文件="01转场/whoosh-08.wav" 帧={100} 音量={0.35} />
        {/* 跨洲远距转场：迪拜→伦敦（节奏中点的大板块推移） */}
        <音效 文件="01转场/whoosh-02.wav" 帧={305} 音量={0.3} />
        {/* 结尾从悉尼拉回全球全景收束 */}
        <音效 文件="01转场/whoosh-04.wav" 帧={585} 音量={0.3} />
      </div>
    </AbsoluteFill>
  );
};
