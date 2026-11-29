import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { 本地字体 } from "../../字体/本地字体";

/**
 * 文字展现库 —— 高端文字入场动效合集（米白墨迹网格底）
 *
 * 幕表（30fps / 2622帧 / 87.4s，23 幕 + 底部索引条 + 左上效果角标）：
 *   00 开场复刻  f0     失焦砸落标题 + 问号 + 毛笔打字机 + 橙色斑驳字（原片复刻）
 *   01 滚筒旋入  f150   整段文字绕 X 轴 3D 翻滚入画，柱面明暗 + 落地投影
 *   02 焦点扫描  f262   全行虚焦，对焦点从左往右扫过，逐字归焦
 *   03 墨迹落纸  f374   毛笔字大缩放砸落，有机错峰，湿墨落定
 *   04 铅字冲压  f486   整行高空砸落 + 落地镜头微震 + 墨痕印象
 *   05 字符解码  f598   乱码字符滚动刷新，从左到右逐位还原
 *   06 斜切揭示  f710   斜切字块连同引导墨条横扫入画，基线随收
 *   07 数字滚轮  f822   ¥200 数字滚轮多柱错峰滚动落位
 *   08 填充显影  f934   描边字距收缩，墨色填充从左到右显影
 *   09 纵深飞行  f1046  逐字从画框深处沿 Z 轴飞抵焦平面
 *   10 镜面升起  f1158  文字自地平线下升起，倒影同步沉入镜面
 *   11 碎片合体  f1270  整行横切四条碎片，左右错位滑回合体
 *   12 色差收敛  f1382  黄绿/绯红双色重影向中线收敛合成墨色
 *   13 侧轴翻转  f1494  逐字绕 Y 轴侧翻入画，与滚筒形成轴向对照
 *   14 重力堆落  f1606  逐字重力坠落 + 落地压扁 + 墨点尘埃迸溅
 *   15 扫描显形  f1718  扫描线自上而下，线下描边骨架、线上墨体显形
 *   16 墨幕推进  f1830  巨型墨幕斜向推过画面，字迹沿幕尾显现
 *   17 弹性展宽  f1942  逐字从竖向细缝弹性撑开至正常字宽
 *   18 墨滴成字  f2054  墨滴坠落溅开，字迹自溅点涌生成形
 *   19 对焦锁定  f2166  相机对焦框从四周收拢锁定，文字同步归焦
 *   20 星轨归位  f2278  逐字沿弧线轨道自散落位飞回成行
 *   21 棱镜扫描  f2390  玻璃亮带横扫，带内字迹折射错位
 *   22 旌旗展开  f2502  字列随风浪起伏展开，波动渐息落定
 *
 * 规约：全帧驱动无 CSS animation；伪随机种子确定性；音效 26 种合成素材（public/素材/文字展现库/），按各幕运动性格专属配置
 */

export const 视频配置 = {
  id: "文字展现库",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 2622,
} as const;

const 衬线体 = 本地字体("Noto Serif SC", "fonts/NotoSerifSC-900.woff2", { weight: "900", format: "woff2" });

const FONT_CSS = [
  ["Ma Shan Zheng", "fonts/MaShanZheng-Regular.ttf"],
  ["ZCOOL QingKe HuangYou", "fonts/ZCOOLQingKeHuangYou-Regular.ttf"],
]
  .map(
    ([name, file]) =>
      `@font-face{font-family:"${name}";src:url("${staticFile(file)}") format("truetype");font-display:swap}`,
  )
  .join("");

const 毛笔体 = '"Ma Shan Zheng", "Kaiti SC", "STKaiti", serif';
const 黄油体 = '"ZCOOL QingKe HuangYou", "Microsoft YaHei", sans-serif';

/* 米白墨迹配色 */
const 纸底 = "#F3EEE2";
const 墨色 = "#211E18";
const 网格灰 = "96,90,78";
const 黄绿 = "128,154,40";
const 绯红 = "204,72,88";

/* 幕表：与底部索引条一一对应 */
const 幕表 = [
  { 起: 0, 止: 150 },
  { 起: 150, 止: 262 },
  { 起: 262, 止: 374 },
  { 起: 374, 止: 486 },
  { 起: 486, 止: 598 },
  { 起: 598, 止: 710 },
  { 起: 710, 止: 822 },
  { 起: 822, 止: 934 },
  { 起: 934, 止: 1046 },
  { 起: 1046, 止: 1158 },
  { 起: 1158, 止: 1270 },
  { 起: 1270, 止: 1382 },
  { 起: 1382, 止: 1494 },
  { 起: 1494, 止: 1606 },
  { 起: 1606, 止: 1718 },
  { 起: 1718, 止: 1830 },
  { 起: 1830, 止: 1942 },
  { 起: 1942, 止: 2054 },
  { 起: 2054, 止: 2166 },
  { 起: 2166, 止: 2278 },
  { 起: 2278, 止: 2390 },
  { 起: 2390, 止: 2502 },
  { 起: 2502, 止: 2614 },
];

/* 确定性伪随机（禁 Math.random，保证逐帧渲染一致） */
const 伪随机 = (种子: number): number => {
  let t = 种子 + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const 双边钳制 = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/* 各幕统一退场曲线 */
const 退场量 = (frame: number, 止点: number, 时长 = 14) =>
  interpolate(frame, [止点 - 时长, 止点 - 2], [0, 1], {
    ...双边钳制,
    easing: Easing.in(Easing.quad),
  });

/* ============ 音效层：Sequence 对齐帧位的合成音效 ============ */

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={45} layout="none">
    <Audio src={staticFile(`素材/文字展现库/${文件}`)} volume={音量} />
  </Sequence>
);

/* ============ 背景：米白纸底 + 暖灰网格 + 黄绿/绯红彩色线簇（呼吸脉冲） ============ */

const 格宽 = 80;
const 格高 = 58;
const 竖线数 = Math.ceil(1920 / 格宽) + 1;
const 横线数 = Math.ceil(1080 / 格高) + 1;

type 彩线 = { 方向: "竖" | "横"; 序号: number; 色: string; 亮: number };

const 彩色线: 彩线[] = [
  ...[12, 14, 16, 18, 20, 22].map((序号, i) => ({
    方向: "竖" as const,
    序号,
    色: 黄绿,
    亮: i % 2 === 0 ? 0.4 : 0.22,
  })),
  { 方向: "横", 序号: 3, 色: 黄绿, 亮: 0.2 },
  ...[4, 6, 8].map((序号, i) => ({
    方向: "竖" as const,
    序号,
    色: 绯红,
    亮: i === 1 ? 0.36 : 0.18,
  })),
  ...[6, 8, 10, 12].map((序号, i) => ({
    方向: "横" as const,
    序号,
    色: 绯红,
    亮: i % 2 === 0 ? 0.26 : 0.14,
  })),
];

const 网格背景: React.FC = () => {
  const frame = useCurrentFrame();
  const 呼吸 = (种子: number) => 0.72 + 0.28 * Math.sin((frame / 80) * Math.PI * 2 + 伪随机(种子) * Math.PI * 2);

  const 基线 = (方向: "竖" | "横", 序号: number) => {
    const 每 = 方向 === "竖" ? 格宽 : 格高;
    const 主线 = 序号 % 4 === 0;
    const 基础亮 = (主线 ? 0.22 : 0.11) + 伪随机(方向 === "竖" ? 序号 * 31 + 7 : 序号 * 17 + 3) * 0.06;
    return {
      位置: 序号 * 每,
      亮度: 基础亮 * 呼吸(序号 * 13 + (方向 === "竖" ? 0 : 97)),
    };
  };

  return (
    <AbsoluteFill>
      {Array.from({ length: 竖线数 }).map((_, i) => {
        const { 位置, 亮度 } = 基线("竖", i);
        return (
          <div
            key={`v${i}`}
            style={{
              position: "absolute",
              left: 位置,
              top: 0,
              width: 1,
              height: "100%",
              background: `rgba(${网格灰},${亮度})`,
            }}
          />
        );
      })}
      {Array.from({ length: 横线数 }).map((_, j) => {
        const { 位置, 亮度 } = 基线("横", j);
        return (
          <div
            key={`h${j}`}
            style={{
              position: "absolute",
              left: 0,
              top: 位置,
              width: "100%",
              height: 1,
              background: `rgba(${网格灰},${亮度})`,
            }}
          />
        );
      })}
      {彩色线.map((线, k) => {
        const 竖 = 线.方向 === "竖";
        const 亮度 = 线.亮 * 呼吸(k * 29 + 11);
        return (
          <div
            key={`c${k}`}
            style={{
              position: "absolute",
              left: 竖 ? 线.序号 * 格宽 : 0,
              top: 竖 ? 0 : 线.序号 * 格高,
              width: 竖 ? 2 : "100%",
              height: 竖 ? "100%" : 2,
              background: `rgba(${线.色},${亮度})`,
              boxShadow: `0 0 8px rgba(${线.色},${亮度 * 0.45})`,
            }}
          />
        );
      })}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 74% 64% at 50% 46%, rgba(0,0,0,0) 55%, rgba(151,128,90,0.26) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/* ============ 左上效果角标 + 底部幕索引条 ============ */

const 效果标签: React.FC<{ 序号: string; 中文名: string; 英文名: string; 起点: number; 止点: number }> = ({
  序号,
  中文名,
  英文名,
  起点,
  止点,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 || frame > 止点) return null;
  const 入 = interpolate(frame, [起点, 起点 + 8], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 出 = 退场量(frame, 止点);
  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        top: 56,
        opacity: 入 * (1 - 出),
        transform: `translateY(${(1 - 入) * -16}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
        <span style={{ fontFamily: 黄油体, fontSize: 42, color: 墨色, lineHeight: 1 }}>{序号}</span>
        <span style={{ width: 46, height: 2, background: "rgba(33,30,24,0.6)" }} />
        <span style={{ fontFamily: 衬线体, fontWeight: 700, fontSize: 27, color: "rgba(33,30,24,0.78)" }}>
          {中文名}
        </span>
      </div>
      <div style={{ marginTop: 10, fontFamily: 衬线体, fontSize: 15, letterSpacing: 5, color: "rgba(33,30,24,0.42)" }}>
        {英文名}
      </div>
    </div>
  );
};

const 幕索引条: React.FC = () => {
  const frame = useCurrentFrame();
  const 当前 = 幕表.findIndex((幕) => frame >= 幕.起 && frame < 幕.止);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 42,
        display: "flex",
        justifyContent: "center",
        gap: 12,
      }}
    >
      {幕表.map((幕, i) => (
        <div
          key={i}
          style={{
            width: 52,
            height: 4,
            borderRadius: 2,
            background: i === 当前 ? "rgba(33,30,24,0.8)" : "rgba(33,30,24,0.13)",
          }}
        />
      ))}
    </div>
  );
};

/* ================================================================
   第 00 幕 · 开场复刻组件（失焦标题 / 问号 / 打字机 / 斑驳字）
   ================================================================ */

const 失焦标题: React.FC<{
  文本: string;
  字号: number;
  顶: number;
  起点: number;
  出场?: number;
  残影?: boolean;
}> = ({ 文本, 字号, 顶, 起点, 出场, 残影 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const 落 = spring({
    frame: frame - 起点,
    fps,
    config: { damping: 13, stiffness: 120, mass: 0.9 },
  });
  const 对焦 = interpolate(frame, [起点, 起点 + 22], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 透明 = interpolate(frame, [起点 + 1, 起点 + 9], [0, 1], 双边钳制);
  let 模糊 = (1 - 对焦) * 30;
  let 缩放 = 1.26 - 落 * 0.26;
  let 位移 = (1 - 落) * 58;
  if (出场 !== undefined) {
    const 退 = interpolate(frame, [出场, 出场 + 13], [0, 1], {
      ...双边钳制,
      easing: Easing.in(Easing.cubic),
    });
    模糊 += 退 * 22;
    位移 -= 退 * 30;
    缩放 = 1 + 退 * 0.07;
  }
  const 最终透明 =
    出场 !== undefined ? 透明 * (1 - interpolate(frame, [出场, 出场 + 12], [0, 1], 双边钳制)) : 透明;
  const 残影层 = 残影
    ? [
        { 偏移: 22, 透明度: 0.3, 加糊: 10 },
        { 偏移: 46, 透明度: 0.18, 加糊: 20 },
        { 偏移: 72, 透明度: 0.1, 加糊: 30 },
      ].map((层, k) => (
        <div
          key={`g${k}`}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 顶 - 字号 / 2 + 层.偏移 * (1 - 对焦),
            textAlign: "center",
            fontFamily: 衬线体,
            fontSize: 字号,
            fontWeight: 900,
            color: 墨色,
            lineHeight: 1,
            whiteSpace: "nowrap",
            opacity: 层.透明度 * (1 - 对焦) * 最终透明,
            filter: `blur(${模糊 + 层.加糊}px)`,
          }}
        >
          {文本}
        </div>
      ))
    : null;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {残影层}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          textAlign: "center",
          fontFamily: 衬线体,
          fontSize: 字号,
          fontWeight: 900,
          color: 墨色,
          lineHeight: 1,
          whiteSpace: "nowrap",
          filter: `blur(${Math.max(0, 模糊)}px)`,
          opacity: 最终透明,
          transform: `scale(${缩放}) translateY(${位移}px)`,
        }}
      >
        {文本}
      </div>
    </div>
  );
};

const 问号: React.FC<{
  中心x: number;
  中心y: number;
  字号: number;
  旋转: number;
  起点: number;
}> = ({ 中心x, 中心y, 字号, 旋转, 起点 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const 弹 = spring({
    frame: frame - 起点,
    fps,
    config: { damping: 9, stiffness: 140, mass: 0.85 },
  });
  const 甩向 = 伪随机(起点 * 7) > 0.5 ? 1 : -1;
  const 摆 = Math.sin((frame / 46) * Math.PI * 2 + 伪随机(起点) * 6) * 1.4;
  return (
    <div
      style={{
        position: "absolute",
        left: 中心x,
        top: 中心y,
        transform: `translate(-50%,-50%) rotate(${旋转 + 甩向 * (1 - 弹) * 42 + 摆}deg) scale(${弹})`,
        opacity: Math.min(1, 弹 * 2.4),
        fontFamily: 毛笔体,
        fontSize: 字号,
        fontWeight: 700,
        color: "#F0AF1C",
        WebkitTextStroke: "2px rgba(122,74,0,0.4)",
        textShadow: "5px 7px 0 rgba(96,72,30,0.28)",
        lineHeight: 1,
      }}
    >
      ?
    </div>
  );
};

const 毛笔打字机: React.FC<{
  文本: string;
  起点: number;
  间隔: number;
  左: number;
  顶: number;
  字号: number;
  出场?: number;
}> = ({ 文本, 起点, 间隔, 左, 顶, 字号, 出场 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const 字 = Array.from(文本);
  const 整体透明 =
    出场 !== undefined ? 1 - interpolate(frame, [出场, 出场 + 11], [0, 1], 双边钳制) : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: 左,
        top: 顶,
        height: 字号 * 1.25,
        display: "flex",
        alignItems: "center",
        transform: "skewX(-6deg)",
        opacity: 整体透明,
      }}
    >
      {字.map((单字, i) => {
        const 出现帧 = 起点 + Math.round(i * 间隔);
        if (frame < 出现帧) return null;
        const 跳 = spring({
          frame: frame - 出现帧,
          fps,
          config: { damping: 8, stiffness: 210, mass: 0.6 },
        });
        const 闪块 = interpolate(frame, [出现帧, 出现帧 + 12], [0.8, 0], 双边钳制);
        const 甩角 = (伪随机(i * 13 + 3) - 0.5) * 14;
        return (
          <span key={i} style={{ position: "relative", display: "inline-block" }}>
            <span
              style={{
                position: "absolute",
                inset: "6% 2%",
                background: 墨色,
                opacity: 闪块,
              }}
            />
            <span
              style={{
                position: "relative",
                fontFamily: 毛笔体,
                fontSize: 字号,
                fontWeight: 700,
                color: 墨色,
                WebkitTextStroke: "2.5px " + 墨色,
                lineHeight: 1,
                display: "inline-block",
                transform: `scale(${1.8 - 跳 * 0.8}) rotate(${甩角 * (1 - 跳)}deg)`,
              }}
            >
              {单字}
            </span>
          </span>
        );
      })}
      {frame >= 起点 && (
        <span
          style={{
            display: "inline-block",
            width: 字号 * 0.42,
            height: 字号 * 1.02,
            marginLeft: 字号 * 0.16,
            background: 墨色,
            opacity:
              interpolate(frame, [起点, 起点 + 6], [0, 0.85], 双边钳制) *
              (0.62 + 0.28 * Math.sin((frame / 22) * Math.PI * 2)),
          }}
        />
      )}
    </div>
  );
};

const 斑驳字: React.FC<{ 文本: string; 字号: number; 顶: number; 起点: number }> = ({
  文本,
  字号,
  顶,
  起点,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const 弹 = spring({
    frame: frame - 起点,
    fps,
    config: { damping: 7.5, stiffness: 130, mass: 0.8 },
  });
  const 归焦 = interpolate(frame, [起点, 起点 + 14], [14, 0], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 斑点 = Array.from({ length: 11 })
    .map((_, i) => {
      const x = 8 + 伪随机(i * 71 + 5) * 84;
      const y = 12 + 伪随机(i * 53 + 19) * 76;
      const r = 2.2 + 伪随机(i * 37 + 41) * 3.4;
      return `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgba(150,66,0,0.5) 0%, rgba(150,66,0,0.5) ${r.toFixed(1)}%, rgba(150,66,0,0) ${(r + 0.6).toFixed(1)}%)`;
    })
    .join(",");
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 顶 - 字号 / 2,
        textAlign: "center",
        fontFamily: 黄油体,
        fontSize: 字号,
        lineHeight: 1,
        whiteSpace: "nowrap",
        transform: `rotate(${-7 + 弹 * 5}deg) scale(${0.4 + 弹 * 0.6})`,
        opacity: Math.min(1, 弹 * 2.4),
        filter: `blur(${归焦}px) drop-shadow(0 6px 18px rgba(214,126,32,0.32))`,
        backgroundImage: `${斑点},linear-gradient(#E8821E,#E8821E)`,
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }}
    >
      {文本}
    </div>
  );
};

/* ============ 01 滚筒旋入：整段文字作为一个刚体绕 X 轴 3D 翻滚入画（柱面明暗 + 落地投影） ============ */

const 滚筒字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 滚 = interpolate(frame, [起点 + 4, 起点 + 38], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 角度 = -324 * (1 - 滚); // 绕 X 轴整段滚近一圈入画
  const 面向 = Math.cos((角度 * Math.PI) / 180);
  const 背光 = ((1 - 面向) / 2) * 0.78; // 转到背面时整体压暗成剪影
  const 行高 = 字号 * 1.12;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: 1 - 退,
        filter: `blur(${退 * 12}px)`,
        transform: `translateY(${-退 * 42}px)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 行高 / 2,
          textAlign: "center",
          perspective: 1000,
        }}
      >
        <div
          style={{
            position: "relative",
            display: "inline-block",
            transform: `rotateX(${角度}deg) translateY(${(1 - 滚) * 24}px) scale(${1.06 - 滚 * 0.06})`,
            transformStyle: "preserve-3d",
          }}
        >
          <div
            style={{
              fontFamily: 衬线体,
              fontWeight: 900,
              fontSize: 字号,
              color: 墨色,
              lineHeight: 1.1,
              whiteSpace: "nowrap",
            }}
          >
            {文本}
          </div>
          {/* 柱面明暗层：随翻滚角度压暗背向面 */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: "linear-gradient(0deg, rgba(24,21,16,0.96), rgba(24,21,16,0.96))",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              opacity: 背光,
            }}
          >
            {文本}
          </div>
        </div>
      </div>
      {/* 落地投影：随滚落压实 */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 顶 + 行高 / 2 + 16,
          width: 680,
          height: 28,
          marginLeft: -340,
          borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(33,30,24,0.38), rgba(33,30,24,0) 72%)",
          opacity: 滚 * 0.85,
          filter: "blur(5px)",
          transform: `scale(${0.55 + 滚 * 0.45}, 1)`,
        }}
      />
    </div>
  );
};

/* ============ 02 焦点扫描：全行虚焦，对焦点左→右扫过逐字归焦 ============ */

const 焦点扫描字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 14}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const 对焦帧 = 起点 + 6 + i * 2.6 + (伪随机(i * 29 + 1) - 0.5) * 3;
          const t = interpolate(frame, [对焦帧, 对焦帧 + 9], [0, 1], {
            ...双边钳制,
            easing: Easing.out(Easing.cubic),
          });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                opacity: 0.28 + t * 0.72,
                filter: `blur(${(1 - t) * 12}px)`,
                transform: `scale(${1.07 - t * 0.07}) translateY(${(1 - t) * 7}px)`,
              }}
            >
              {单字}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 03 墨迹落纸：大缩放湿墨砸落，有机错峰，微旋落定 ============ */

const 墨迹字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: 1 - 退,
        filter: `blur(${退 * 12}px)`,
        transform: `scale(${1 + 退 * 0.03})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          fontFamily: 毛笔体,
          fontWeight: 700,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const 出现帧 = 起点 + 5 + i * 2.4 + 伪随机(i * 53 + 2) * 4;
          if (frame < 出现帧) return <span key={i} style={{ display: "inline-block" }} />;
          const t = spring({
            frame: frame - 出现帧,
            fps,
            config: { damping: 11, stiffness: 150, mass: 0.7 },
          });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                transform: `scale(${2.05 - t * 1.05}) rotate(${(伪随机(i * 17 + 9) - 0.5) * 8 * (1 - t)}deg)`,
                filter: `blur(${(1 - t) * 15}px)`,
                opacity: Math.min(1, t * 2),
              }}
            >
              {单字}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 04 铅字冲压：整行高空砸落 + 落地镜头微震 + 墨痕印象 ============ */

const 冲压字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 落 = spring({
    frame: frame - (起点 + 2),
    fps,
    config: { damping: 12, stiffness: 190, mass: 1.15 },
  });
  const 落地帧 = 起点 + 11;
  const 震 = frame >= 落地帧 ? Math.exp(-(frame - 落地帧) * 0.33) * Math.sin((frame - 落地帧) * 2.1) * 7 : 0;
  const 压扁 = interpolate(frame, [落地帧, 落地帧 + 12], [0.93, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 印象透明 = interpolate(frame, [落地帧, 落地帧 + 22], [0.45, 0], 双边钳制);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 10}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          textAlign: "center",
          transform: `translate(${震}px, ${震 * 0.6}px)`,
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {/* 墨痕印象层 */}
        <div
          style={{
            position: "absolute",
            left: 5,
            top: 7,
            width: "100%",
            color: "rgba(33,30,24,0.35)",
            opacity: 印象透明,
          }}
        >
          {文本}
        </div>
        <div
          style={{
            transform: `translateY(${(1 - 落) * -540}px) scale(1, ${压扁})`,
            transformOrigin: "50% 100%",
            opacity: interpolate(frame, [起点 + 2, 起点 + 5], [0, 1], 双边钳制),
          }}
        >
          {文本}
        </div>
      </div>
    </div>
  );
};

/* ============ 05 字符解码：乱码刷新滚动，左→右逐位还原 + 头位下划标 ============ */

const 解码字表 = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@§※+×";

const 解码字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  const 刻 = Math.floor((frame - 起点) / 2);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 12}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const 还原帧 = 起点 + 6 + i * 2.5;
          const 已还原 = frame >= 还原帧;
          const 弹 = spring({
            frame: frame - 还原帧,
            fps,
            config: { damping: 10, stiffness: 240, mass: 0.5 },
          });
          const 乱码字 = 解码字表[Math.floor(伪随机(i * 137 + 刻 * 19) * 解码字表.length)];
          const 是头位 = !已还原 && i === Math.min(Math.floor((frame - 起点 - 6) / 2.5), 字.length - 1);
          return (
            <span
              key={i}
              style={{
                position: "relative",
                display: "inline-block",
                opacity: 已还原 ? 1 : 0.48,
                transform: 已还原
                  ? `scale(${1.3 - 弹 * 0.3})`
                  : `translateY(${(伪随机(i * 31 + 刻 * 7) - 0.5) * 6}px)`,
              }}
            >
              {已还原 ? 单字 : 乱码字}
              {是头位 && (
                <span
                  style={{
                    position: "absolute",
                    left: "8%",
                    right: "8%",
                    bottom: -10,
                    height: 4,
                    background: 墨色,
                    opacity: 0.75,
                  }}
                />
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 06 斜切揭示：斜切字块连引导墨条横扫入画 + 基线随收 ============ */

const 斜切揭示: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点, 12);
  const 扫 = interpolate(frame, [起点 + 4, 起点 + 28], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 基线 = interpolate(frame, [起点 + 32, 起点 + 46], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 条隐 = interpolate(frame, [起点 + 30, 起点 + 38], [1, 0], 双边钳制);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退 }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 顶 - 字号 / 2,
          transform: "translateX(-50%)",
          overflow: "hidden",
          padding: "0.12em 0.2em",
        }}
      >
        <div
          style={{
            position: "relative",
            fontFamily: 衬线体,
            fontWeight: 900,
            fontSize: 字号,
            color: 墨色,
            lineHeight: 1,
            whiteSpace: "nowrap",
            transform: `translateX(${(扫 - 1 + 退) * 118}%) skewX(${(扫 - 1 + 退) * -15}deg)`,
            opacity: 扫 > 0.02 ? 1 : 0,
          }}
        >
          {文本}
          {/* 引导墨条：贴在字块右缘随扫移动 */}
          <span
            style={{
              position: "absolute",
              top: "-6%",
              bottom: "-6%",
              left: "100%",
              width: 7,
              marginLeft: 10,
              background: 墨色,
              opacity: 扫 < 1 ? 1 : 条隐,
            }}
          />
        </div>
        {/* 基线：扫入完成后从左往右收出 */}
        <div
          style={{
            height: 3,
            marginTop: 18,
            width: `${基线 * 100}%`,
            background: "rgba(33,30,24,0.55)",
          }}
        />
      </div>
    </div>
  );
};

/* ============ 07 数字滚轮：¥200 多柱错峰滚动落位 ============ */

const 滚轮位: React.FC<{ 目标: number; 起点: number; 字号: number }> = ({ 目标, 起点 }) => {
  const frame = useCurrentFrame();
  const q = interpolate(frame, [起点, 起点 + 36], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 数字表 = Array.from({ length: 20 }).map((_, i) => i % 10);
  return (
    <span style={{ position: "relative", display: "inline-block", height: "1em", overflow: "hidden" }}>
      <span
        style={{
          display: "block",
          transform: `translateY(${(-q * (10 + 目标)).toFixed(3)}em)`,
          filter: `blur(${Math.max(0, (1 - q) * 2.6 - 0.4)}px)`,
        }}
      >
        {数字表.map((数字, i) => (
          <span key={i} style={{ display: "block", height: "1em", lineHeight: 1 }}>
            {数字}
          </span>
        ))}
      </span>
    </span>
  );
};

const 滚轮数字: React.FC<{ 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 10}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          alignItems: "baseline",
          gap: "0.06em",
          fontFamily: 黄油体,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1,
        }}
      >
        <span style={{ fontSize: 字号 * 0.6 }}>¥</span>
        {[2, 0, 0].map((目标, i) => (
          <滚轮位 key={i} 目标={目标} 起点={起点 + 4 + i * 5} 字号={字号} />
        ))}
        <span style={{ fontSize: 字号 * 0.55, marginLeft: "0.12em" }}>/</span>
        <span
          style={{
            fontFamily: 衬线体,
            fontWeight: 900,
            fontSize: 字号 * 0.46,
            opacity: interpolate(frame, [起点 + 26, 起点 + 34], [0, 1], 双边钳制),
          }}
        >
          分钟
        </span>
      </div>
    </div>
  );
};

/* ============ 08 填充显影：描边字距收缩，墨色填充左→右显影 ============ */

const 显影字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点, 12);
  const 显 = interpolate(frame, [起点 + 6, 起点 + 30], [0, 1], {
    ...双边钳制,
    easing: Easing.inOut(Easing.cubic),
  }) * (1 - 退);
  const 勾边透明 = interpolate(frame, [起点, 起点 + 8], [0, 1], 双边钳制) * (1 - 退);
  const 字距 = 0.14 - 显 * 0.11 + 退 * 0.04;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 顶 - 字号 / 2,
        textAlign: "center",
        fontFamily: 衬线体,
        fontWeight: 900,
        fontSize: 字号,
        lineHeight: 1,
        whiteSpace: "nowrap",
        letterSpacing: `${字距}em`,
        filter: `blur(${退 * 6}px)`,
      }}
    >
      {/* 描边骨架层 */}
      <div
        style={{
          color: "transparent",
          WebkitTextStroke: "1.5px rgba(33,30,24,0.65)",
          opacity: 勾边透明,
        }}
      >
        {文本}
      </div>
      {/* 墨色填充显影层：背景位置随显影进度左移扫过 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "linear-gradient(90deg, #211E18 0 50%, rgba(33,30,24,0) 50% 100%)",
          backgroundSize: "220% 100%",
          backgroundPosition: `${((1 - 显) * 100).toFixed(2)}% 0`,
          backgroundRepeat: "no-repeat",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
        }}
      >
        {文本}
      </div>
    </div>
  );
};

/* ============ 09 纵深飞行：逐字自画框深处沿 Z 轴飞抵焦平面 ============ */

const 纵深飞行字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 10}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          perspective: 1200,
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const t = interpolate(frame, [起点 + 4 + i * 2.8, 起点 + 22 + i * 2.8], [0, 1], {
            ...双边钳制,
            easing: Easing.out(Easing.cubic),
          });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                opacity: Math.min(1, t * 2.4),
                transform: `translateZ(${(1 - t) * -2300}px) translateY(${(1 - t) * 40}px)`,
                filter: `blur(${(1 - t) * 15}px)`,
              }}
            >
              {单字}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 10 镜面升起：文字自地平线下升起，倒影同步沉入镜面 ============ */

const 镜面升起字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 升 = interpolate(frame, [起点 + 8, 起点 + 28], [0, 1], {
    ...双边钳制,
    easing: Easing.inOut(Easing.cubic),
  });
  const 线宽 = interpolate(frame, [起点 + 2, 起点 + 12], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 行高 = 字号 * 1.15;
  const 地面 = 顶 + 行高 / 2 + 10;
  const 字样式: React.CSSProperties = {
    textAlign: "center",
    fontFamily: 衬线体,
    fontWeight: 900,
    fontSize: 字号,
    color: 墨色,
    lineHeight: `${行高}px`,
    whiteSpace: "nowrap",
  };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      {/* 地平线 */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 地面,
          width: 线宽 * 780,
          height: 2,
          marginLeft: -线宽 * 390,
          background: "rgba(33,30,24,0.55)",
        }}
      />
      {/* 正字：自线下升起（窗口裁切） */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 地面 - 行高,
          height: 行高,
          overflow: "hidden",
        }}
      >
        <div style={{ ...字样式, transform: `translateY(${(1 - 升) * 行高}px)` }}>{文本}</div>
      </div>
      {/* 倒影：镜像窗口向下淡出，位移与正字镜像同步 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 地面 + 2,
          height: 行高 * 0.66,
          overflow: "hidden",
          WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0) 80%)",
          maskImage: "linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0) 80%)",
        }}
      >
        <div
          style={{
            ...字样式,
            transform: `translateY(${-(1 - 升) * 行高}px) scaleY(-1)`,
            transformOrigin: "50% 0%",
            opacity: 0.4,
          }}
        >
          {文本}
        </div>
      </div>
    </div>
  );
};

/* ============ 11 碎片合体：整行横切四条碎片，左右错位滑回合体 ============ */

const 碎片合体字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 切片数 = 4;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 顶 - 字号 / 2, textAlign: "center" }}>
        {Array.from({ length: 切片数 }).map((_, k) => {
          const t = interpolate(frame, [起点 + 4 + k * 3, 起点 + 24 + k * 3], [0, 1], {
            ...双边钳制,
            easing: Easing.out(Easing.cubic),
          });
          const 偏 = (伪随机(k * 91 + 7) - 0.5) * 140;
          return (
            <div
              key={k}
              style={{
                position: k === 0 ? "relative" : "absolute",
                inset: k === 0 ? undefined : 0,
                fontFamily: 衬线体,
                fontWeight: 900,
                fontSize: 字号,
                color: 墨色,
                lineHeight: 1.15,
                whiteSpace: "nowrap",
                clipPath: `inset(${k * 25}% -2% ${(切片数 - 1 - k) * 25}% -2%)`,
                transform: `translateX(${偏 * (1 - t)}px)`,
                filter: `blur(${(1 - t) * 7}px)`,
                opacity: Math.min(1, t * 1.6),
              }}
            >
              {文本}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 12 色差收敛：黄绿/绯红双色重影向中线收敛合成墨色 ============ */

const 色差收敛字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const t = interpolate(frame, [起点 + 4, 起点 + 30], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 主透明 = interpolate(t, [0.5, 1], [0, 1], 双边钳制);
  const 偏移 = (1 - t) * 44;
  const 重影 = (色: string, 方向: number): React.CSSProperties => ({
    position: "absolute",
    inset: 0,
    color: 色,
    transform: `translateX(${方向 * 偏移}px)`,
    filter: `blur(${(1 - t) * 6}px)`,
    mixBlendMode: "multiply",
    opacity: 0.9,
  });
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 6}px)` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 顶 - 字号 / 2, textAlign: "center" }}>
        <div style={{ position: "relative", display: "inline-block", fontFamily: 衬线体, fontWeight: 900, fontSize: 字号, lineHeight: 1.15, whiteSpace: "nowrap" }}>
          <div style={重影("rgba(128,154,40,0.85)", -1)}>{文本}</div>
          <div style={重影("rgba(204,72,88,0.8)", 1)}>{文本}</div>
          <div style={{ position: "relative", color: 墨色, opacity: 主透明 }}>{文本}</div>
        </div>
      </div>
    </div>
  );
};

/* ============ 13 侧轴翻转：逐字绕 Y 轴侧翻入画（与滚筒的 X 轴对照） ============ */

const 侧轴翻转字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 10}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          perspective: 1000,
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const 弹 = spring({
            frame: frame - (起点 + 4 + i * 2.4),
            fps,
            config: { damping: 14, stiffness: 170, mass: 0.7 },
          });
          const 角 = (1 - 弹) * -99;
          const 背光 = ((1 - Math.cos((角 * Math.PI) / 180)) / 2) * 0.7;
          return (
            <span key={i} style={{ position: "relative", display: "inline-block", opacity: Math.min(1, 弹 * 3) }}>
              <span
                style={{
                  position: "relative",
                  display: "inline-block",
                  transform: `rotateY(${角}deg) translateZ(${(1 - 弹) * -70}px)`,
                }}
              >
                {单字}
                <span
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundImage: "linear-gradient(90deg, rgba(24,21,16,0.9), rgba(24,21,16,0) 62%)",
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    color: "transparent",
                    opacity: 背光,
                  }}
                >
                  {单字}
                </span>
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 14 重力堆落：逐字重力坠落 + 落地压扁 + 墨点尘埃迸溅 ============ */

const 重力堆落字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-end",
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const 出现帧 = 起点 + 4 + i * 2.2;
          const 落 = spring({
            frame: frame - 出现帧,
            fps,
            config: { damping: 11, stiffness: 200, mass: 0.9 },
          });
          const 落地帧 = 出现帧 + 8;
          const 压扁 = interpolate(frame, [落地帧, 落地帧 + 8], [0.86, 1], {
            ...双边钳制,
            easing: Easing.out(Easing.cubic),
          });
          return (
            <span
              key={i}
              style={{
                position: "relative",
                display: "inline-block",
                transform: `translateY(${(1 - 落) * -460}px) scale(1, ${frame >= 落地帧 ? 压扁 : 1})`,
                transformOrigin: "50% 100%",
                opacity: Math.min(1, 落 * 3),
              }}
            >
              {单字}
              {/* 墨点尘埃 */}
              {frame >= 落地帧 &&
                frame <= 落地帧 + 14 &&
                [0, 1, 2, 3].map((k) => {
                  const q = (frame - 落地帧) / 14;
                  const 角度 = 伪随机(i * 37 + k * 11) * Math.PI;
                  const 距 = 9 + 伪随机(i * 53 + k * 5) * 14;
                  return (
                    <span
                      key={`d${k}`}
                      style={{
                        position: "absolute",
                        left: `calc(50% + ${Math.cos(角度) * 距 * q}px)`,
                        bottom: 2 - Math.abs(Math.sin(角度)) * 距 * q * 0.7 - 5 * q * q,
                        width: 4,
                        height: 4,
                        borderRadius: "50%",
                        background: 墨色,
                        opacity: (1 - q) * 0.65,
                      }}
                    />
                  );
                })}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 15 扫描显形：扫描线自上而下，线下描边骨架、线上墨体显形 ============ */

const 扫描显形字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 扫 = interpolate(frame, [起点 + 6, 起点 + 34], [0, 1], {
    ...双边钳制,
    easing: Easing.inOut(Easing.cubic),
  });
  const 条隐 = interpolate(frame, [起点 + 36, 起点 + 42], [1, 0], 双边钳制);
  const 行高 = 字号 * 1.2;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 6}px)` }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 顶 - 行高 / 2,
          transform: "translateX(-50%)",
          padding: "0.08em 0.3em",
        }}
      >
        <div style={{ position: "relative" }}>
          {/* 已扫描区：墨体 */}
          <div
            style={{
              fontFamily: 衬线体,
              fontWeight: 900,
              fontSize: 字号,
              color: 墨色,
              lineHeight: 1,
              whiteSpace: "nowrap",
              clipPath: `inset(0 0 ${((1 - 扫) * 100).toFixed(2)}% 0)`,
            }}
          >
            {文本}
          </div>
          {/* 未扫描区：描边骨架 */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              fontFamily: 衬线体,
              fontWeight: 900,
              fontSize: 字号,
              color: "transparent",
              WebkitTextStroke: "1.5px rgba(33,30,24,0.32)",
              lineHeight: 1,
              whiteSpace: "nowrap",
              clipPath: `inset(${(扫 * 100).toFixed(2)}% 0 0 0)`,
            }}
          >
            {文本}
          </div>
          {/* 扫描线 */}
          <div
            style={{
              position: "absolute",
              left: "-9%",
              right: "-9%",
              top: `${(扫 * 100).toFixed(2)}%`,
              height: 4,
              marginTop: -2,
              background: 墨色,
              boxShadow: "0 0 16px rgba(33,30,24,0.5)",
              opacity: 扫 > 0.001 && 扫 < 0.999 ? 1 : 条隐,
            }}
          />
        </div>
      </div>
    </div>
  );
};

/* ============ 16 墨幕推进：巨型墨幕斜向推过画面，字迹沿幕尾显现 ============ */

const 墨幕推进字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 幕 = interpolate(frame, [起点 + 4, 起点 + 34], [0, 1], {
    ...双边钳制,
    easing: Easing.inOut(Easing.cubic),
  });
  const 揭 = Math.max(0, Math.min(1, (幕 - 0.05) / 0.9));
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      {/* 字迹：沿幕尾右缘逐步显现 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          textAlign: "center",
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1,
          whiteSpace: "nowrap",
          clipPath: `inset(0 ${((1 - 揭) * 100).toFixed(2)}% 0 0)`,
          transform: `translateX(${(1 - 揭) * 42}px)`,
        }}
      >
        {文本}
      </div>
      {/* 墨幕本体：斜切巨块横扫 */}
      <div
        style={{
          position: "absolute",
          top: 顶 - 字号 * 0.85,
          height: 字号 * 1.7,
          left: `${(-32 + 幕 * 138).toFixed(2)}%`,
          width: "26%",
          background: 墨色,
          transform: "skewX(-12deg)",
          boxShadow: "10px 0 30px rgba(33,30,24,0.25)",
        }}
      />
    </div>
  );
};



/* ============ 17 弹性展宽：逐字从竖向细缝弹性撑开至正常字宽 ============ */

const 弹性展宽字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const t = spring({
            frame: frame - (起点 + 4 + i * 2.6),
            fps,
            config: { damping: 12, stiffness: 160, mass: 0.8 },
          });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                transform: `scaleX(${(0.04 + t * 0.96).toFixed(3)})`,
                opacity: Math.min(1, t * 3),
              }}
            >
              {单字}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 18 墨滴成字：墨滴坠落溅开，字迹自溅点涌生成形 ============ */

const 墨滴成字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 落 = interpolate(frame, [起点 + 2, 起点 + 11], [0, 1], {
    ...双边钳制,
    easing: Easing.in(Easing.quad),
  });
  const 落y = -330 + 落 * 330;
  const 溅 = interpolate(frame, [起点 + 11, 起点 + 26], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      {/* 墨滴本体 */}
      {frame < 起点 + 12 && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 顶 - 40 + 落y,
            width: 26 - 落 * 6,
            height: 34,
            marginLeft: -13,
            borderRadius: "50% 50% 50% 50% / 42% 42% 60% 60%",
            background: 墨色,
          }}
        />
      )}
      {/* 溅开双环 */}
      {[0, 1].map((k) => {
        const q = Math.max(0, 溅 - k * 0.22);
        return (
          <div
            key={`r${k}`}
            style={{
              position: "absolute",
              left: "50%",
              top: 顶 + 8,
              width: q * (k === 0 ? 320 : 190),
              height: q * (k === 0 ? 110 : 66),
              marginLeft: -q * (k === 0 ? 160 : 95),
              marginTop: -q * (k === 0 ? 55 : 33),
              borderRadius: "50%",
              border: `3px solid rgba(33,30,24,${(1 - q) * 0.55})`,
              opacity: q > 0.001 ? 1 : 0,
            }}
          />
        );
      })}
      {/* 飞溅墨点 */}
      {frame >= 起点 + 11 &&
        frame <= 起点 + 27 &&
        [0, 1, 2, 3, 4].map((k) => {
          const q = (frame - 起点 - 11) / 16;
          const 方 = (伪随机(k * 29 + 3) - 0.5) * 2;
          return (
            <span
              key={`s${k}`}
              style={{
                position: "absolute",
                left: `calc(50% + ${方 * (30 + 伪随机(k * 13) * 60) * q}px)`,
                top: 顶 + 6 - (60 + 伪随机(k * 7) * 60) * q * (1 - q) * 2.4,
                width: 5 + 伪随机(k * 31) * 4,
                height: 5 + 伪随机(k * 31) * 4,
                borderRadius: "50%",
                background: 墨色,
                opacity: 1 - q,
              }}
            />
          );
        })}
      {/* 成字 */}
      <墨滴成字正文 起点={起点} 顶={顶} 字号={字号} 文本={文本} />
    </div>
  );
};

const 墨滴成字正文: React.FC<{ 文本: string; 起点: number; 顶: number; 字号: number }> = ({
  文本,
  起点,
  顶,
  字号,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const 成 = spring({
    frame: frame - (起点 + 12),
    fps,
    config: { damping: 12, stiffness: 130, mass: 0.85 },
  });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 顶 - 字号 / 2,
        textAlign: "center",
        fontFamily: 衬线体,
        fontWeight: 900,
        fontSize: 字号,
        color: 墨色,
        lineHeight: 1,
        whiteSpace: "nowrap",
        transform: `scale(${(0.12 + 成 * 0.88).toFixed(3)})`,
        filter: `blur(${((1 - 成) * 10).toFixed(2)}px)`,
        opacity: Math.min(1, 成 * 2.2),
      }}
    >
      {文本}
    </div>
  );
};

/* ============ 19 对焦锁定：相机对焦框从四周收拢锁定，文字同步归焦 ============ */

const 对焦锁定字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 收 = interpolate(frame, [起点 + 2, 起点 + 18], [0, 1], {
    ...双边钳制,
    easing: Easing.inOut(Easing.cubic),
  });
  const 归焦 = interpolate(frame, [起点 + 16, 起点 + 26], [0, 1], {
    ...双边钳制,
    easing: Easing.out(Easing.cubic),
  });
  const 锁闪 = interpolate(frame, [起点 + 18, 起点 + 21, 起点 + 24], [0.5, 1, 0.7], 双边钳制);
  const 框隐 = interpolate(frame, [起点 + 34, 起点 + 42], [1, 0], 双边钳制);
  const 大框宽 = 980 - 收 * 190;
  const 大框高 = 520 - 收 * (520 - 字号 * 1.5);
  const 臂长 = 30;
  const 角 = [
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: -1, y: 1 },
    { x: 1, y: 1 },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      {/* 文字：锁定瞬间归焦 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          textAlign: "center",
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1,
          whiteSpace: "nowrap",
          opacity: 0.25 + 归焦 * 0.75,
          filter: `blur(${((1 - 归焦) * 12).toFixed(2)}px)`,
          transform: `scale(${(1.05 - 归焦 * 0.05).toFixed(3)})`,
        }}
      >
        {文本}
      </div>
      {/* 对焦四角框 */}
      {frame <= 起点 + 42 &&
        角.map((向, k) => (
          <div
            key={k}
            style={{
              position: "absolute",
              left: `calc(50% + ${向.x * 大框宽 * 0.5 - (向.x > 0 ? 0 : 臂长)}px)`,
              top: `calc(${顶 - 大框高 / 2 + (向.y < 0 ? 0 : 大框高 - 3)}px)`,
              width: 臂长,
              height: 3,
              background: 墨色,
              opacity: (收 > 0.01 ? 0.85 : 0) * 锁闪 * 框隐,
              transform: `scaleX(${向.x}) scaleY(${向.y === 1 ? -1 : 1})`,
              transformOrigin: "50% 50%",
            }}
          />
        ))}
      {frame <= 起点 + 42 &&
        角.map((向, k) => (
          <div
            key={`v${k}`}
            style={{
              position: "absolute",
              left: `calc(50% + ${向.x * 大框宽 * 0.5 - (向.x > 0 ? 3 : 0)}px)`,
              top: `calc(${顶 - 大框高 / 2 + (向.y < 0 ? 0 : 大框高 - 臂长)}px)`,
              width: 3,
              height: 臂长,
              background: 墨色,
              opacity: (收 > 0.01 ? 0.85 : 0) * 锁闪 * 框隐,
            }}
          />
        ))}
    </div>
  );
};

/* ============ 20 星轨归位：逐字沿弧线轨道自散落位飞回成行 ============ */

const 星轨归位字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const t = interpolate(frame, [起点 + 4 + i * 2.6, 起点 + 26 + i * 2.6], [0, 1], {
            ...双边钳制,
            easing: Easing.inOut(Easing.cubic),
          });
          // 二次贝塞尔：散点 → 抬升弧线控制点 → 原位
          const 散x = (伪随机(i * 41 + 3) - 0.5) * 980;
          const 散y = (伪随机(i * 23 + 9) - 0.5) * 480;
          const 控x = 散x * 0.25;
          const 控y = 散y * 0.4 - 190;
          const u = 1 - t;
          const x = u * u * 散x + 2 * u * t * 控x;
          const y = u * u * 散y + 2 * u * t * 控y;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                opacity: Math.min(1, t * 2.4),
                transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(伪随机(i * 61 + 1) - 0.5) * 70 * (1 - t)}deg)`,
                filter: `blur(${((1 - t) * 5).toFixed(2)}px)`,
              }}
            >
              {单字}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============ 21 棱镜扫描：玻璃亮带横扫，带内字迹折射错位 ============ */

const 棱镜扫描字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 扫 = interpolate(frame, [起点 + 4, 起点 + 32], [0, 1], {
    ...双边钳制,
    easing: Easing.inOut(Easing.cubic),
  });
  const 带心 = -14 + 扫 * 128; // 玻璃带中心（占满宽百分比）
  const 带宽 = 13;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 6}px)` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 顶 - 字号 / 2, textAlign: "center" }}>
        {/* 基础字 */}
        <div
          style={{
            fontFamily: 衬线体,
            fontWeight: 900,
            fontSize: 字号,
            color: "rgba(33,30,24,0.92)",
            lineHeight: 1.15,
            whiteSpace: "nowrap",
          }}
        >
          {文本}
        </div>
        {/* 折射字：裁进玻璃带内，错位+斜切+微糊 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            fontFamily: 衬线体,
            fontWeight: 900,
            fontSize: 字号,
            color: 墨色,
            lineHeight: 1.15,
            whiteSpace: "nowrap",
            clipPath: `inset(-10% ${(100 - 带心 - 带宽 / 2).toFixed(2)}% -10% ${(带心 - 带宽 / 2).toFixed(2)}%)`,
            transform: "translateX(16px) skewX(-7deg) scaleY(1.05)",
            filter: "blur(1.6px)",
            opacity: 扫 > 0.001 && 扫 < 0.999 ? 1 : 0,
          }}
        >
          {文本}
        </div>
        {/* 玻璃带：两侧亮边 + 半透体 */}
        <div
          style={{
            position: "absolute",
            top: "-18%",
            bottom: "-18%",
            left: `${(带心 - 带宽 / 2).toFixed(2)}%`,
            width: `${带宽}%`,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.5), rgba(255,255,255,0.14) 30%, rgba(255,255,255,0.14) 70%, rgba(255,255,255,0.5))",
            borderLeft: "2px solid rgba(33,30,24,0.3)",
            borderRight: "2px solid rgba(33,30,24,0.3)",
            opacity: 扫 > 0.001 && 扫 < 0.999 ? 1 : 0,
          }}
        />
      </div>
    </div>
  );
};

/* ============ 22 旌旗展开：字列随风浪起伏展开，波动渐息落定 ============ */

const 旌旗展开字: React.FC<{ 文本: string; 起点: number; 止点: number; 字号: number; 顶: number }> = ({
  文本,
  起点,
  止点,
  字号,
  顶,
}) => {
  const frame = useCurrentFrame();
  if (frame < 起点 - 2 || frame > 止点 + 2) return null;
  const 退 = 退场量(frame, 止点);
  const 字 = Array.from(文本);
  const 衰减 = Math.max(0, 1 - (frame - 起点) / 72);
  const 风强 = 衰减 * 衰减 * 26;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - 退, filter: `blur(${退 * 8}px)` }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 顶 - 字号 / 2,
          display: "flex",
          justifyContent: "center",
          fontFamily: 衬线体,
          fontWeight: 900,
          fontSize: 字号,
          color: 墨色,
          lineHeight: 1.15,
        }}
      >
        {字.map((单字, i) => {
          if (单字 === " ") return <span key={i} style={{ display: "inline-block", width: "0.38em" }} />;
          const 出现帧 = 起点 + 4 + i * 2;
          if (frame < 出现帧) return <span key={i} style={{ display: "inline-block" }} />;
          const 相位 = i * 0.55 - (frame - 起点) * 0.26;
          const 浪 = Math.sin(相位);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                opacity: Math.min(1, (frame - 出现帧) * 0.5),
                transform: `translateY(${(浪 * 风强).toFixed(2)}px) rotate(${(Math.cos(相位) * 风强 * 0.22).toFixed(2)}deg)`,
              }}
            >
              {单字}
            </span>
          );
        })}
      </div>
    </div>
  );
};



/* ================================================================
   主场景：幕表调度
   ================================================================ */

const 文字展现库: React.FC = () => {
  const frame = useCurrentFrame();

  // 第 00 幕开场的整体退场（blur 上飘交给下一幕）
  const 开场退 = interpolate(frame, [136, 148], [0, 1], {
    ...双边钳制,
    easing: Easing.in(Easing.cubic),
  });

  // 开场打字机咔哒音帧位
  const 咔哒帧 = Array.from({ length: 10 }).map((_, i) => 28 + Math.round(i * 3.6));

  return (
    <AbsoluteFill style={{ backgroundColor: 纸底 }}>
      <style>{FONT_CSS}</style>
      <网格背景 />
      <幕索引条 />

      {/* —— 00 开场复刻 —— */}
      <AbsoluteFill
        style={{
          opacity: 1 - 开场退,
          filter: `blur(${开场退 * 12}px)`,
          transform: `translateY(${-开场退 * 26}px)`,
        }}
      >
        <失焦标题 文本="200元/分钟" 字号={185} 顶={394} 起点={2} 出场={86} />
        <div
          style={{
            opacity: interpolate(frame, [86, 96], [1, 0], 双边钳制),
            transform: `scale(${1 - interpolate(frame, [86, 97], [0, 0.35], 双边钳制)})`,
            transformOrigin: "1560px 260px",
          }}
        >
          <问号 中心x={1500} 中心y={210} 字号={225} 旋转={-17} 起点={24} />
          <问号 中心x={1662} 中心y={300} 字号={170} 旋转={21} 起点={31} />
        </div>
        <毛笔打字机
          文本="应该是什么样的水准?"
          起点={28}
          间隔={3.6}
          左={268}
          顶={625 - 80}
          字号={128}
          出场={88}
        />
        <失焦标题 文本="今天我们来拆解一下" 字号={100} 顶={475} 起点={98} 残影 />
        <斑驳字 文本="先看视频" 字号={118} 顶={560} 起点={118} />
      </AbsoluteFill>

      {/* —— 01 滚筒旋入 —— */}
      <滚筒字 文本="好动效 自己会说话" 起点={幕表[1].起} 止点={幕表[1].止} 字号={122} 顶={540} />
      <效果标签 序号="01" 中文名="滚筒旋入" 英文名="CYLINDER ROLL" 起点={幕表[1].起} 止点={幕表[1].止} />

      {/* —— 02 焦点扫描 —— */}
      <焦点扫描字 文本="每一帧 都值得推敲" 起点={幕表[2].起} 止点={幕表[2].止} 字号={118} 顶={540} />
      <效果标签 序号="02" 中文名="焦点扫描" 英文名="RACK FOCUS" 起点={幕表[2].起} 止点={幕表[2].止} />

      {/* —— 03 墨迹落纸 —— */}
      <墨迹字 文本="一笔落下 力透纸背" 起点={幕表[3].起} 止点={幕表[3].止} 字号={132} 顶={540} />
      <效果标签 序号="03" 中文名="墨迹落纸" 英文名="INK BLEED" 起点={幕表[3].起} 止点={幕表[3].止} />

      {/* —— 04 铅字冲压 —— */}
      <冲压字 文本="字字千钧" 起点={幕表[4].起} 止点={幕表[4].止} 字号={215} 顶={540} />
      <效果标签 序号="04" 中文名="铅字冲压" 英文名="LETTERPRESS" 起点={幕表[4].起} 止点={幕表[4].止} />

      {/* —— 05 字符解码 —— */}
      <解码字 文本="拆解爆款的底层逻辑" 起点={幕表[5].起} 止点={幕表[5].止} 字号={112} 顶={540} />
      <效果标签 序号="05" 中文名="字符解码" 英文名="TEXT DECODE" 起点={幕表[5].起} 止点={幕表[5].止} />

      {/* —— 06 斜切揭示 —— */}
      <斜切揭示 文本="节奏 高于一切" 起点={幕表[6].起} 止点={幕表[6].止} 字号={136} 顶={536} />
      <效果标签 序号="06" 中文名="斜切揭示" 英文名="MASK SWEEP" 起点={幕表[6].起} 止点={幕表[6].止} />

      {/* —— 07 数字滚轮 —— */}
      <滚轮数字 起点={幕表[7].起} 止点={幕表[7].止} 字号={210} 顶={540} />
      <效果标签 序号="07" 中文名="数字滚轮" 英文名="ODOMETER" 起点={幕表[7].起} 止点={幕表[7].止} />

      {/* —— 08 填充显影 —— */}
      <显影字 文本="从概念 到成片" 起点={幕表[8].起} 止点={幕表[8].止} 字号={128} 顶={540} />
      <效果标签 序号="08" 中文名="填充显影" 英文名="INK DEVELOP" 起点={幕表[8].起} 止点={幕表[8].止} />

      {/* —— 09 纵深飞行 —— */}
      <纵深飞行字 文本="穿透画面的纵深" 起点={幕表[9].起} 止点={幕表[9].止} 字号={118} 顶={540} />
      <效果标签 序号="09" 中文名="纵深飞行" 英文名="Z-FLIGHT" 起点={幕表[9].起} 止点={幕表[9].止} />

      {/* —— 10 镜面升起 —— */}
      <镜面升起字 文本="倒影里的克制" 起点={幕表[10].起} 止点={幕表[10].止} 字号={124} 顶={516} />
      <效果标签 序号="10" 中文名="镜面升起" 英文名="MIRROR RISE" 起点={幕表[10].起} 止点={幕表[10].止} />

      {/* —— 11 碎片合体 —— */}
      <碎片合体字 文本="碎片重组秩序" 起点={幕表[11].起} 止点={幕表[11].止} 字号={128} 顶={540} />
      <效果标签 序号="11" 中文名="碎片合体" 英文名="SLICE ASSEMBLY" 起点={幕表[11].起} 止点={幕表[11].止} />

      {/* —— 12 色差收敛 —— */}
      <色差收敛字 文本="偏移 终会归位" 起点={幕表[12].起} 止点={幕表[12].止} 字号={124} 顶={540} />
      <效果标签 序号="12" 中文名="色差收敛" 英文名="CHROMA CONVERGE" 起点={幕表[12].起} 止点={幕表[12].止} />

      {/* —— 13 侧轴翻转 —— */}
      <侧轴翻转字 文本="换个角度看" 起点={幕表[13].起} 止点={幕表[13].止} 字号={140} 顶={540} />
      <效果标签 序号="13" 中文名="侧轴翻转" 英文名="TILE FLIP" 起点={幕表[13].起} 止点={幕表[13].止} />

      {/* —— 14 重力堆落 —— */}
      <重力堆落字 文本="落子无悔" 起点={幕表[14].起} 止点={幕表[14].止} 字号={175} 顶={540} />
      <效果标签 序号="14" 中文名="重力堆落" 英文名="GRAVITY DROP" 起点={幕表[14].起} 止点={幕表[14].止} />

      {/* —— 15 扫描显形 —— */}
      <扫描显形字 文本="逐层透视本质" 起点={幕表[15].起} 止点={幕表[15].止} 字号={122} 顶={540} />
      <效果标签 序号="15" 中文名="扫描显形" 英文名="X-SCAN" 起点={幕表[15].起} 止点={幕表[15].止} />

      {/* —— 16 墨幕推进 —— */}
      <墨幕推进字 文本="先声夺人" 起点={幕表[16].起} 止点={幕表[16].止} 字号={170} 顶={540} />
      <效果标签 序号="16" 中文名="墨幕推进" 英文名="INK CURTAIN" 起点={幕表[16].起} 止点={幕表[16].止} />

      {/* —— 17 弹性展宽 —— */}
      <弹性展宽字 文本="收放之间见功力" 起点={幕表[17].起} 止点={幕表[17].止} 字号={124} 顶={540} />
      <效果标签 序号="17" 中文名="弹性展宽" 英文名="ELASTIC SNAP" 起点={幕表[17].起} 止点={幕表[17].止} />

      {/* —— 18 墨滴成字 —— */}
      <墨滴成字 文本="一点墨 万千字" 起点={幕表[18].起} 止点={幕表[18].止} 字号={126} 顶={540} />
      <效果标签 序号="18" 中文名="墨滴成字" 英文名="INK DROP" 起点={幕表[18].起} 止点={幕表[18].止} />

      {/* —— 19 对焦锁定 —— */}
      <对焦锁定字 文本="锁定 关键一帧" 起点={幕表[19].起} 止点={幕表[19].止} 字号={118} 顶={540} />
      <效果标签 序号="19" 中文名="对焦锁定" 英文名="AF LOCK" 起点={幕表[19].起} 止点={幕表[19].止} />

      {/* —— 20 星轨归位 —— */}
      <星轨归位字 文本="万象归位" 起点={幕表[20].起} 止点={幕表[20].止} 字号={158} 顶={540} />
      <效果标签 序号="20" 中文名="星轨归位" 英文名="ORBIT ALIGN" 起点={幕表[20].起} 止点={幕表[20].止} />

      {/* —— 21 棱镜扫描 —— */}
      <棱镜扫描字 文本="透过现象看本质" 起点={幕表[21].起} 止点={幕表[21].止} 字号={118} 顶={540} />
      <效果标签 序号="21" 中文名="棱镜扫描" 英文名="PRISM SCAN" 起点={幕表[21].起} 止点={幕表[21].止} />

      {/* —— 22 旌旗展开 —— */}
      <旌旗展开字 文本="风起 旗扬" 起点={幕表[22].起} 止点={幕表[22].止} 字号={150} 顶={540} />
      <效果标签 序号="22" 中文名="旌旗展开" 英文名="FLAG WAVE" 起点={幕表[22].起} 止点={幕表[22].止} />

      {/* —— 音效层（19 种合成音效，各幕专属不复用主声部） —— */}
      {/* 00 开场 */}
      <音效 文件="whoosh-in.wav" 帧={2} 音量={0.8} />
      <音效 文件="pop.wav" 帧={24} 音量={0.9} />
      <音效 文件="pop.wav" 帧={31} 音量={0.72} />
      {咔哒帧.map((帧, i) => (
        <音效 key={`t${i}`} 文件="tick.wav" 帧={帧} 音量={0.4} />
      ))}
      <音效 文件="whoosh-out.wav" 帧={86} 音量={0.6} />
      <音效 文件="whoosh-in.wav" 帧={98} 音量={0.7} />
      <音效 文件="impact.wav" 帧={118} 音量={0.95} />
      {/* 01 整段滚筒：滚筒持续声 + 次低音落定 */}
      <音效 文件="drum-roll.wav" 帧={154} 音量={0.85} />
      <音效 文件="boom-sub.wav" 帧={185} 音量={0.8} />
      {/* 02 焦点扫描：高频音簇 + 轻点 */}
      <音效 文件="shimmer.wav" 帧={266} 音量={0.32} />
      <音效 文件="tick.wav" 帧={290} 音量={0.25} />
      <音效 文件="tick.wav" 帧={314} 音量={0.25} />
      {/* 03 墨迹落纸：纸面爆裂 + 湿墨泡 */}
      <音效 文件="crackle.wav" 帧={378} 音量={0.65} />
      <音效 文件="pop.wav" 帧={392} 音量={0.3} />
      <音效 文件="pop.wav" 帧={406} 音量={0.3} />
      {/* 04 铅字冲压：下坠风声 + 深镇压 */}
      <音效 文件="whoosh-in.wav" 帧={490} 音量={0.5} />
      <音效 文件="stamp.wav" 帧={497} 音量={0.95} />
      {/* 05 字符解码：数据点 + 完成双音 */}
      {[602, 610, 618, 626, 634].map((帧, i) => (
        <音效 key={`d${i}`} 文件="tick.wav" 帧={帧} 音量={0.3} />
      ))}
      <音效 文件="lock.wav" 帧={646} 音量={0.7} />
      {/* 06 斜切揭示：亮扫 + 翻面点缀 */}
      <音效 文件="swipe.wav" 帧={714} 音量={0.85} />
      <音效 文件="flip.wav" 帧={742} 音量={0.45} />
      {/* 07 数字滚轮：滚轮连响 + 落位泡 */}
      <音效 文件="rattle.wav" 帧={826} 音量={0.8} />
      <音效 文件="pop.wav" 帧={860} 音量={0.7} />
      {/* 08 填充显影：音簇显影 + 成像双音 */}
      <音效 文件="shimmer.wav" 帧={938} 音量={0.45} />
      <音效 文件="chime.wav" 帧={958} 音量={0.5} />
      {/* 09 纵深飞行：上扬 riser + 穿透收音 */}
      <音效 文件="riser.wav" 帧={1050} 音量={0.8} />
      <音效 文件="whoosh-out.wav" 帧={1082} 音量={0.45} />
      {/* 10 镜面升起：玻璃音簇 + 倒影双音 */}
      <音效 文件="shimmer.wav" 帧={1162} 音量={0.5} />
      <音效 文件="chime.wav" 帧={1182} 音量={0.4} />
      {/* 11 碎片合体：三连反卷 + 合体泡 */}
      <音效 文件="assemble.wav" 帧={1274} 音量={0.85} />
      <音效 文件="pop.wav" 帧={1298} 音量={0.5} />
      {/* 12 色差收敛：双音收敛 + 归位点 */}
      <音效 文件="chroma.wav" 帧={1386} 音量={0.85} />
      <音效 文件="tick.wav" 帧={1412} 音量={0.35} />
      {/* 13 侧轴翻转：逐组翻面咔哒 */}
      <音效 文件="flip.wav" 帧={1498} 音量={0.7} />
      <音效 文件="flip.wav" 帧={1512} 音量={0.6} />
      <音效 文件="flip.wav" 帧={1526} 音量={0.55} />
      <音效 文件="pop.wav" 帧={1544} 音量={0.5} />
      {/* 14 重力堆落：逐字敲落 + 压实闷响 */}
      <音效 文件="drop.wav" 帧={1610} 音量={0.6} />
      <音效 文件="drop.wav" 帧={1622} 音量={0.55} />
      <音效 文件="drop.wav" 帧={1634} 音量={0.55} />
      <音效 文件="drop.wav" 帧={1646} 音量={0.5} />
      <音效 文件="impact.wav" 帧={1660} 音量={0.5} />
      {/* 15 扫描显形：声呐 ping + 数据点 */}
      <音效 文件="scan.wav" 帧={1724} 音量={0.8} />
      <音效 文件="tick.wav" 帧={1748} 音量={0.3} />
      {/* 16 墨幕推进：深镇压幕 + 亮扫收边 */}
      <音效 文件="stamp.wav" 帧={1834} 音量={0.9} />
      <音效 文件="swipe.wav" 帧={1846} 音量={0.5} />
      {/* 17 弹性展宽：逐组弹簧 boing + 归位泡 */}
      <音效 文件="stretch.wav" 帧={1946} 音量={0.75} />
      <音效 文件="stretch.wav" 帧={1962} 音量={0.62} />
      <音效 文件="stretch.wav" 帧={1978} 音量={0.55} />
      <音效 文件="pop.wav" 帧={2002} 音量={0.5} />
      {/* 18 墨滴成字：水滴下落 + 溅墨 + 成形轻涌 */}
      <音效 文件="plop.wav" 帧={2056} 音量={0.85} />
      <音效 文件="splash.wav" 帧={2065} 音量={0.95} />
      <音效 文件="whoosh-in.wav" 帧={2066} 音量={0.35} />
      {/* 19 对焦锁定：预扫描点 + 电子锁定确认 */}
      <音效 文件="tick.wav" 帧={2168} 音量={0.3} />
      <音效 文件="lock.wav" 帧={2184} 音量={0.8} />
      {/* 20 星轨归位：弧线掠过双涌 + 落位双音 */}
      <音效 文件="orbit.wav" 帧={2282} 音量={0.8} />
      <音效 文件="chime.wav" 帧={2308} 音量={0.5} />
      {/* 21 棱镜扫描：玻璃共振 + 高频音簇点缀 */}
      <音效 文件="glass.wav" 帧={2394} 音量={0.85} />
      <音效 文件="shimmer.wav" 帧={2412} 音量={0.3} />
      {/* 22 旌旗展开：旗面扑动双涌 + 收风扫 */}
      <音效 文件="flag.wav" 帧={2506} 音量={0.85} />
      <音效 文件="swipe.wav" 帧={2530} 音量={0.35} />
      {/* 各幕统一轻退场 */}
      {[250, 362, 474, 586, 698, 810, 922, 1034, 1146, 1258, 1370, 1482, 1594, 1706, 1818, 1930, 2042, 2154, 2266, 2378, 2490, 2602].map(
        (帧, i) => (
          <音效 key={`o${i}`} 文件="whoosh-out.wav" 帧={帧} 音量={0.28} />
        ),
      )}
    </AbsoluteFill>
  );
};

export default 文字展现库;
