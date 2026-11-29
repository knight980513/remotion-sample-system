import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { CompanyCard } from './公司卡片';
import { FlowLines } from './流动线条';
import { WavingFlagBg } from './飘动旗帜背景';
import { TOP_COMPANIES, MAIN_COMPANY } from './常量';

// 音效辅助组件：按全局帧对齐播放音效库素材
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const CARD_CENTERS = [200, 560, 960, 1360, 1720];
const CARD_W = 260;
const MAIN_W = 480;

export const MainScene: React.FC = () => {
  const frame = useCurrentFrame();
  const cameraZ = interpolate(frame, [0, 150], [0, 100]);
  const sceneRotation = interpolate(frame, [0, 150], [25, 20]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#d6d6d6' }}>
      <WavingFlagBg />
      <div style={{ width: '100%', height: '100%', perspective: '1500px' }}>
        <div style={{ width: '100%', height: '100%', transformStyle: 'preserve-3d', transform: `rotateX(${sceneRotation}deg) translateZ(${cameraZ}px) translateY(-50px)` }}>
          {TOP_COMPANIES.map((c, i) => (
            <div key={c.name} style={{ position: 'absolute', top: 180, left: CARD_CENTERS[i] - CARD_W / 2, transformStyle: 'preserve-3d' }}>
              <CompanyCard name={c.name} cn={c.cn} delay={i * 5} />
            </div>
          ))}
          <FlowLines />
          <div style={{ position: 'absolute', top: 720, left: '50%', marginLeft: -MAIN_W / 2, transformStyle: 'preserve-3d' }}>
            <CompanyCard name={MAIN_COMPANY.name} cn={MAIN_COMPANY.cn} delay={75} isMain />
          </div>
        </div>
      </div>
      {/* 音效：顶部企业卡片弹簧弹入过冲峰值（第一张 delay=0 约帧7落位，代表 0-20 帧整组级联，只配首次） */}
      <音效 文件="03弹跳/pop-01.wav" 帧={7} 音量={0.35} />
      {/* 音效：主企业大卡弹入落位定场（delay=75，约帧84到达峰值） */}
      <音效 文件="02冲击/impact-01.wav" 帧={84} 音量={0.5} />
    </AbsoluteFill>
  );
};
