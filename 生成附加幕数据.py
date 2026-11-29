# -*- coding: utf-8 -*-
"""解析第二张图/第二个 SVG，生成第四幕蒙太奇用的附加数据。"""
import json
import re
from pathlib import Path

SVG = Path(r"C:\Users\MINISFORUM\Downloads\lineart (31).svg")
OUT = Path(r"D:\remotion样本系统\src\动画系统\手绘漫画系统\路线镜头\附加数据.ts")

raw = SVG.read_text(encoding="utf-8")
paths = []
for m in re.finditer(r"<path\s+([^>]*?)/>", raw):
    attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', m.group(1)))
    if "d" not in attrs:
        continue
    paths.append({
        "d": attrs["d"],
        "width": float(attrs.get("stroke-width", "9")),
    })

lines = [
    "// 由 生成附加幕数据.py 自动生成：第四幕蒙太奇的第二张图/第二个 SVG",
    "export interface ExtraPath { d: string; width: number; }",
    f"export const EXTRA_IMAGE = '素材/手绘漫画系统/路线镜头/第04幕_B.png';",
    "export const EXTRA_W = 1000;",
    "export const EXTRA_H = 1000;",
    "export const EXTRA_PATHS: ExtraPath[] = [",
]
for p in paths:
    lines.append(f"  {{ d: {json.dumps(p['d'])}, width: {p['width']:g} }},")
lines.append("];")
lines.append("")
OUT.write_text("\n".join(lines), encoding="utf-8")
print("生成:", OUT, "paths:", len(paths))
