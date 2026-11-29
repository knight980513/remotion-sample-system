# -*- coding: utf-8 -*-
"""从自媒体工作台的分镜.json 生成 24 幕字幕数据。

用户要求：删掉第一句「这是一个江苏90后农村青年归于平凡后的人生走马灯」，
从第二句开始对应第01幕；依次匹配 24 张图（镜25 是纯镜头拉远结尾，无图）。
「画Xs / 停Ys」用于决定字幕逐字出现速度与停留。
"""
import json
import re
from pathlib import Path

SRC = Path(r"D:\自媒体工作台\频道\李太祖实录\2026-10-15 我要写信给斯大林，我要留在过去的26年我的人生走马灯\分镜.json")
OUT = Path(r"D:\remotion样本系统\src\动画系统\手绘漫画系统\无限平面手绘\字幕数据.ts")

data = json.loads(SRC.read_text(encoding="utf-8"))
scenes = data["scenes"][1:25]  # 去掉第 1 句（标题句）；镜25 是纯镜头拉远结尾、无图，故只取 24 幕
assert len(scenes) == 24, len(scenes)

items = []
for i, sc in enumerate(scenes, start=1):
    note = sc.get("note", "")
    m = re.search(r"画\s*([\d.]+)s\s*/\s*停\s*([\d.]+)s", note)
    draw_sec = float(m.group(1)) if m else 3.0
    hold_sec = float(m.group(2)) if m else 8.0
    items.append({
        "scene": i,
        "text": sc["script"],
        "drawSec": draw_sec,
        "holdSec": hold_sec,
        "dur": sc.get("dur", draw_sec + hold_sec),
        "sound": sc.get("sound", "静"),
    })

lines = [
    "// 由 生成字幕数据.py 自动生成（分镜.json，跳过第 1 句标题）",
    "export interface Subtitle {",
    "  scene: number; text: string; drawSec: number; holdSec: number; dur: number; sound: string;",
    "}",
    "export const SUBTITLES: Subtitle[] = [",
]
for it in items:
    lines.append("  {")
    lines.append(f"    scene: {it['scene']}, text: {json.dumps(it['text'], ensure_ascii=False)},")
    lines.append(f"    drawSec: {it['drawSec']}, holdSec: {it['holdSec']}, dur: {it['dur']}, sound: {json.dumps(it['sound'], ensure_ascii=False)},")
    lines.append("  },")
lines.append("];")
lines.append("")
OUT.write_text("\n".join(lines), encoding="utf-8")
print("生成:", OUT, "幕数:", len(items))
