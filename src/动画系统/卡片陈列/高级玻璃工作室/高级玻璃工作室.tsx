import { ThreeCanvas } from '@remotion/three';
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, staticFile, Audio, Sequence } from 'remotion';
import * as THREE from 'three';
import {
  RoundedBox,
  Center,
  Environment,
  MeshReflectorMaterial,
} from '@react-three/drei';
import { canUseWebGL } from './是否可用WebGL';

// 音效辅助组件：在指定全局帧播放音效库中的音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const VIDEOS = [
  staticFile('city_street_night_1_pexels_540p.mp4'),
  staticFile('city_street_day_1_pexels_540p.mp4'),
  staticFile('market_street_crowd_1_pexels_540p.mp4'),
];

const SEGMENT = 100;

function toAbsoluteUrl(path: string): string {
  try {
    return new URL(path, window.location.origin).href;
  } catch {
    return path;
  }
}

function useSafeVideoTexture(src: string): THREE.VideoTexture | null {
  const [tex, setTex] = useState<THREE.VideoTexture | null>(null);

  useEffect(() => {
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.loop = true;
    vid.muted = true;
    vid.playsInline = true;
    vid.src = toAbsoluteUrl(src);

    const onCanPlay = () => {
      vid.play().catch(() => {});
      const t = new THREE.VideoTexture(vid);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      setTex(t);
    };

    const onError = (e: Event) => {
      const el = e.target as HTMLVideoElement;
      console.error('Video error:', el.error?.message ?? 'unknown');
    };

    vid.addEventListener('canplay', onCanPlay);
    vid.addEventListener('error', onError);
    vid.load();

    return () => {
      vid.removeEventListener('canplay', onCanPlay);
      vid.removeEventListener('error', onError);
      vid.pause();
      vid.src = '';
    };
  }, [src]);

  return tex;
}

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const activeIndex = Math.min(Math.floor(frame / SEGMENT), VIDEOS.length - 1);
  const tex = useSafeVideoTexture(VIDEOS[activeIndex]);

  useEffect(() => {
    if (tex) tex.offset.y = -(frame / fps) * 0.15;
  }, [tex, frame, fps]);

  return (
    <>
      <ambientLight intensity={1.0} />
      <directionalLight position={[0, 4, 5]} intensity={0.32} />

        <Center position={[0, 0, 0]}>
          <group position={[0, 0, 0]} rotation={[0, 0.08, 0]}>
            <RoundedBox args={[9.5, 0.25, 3.5]} radius={0.02} smoothness={4}>
              <meshPhysicalMaterial
                transmission={0.95}
                roughness={0.05}
                thickness={1.5}
                ior={1.52}
                clearcoat={1}
                color="#f4f7fa"
              />
            </RoundedBox>
            <mesh position={[0, 0.13, 1.2]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[6, 0.5]} />
              <meshBasicMaterial color="black" transparent opacity={0.6} />
            </mesh>
          </group>

          <group position={[0, 3, 0]} rotation={[0, 0.08, 0]}>
            <RoundedBox args={[9.2, 9.3, 0.15]} radius={0.03} smoothness={4}>
              <meshPhysicalMaterial
                transmission={0.96}
                roughness={0.09}
                thickness={0.42}
                ior={1.45}
                clearcoat={0.32}
                clearcoatRoughness={0.24}
                color="#ffffff"
                envMapIntensity={0.42}
              />
            </RoundedBox>
            <mesh position={[0, 0, -0.01]}>
              <planeGeometry args={[8.9, 8.85]} />
              <meshBasicMaterial
                map={tex}
                color={tex ? 'white' : '#111'}
                toneMapped={false}
              />
            </mesh>
          </group>
        </Center>

        <mesh position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[50, 50]} />
          <MeshReflectorMaterial
            blur={[96, 48]}
            resolution={256}
            mixBlur={0.55}
            mixStrength={18}
            roughness={0.42}
            depthScale={0.4}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#eef2f6"
            metalness={0.08}
            mirror={0.22}
            distortion={0.06}
          />
        </mesh>

        <Environment preset="studio" background={false} environmentIntensity={0.35} />
    </>
  );
};

export const PremiumGlassStudio: React.FC = () => {
  const [webglOk, setWebglOk] = useState<boolean | null>(null);

  useEffect(() => {
    setWebglOk(canUseWebGL());
  }, []);

  if (webglOk === false) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#ffffff',
          color: '#94a3b8',
          fontFamily: 'system-ui, sans-serif',
          padding: 48,
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          lineHeight: 1.6,
        }}
      >
        <div style={{ maxWidth: 560 }}>
          <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 12, color: '#334155' }}>
            需要 WebGL
          </div>
          <div style={{ fontSize: 14 }}>本合成使用 Three.js，请开启浏览器硬件加速。</div>
        </div>
      </AbsoluteFill>
    );
  }

  if (webglOk === null) {
    return <AbsoluteFill style={{ backgroundColor: '#ffffff' }} />;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#ffffff' }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        dpr={[1, 1.5]}
        gl={{
          alpha: false,
          antialias: true,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        }}
        camera={{ position: [-1.8, 3, 7], fov: 55 }}
        onCreated={({ scene, camera }) => {
          scene.background = new THREE.Color('#ffffff');
          camera.lookAt(0, 2.2, 0);
        }}
      >
        <Scene />
      </ThreeCanvas>

      {/* 音效：玻璃幕墙材质开场定场（玻璃共振，避开 WebGL 探测首帧） */}
      <音效 文件="15材质/glass-01.wav" 帧={3} 音量={0.3} />
      {/* 音效：幕内视频源硬切（夜景→日景） */}
      <音效 文件="04点击/click-02.wav" 帧={100} 音量={0.25} />
      {/* 音效：幕内视频源切换（日景→人群街道） */}
      <音效 文件="04点击/click-05.wav" 帧={200} 音量={0.25} />
    </AbsoluteFill>
  );
};
