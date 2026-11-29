# -*- coding: utf-8 -*-
"""把创业旅程最后一幕（婚礼）的停留从 15 帧延长到 60 帧。

用户要求：线稿画完后照片淡入 30 帧，且照片完全出现后再静止 30 帧（1 秒）
才进入终幕拉远；15 帧不够，故最后一幕单独用 STAGE_IDLE=60。"""
from pathlib import Path
p = Path(r"D:\remotion样本系统\src\动画系统\通用动画\创业旅程\创业旅程场景.tsx")
s = p.read_text(encoding="utf-8")
# 在 STAGE_DRAW 定义后插入 STAGE_IDLE
anchor = "const STAGE_DRAW = STAGE_PATHS.map(sp => sp.length * PER_PATH_DRAW);"
s = s.replace(anchor, anchor + "\n// 最后一幕（婚礼）停留 60 帧：让 30 帧淡入 + 30 帧静止都完成再进入终幕拉远\nconst STAGE_IDLE = STAGE_PATHS.map((_, i) => i === STAGE_PATHS.length - 1 ? 60 : IDLE_DUR);")
# 按上下文替换
s = s.replace("STAGE_DRAW[i] + IDLE_DUR", "STAGE_DRAW[i] + STAGE_IDLE[i]")
s = s.replace("const idleEnd = drawEnd + IDLE_DUR;", "const idleEnd = drawEnd + STAGE_IDLE[si];")
s = s.replace("STAGE_DRAW[si] + IDLE_DUR", "STAGE_DRAW[si] + STAGE_IDLE[si]")
s = s.replace("STAGE_DRAW[activeSi] - IDLE_DUR", "STAGE_DRAW[activeSi] - STAGE_IDLE[activeSi]")
s = s.replace("STAGE_DRAW[si] - IDLE_DUR", "STAGE_DRAW[si] - STAGE_IDLE[si]")
s = s.replace("getIdleMotion(si, iLocal, IDLE_DUR)", "getIdleMotion(si, iLocal, STAGE_IDLE[si])")
p.write_text(s, encoding="utf-8")
print("done")
