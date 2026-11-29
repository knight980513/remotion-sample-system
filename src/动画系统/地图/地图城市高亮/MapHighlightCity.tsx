import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig, delayRender, continueRender } from "remotion";

import { staticFile } from 'remotion';
const chinaMapUrl = staticFile('china_county.svg');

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
  districtIds: string[];
}

const CITIES: CityConfig[] = [
  {
    name: "\u5317\u4eac\u5e02",
    title: "\u9996\u90fd \u00b7 \u653f\u6cbb\u6587\u5316\u4e2d\u5fc3",
    desc: "\u5168\u56fd\u653f\u6cbb\u4e2d\u5fc3\u3001\u6587\u5316\u4e2d\u5fc3\u3001\u56fd\u9645\u4ea4\u5f80\u4e2d\u5fc3",
    cx: 116.4, cy: -39.9,
    dwellStart: 60, dwellEnd: 125,
    districtIds: ["110101","110102","110105","110106","110107","110108","110109","110110","110111","110112","110113","110114","110115","110116","110117","110118","110119"],
  },
  {
    name: "\u4e0a\u6d77\u5e02",
    title: "\u7ecf\u6d4e\u4e2d\u5fc3 \u00b7 \u56fd\u9645\u5927\u90fd\u5e02",
    desc: "\u56fd\u9645\u7ecf\u6d4e\u3001\u91d1\u878d\u3001\u8d38\u6613\u3001\u822a\u8fd0\u4e2d\u5fc3",
    cx: 121.5, cy: -31.2,
    dwellStart: 160, dwellEnd: 230,
    districtIds: ["310101","310104","310105","310106","310107","310109","310110","310112","310113","310114","310115","310116","310117","310118","310120","310151"],
  },
  {
    name: "\u5e7f\u5dde\u5e02",
    title: "\u5e7f\u4e1c\u7701\u4f1a \u00b7 \u5357\u56fd\u660e\u73e0",
    desc: "\u7ca4\u6e2f\u6fb3\u5927\u6e7e\u533a\u6838\u5fc3\u5f15\u64ce",
    cx: 113.3, cy: -23.1,
    dwellStart: 265, dwellEnd: 335,
    districtIds: ["440103","440104","440105","440106","440112","440113","440114","440117","440118"],
  },
  {
    name: "\u6df1\u5733\u5e02",
    title: "\u7ecf\u6d4e\u7279\u533a \u00b7 \u79d1\u6280\u4e4b\u90fd",
    desc: "\u4e2d\u56fd\u7279\u8272\u793e\u4f1a\u4e3b\u4e49\u5148\u884c\u793a\u8303\u533a",
    cx: 114.1, cy: -22.5,
    dwellStart: 370, dwellEnd: 440,
    districtIds: ["440303","440304","440305","440306","440307","440308","440310","440311"],
  },
];

const ASPECT = 61.593315 / 49.726594;

const CAM_FRAMES =  [0,   35,  47,  60,  125, 135, 147, 160, 230, 240, 252, 265, 335, 345, 357, 370, 440, 450, 470];
const CAM_CX =       [103, 103, 116.4, 116.4, 116.4, 121.5, 121.5, 121.5, 121.5, 113.3, 113.3, 113.3, 113.3, 114.1, 114.1, 114.1, 114.1, 103, 103];
const CAM_CY =       [-35, -35, -39.9, -39.9, -39.9, -31.2, -31.2, -31.2, -31.2, -23.1, -23.1, -23.1, -23.1, -22.5, -22.5, -22.5, -22.5, -35, -35];
const CAM_ZOOM =     [60,  60,  18,   5,    5,    18,   5,    5,    5,    18,   5,    5,    5,    18,   5,    5,    5,    18,  60];

const CARD_WIDTH = 340;
const CARD_HEIGHT = 160;
const ARROW_H = 18;
const DOT_R = 6;

export const MapHighlightCity: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const [svgContent, setSvgContent] = useState("");

  useEffect(() => {
    const handle = delayRender();
    fetch(chinaMapUrl).then(r => r.text()).then(setSvgContent).then(() => continueRender(handle)).catch(() => continueRender(handle));
  }, []);

  const svgInner = useMemo(() => {
    if (!svgContent) return "";
    const doc = new DOMParser().parseFromString(svgContent, "image/svg+xml");
    const root = doc.querySelector("svg");
    return root ? root.innerHTML : "";
  }, [svgContent]);

  const pathData = useMemo(() => {
    if (!svgContent) return [];
    const doc = new DOMParser().parseFromString(svgContent, "image/svg+xml");
    const result: { id: string; d: string }[] = [];
    doc.querySelectorAll("path[id]").forEach(p => {
      result.push({ id: p.id, d: p.getAttribute("d") || "" });
    });
    return result;
  }, [svgContent]);

  const cx = interpolate(frame, CAM_FRAMES, CAM_CX, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cy = interpolate(frame, CAM_FRAMES, CAM_CY, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoom = interpolate(frame, CAM_FRAMES, CAM_ZOOM, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const vw = zoom * ASPECT;
  const vh = zoom;
  const vx = cx - vw / 2;
  const vy = cy - vh / 2;
  const viewBox = `${vx} ${vy} ${vw} ${vh}`;

  const highlightMap = useMemo(() => {
    const map: Record<string, number> = {};
    CITIES.forEach(city => {
      const progress = interpolate(
        frame,
        [city.dwellStart, city.dwellStart + 12, city.dwellEnd - 12, city.dwellEnd],
        [0, 1, 1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
      city.districtIds.forEach(id => { map[id] = progress; });
    });
    return map;
  }, [frame]);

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

  const cardOpacity = activeCity
    ? interpolate(frame, [activeCity.dwellStart - 8, activeCity.dwellStart + 18, activeCity.dwellEnd - 18, activeCity.dwellEnd + 8], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  const cardSlide = activeCity
    ? interpolate(frame, [activeCity.dwellStart - 8, activeCity.dwellStart + 20, activeCity.dwellEnd], [40, 0, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 40;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0f172a" }}>
      <div style={{ position: "relative", width, height, overflow: "hidden" }}>
        {/* Depth shadow layer */}
        <div style={{
          position: "absolute", inset: 0, zIndex: 0,
          background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.7) 100%)",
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
            {/* Base SVG layer */}
            <svg width={width} height={height} viewBox={viewBox} style={{ display: "block" }}>
              <g dangerouslySetInnerHTML={{ __html: svgInner }} />
            </svg>

            {/* Highlight overlay */}
            <svg
              width={width} height={height} viewBox={viewBox}
              style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}
            >
              <g fill="none" stroke="#38bdf8" strokeLinejoin="round" strokeLinecap="round">
                {pathData.map(p => {
                  const progress = highlightMap[p.id] ?? 0;
                  if (progress <= 0) return null;
                  return (
                    <path
                      key={p.id} d={p.d}
                      fill={`rgba(56, 189, 248, ${progress * 0.35})`}
                      strokeWidth={0.008}
                      style={{
                        filter: `drop-shadow(0 0 ${6 * progress}px rgba(56, 189, 248, 0.7))`,
                      }}
                    />
                  );
                })}
              </g>
            </svg>

            {/* City glow dots on map */}
            {CITIES.map((city, i) => {
              const isActive = activeCity === city;
              const dotProgress = isActive ? cardOpacity : 0;
              return (
                <div
                  key={city.name}
                  style={{
                    position: "absolute",
                    left: cityScreenPositions[i].sx - DOT_R,
                    top: cityScreenPositions[i].sy - DOT_R,
                    width: DOT_R * 2, height: DOT_R * 2,
                    pointerEvents: "none",
                    opacity: dotProgress > 0.01 ? dotProgress : 0,
                  }}
                >
                  {/* Outer glow ring */}
                  <div style={{
                    position: "absolute",
                    left: -8, top: -8, width: 28, height: 28,
                    borderRadius: "50%",
                    border: "2px solid rgba(56,189,248,0.6)",
                    animation: dotProgress > 0 ? "none" : undefined,
                    boxShadow: "0 0 20px rgba(56,189,248,0.4)",
                    transform: `scale(${1 + 0.3 * (1 - dotProgress)})`,
                  }} />
                  {/* Center dot */}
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
          }}>
            {/* Card body */}
            <div style={{
              width: CARD_WIDTH,
              padding: "20px 24px 16px",
              borderRadius: 14,
              background: "linear-gradient(135deg, rgba(30,41,59,0.96), rgba(15,23,42,0.96))",
              border: "1px solid rgba(56,189,248,0.25)",
              boxShadow: `
                0 0 40px rgba(56,189,248,0.08),
                0 20px 60px rgba(0,0,0,0.6)
              `,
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

            {/* Arrow pointing down to city center */}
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
        {/* 镜头从全国俯瞰推近北京（首次 zoom 60→5 大幅变焦俯冲） */}
        <音效 文件="01转场/whoosh-05.wav" 帧={35} 音量={0.3} />
        {/* 抵达北京：定位点亮 + 信息卡滑入落定（首次，后续三城不重复配） */}
        <音效 文件="02冲击/impact-01.wav" 帧={60} 音量={0.5} />
        {/* 首次城际转场：镜头拉起再俯冲上海（推开-拉回双段运动，后续两次转场不重复配） */}
        <音效 文件="01转场/whoosh-08.wav" 帧={125} 音量={0.35} />
        {/* 结尾从深圳拉回全国全景收束 */}
        <音效 文件="01转场/whoosh-04.wav" 帧={440} 音量={0.3} />
      </div>
    </AbsoluteFill>
  );
};
