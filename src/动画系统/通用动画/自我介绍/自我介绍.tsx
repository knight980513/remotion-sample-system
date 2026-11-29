import React from "react";
import {
  AbsoluteFill,
  interpolate,
  Easing,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Sequence,
} from "remotion";
import { svgPathProperties } from "svg-path-properties";

/**
 * 李太祖实录 · 第一卷（自我介绍 / 手绘风 / 5 分钟）
 *
 * 结构：片头 → 8 章（逐笔描绘 + 相机缓推 + 章节卡 + 旁白）→ 片尾
 * 全部 SVG 手绘线稿，无外部素材，无 Math.random，可逐帧复现。
 * 每章 1065 帧（35.5s），30fps，总长 9000 帧 = 300s。
 */

const 纸色 = "#F7F2E7";
const 墨色 = "#232521";
const 朱色 = "#C8402F";
const 淡墨 = "#8C8A82";

const 画布宽 = 1000;
const 画布高 = 600;

const 字体 = '"KaiTi", "STKaiti", "Kaiti SC", "Microsoft YaHei", sans-serif';

// ─────────────────────────────── 数据 ───────────────────────────────

type 笔 = { d: string; w?: number; c?: string; fill?: boolean };
type 特效 = "灯" | "圈" | "钟" | "箭" | "机" | "叶" | "冠" | "波" | "无";

type 章 = {
  key: string;
  章名: string;
  题: string;
  副: string;
  旁白: string[];
  笔: 笔[];
  特效: 特效;
};

const 章节: 章[] = [
  {
    key: "s1",
    章名: "第一章",
    题: "降生",
    副: "无紫气东来，唯停电三小时",
    旁白: [
      "我出生那天，县医院停电。",
      "护士打着手电接生，我爸在走廊抽了三次烟。",
      "护士说：这孩子嗓门大，将来能当干部。",
    ],
    特效: "波",
    笔: [
      { d: "M 90 300 L 210 300 L 210 360 L 90 360 Z" },
      { d: "M 210 288 L 250 306 L 250 354 L 210 372 Z" },
      { d: "M 250 310 L 620 180 L 620 480 L 250 350 Z", w: 4 },
      { d: "M 650 320 A 48 48 0 1 1 746 320 A 48 48 0 1 1 650 320", w: 6 },
      { d: "M 678 316 l0.01 0", w: 16 },
      { d: "M 718 316 l0.01 0", w: 16 },
      { d: "M 636 372 C 660 430 736 430 760 372", w: 5 },
      { d: "M 150 120 A 30 30 0 1 1 210 120 A 30 30 0 1 1 150 120", w: 4 },
      { d: "M 168 150 L 192 150 M 180 120 L 180 145", w: 3 },
      { d: "M 128 96 L 232 178", c: 朱色, w: 5 },
    ],
  },
  {
    key: "s2",
    章名: "第二章",
    题: "取名",
    副: "我爸翻字典，翻到一个很重的词",
    旁白: [
      "我爸翻了三天字典，翻到“太祖”两个字。",
      "他说这名字有气势。",
      "后来我才知道，这是开国皇帝才用的庙号。",
    ],
    特效: "圈",
    笔: [
      { d: "M 260 420 L 470 370 L 470 500 L 260 550 Z", w: 5 },
      { d: "M 470 370 L 680 420 L 680 550 L 470 500 Z", w: 5 },
      { d: "M 470 370 L 470 500", w: 4 },
      { d: "M 320 290 L 372 290 L 372 342 L 320 342 Z", w: 4 },
      { d: "M 400 290 L 452 290 L 452 342 L 400 342 Z", w: 4 },
      { d: "M 480 290 L 532 290 L 532 342 L 480 342 Z", w: 4 },
      { d: "M 700 250 L 790 340", w: 5 },
      { d: "M 790 340 L 806 356 L 798 330 Z", w: 4 },
      { d: "M 700 470 C 740 450 760 430 790 400", w: 4 },
      { d: "M 396 262 C 462 236 500 250 536 268", c: 朱色, w: 5 },
    ],
  },
  {
    key: "s3",
    章名: "第三章",
    题: "启蒙",
    副: "外号从小学开始跟随我",
    旁白: [
      "小学第一天，老师点名：“李太祖。”",
      "全班笑了。从此我就没摆脱过这三个字。",
      "我举手纠正过一次，老师笑得最大声。",
    ],
    特效: "无",
    笔: [
      { d: "M 150 100 L 850 100 L 850 470 L 150 470 Z", w: 6 },
      { d: "M 150 470 L 850 470 L 830 496 L 170 496 Z", w: 4 },
      { d: "M 330 496 L 420 496 L 420 560 L 330 560 Z", w: 4 },
      { d: "M 560 330 A 40 40 0 1 1 640 330 A 40 40 0 1 1 560 330", w: 5 },
      { d: "M 584 326 l0.01 0", w: 14 },
      { d: "M 616 326 l0.01 0", w: 14 },
      { d: "M 600 370 L 600 460", w: 5 },
      { d: "M 600 395 L 545 330", w: 5 },
      { d: "M 600 395 L 650 430", w: 5 },
      { d: "M 600 460 L 570 520 M 600 460 L 630 520", w: 5 },
      { d: "M 250 180 L 330 180 M 250 220 L 300 220 M 250 260 L 320 260", w: 4, c: 淡墨 },
      { d: "M 545 330 q -14 8 -4 22", c: 朱色, w: 12 },
      { d: "M 650 430 q 16 4 16 18", c: 朱色, w: 12 },
    ],
  },
  {
    key: "s4",
    章名: "第四章",
    题: "求学",
    副: "所有人都说，这孩子有前途",
    旁白: [
      "高中三年，我在台灯下背完了所有该背的东西。",
      "高考志愿表上，我填了一个听上去很体面的专业。",
      "那年夏天，我以为我的人生已经定了。",
    ],
    特效: "钟",
    笔: [
      { d: "M 200 480 L 200 300 L 260 240", w: 5 },
      { d: "M 220 240 L 300 240 L 320 300 L 200 300 Z", w: 5 },
      { d: "M 210 300 L 320 300 L 420 480 L 130 480 Z", w: 3, c: 淡墨 },
      { d: "M 510 390 L 690 390 L 690 420 L 510 420 Z", w: 4 },
      { d: "M 520 420 L 700 420 L 700 450 L 520 450 Z", w: 4 },
      { d: "M 535 450 L 715 450 L 715 480 L 535 480 Z", w: 4 },
      { d: "M 740 380 L 900 380 L 900 520 L 740 520 Z", w: 5 },
      { d: "M 762 412 L 878 412 M 762 442 L 856 442 M 762 472 L 878 472", w: 3, c: 淡墨 },
      { d: "M 860 200 A 45 45 0 1 1 950 200 A 45 45 0 1 1 860 200", w: 4 },
    ],
  },
  {
    key: "s5",
    章名: "第五章",
    题: "打工",
    副: "工牌上的我，笑得很有希望",
    旁白: [
      "毕业后我进了公司，领到一张工牌。",
      "上面写着职位、工号，还有一句“欢迎加入”。",
      "我以为那是起点，后来才知道那是顶峰。",
    ],
    特效: "箭",
    笔: [
      { d: "M 300 200 L 700 200 L 700 430 L 300 430 Z", w: 6 },
      { d: "M 470 430 L 530 430 L 530 470 L 470 470 Z", w: 4 },
      { d: "M 424 470 L 576 470", w: 4 },
      { d: "M 350 500 L 650 500 L 680 540 L 320 540 Z", w: 5 },
      { d: "M 372 512 L 628 512 M 386 526 L 614 526", w: 2, c: 淡墨 },
      { d: "M 780 260 L 880 260 L 880 360 L 780 360 Z", w: 5 },
      { d: "M 800 260 L 812 200 M 860 260 L 848 200", w: 4 },
      { d: "M 812 302 A 18 18 0 1 1 848 302 A 18 18 0 1 1 812 302", w: 4 },
      { d: "M 720 480 L 772 480 L 762 540 L 730 540 Z", w: 4 },
      { d: "M 160 300 L 240 300 L 240 400 L 160 400 Z", w: 4, c: 淡墨 },
    ],
  },
  {
    key: "s6",
    章名: "第六章",
    题: "首战",
    副: "第一次创业，亏了 8147 块",
    旁白: [
      "我把攒了两年的钱，投进了一个小生意。",
      "白板上画满了流程，每一根箭头都指向赚钱。",
      "八个月后，账上剩 8147 块，其中一半是快递费。",
    ],
    特效: "机",
    笔: [
      { d: "M 180 120 L 800 120 L 800 440 L 180 440 Z", w: 6 },
      { d: "M 260 440 L 220 540 M 720 440 L 760 540", w: 5 },
      { d: "M 250 250 A 40 40 0 1 1 330 250 A 40 40 0 1 1 250 250", w: 5 },
      { d: "M 430 250 A 40 40 0 1 1 510 250 A 40 40 0 1 1 430 250", w: 5 },
      { d: "M 610 250 A 40 40 0 1 1 690 250 A 40 40 0 1 1 610 250", w: 5 },
      { d: "M 330 250 L 428 250", w: 4 },
      { d: "M 510 250 L 608 250", w: 4 },
      { d: "M 250 380 L 730 380", w: 3, c: 淡墨 },
      { d: "M 250 340 L 350 360 L 450 400 L 550 430 L 650 420 L 730 440", c: 朱色, w: 5 },
      { d: "M 830 300 L 950 300 L 950 460 L 830 460 Z", w: 5 },
      { d: "M 845 315 L 935 315 L 935 355 L 845 355 Z", w: 3 },
      { d: "M 850 380 L 930 380 M 850 405 L 930 405 M 850 430 L 930 430", w: 2, c: 淡墨 },
    ],
  },
  {
    key: "s7",
    章名: "第七章",
    题: "陨落",
    副: "王朝崩塌，只用了一个下午",
    旁白: [
      "那天下午，HR 约我去小会议室。",
      "她说得很客气，我听得很快。",
      "出来时我抱着一只纸箱，医保断在了那个月。",
    ],
    特效: "叶",
    笔: [
      { d: "M 300 380 L 620 380 L 620 520 L 300 520 Z", w: 5 },
      { d: "M 300 380 L 340 340 L 660 340 L 620 380", w: 5 },
      { d: "M 660 340 L 660 480 L 620 520", w: 4 },
      { d: "M 340 380 L 340 480", w: 3, c: 淡墨 },
      { d: "M 720 300 L 800 300 L 800 400 L 720 400 Z", w: 5 },
      { d: "M 760 400 L 760 500 M 720 500 L 800 500", w: 4 },
      { d: "M 380 250 L 560 250 L 560 330 L 380 330 Z", w: 5 },
      { d: "M 470 268 L 470 312 M 448 290 L 492 290", w: 5 },
      { d: "M 380 330 L 560 250", c: 朱色, w: 6 },
      { d: "M 180 200 q 22 -12 34 12 q -22 12 -34 -12", w: 3, c: 淡墨 },
    ],
  },
  {
    key: "s8",
    章名: "第八章",
    题: "登基",
    副: "没有王朝，就自己立一个",
    旁白: [
      "没有工作，我就给自己封了个号。",
      "李太祖实录，第一卷，今天开张。",
      "史官是我，传主是我，观众——希望是你。",
    ],
    特效: "冠",
    笔: [
      { d: "M 420 240 L 640 240 L 640 520 L 420 520 Z", w: 6 },
      { d: "M 440 270 L 620 270 L 620 490 L 440 490 Z", w: 4 },
      { d: "M 520 255 A 8 8 0 1 1 536 255 A 8 8 0 1 1 520 255", w: 4 },
      { d: "M 530 520 L 470 592 M 530 520 L 590 592 M 530 520 L 530 592", w: 5 },
      { d: "M 760 300 A 70 70 0 1 1 900 300 A 70 70 0 1 1 760 300", w: 5 },
      { d: "M 790 300 A 40 40 0 1 1 870 300 A 40 40 0 1 1 790 300", w: 4 },
      { d: "M 830 300 L 830 372 M 830 228 L 830 300", w: 4 },
      { d: "M 240 300 A 34 34 0 1 1 308 300 A 34 34 0 1 1 240 300", w: 5 },
      { d: "M 258 300 l0.01 0", w: 12 },
      { d: "M 290 300 l0.01 0", w: 12 },
      { d: "M 274 330 C 280 342 292 342 298 330", w: 4 },
      { d: "M 258 260 q -12 8 -2 22", c: 朱色, w: 10 },
      { d: "M 290 260 q 12 8 2 22", c: 朱色, w: 10 },
    ],
  },
];

// 预先算每笔长度（模块级，只算一次）
const 笔画元 = 章节.map((s) =>
  笔长度(s.笔)
);

function 笔长度(笔: 笔[]) {
  const 长 = 笔.map((p) => {
    try {
      return new svgPathProperties(p.d).getTotalLength();
    } catch {
      return 100;
    }
  });
  const 总 = 长.reduce((a, b) => a + b, 0) || 1;
  return { 长, 总 };
}

// ─────────────────────────────── 时间轴 ───────────────────────────────

const FPS = 30;
const 片头 = 240;
const 每章 = 1065;
const 片尾 = 240;
const 描绘 = 300; // 每章前 300 帧逐笔描绘
export const 总帧数 = 片头 + 每章 * 章节.length + 片尾;

// ─────────────────────────────── 组件 ───────────────────────────────

/** 章节卡：章名 / 题 / 朱线下划 / 副标题 */const 章节卡: React.FC<{ 章: 章; t: number }> = ({ 章, t }) => {
  const 入 = interpolate(t, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const 线 = interpolate(t, [10, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const 退 = interpolate(t, [150, 190], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        left: 104,
        top: 84,
        opacity: 入 * 退,
        transform: `translateY(${(1 - 入) * 18}px) rotate(-1.2deg)`,
        background: "rgba(247,242,231,0.94)",
        padding: "18px 34px 22px 26px",
        borderLeft: `8px solid ${朱色}`,
        boxShadow: "6px 8px 0 rgba(35,37,33,0.06)",
      }}
    >
      <div style={{ fontFamily: 字体, fontSize: 30, letterSpacing: 10, color: 淡墨 }}>{章.章名}</div>
      <div style={{ fontFamily: 字体, fontSize: 92, fontWeight: 700, color: 墨色, lineHeight: 1.1, marginTop: 6 }}>
        {章.题}
      </div>
      <div style={{ height: 6, width: 300 * 线, background: 朱色, marginTop: 10, borderRadius: 3 }} />
      <div style={{ fontFamily: 字体, fontSize: 28, color: 淡墨, marginTop: 14, opacity: 线 }}>{章.副}</div>
    </div>
  );
};

/** 旁白：逐句淡入（底部纸带，避免压住线稿） */
const 旁白层: React.FC<{ 旁白: string[]; t: number }> = ({ 旁白, t }) => {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        padding: "56px 120px 52px",
        background: "linear-gradient(to top, rgba(247,242,231,0.98) 62%, rgba(247,242,231,0.86) 82%, rgba(247,242,231,0))",
      }}
    >
      {旁白.map((line, i) => {
        const 起 = 420 + i * 130;
        const p = interpolate(t, [起, 起 + 22], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.quad),
        });
        return (
          <div
            key={i}
            style={{
              fontFamily: 字体,
              fontSize: 40,
              lineHeight: 1.55,
              color: 墨色,
              opacity: p,
              transform: `translateY(${(1 - p) * 10}px)`,
            }}
          >
            {line}
          </div>
        );
      })}
    </div>
  );
};

/** 逐笔描绘的线稿层 */
const 线稿层: React.FC<{ 章: 章; 索引: number; t: number }> = ({ 章, 索引, t }) => {
  const { 长, 总 } = 笔画元[索引];
  // 每笔按长度分配时间，最短 6 帧
  const 时长 = 长.map((l) => Math.max(6, Math.round((l / 总) * 描绘)));
  const 起点: number[] = [];
  let 累 = 0;
  for (const d of 时长) {
    起点.push(累);
    累 += d;
  }
  return (
    <svg
      viewBox={`0 0 ${画布宽} ${画布高}`}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      {章.笔.map((p, i) => {
        const s = 起点[i];
        const d = 时长[i];
        const prog = interpolate(t, [s, s + d], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const 是点 = 长[i] < 1;
        return (
          <path
            key={i}
            d={p.d}
            fill={p.fill ? 墨色 : "none"}
            stroke={p.c ?? 墨色}
            strokeWidth={p.w ?? 4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={是点 ? prog : 1}
            strokeDasharray={是点 ? undefined : 长[i]}
            strokeDashoffset={是点 ? undefined : 长[i] * (1 - prog)}
          />
        );
      })}
    </svg>
  );
};

/** 每章的特效层（让 SVG 动起来） */
const 特效层: React.FC<{ 章: 章; t: number }> = ({ 章, t }) => {
  const f = t;
  const 满 = interpolate(t, [描绘, 描绘 + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  switch (章.特效) {
    case "波":
      return (
        <svg viewBox={`0 0 ${画布宽} ${画布高}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          {[0, 1, 2].map((k) => {
            const p = ((f * 0.012 + k * 0.33) % 1);
            return (
              <path
                key={k}
                d="M 790 300 q 24 -24 0 -48"
                fill="none"
                stroke={墨色}
                strokeWidth={5}
                strokeLinecap="round"
                opacity={满 * (1 - p) * 0.9}
                transform={`translate(${p * 60} 0)`}
              />
            );
          })}
          <path
            d="M 250 310 L 620 180 L 620 480 L 250 350 Z"
            fill={朱色}
            opacity={0.06 + Math.sin(f * 0.08) * 0.02}
          />
        </svg>
      );
    case "圈": {
      const p = interpolate(f, [描绘 - 40, 描绘 + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      return (
        <svg viewBox={`0 0 ${画布宽} ${画布高}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <ellipse
            cx={470}
            cy={300}
            rx={130}
            ry={56}
            fill="none"
            stroke={朱色}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={650}
            strokeDashoffset={650 * (1 - p)}
            transform="rotate(-3 470 300)"
          />
        </svg>
      );
    }
    case "钟": {
      const 秒 = f * 0.06;
      return (
        <svg viewBox={`0 0 ${画布宽} ${画布高}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <line x1={905} y1={200} x2={905 + Math.cos(秒 - Math.PI / 2) * 26} y2={200 + Math.sin(秒 - Math.PI / 2) * 26} stroke={墨色} strokeWidth={4} strokeLinecap="round" />
          <line x1={905} y1={200} x2={905 + Math.cos(秒 / 12 - Math.PI / 2) * 16} y2={200 + Math.sin(秒 / 12 - Math.PI / 2) * 16} stroke={朱色} strokeWidth={5} strokeLinecap="round" />
        </svg>
      );
    }
    case "箭": {
      const p = interpolate(f, [描绘 - 60, 描绘 + 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      return (
        <svg viewBox={`0 0 ${画布宽} ${画布高}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <path d="M 200 190 L 300 155 L 380 195 L 470 118" fill="none" stroke={朱色} strokeWidth={5} strokeLinecap="round" strokeDasharray={420} strokeDashoffset={420 * (1 - p)} />
          <path d="M 470 118 L 446 116 M 470 118 L 458 142" fill="none" stroke={朱色} strokeWidth={5} strokeLinecap="round" opacity={p > 0.9 ? 1 : 0} />
          <text x={200} y={132} fill={淡墨} fontSize={22} fontFamily={字体} opacity={p}>KPI</text>
        </svg>
      );
    }
    case "机": {
      const p = ((f * 0.004) % 1);
      const x = 180 + p * 760;
      const y = 200 - Math.sin(p * Math.PI) * 90;
      return (
        <svg viewBox={`0 0 ${画布宽} ${画布高}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <g opacity={满} transform={`translate(${x} ${y}) rotate(${-12 + Math.sin(p * 6) * 6})`}>
            <path d="M 0 0 L 46 -16 L 34 8 Z" fill="none" stroke={墨色} strokeWidth={5} strokeLinejoin="round" />
            <path d="M 0 0 L 20 2 L 34 8 Z" fill="none" stroke={墨色} strokeWidth={4} strokeLinejoin="round" />
          </g>
        </svg>
      );
    }
    case "叶": {
      return (
        <svg viewBox={`0 0 ${画布宽} ${画布高}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          {[0, 1].map((k) => {
            const 落 = ((f * 0.006 + k * 0.5) % 1);
            const x = 700 + k * 60 + Math.sin(落 * Math.PI * 2 + k) * 24;
            const y = 60 + 落 * 520;
            return (
              <path
                key={k}
                d="M 0 0 q 20 -12 32 10 q -20 12 -32 -10"
                fill="none"
                stroke={淡墨}
                strokeWidth={3}
                transform={`translate(${x} ${y}) rotate(${落 * 220 + k * 40})`}
                opacity={0.5}
              />
            );
          })}
        </svg>
      );
    }
    case "冠": {
      const 落 = spring({ frame: Math.max(0, f - 描绘 - 20), fps: FPS, config: { damping: 12, stiffness: 90 } });
      return (
        <svg viewBox={`0 0 ${画布宽} ${画布高}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <g
            transform={`translate(0 ${(1 - 落) * -140})`}
            opacity={落}
            stroke={朱色}
            strokeWidth={5}
            fill="none"
            strokeLinejoin="round"
          >
            <path d="M 232 200 L 250 160 L 266 192 L 282 152 L 298 192 L 314 160 L 330 200 Z" />
            <path d="M 232 200 L 330 200" />
          </g>
          <circle
            cx={610}
            cy={300}
            r={10}
            fill={朱色}
            opacity={0.35 + 0.45 * Math.abs(Math.sin(f * 0.09))}
          />
        </svg>
      );
    }
    default:
      return null;
  }
};

/** 单章渲染 */
const 场渲染: React.FC<{ 章: 章; 索引: number }> = ({ 章, 索引 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 相机：轻微推近 + 上移（让静态线稿也有呼吸）
  const camP = interpolate(f, [0, 每章], [0, 1], { extrapolateRight: "clamp" });
  const 缩放 = 1 + camP * 0.05;
  const 位移Y = -camP * 10;
  // 手绘抖动：极轻的旋转，模拟纸面微颤
  const 抖 = Math.sin(f * 0.35) * 0.08;

  // 出场 / 收场
  const 入 = interpolate(f, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const 出 = interpolate(f, [每章 - 22, 每章], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: 纸色 }}>
      {/* 纸纹 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.05,
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(35,37,33,0.6) 0 1px, transparent 1px 26px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "50% 55%",
          transform: `translateY(${位移Y}px) scale(${缩放}) rotate(${抖}deg)`,
          opacity: 入 * 出,
        }}
      >
        <线稿层 章={章} 索引={索引} t={f} />
        <特效层 章={章} t={f} />
      </div>

      <章节卡 章={章} t={f} />
      <旁白层 旁白={章.旁白} t={f} />

      {/* 章节序号 / 页脚 */}
      <div
        style={{
          position: "absolute",
          right: 120,
          bottom: 44,
          fontFamily: 字体,
          fontSize: 20,
          color: 淡墨,
          letterSpacing: 4,
          opacity: 入 * 出,
        }}
      >
        {索引 + 1} / {章节.length} · 李太祖实录
      </div>
    </AbsoluteFill>
  );
};

/** 片头 */
const 片头卡: React.FC = () => {
  const f = useCurrentFrame();
  const 标题 = interpolate(f, [10, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const 副 = interpolate(f, [40, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const 印 = spring({ frame: f - 70, fps: FPS, config: { damping: 14, stiffness: 110 } });
  return (
    <AbsoluteFill style={{ background: 纸色, alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center", opacity: 标题, transform: `translateY(${(1 - 标题) * 14}px)` }}>
        <div style={{ fontFamily: 字体, fontSize: 150, fontWeight: 700, color: 墨色, letterSpacing: 16 }}>
          李太祖实录
        </div>
        <div style={{ fontFamily: 字体, fontSize: 34, color: 淡墨, letterSpacing: 12, marginTop: 18, opacity: 副 }}>
          第一卷 · 本纪 —— 一个王朝的兴亡与我的医保
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 180,
          bottom: 150,
          width: 132,
          height: 132,
          border: `4px solid ${朱色}`,
          borderRadius: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: 朱色,
          fontFamily: 字体,
          fontSize: 34,
          lineHeight: 1.15,
          transform: `rotate(-6deg) scale(${印})`,
          opacity: 印,
        }}
      >
        太祖
        <br />
        亲录
      </div>
    </AbsoluteFill>
  );
};

/** 片尾 */
const 片尾卡: React.FC = () => {
  const f = useCurrentFrame();
  const 起 = (d: number) => interpolate(f, [d, d + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: 纸色, alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center", fontFamily: 字体 }}>
        <div style={{ fontSize: 64, fontWeight: 700, color: 墨色, opacity: 起(10) }}>第一卷 · 终</div>
        <div style={{ fontSize: 34, color: 淡墨, marginTop: 22, opacity: 起(40) }}>
          太史公曰：王朝虽亡，人还在。
        </div>
        <div style={{ fontSize: 26, color: 淡墨, marginTop: 12, opacity: 起(60) }}>
          下一卷：《如何把医保续上》
        </div>
        <div style={{ height: 5, width: 260, background: 朱色, margin: "34px auto 0", opacity: 起(80) }} />
        <div style={{ fontSize: 24, color: 淡墨, marginTop: 18, opacity: 起(90), letterSpacing: 6 }}>
          关注《李太祖实录》
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────── 主组件 ───────────────────────────────

export const 视频配置 = {  id: "李太祖实录-自我介绍",
  fps: FPS,
  width: 1920,
  height: 1080,
  durationInFrames: 总帧数,
} as const;

const 自我介绍: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: 纸色 }}>
      <Sequence from={0} durationInFrames={片头}>
        <片头卡 />
      </Sequence>

      {章节.map((章, i) => (
        <Sequence key={章.key} from={片头 + i * 每章} durationInFrames={每章}>
          <场渲染 章={章} 索引={i} />
        </Sequence>
      ))}

      <Sequence from={片头 + 每章 * 章节.length} durationInFrames={片尾}>
        <片尾卡 />
      </Sequence>
    </AbsoluteFill>
  );
};

export default 自我介绍;