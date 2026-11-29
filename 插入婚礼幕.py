# -*- coding: utf-8 -*-
"""把婚礼线稿作为第 6 个 stage 插入 entrepreneur-data.ts（可重复运行，先删旧再插）。

注意（用户要求）：婚礼自拍幕放在创业旅程的最后一幕；
centerX/centerY 必须等于婚礼线稿缩放后的内容中心 (48,64)；
创业旅程场景.tsx 里 LIMB_PIVOTS 必须登记 s6，否则该幕不会渲染。"""
import re
from pathlib import Path

P = Path(r"D:\remotion样本系统\src\动画系统\数据\entrepreneur-data.ts")
W = Path(r"D:\remotion样本系统\src\动画系统\数据\婚礼线稿.ts")

src = P.read_text(encoding="utf-8")
# 移除旧的婚礼 stage 和 import（若重复运行）
src = re.sub(r"import \{ 婚礼_PATHS[^}]*\} from '\./婚礼线稿';\n", "", src)
src = re.sub(r"  \{\n    key: 's6',.*?\n  \},\n(?=\];)", "", src, flags=re.S)

ds = re.findall(r'"((?:[^"\\]|\\.)*)"', W.read_text(encoding="utf-8").split("export const 婚礼_PATHS")[1].split("];")[0])
ws = [int(x) for x in re.findall(r"\d+", W.read_text(encoding="utf-8").split("export const 婚礼_WIDTHS")[1].split("];")[0])]

stage = ["  {", "    key: 's6',", "    label: 'wedding',", "    centerX: 48, centerY: 64,", "    paths: ["]
for i, d in enumerate(ds):
    stage.append(f"      {{ id: 's6-{i}', d: '{d}', name: 'wedding', isFill: false }},")  # width 由外部表提供
stage += ["    ],", "  },"]
insert = "\n".join(stage) + "\n"

# import
src = "import { 婚礼_PATHS, 婚礼_WIDTHS } from './婚礼线稿';\n" + src
# 在 JOURNEY_STAGES 的收尾 ]; 前插入
idx = src.rfind("];")
src = src[:idx] + insert + src[idx:]
P.write_text(src, encoding="utf-8")
print("插入完成，路径数:", len(ds))
